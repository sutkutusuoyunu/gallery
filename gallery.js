import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, getDocs, query, orderBy, limit,
  addDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
    apiKey: "AIzaSyBafL4x-ANrbA8x9iPjIXvT57d6H0oJnuo",
    authDomain: "sutkutusuoyunu.firebaseapp.com",
    projectId: "sutkutusuoyunu",
    storageBucket: "sutkutusuoyunu.firebasestorage.app",
    messagingSenderId: "432642434528",
    appId: "1:432642434528:web:01701181fb552769cef785"
  };
const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const db = getFirestore(app);
// Hides the controls from others. firestore.rules does the real protection.
const ADMIN_UID = 'kmNZpQn2U9UF4Sn1TlZpT4UvipV2';

// Fills an element with screenshots, newest first
export async function showShots(box, max, admin) {
  try {
    const parts = [collection(db, 'gallery'), orderBy('createdAt', 'desc')];
    if (max) parts.push(limit(max));
    const snap = await getDocs(query(...parts));
    box.textContent = snap.empty ? 'Henüz görsel eklenmedi.' : '';
    snap.forEach(d => {
      const link = document.createElement('a');
      const img = document.createElement('img');
      link.href = img.src = d.data().imageURL;
      link.target = '_blank';
      link.rel = 'noopener';
      img.alt = 'galeri görseli';
      img.loading = 'lazy';
      link.append(img);
      if (!admin) { box.append(link); return; }
      const item = document.createElement('div');
      const del = document.createElement('button');
      del.textContent = 'Sil';
      del.onclick = async () => {
        if (!confirm('Bu görseli silmek istediğine emin misin?')) return;
        try { await deleteDoc(d.ref); showShots(box, max, true); }
        catch (e) { alert('Silinemedi: ' + e.message); }
      };
      item.append(link, del);
      box.append(item);
    });
  } catch (e) {
    console.warn(e);
    box.textContent = 'Yüklenemedi.';
  }
}

// Gallery page: upload and delete controls for the owner account only
export function initGallery(box, row, input, msg) {
  onAuthStateChanged(getAuth(app), user => {
    const admin = user?.uid === ADMIN_UID;
    row.hidden = !admin;
    showShots(box, 0, admin);
  });

  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) {
      msg.textContent = 'En fazla 8MB bir resim seç.';
      input.value = '';
      return;
    }
    input.disabled = true;
    msg.textContent = 'Yükleniyor...';
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('upload_preset', 'pictures');
      const res = await fetch('https://api.cloudinary.com/v1_1/sa2ybt90/image/upload', { method: 'POST', body: form });
      if (!res.ok) throw new Error('upload ' + res.status);
      const imageURL = (await res.json()).secure_url;
      await addDoc(collection(db, 'gallery'), { imageURL, createdAt: serverTimestamp() });
      msg.textContent = 'Eklendi.';
      showShots(box, 0, true);
    } catch (e) {
      console.warn(e);
      msg.textContent = 'Yüklenemedi.';
    } finally {
      input.disabled = false;
      input.value = '';
    }
  };
}
