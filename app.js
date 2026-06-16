// ===================== MINION SLAYER - APP / AUTH / UI =====================
import { GameEngine } from './game.js';

const tg = window.Telegram.WebApp;
tg.expand();
tg.MainButton.hide(); // kita pakai UI custom, bukan MainButton telegram

// ---------- Ambil identitas user dari Telegram ----------
const tgUser = tg.initDataUnsafe?.user;
const userId = tgUser ? String(tgUser.id) : 'guest_' + (localStorage.getItem('guest_id') || (() => {
  const gid = 'g' + Math.random().toString(36).slice(2, 10);
  localStorage.setItem('guest_id', gid);
  return gid;
})());

const telegramFirstName = tgUser?.first_name || 'Pemain';

// ---------- Screen helpers ----------
const screens = {
  loading: document.getElementById('loading-screen'),
  name: document.getElementById('name-screen'),
  menu: document.getElementById('menu-screen'),
  leaderboard: document.getElementById('leaderboard-screen'),
  game: document.getElementById('game-screen'),
  gameover: document.getElementById('gameover-screen'),
};
function showScreen(key) {
  Object.values(screens).forEach(s => s.style.display = 'none');
  screens[key].style.display = 'flex';
  if (key === 'game') screens[key].style.display = 'block';
}

// ---------- Firebase refs ----------
const userRef = () => window.db.ref('users/' + userId);
const leaderboardRef = () => window.db.ref('leaderboard');

let profile = null; // { name, highscore, level, kills }

// =====================================================================
// 1. CEK APAKAH USER SUDAH PERNAH DAFTAR (berdasarkan Telegram ID)
//    -> kalau sudah ada di Firebase, langsung load profil (TIDAK bikin
//       akun baru), kalau belum ada -> minta isi nama sekali saja.
// =====================================================================
async function initUser() {
  try {
    const snap = await userRef().get();
    if (snap.exists()) {
      profile = snap.val();
      enterMenu();
    } else {
      profile = {
        name: telegramFirstName,
        telegramId: userId,
        highscore: 0,
        level: 1,
        kills: 0,
        createdAt: Date.now()
      };
      showScreen('name');
      document.getElementById('name-input').value = telegramFirstName;
    }
  } catch (err) {
    console.error('Firebase error:', err);
    document.getElementById('loading-text').innerText =
      'Gagal terhubung ke server. Cek koneksi internet.';
  }
}

document.getElementById('save-name-btn').addEventListener('click', async () => {
  const input = document.getElementById('name-input');
  const name = (input.value || telegramFirstName).trim().slice(0, 12) || 'Minion';
  profile.name = name;
  await userRef().set(profile); // simpan akun baru, terhubung ke Telegram ID
  enterMenu();
});

function enterMenu() {
  document.getElementById('player-greeting').innerText = `Halo, ${profile.name}! 👋`;
  document.getElementById('stat-highscore').innerText = profile.highscore || 0;
  document.getElementById('stat-level').innerText = profile.level || 1;
  document.getElementById('stat-kills').innerText = profile.kills || 0;
  showScreen('menu');
}

// ---------- Menu buttons ----------
document.getElementById('play-btn').addEventListener('click', () => {
  showScreen('game');
  GameEngine.start(1);
  updateHUD();
});

document.getElementById('leaderboard-btn').addEventListener('click', async () => {
  showScreen('leaderboard');
  await loadLeaderboard();
});
document.getElementById('back-from-leaderboard-btn').addEventListener('click', () => {
  showScreen('menu');
});

document.getElementById('retry-btn').addEventListener('click', () => {
  showScreen('game');
  GameEngine.start(1);
  updateHUD();
});
document.getElementById('menu-back-btn').addEventListener('click', () => {
  enterMenu();
});

// ---------- HUD ----------
function updateHUD() {
  document.getElementById('score-val').innerText = GameEngine.score;
  document.getElementById('level-val').innerText = GameEngine.level;
  renderHearts();
}
function renderHearts() {
  const c = document.getElementById('hud-hearts');
  const p = GameEngine.player;
  if (!p) return;
  c.innerHTML = '';
  for (let i = 0; i < p.maxHp; i++) {
    c.innerHTML += i < p.hp ? '❤️' : '🖤';
  }
}

GameEngine.onScoreChange = (score) => {
  document.getElementById('score-val').innerText = score;
  document.getElementById('level-val').innerText = GameEngine.level;
  renderHearts();
};

GameEngine.onGameOver = async (score, levelReached, kills) => {
  document.getElementById('final-score').innerText = score;

  const isNewRecord = score > (profile.highscore || 0);
  document.getElementById('new-record-text').style.display = isNewRecord ? 'block' : 'none';

  profile.highscore = Math.max(profile.highscore || 0, score);
  profile.level = Math.max(profile.level || 1, levelReached);
  profile.kills = (profile.kills || 0) + kills;

  try {
    await userRef().update({
      highscore: profile.highscore,
      level: profile.level,
      kills: profile.kills,
      name: profile.name
    });
    // update entri leaderboard publik (ringan: hanya nama & skor)
    await leaderboardRef().child(userId).set({
      name: profile.name,
      highscore: profile.highscore
    });
  } catch (err) {
    console.error('Gagal simpan progress:', err);
  }

  showScreen('gameover');
};

// update HUD nyawa tiap frame render game (heart bisa berubah saat kena hit)
setInterval(() => {
  if (GameEngine.state === 'playing') renderHearts();
}, 200);

// ---------- Leaderboard ----------
async function loadLeaderboard() {
  const listEl = document.getElementById('leaderboard-list');
  listEl.innerHTML = '<p>Memuat...</p>';
  try {
    const snap = await leaderboardRef().orderByChild('highscore').limitToLast(20).get();
    const rows = [];
    snap.forEach(child => rows.push({ id: child.key, ...child.val() }));
    rows.sort((a, b) => b.highscore - a.highscore);

    listEl.innerHTML = '';
    rows.forEach((r, i) => {
      const row = document.createElement('div');
      row.className = 'leaderboard-row' + (r.id === userId ? ' me' : '');
      row.innerHTML = `<span>#${i + 1} ${r.name}</span><span>${r.highscore}</span>`;
      listEl.appendChild(row);
    });
    if (rows.length === 0) listEl.innerHTML = '<p>Belum ada data.</p>';
  } catch (err) {
    console.error(err);
    listEl.innerHTML = '<p>Gagal memuat leaderboard.</p>';
  }
}

// ---------- Haptic feedback tambahan di tombol serang/lompat ----------
['btn-jump', 'btn-attack'].forEach(id => {
  document.getElementById(id)?.addEventListener('touchstart', () => {
    tg.HapticFeedback?.impactOccurred('light');
  });
});

// ---------- START ----------
initUser();
