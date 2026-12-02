# Roda Bertuah (nama murid)

Sistem roda bertuah **nama sahaja**, berasingan sepenuhnya daripada Cabutan Bertuah.
Data disimpan dalam **Firebase**, projek **Roda Bertuah** (`roda-bertuah-izzul`): Cloud Firestore
(region Singapura `asia-southeast1`) dan Firebase Authentication. Supabase tidak lagi digunakan.

| Fail | Untuk siapa | Fungsi |
|---|---|---|
| `roda-bertuah/index.html` | Sesiapa (tanpa log masuk) | **Satu roda**: semua nama (lelaki & perempuan, semua kelas) bercampur dalam **susunan rawak**. Boleh pilih **Semua Kelas** atau satu kelas sahaja. |
| `roda-bertuah/admin.html` | Admin sahaja | Import fail Excel (banyak fail sekali gus), semak sebelum simpan, senarai nama, padam, tambah satu nama, muat turun templat & eksport Excel. |
| `roda-bertuah/excel.js` | — | Pembaca Excel (.xlsx/.xls/.csv) yang dikongsi oleh roda dan admin. |
| `roda-bertuah/config.js` | — | Konfigurasi web Firebase + fungsi data (baca roda, simpan / padam nama). |
| `firestore.rules` | — | Security Rules Firestore (siapa boleh baca / tulis). |
| `firebase.json`, `.firebaserc` | — | Konfigurasi projek Firebase (`firebase deploy`). |
| `supabase/roda-bertuah-schema.sql` | Arkib | Skema lama Supabase (tidak digunakan lagi). |

Link (GitHub Pages):
- Roda: `https://geniusdigitaldeveloper.github.io/cabutan-bertuah/roda-bertuah/`
- Admin: `https://geniusdigitaldeveloper.github.io/cabutan-bertuah/roda-bertuah/admin.html`

Link (Firebase Hosting, kandungan sama):
- Roda: `https://roda-bertuah-izzul.web.app/roda-bertuah/`
- Admin: `https://roda-bertuah-izzul.web.app/roda-bertuah/admin.html`

## Struktur data Firebase

| Koleksi Firestore | Isi | Siapa boleh baca | Siapa boleh tulis |
|---|---|---|---|
| `roda/{id}` | `nama` (nama pendek untuk roda), `kelas`, `jantina` | Semua orang | Admin |
| `murid/{id}` | `nama` (nama penuh), `kelas`, `jantina`, `dicipta` | Admin | Admin |
| `admin/{emel}` | Senarai emel admin (huruf kecil) | Admin | Firebase Console sahaja |

"Admin" ialah akaun Firebase Authentication yang emelnya ada dalam koleksi `admin`. Kata laluan
upload Excel ialah akaun khas `upload@roda-bertuah-izzul.firebaseapp.com` yang juga dalam senarai admin.

Deploy rules / hosting selepas ubah kod: `firebase deploy` (dari folder repo ini).

## Upload Excel terus dari roda (paling mudah)

1. Buka roda, tekan butang **Upload Excel** (kanan atas).
2. Pilih satu atau banyak fail `.xlsx` / `.xls` / `.csv`.
3. Sistem terus baca fail dan tunjuk ringkasan: bilangan lelaki & perempuan setiap kelas, dan
   contoh nama di roda (contoh `AHMAD FAIZ BIN ROSLAN → AHMAD FAIZ`).
4. Masukkan **kata laluan upload** dan tekan **Simpan & Papar di Roda**. Nama disimpan dalam
   Firebase dan terus dipapar di roda.
   - Kata laluan upload sama seperti sebelum pindah ke Firebase. Ia menghalang orang lain yang ada
     link daripada mengubah nama.
   - **Ganti semua nama lama** (ditanda secara lalai): nama lama dipadam dan diganti dengan fail baru.
     Nyahtanda untuk menambah kepada nama sedia ada.
   - **Papar sahaja di peranti ini**: terus papar di roda tanpa simpan (tanpa kata laluan).
     Hilang bila halaman dimuat semula.
5. Lupa kata laluan upload? Firebase Console → **Authentication** → **Users** → akaun
   `upload@roda-bertuah-izzul.firebaseapp.com` → **Reset password** (atau padam dan cipta semula akaun
   itu dengan kata laluan baru).

## Susunan Excel yang disyorkan

