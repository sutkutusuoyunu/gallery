import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBafL4x-ANrbA8x9iPjIXvT57d6H0oJnuo",
    authDomain: "sutkutusuoyunu.firebaseapp.com",
    projectId: "sutkutusuoyunu",
    storageBucket: "sutkutusuoyunu.firebasestorage.app",
    messagingSenderId: "432642434528",
    appId: "1:432642434528:web:01701181fb552769cef785"
  };
const db = getFirestore(getApps().length ? getApp() : initializeApp(firebaseConfig));

// Fills an element with screenshots, newest first
export async function showShots(box, max) {
  try {
    const parts = [collection(db, 'game_screenshots', 'sko1', 'shots'), orderBy('createdAt', 'desc')];
    if (max) parts.push(limit(max));
    const snap = await getDocs(query(...parts));
    box.textContent = snap.empty ? 'Henüz ekran görüntüsü eklenmedi.' : '';
    snap.forEach(d => {
      const link = document.createElement('a');
      const img = document.createElement('img');
      link.href = img.src = d.data().imageURL;
      link.target = '_blank';
      link.rel = 'noopener';
      img.alt = 'ekran görüntüsü';
      img.loading = 'lazy';
      link.append(img);
      box.append(link);
    });
  } catch (e) {
    console.warn(e);
    box.textContent = 'Yüklenemedi.';
  }
}
