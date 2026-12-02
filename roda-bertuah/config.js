// Tetapan Roda Bertuah — Firebase (projek roda-bertuah-izzul).
// Konfigurasi web Firebase ini selamat diletak di laman awam: keselamatan data dikawal oleh
// Firestore Security Rules (firestore.rules). Orang awam hanya boleh BACA nama pendek di roda.
// Hanya akaun admin (termasuk akaun khas kata laluan upload) boleh tambah / padam nama.
window.RODA_CONFIG = {
  FIREBASE: {
    apiKey: "AIzaSyCgOxbru8hLrB1hYkjDEZU1ajMkWBn1LwI",
    authDomain: "roda-bertuah-izzul.firebaseapp.com",
    projectId: "roda-bertuah-izzul",
    storageBucket: "roda-bertuah-izzul.firebasestorage.app",
    messagingSenderId: "869417936370",
    appId: "1:869417936370:web:6a860f2143bbd9a0fc776b",
  },
  // Akaun Firebase Authentication khas untuk kata laluan upload Excel di halaman roda.
  EMEL_UPLOAD: "upload@roda-bertuah-izzul.firebaseapp.com",

  // Tukar ikut acara anda.
  NAMA_ACARA: "Roda Bertuah",
};

firebase.initializeApp(window.RODA_CONFIG.FIREBASE);
window.db = firebase.firestore();
window.auth = firebase.auth();

window.escapeHTML = function (s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
};

// Susun kelas secara semula jadi: "1 AMANAH" < "2 AMANAH" < "10 AMANAH".
window.bandingKelas = function (a, b) {
  return a.localeCompare(b, "ms", { numeric: true, sensitivity: "base" });
};

// Nama untuk roda (awam): nama pendek tanpa BIN/BINTI + kelas + jantina.
window.muatSemuaNama = async function () {
  const snap = await db.collection("roda").get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

// ================= Data admin =================
window.RodaData = (function () {
  const bersih = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
  const bersihKelas = (s) => bersih(s).toUpperCase();
  const bersihJantina = (s) => {
    const t = bersih(s).toUpperCase().charAt(0);
    return t === "L" || t === "P" ? t : "-";
  };
  const kunci = (m) => `${m.kelas}|${m.nama.toUpperCase()}`;

  // Tulis banyak operasi dalam kumpulan (had Firestore 500 operasi setiap batch).
  async function tulisBerkumpulan(store, ops) {
    for (let i = 0; i < ops.length; i += 400) {
      const batch = store.batch();
      ops.slice(i, i + 400).forEach((op) => op(batch));
      await batch.commit();
    }
  }

  async function senaraiMurid(store = db) {
    const snap = await store.collection("murid").get();
    return snap.docs.map((d) => {
      const m = d.data();
      return { id: d.id, nama: m.nama, jantina: m.jantina, kelas: m.kelas, nama_pendek: RodaExcel.namaPendek(m.nama) };
    });
  }

  // Selaraskan koleksi awam "roda" dengan "murid": nama pendek, dan nama bapa ditambah
  // dalam kurungan jika dua murid dalam kelas yang sama ada nama pendek yang sama.
  async function selaraskanRoda(store, murid) {
    const paparan = RodaExcel.namaRoda(murid);
    const mahu = new Map(murid.map((m, i) => [m.id, { nama: paparan[i], kelas: m.kelas, jantina: m.jantina }]));
    const snap = await store.collection("roda").get();
    const ada = new Map(snap.docs.map((d) => [d.id, d.data()]));
    const ops = [];
    mahu.forEach((v, id) => {
      const lama = ada.get(id);
      if (!lama || lama.nama !== v.nama || lama.kelas !== v.kelas || lama.jantina !== v.jantina)
        ops.push((b) => b.set(store.collection("roda").doc(id), v));
    });
    ada.forEach((_, id) => { if (!mahu.has(id)) ops.push((b) => b.delete(store.collection("roda").doc(id))); });
    await tulisBerkumpulan(store, ops);
  }

  // Tambah nama (nama sama dalam kelas sama diabaikan). ganti: padam semua nama lama dahulu.
  async function simpanNama(senarai, { ganti = false, store = db } = {}) {
    let murid = await senaraiMurid(store);
    if (ganti) {
      await tulisBerkumpulan(store, murid.map((m) => (b) => b.delete(store.collection("murid").doc(m.id))));
      murid = [];
    }
    const sedia = new Set(murid.map(kunci));
    const baru = [];
    for (const r of senarai) {
      const m = { nama: bersih(r.nama), kelas: bersihKelas(r.kelas), jantina: bersihJantina(r.jantina) };
      if (!m.nama || !m.kelas || sedia.has(kunci(m))) continue;
      sedia.add(kunci(m));
      m.id = store.collection("murid").doc().id;
      baru.push(m);
    }
    const masa = firebase.firestore.FieldValue.serverTimestamp();
    await tulisBerkumpulan(store, baru.map((m) => (b) =>
      b.set(store.collection("murid").doc(m.id), { nama: m.nama, kelas: m.kelas, jantina: m.jantina, dicipta: masa })));
    await selaraskanRoda(store, murid.concat(baru));
    return { ditambah: baru.length, diabaikan: senarai.length - baru.length };
  }

  async function padam(ids, store = db) {
    await tulisBerkumpulan(store, ids.map((id) => (b) => b.delete(store.collection("murid").doc(id))));
    await selaraskanRoda(store, await senaraiMurid(store));
  }

  async function padamSemua(store = db) {
    const murid = await senaraiMurid(store);
    await padam(murid.map((m) => m.id), store);
  }

  // Kata laluan upload: log masuk akaun khas dalam app Firebase berasingan (tidak disimpan
  // dalam pelayar, dan tidak mengganggu log masuk admin).
  let appUpload = null;
  async function storeUpload(kataLaluan) {
    if (!appUpload) {
      appUpload = firebase.initializeApp(window.RODA_CONFIG.FIREBASE, "upload");
      await appUpload.auth().setPersistence(firebase.auth.Auth.Persistence.NONE);
    }
    await appUpload.auth().signInWithEmailAndPassword(window.RODA_CONFIG.EMEL_UPLOAD, kataLaluan);
    return appUpload.firestore();
  }
  async function tamatUpload() { if (appUpload) await appUpload.auth().signOut(); }

  async function isAdmin(user) {
    if (!user || !user.email) return false;
    try {
      const d = await db.collection("admin").doc(user.email.toLowerCase()).get();
      return d.exists;
    } catch (_) { return false; }
  }

  return { senaraiMurid, simpanNama, padam, padamSemua, storeUpload, tamatUpload, isAdmin, selaraskanRoda };
})();
