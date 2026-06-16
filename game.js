// ===================== MINION SLAYER - GAME ENGINE =====================
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

let W = 0, H = 0;
function resizeCanvas() {
  W = canvas.clientWidth = canvas.parentElement.clientWidth;
  H = canvas.clientHeight = window.innerHeight;
  canvas.width = W;
  canvas.height = H;
}
window.addEventListener('resize', resizeCanvas);

// ---------------- CONSTANTS ----------------
const GRAVITY = 0.6;
const JUMP_FORCE = -11;
const MOVE_SPEED = 3.2;
const GROUND_Y_OFFSET = 70; // dari bawah canvas
const TILE = 32;

// ---------------- INPUT ----------------
const input = { left: false, right: false, jump: false, attack: false };

function bindHold(elId, key) {
  const el = document.getElementById(elId);
  if (!el) return;
  const on = (e) => { e.preventDefault(); input[key] = true; };
  const off = (e) => { e.preventDefault(); input[key] = false; };
  el.addEventListener('touchstart', on);
  el.addEventListener('touchend', off);
  el.addEventListener('touchcancel', off);
  el.addEventListener('mousedown', on);
  el.addEventListener('mouseup', off);
  el.addEventListener('mouseleave', off);
}
bindHold('btn-left', 'left');
bindHold('btn-right', 'right');
bindHold('btn-jump', 'jump');
bindHold('btn-attack', 'attack');

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') input.left = true;
  if (e.key === 'ArrowRight' || e.key === 'd') input.right = true;
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') input.jump = true;
  if (e.key === 'x' || e.key === 'z') input.attack = true;
});
window.addEventListener('keyup', (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'a') input.left = false;
  if (e.key === 'ArrowRight' || e.key === 'd') input.right = false;
  if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') input.jump = false;
  if (e.key === 'x' || e.key === 'z') input.attack = false;
});

// ---------------- PIXEL ART SPRITES (drawn via code, no image files) ----------------
// Setiap sprite digambar dari grid kecil (mirip pixel art) memakai fillRect.

