import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, getDocs, query, orderBy, limit,
  addDoc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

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

// Fills an element with entries, newest first. Text is set with textContent, never as HTML.
function parseTags(value) {
  return [...new Set(value.split(',').map(t => t.trim().replace(/^#/, '').toLocaleLowerCase('tr')).filter(Boolean))];
}

export async function showShots(box, max, admin, tag, refresh) {
  try {
    const parts = [collection(db, 'gallery'), orderBy('createdAt', 'desc')];
    if (max) parts.push(limit(max));
    const snap = await getDocs(query(...parts));
    const all = snap.docs.map(d => ({ ref: d.ref, ...d.data() }));
    const list = tag ? all.filter(e => e.tags?.includes(tag)) : all;
    box.textContent = list.length ? '' : 'Henüz bir şey eklenmedi.';
    list.forEach(e => {
      const item = make('div', 'entry');
      if (e.imageURL) {
        const link = make('a');
        const img = make('img');
        link.href = e.imageURL;
        // Small, auto-format copy from Cloudinary for the grid
        img.src = e.imageURL.replace('/image/upload/', '/image/upload/f_auto,q_auto,c_limit,w_500/');
        link.onclick = ev => { ev.preventDefault(); inspect(link.href.replace('/image/upload/', '/image/upload/f_auto,q_auto/')); };
        img.alt = 'galeri görseli';
        img.loading = 'lazy';
        link.append(img);
        item.append(link);
      }
      if (e.text) {
        const p = make('p', '', e.text);
        // Short preview in the grid; click or press Enter to read it all
        p.style.cssText = 'display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:6;overflow:hidden;cursor:pointer';
        p.tabIndex = 0;
        p.setAttribute('role', 'button');
        p.onclick = () => read(e.text);
        p.onkeydown = ev => { if (ev.key === 'Enter') read(e.text); };
        item.append(p);
      }
      (e.tags || []).forEach(t => item.append(make('span', 'tag', '#' + t)));
      if (admin) {
        const edit = make('button', '', 'Etiketleri düzenle');
        edit.onclick = async () => {
          const answer = prompt('Etiketler (virgülle ayır):', (e.tags || []).join(', '));
          if (answer === null) return;  // cancelled
          try {
            await updateDoc(e.ref, { tags: parseTags(answer) });
            refresh ? refresh() : showShots(box, max, admin, tag);
          } catch (err) { alert('Kaydedilemedi: ' + err.message); }
        };
        item.append(edit);
        const del = make('button', '', 'Sil');
        del.onclick = async () => {
          if (!confirm('Silmek istediğine emin misin?')) return;
          try { await deleteDoc(e.ref); showShots(box, max, admin, tag); }
          catch (err) { alert('Silinemedi: ' + err.message); }
        };
        item.append(del);
      }
      box.append(item);
    });
    return all;
  } catch (e) {
    console.warn(e);
    box.textContent = 'Yüklenemedi.';
  }
}

// Full-size viewer. Click anywhere or press Esc to close.
function inspect(src) {
  const box = make('dialog');
  box.style.cssText = 'margin:auto;padding:0;border:0;background:none;max-width:95vw;max-height:95vh;overflow:hidden;cursor:zoom-out';
  const img = make('img');
  img.src = src;
  img.alt = 'galeri görseli';
  img.style.cssText = 'display:block;max-width:95vw;max-height:95vh';
  box.append(img);
  box.onclick = () => box.close();
  box.onclose = () => box.remove();
  document.body.append(box);
  box.showModal();
}

// Scrollable reader. Close with the button, Esc, or a click outside.
function read(words) {
  const box = make('dialog');
  box.style.cssText = 'margin:auto;padding:0;width:min(92vw,700px);max-height:85vh;color:#d8d8e0;background:#27282c;border:1px solid #55565e;border-radius:8px';
  const inner = make('div');
  inner.style.cssText = 'padding:18px';
  const close = make('button', '', 'Kapat ✕');
  close.style.cssText = 'display:block;margin-left:auto;position:sticky;top:8px';
  close.onclick = () => box.close();
  const p = make('p', '', words);
  p.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere';
  inner.append(close, p);
  box.append(inner);
  box.onclick = ev => { if (ev.target === box) box.close(); };
  box.onclose = () => box.remove();
  document.body.append(box);
  box.showModal();
}

function make(name, cls, text) {
  const el = document.createElement(name);
  if (cls) el.className = cls;
  if (text) el.textContent = text;
  return el;
}

// Gallery page: tag filter for everyone, add and delete for the owner account only
export function initGallery({ all, filter, admin, file, text, tags, add, msg }) {
  let isAdmin = false, active = '';

  async function refresh() {
    const entries = await showShots(all, 0, isAdmin, active, refresh);
    if (!entries) return;
    const names = [...new Set(entries.flatMap(e => e.tags || []))].sort();
    if (active && !names.includes(active)) { active = ''; return refresh(); }
    filter.textContent = '';
    (names.length ? ['', ...names] : []).forEach(name => {
      const b = make('button', '', name ? '#' + name : 'Tümü');
      b.setAttribute('aria-pressed', name === active);
      b.onclick = () => { active = name; refresh(); };
      filter.append(b);
    });
  }

  onAuthStateChanged(getAuth(app), user => {
    isAdmin = user?.uid === ADMIN_UID;
    admin.hidden = !isAdmin;
    refresh();
  });

  add.onclick = async () => {
    const picked = file.files[0];
    const words = text.value.trim();
    if (!picked && !words) { msg.textContent = 'Bir resim seç veya yazı yaz.'; return; }
    if (picked && (!picked.type.startsWith('image/') || picked.size > 8 * 1024 * 1024)) {
      msg.textContent = 'En fazla 8MB bir resim seç.';
      return;
    }
    if (picked && words.length > 2000) {
      msg.textContent = 'Resimli yazı en fazla 2000 karakter olabilir.';
      return;
    }
    add.disabled = true;
    msg.textContent = 'Yükleniyor...';
    try {
      const entry = {
        text: words,
        tags: parseTags(tags.value),
        createdAt: serverTimestamp()
      };
      if (picked) {
        const form = new FormData();
        form.append('file', picked);
        form.append('upload_preset', 'pictures');
        const res = await fetch('https://api.cloudinary.com/v1_1/sa2ybt90/image/upload', { method: 'POST', body: form });
        if (!res.ok) throw new Error('upload ' + res.status);
        entry.imageURL = (await res.json()).secure_url;
      }
      await addDoc(collection(db, 'gallery'), entry);
      file.value = text.value = tags.value = '';
      msg.textContent = 'Eklendi.';
      refresh();
    } catch (e) {
      console.warn(e);
      msg.textContent = 'Eklenemedi.';
    } finally {
      add.disabled = false;
    }
  };
}
