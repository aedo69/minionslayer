// Inisialisasi Telegram Web App
const tg = window.Telegram.WebApp;

// Ekspansi web app secara penuh di layar pengguna
tg.expand(); 

// Dapatkan data user dari Telegram
const user = tg.initDataUnsafe.user;
const greeting = document.getElementById('greeting');

if (user) {
    greeting.innerText = `Halo, ${user.first_name}!`;
} else {
    greeting.innerText = 'Bermain sebagai Tamu';
}

// Logika UI Papan
const cells = document.querySelectorAll('.cell');
cells.forEach(cell => {
    cell.addEventListener('click', (e) => {
        // Logika ketika kotak diklik
        const index = e.target.getAttribute('data-index');
        e.target.innerText = "X"; // Contoh statis, nanti disinkronisasi ke Firebase
        
        // Kirim getaran (haptic feedback) ke HP pemain
        tg.HapticFeedback.impactOccurred('light');
    });
});

// Setup tombol utama Telegram
tg.MainButton.text = "TUTUP GAME";
tg.MainButton.show();
tg.MainButton.onClick(() => {
    tg.close();
});

/* * CATATAN UNTUK PVP:
 * Di sini kamu akan memasukkan inisialisasi Firebase/Supabase.
 * Saat cell diklik -> Tulis ke database -> Layar lawan akan update secara otomatis (onValue/Realtime).
 */