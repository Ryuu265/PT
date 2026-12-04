# Ruang Tim — Perpustakaan 3D Interaktif

Web app 3D interaktif bergaya perpustakaan kayu Jepang dua lantai dalam tampilan *dollhouse* 360°, dibangun dengan **Vite + React + Three.js** (`@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`).

## Menjalankan Aplikasi

```bash
npm install
npm run dev
```

Buka URL lokal yang muncul di terminal (`http://localhost:5173/`).

---

## Cara Mengganti Isi Buku Perusahaan

Edit file [`src/company.json`](src/company.json) tanpa menyentuh kode:

```json
[
  {
    "title": "Tentang Kami",
    "text": "Kami tim kecil yang membangun produk digital dengan rapi dan hangat."
  }
]
```

- Setiap entri menjadi satu bubble di luar ruangan sekaligus satu *spread* (halaman kiri & kanan) di dalam buku 3D.

---

## Cara Mengganti Foto Tim & Link Portofolio

Edit file [`src/team.json`](src/team.json):

```json
[
  {
    "name": "Rina",
    "role": "Product",
    "photo": "/photos/rina.jpg",
    "url": "https://portofolio-rina.com"
  }
]
```

- **`name`** & **`role`**: Nama dan peran anggota tim.
- **`photo`**: Path gambar (mis. taruh file di `public/photos/rina.jpg` lalu isi `"/photos/rina.jpg"`). Jika dikosongkan (`""`) atau gagal dimuat, kartu di papan tulis otomatis menampilkan kartu inisial berwarna.
- **`url`**: Link portofolio yang dibuka di tab baru saat kartu foto di papan tulis atau chip nama di bawah diklik.

---

## Cara Mengganti Judul Ruangan & Warna

Edit file [`src/config.json`](src/config.json):

- **`roomTitle`**: Mengubah judul utama halaman, nama pada halaman kiri buku, dan label bubble tim.
- **`theme`**: Mengubah seluruh warna latar gradasi (`bgCenter`, `bgEdge`), dinding (`wallBack`, `wallRightFront`, `wallLeft`), lantai (`floor`, `floorLine`), kayu rak (`woodFrame`), pintu (`doorRed`, `doorPanel`, `doorGold`), kursi (`chairWoodDark`, `chairWoodLight`), cahaya lampion & tanaman, serta palet warna bubble.
