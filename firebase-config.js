// =======================================================
// FIREBASE CONFIG
// Ganti seluruh objek di bawah dengan config dari project
// Firebase Anda sendiri (Firebase Console > Project Settings)
// =======================================================
const firebaseConfig = {
  apiKey: "GANTI_DENGAN_API_KEY_ANDA",
  authDomain: "GANTI.firebaseapp.com",
  databaseURL: "https://GANTI-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "GANTI",
  storageBucket: "GANTI.appspot.com",
  messagingSenderId: "GANTI",
  appId: "GANTI"
};

firebase.initializeApp(firebaseConfig);
window.db = firebase.database();