function drawMinion(x, y, w, h, facing, attacking, hurtFlash) {
  const s = w / 16; // scale unit per "pixel"
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.scale(facing, 1);
  ctx.translate(-w / 2, 0);

  const body = hurtFlash ? '#ff8a80' : '#ffd54f';
  const goggle = '#4a4a4a';
  const lens = '#7fd8e8';
  const overall = '#2962ff';

  // body (kuning, bulat lonjong)
  ctx.fillStyle = body;
  roundRect(2*s, 1*s, 12*s, 13*s, 5*s);
  ctx.fill();

  // overall (celana biru)
  ctx.fillStyle = overall;
  ctx.fillRect(2*s, 9*s, 12*s, 5*s);
  ctx.fillRect(5*s, 8*s, 2*s, 2*s);
  ctx.fillRect(9*s, 8*s, 2*s, 2*s);

  // goggle band
  ctx.fillStyle = goggle;
  ctx.fillRect(1*s, 4*s, 14*s, 2.5*s);
  // goggle eye
  ctx.beginPath();
  ctx.fillStyle = goggle;
  ctx.arc(8*s, 5.2*s, 3.4*s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = lens;
  ctx.beginPath();
  ctx.arc(8*s, 5.2*s, 2.2*s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(8.8*s, 5.2*s, 0.9*s, 0, Math.PI * 2);
  ctx.fill();

  // mouth
  ctx.strokeStyle = '#7a5d00';
  ctx.lineWidth = s * 0.6;
  ctx.beginPath();
  ctx.arc(8*s, 9*s, 2.2*s, 0.1*Math.PI, 0.9*Math.PI);
  ctx.stroke();

  // arms
  ctx.fillStyle = body;
  ctx.fillRect(0, 8*s, 2*s, 4*s);
  if (attacking) {
    ctx.fillRect(13*s, 5*s, 5*s, 2.5*s); // lengan nyerang ke depan
    ctx.fillStyle = '#cfd8dc';
    ctx.fillRect(17*s, 4*s, 1.5*s, 5*s); // "pedang" kecil
  } else {
    ctx.fillRect(13*s, 8*s, 2*s, 4*s);
  }

  // legs (simple walk wiggle handled by caller via y-bounce)
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(4*s, 13.5*s, 3*s, 1.5*s);
  ctx.fillRect(9*s, 13.5*s, 3*s, 1.5*s);

  ctx.restore();
}

function drawGoblin(x, y, w, h, facing, hurtFlash) {
  const s = w / 16;
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.scale(facing, 1);
  ctx.translate(-w / 2, 0);

  const skin = hurtFlash ? '#ffffff' : '#6fbf4f';
  const dark = '#3d8a2a';

  // body
  ctx.fillStyle = skin;
  roundRect(3*s, 3*s, 10*s, 11*s, 3*s);
  ctx.fill();

  // ears
  ctx.beginPath();
  ctx.moveTo(2*s, 5*s); ctx.lineTo(-1*s, 3*s); ctx.lineTo(3*s, 7*s);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(13*s, 5*s); ctx.lineTo(16*s, 3*s); ctx.lineTo(12*s, 7*s);
  ctx.fill();

  // eyes
  ctx.fillStyle = '#ffeb3b';
  ctx.fillRect(5*s, 6*s, 3*s, 2.5*s);
  ctx.fillRect(9*s, 6*s, 3*s, 2.5*s);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(6.5*s, 6.5*s, 1.3*s, 1.3*s);
  ctx.fillRect(10.5*s, 6.5*s, 1.3*s, 1.3*s);

  // mouth fangs
  ctx.fillStyle = dark;
  ctx.fillRect(5*s, 10*s, 7*s, 2*s);
  ctx.fillStyle = '#fff';
  ctx.fillRect(5.5*s, 11.5*s, 1.2*s, 1.5*s);
  ctx.fillRect(9.3*s, 11.5*s, 1.2*s, 1.5*s);

  // legs
  ctx.fillStyle = dark;
  ctx.fillRect(4*s, 13.5*s, 3*s, 1.8*s);
  ctx.fillRect(9*s, 13.5*s, 3*s, 1.8*s);

  ctx.restore();
}

function drawBoss(x, y, w, h, facing, hurtFlash) {
  const s = w / 20;
  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.scale(facing, 1);
  ctx.translate(-w / 2, 0);

  const skin = hurtFlash ? '#ffffff' : '#c2185b';
  ctx.fillStyle = skin;
  roundRect(2*s, 4*s, 16*s, 14*s, 4*s);
  ctx.fill();

  // crown
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.moveTo(4*s, 4*s);
  ctx.lineTo(6*s, 0); ctx.lineTo(8*s, 4*s);
  ctx.lineTo(10*s, 0); ctx.lineTo(12*s, 4*s);
  ctx.lineTo(14*s, 0); ctx.lineTo(16*s, 4*s);
  ctx.closePath();
  ctx.fill();

  // eyes
  ctx.fillStyle = '#fff';
  ctx.fillRect(6*s, 8*s, 3.5*s, 3*s);
  ctx.fillRect(12*s, 8*s, 3.5*s, 3*s);
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(8*s, 9*s, 1.5*s, 1.5*s);
  ctx.fillRect(14*s, 9*s, 1.5*s, 1.5*s);

  // mouth
  ctx.fillStyle = '#1a1a1a';
  ctx.fillRect(7*s, 14*s, 9*s, 2.5*s);

  ctx.restore();
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ---------------- ENTITIES ----------------
class Player {
  constructor() {
    this.w = 40; this.h = 44;
    this.x = 40; this.y = 0;
    this.vx = 0; this.vy = 0;
    this.onGround = false;
    this.facing = 1;
    this.attacking = false;
    this.attackTimer = 0;
    this.hp = 3;
    this.maxHp = 3;
    this.invuln = 0;
    this.walkBounce = 0;
  }
  update(level) {
    if (this.invuln > 0) this.invuln--;

    if (input.left) { this.vx = -MOVE_SPEED; this.facing = -1; }
    else if (input.right) { this.vx = MOVE_SPEED; this.facing = 1; }
    else this.vx = 0;

    if (input.jump && this.onGround) {
      this.vy = JUMP_FORCE;
      this.onGround = false;
    }

    if (input.attack && this.attackTimer <= 0) {
      this.attacking = true;
      this.attackTimer = 18;
    }
    if (this.attackTimer > 0) {
      this.attackTimer--;
      if (this.attackTimer === 0) this.attacking = false;
    }

    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;

    if (this.vx !== 0 && this.onGround) {
      this.walkBounce += 0.25;
    }

    // ground collision
    const groundY = H - GROUND_Y_OFFSET - this.h;
    if (this.y >= groundY) {
      this.y = groundY;
      this.vy = 0;
      this.onGround = true;
    }

    // platform collisions
    for (const p of level.platforms) {
      if (this.x + this.w > p.x && this.x < p.x + p.w) {
        if (this.vy >= 0 && this.y + this.h >= p.y && this.y + this.h - this.vy <= p.y + 2) {
          this.y = p.y - this.h;
          this.vy = 0;
          this.onGround = true;
        }
      }
    }

    // world bounds
    if (this.x < 0) this.x = 0;
    if (this.x + this.w > level.worldWidth) this.x = level.worldWidth - this.w;
  }
  getAttackBox() {
    if (!this.attacking) return null;
    const range = 30;
    if (this.facing === 1) return { x: this.x + this.w, y: this.y + 5, w: range, h: this.h - 10 };
    return { x: this.x - range, y: this.y + 5, w: range, h: this.h - 10 };
  }
  takeHit() {
    if (this.invuln > 0) return false;
    this.hp--;
    this.invuln = 60;
    return true;
  }
  draw(camX) {
    const hurtFlash = this.invuln > 0 && Math.floor(this.invuln / 5) % 2 === 0;
    const bounce = this.onGround && this.vx !== 0 ? Math.abs(Math.sin(this.walkBounce)) * 3 : 0;
    drawMinion(this.x - camX, this.y - bounce, this.w, this.h, this.facing, this.attacking, hurtFlash);
  }
}

class Monster {
  constructor(x, groundY, type = 'goblin') {
    this.type = type;
    this.w = type === 'boss' ? 56 : 36;
    this.h = type === 'boss' ? 60 : 40;
    this.x = x;
    this.y = groundY - this.h;
    this.vx = (Math.random() < 0.5 ? -1 : 1) * (type === 'boss' ? 1.4 : 1);
    this.hp = type === 'boss' ? 6 : 1;
    this.maxHp = this.hp;
    this.alive = true;
    this.hurtTimer = 0;
    this.rangeX = 90;
    this.startX = x;
  }
  update() {
    if (!this.alive) return;
    if (this.hurtTimer > 0) this.hurtTimer--;
    this.x += this.vx;
    if (this.x < this.startX - this.rangeX || this.x > this.startX + this.rangeX) {
      this.vx *= -1;
    }
  }
  getBox() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }
  takeDamage() {
    this.hp--;
    this.hurtTimer = 8;
    if (this.hp <= 0) this.alive = false;
    return !this.alive;
  }
  draw(camX) {
    if (!this.alive) return;
    const facing = this.vx >= 0 ? 1 : -1;
    const flash = this.hurtTimer > 0;
    if (this.type === 'boss') drawBoss(this.x - camX, this.y, this.w, this.h, facing, flash);
    else drawGoblin(this.x - camX, this.y, this.w, this.h, facing, flash);
  }
}

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// ---------------- LEVEL ----------------
function buildLevel(levelNum) {
  resizeCanvas();
  const groundY = H - GROUND_Y_OFFSET;
  const worldWidth = 1400 + levelNum * 250;
  const monsterCount = 4 + levelNum;
  const platforms = [];

  // beberapa platform melayang acak
  for (let i = 0; i < 3 + Math.min(levelNum, 4); i++) {
    const px = 300 + i * (worldWidth / (4 + levelNum)) + Math.random() * 80;
    platforms.push({ x: px, y: groundY - 90 - Math.random() * 60, w: 110, h: 20 });
  }

  const monsters = [];
  for (let i = 0; i < monsterCount; i++) {
    const mx = 250 + i * (worldWidth - 500) / monsterCount + Math.random() * 60;
    monsters.push(new Monster(mx, groundY, 'goblin'));
  }
  if (levelNum % 3 === 0) {
    monsters.push(new Monster(worldWidth - 200, groundY, 'boss'));
  }

  return { groundY, worldWidth, platforms, monsters, decorations: makeDecorations(worldWidth, groundY) };
}

function makeDecorations(worldWidth, groundY) {
  const decos = [];
  for (let i = 0; i < worldWidth / 180; i++) {
    decos.push({ x: i * 180 + Math.random() * 60, y: groundY, type: Math.random() < 0.5 ? 'bush' : 'rock' });
  }
  return decos;
}

function drawBackground(camX, groundY) {
  // langit gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#7ec8f2');
  grad.addColorStop(1, '#bce6ff');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // gunung parallax
  ctx.fillStyle = '#9cc99c';
  for (let i = -1; i < 6; i++) {
    const bx = i * 260 - (camX * 0.3) % 260;
    ctx.beginPath();
    ctx.moveTo(bx, groundY);
    ctx.lineTo(bx + 130, groundY - 140);
    ctx.lineTo(bx + 260, groundY);
    ctx.closePath();
    ctx.fill();
  }

  // tanah
  ctx.fillStyle = '#8d6e3a';
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = '#6b8e23';
  ctx.fillRect(0, groundY, W, 14);
}

function drawDecorations(decos, camX, groundY) {
  for (const d of decos) {
    const sx = d.x - camX;
    if (sx < -50 || sx > W + 50) continue;
    if (d.type === 'bush') {
      ctx.fillStyle = '#558b2f';
      ctx.beginPath();
      ctx.arc(sx, groundY - 8, 16, 0, Math.PI * 2);
      ctx.arc(sx + 16, groundY - 4, 12, 0, Math.PI * 2);
      ctx.arc(sx - 16, groundY - 4, 12, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#8d8d8d';
      ctx.beginPath();
      ctx.moveTo(sx - 14, groundY);
      ctx.lineTo(sx, groundY - 20);
      ctx.lineTo(sx + 14, groundY);
      ctx.closePath();
      ctx.fill();
    }
  }
}

function drawPlatforms(platforms, camX) {
  ctx.fillStyle = '#a0784a';
  for (const p of platforms) {
    ctx.fillRect(p.x - camX, p.y, p.w, p.h);
    ctx.fillStyle = '#6b8e23';
    ctx.fillRect(p.x - camX, p.y, p.w, 5);
    ctx.fillStyle = '#a0784a';
  }
}

// ---------------- GAME STATE ----------------
export const GameEngine = {
  state: 'idle', // idle | playing | gameover
  level: 1,
  score: 0,
  kills: 0,
  player: null,
  levelData: null,
  camX: 0,
  rafId: null,
  onGameOver: null,
  onScoreChange: null,

  start(startLevel = 1) {
    this.level = startLevel;
    this.score = 0;
    this.kills = 0;
    this.state = 'playing';
    this.player = new Player();
    this.levelData = buildLevel(this.level);
    this.camX = 0;
    this.loop();
  },

  nextLevel() {
    this.level++;
    this.player.x = 40;
    this.player.y = 0;
    this.player.hp = this.player.maxHp;
    this.levelData = buildLevel(this.level);
    this.camX = 0;
  },

  loop() {
    if (this.state !== 'playing') return;
    this.update();
    this.render();
    this.rafId = requestAnimationFrame(() => this.loop());
  },

  update() {
    const p = this.player;
    const lvl = this.levelData;
    p.update(lvl);

    // camera follow
    const targetCam = Math.max(0, Math.min(p.x - W / 3, lvl.worldWidth - W));
    this.camX += (targetCam - this.camX) * 0.15;

    // monster update + collisions
    const atkBox = p.getAttackBox();
    let allDead = true;
    for (const m of lvl.monsters) {
      if (!m.alive) continue;
      allDead = false;
      m.update();

      if (atkBox && rectsOverlap(atkBox, m.getBox())) {
        const died = m.takeDamage();
        if (died) {
          this.kills++;
          this.score += m.type === 'boss' ? 50 : 10;
          this.onScoreChange && this.onScoreChange(this.score);
        }
      } else if (rectsOverlap(p, m.getBox())) {
        const hit = p.takeHit();
        if (hit && p.hp <= 0) {
          this.gameOver();
          return;
        }
      }
    }

    // level selesai -> lanjut level baru
    if (allDead) {
      this.score += 20;
      this.onScoreChange && this.onScoreChange(this.score);
      this.nextLevel();
    }

    // jatuh ke jurang (jika ada area kosong) -> tidak ada jurang di desain ini, aman
  },

  render() {
    const lvl = this.levelData;
    drawBackground(this.camX, lvl.groundY);
    drawDecorations(lvl.decorations, this.camX, lvl.groundY);
    drawPlatforms(lvl.platforms, this.camX);
    for (const m of lvl.monsters) m.draw(this.camX);
    this.player.draw(this.camX);
  },

  gameOver() {
    this.state = 'gameover';
    cancelAnimationFrame(this.rafId);
    this.onGameOver && this.onGameOver(this.score, this.level, this.kills);
  },

  stop() {
    this.state = 'idle';
    cancelAnimationFrame(this.rafId);
  }
};

resizeCanvas();