Baris pertama = tajuk lajur. Satu baris = satu murid.

| BIL | NAMA | JANTINA | KELAS |
|---|---|---|---|
| 1 | AHMAD FAIZ BIN ROSLAN | L | 5 AMANAH |
| 2 | NUR AISYAH BINTI KAMAL | P | 5 AMANAH |

- **JANTINA**: `L` / `P` (atau LELAKI / PEREMPUAN).
- Format lain yang juga diterima:
  - Tiada lajur JANTINA → diteka dari nama (BIN / A/L = lelaki, BINTI / BT / A/P = perempuan).
    Nama yang tidak dapat diteka (contoh nama Cina) akan diminta pilih L/P sebelum simpan.
  - Tiada lajur KELAS → nama **sheet** digunakan sebagai kelas (satu sheet = satu kelas).
    Jika sheet bernama "Sheet1", nama **fail** digunakan (contoh `5 AMANAH.xlsx`).
  - Dua lajur bertajuk **LELAKI** dan **PEREMPUAN** berisi nama.
- **Roda hanya papar nama pendek.** "BIN / BINTI / BT / A/L / A/P" dan nama bapa dibuang secara
  automatik, contoh `AHMAD FAIZ BIN ROSLAN` → **AHMAD FAIZ**. Jika dua murid dalam kelas & jantina
  yang sama ada nama pendek sama, nama bapa ditambah: **AHMAD (ALI)** dan **AHMAD (ABU)**.
  Nama penuh tetap disimpan (untuk teka jantina dan rujukan admin) tetapi tidak dihantar ke roda awam.
- **Hanya nama murid diambil.** Sistem analisis setiap sheet dan setiap sel: mata pelajaran
  (BAHASA MELAYU, MATEMATIK, BM, BI, PJK…), sheet analisis MP, markah, jumlah, purata, tajuk,
  "Disediakan oleh" dan nama guru (PN., EN., CIKGU, USTAZ…) diabaikan. Sheet tanpa nama murid
  ditunjuk sebagai "Diabaikan". Fail keputusan peperiksaan (satu baris setiap subjek) pun boleh:
  nama yang berulang hanya dimasukkan sekali.
- Nama kelas ditukar ke huruf besar supaya "5 Amanah" dan "5 AMANAH" dikira kelas yang sama.
- Nama yang sama dalam kelas yang sama tidak dimasukkan dua kali.

## Akaun admin

Akaun admin (`izzulmedia01@gmail.com` dan `cabutanbertuah@gmail.com`) telah dipindah ke Firebase
Authentication dengan **emel dan kata laluan yang sama** seperti di Supabase.

### Tambah akaun admin baru

1. Firebase Console → projek **Roda Bertuah** → **Authentication** → **Users** → **Add user**
   (emel + kata laluan).
2. **Firestore Database** → koleksi `admin` → **Add document**: Document ID = emel itu (huruf kecil),
   tambah medan `email` dengan nilai yang sama.

## Cara guna semasa acara

- Buka roda, tekan **MULA**, kemudian **BERHENTI**.
- Tab **Kelas**: pilih kelas tertentu untuk cabutan dari kelas itu sahaja.
- **Satu roda sahaja.** Lelaki dan perempuan dari semua kelas bercampur dalam **susunan rawak**
  (tidak ikut kelas atau jantina). Jantina dalam Excel tidak lagi diperlukan.
- Pemenang dipilih rawak (kriptografi). Selepas menang, tekan **✓ Kekalkan dalam roda** atau
  **🗑️ Buang dari roda** — nama tidak dipadam secara automatik. Status boleh ditukar kemudian di tab
  **Menang** (tekan "Dibuang" / "Dalam roda").
- Senarai pemenang disimpan dalam pelayar peranti yang membuat cabutan. **Set semula** mengosongkan
  pemenang roda yang sedang dibuka sahaja.
- Nama yang diimport semasa roda dibuka akan masuk secara automatik (setiap 30 saat).
- Papan kekunci: `Space` = mula/berhenti. ⛶ = skrin penuh.

## Firebase plan percuma (Spark)

Firebase tidak menghentikan projek yang lama tidak digunakan, jadi ping keep-alive tidak diperlukan
lagi. Had percuma Firestore (50,000 bacaan & 20,000 tulisan sehari) jauh melebihi keperluan roda ini.
