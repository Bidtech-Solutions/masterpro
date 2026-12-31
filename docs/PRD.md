# PRD — MasterPro v1.1

|                           |                                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Produk**          | MasterPro Real Estate — Website Katalog Properti + Dashboard + Program Agen & Komisi                     |
| **Domain**          | `masterpro.co.id` (publik), `agen.masterpro.co.id` (landing program agen + dashboard) |
| **Klien**           | MasterPro Real Estate                                                                                     |
| **Pelaksana**       | Tim Bidtech                                                                                               |
| **Versi dokumen**   | 1.1 (draft untuk review) — memasukkan program agen, jaringan leader & komisi (Lampiran A)    |
| **Tanggal**         | 28 Oktober 2026 (v1.0) · 1 Desember 2026 (v1.1)                                                           |
| **Dokumen terkait** | [`API.md`](./API.md) · [`DESIGN.md`](./DESIGN.md) · [`../AGENTS.md`](../AGENTS.md) |

> **Perubahan v1.1 (1 Des 2026).** Versi ini menyelesaikan konflik antara PRD v1.0 dan dokumen pendamping program agen (kini Lampiran A) dengan keputusan **PRD Agen menang**: (1) repo dipecah menjadi `masterpro-web`, `masterpro-dashboard`, `masterpro-backend` (§12); (2) dashboard pindah ke `agen.masterpro.co.id` (§10, §15); (3) skema komisi bertingkat §7.8 v1.0 diganti komisi per sisi (3% flat; agen 80%) beserta jaringan leader–member, sharing profit, status agen keluar, invoice, dan laporan komisi; (4) halaman Daftar Agen di website digantikan landing page program agen di subdomain (§5.5); (5) kontak pemilik properti tidak pernah ada di API publik (§8). Rincian rumus dan alur program agen ada di Lampiran A, yang kini menjadi bagian dokumen ini (**rincian baku**) untuk §6.7 dan §7.8–7.10. Butir yang saya (penyusun v1.1) putuskan sendiri untuk menutup celah antara dua dokumen diberi tanda **[KONFIRMASI TIM]** dan terkumpul di §19.3.
>
> **Status dokumen.** Bagian bertanda **[KETETAPAN]** bersifat baku. Mengubahnya wajib melalui Pull Request yang **pertama-tama mengubah dokumen ini** (docs-first), di-review minimal 1 orang, dan disetujui PM. Bagian bertanda **[KONFIRMASI KLIEN]** adalah asumsi yang menunggu jawaban MasterPro.

---

## Daftar Isi

1. [Ringkasan Produk](#1-ringkasan-produk)
2. [Tujuan &amp; Metrik Keberhasilan](#2-tujuan--metrik-keberhasilan)
3. [Pengguna &amp; Hak Akses](#3-pengguna--hak-akses)
4. [Ruang Lingkup](#4-ruang-lingkup)
5. [Kebutuhan Fungsional — Website Katalog](#5-kebutuhan-fungsional--website-katalog)
6. [Kebutuhan Fungsional — Dashboard](#6-kebutuhan-fungsional--dashboard)
7. [Aturan Bisnis](#7-aturan-bisnis-ketetapan)
8. [Kebutuhan Non-Fungsional](#8-kebutuhan-non-fungsional)
9. [SEO, i18n &amp; Rendering](#9-seo-i18n--rendering-ketetapan)
10. [Arsitektur Sistem](#10-arsitektur-sistem-ketetapan)
11. [Tech Stack &amp; Versi](#11-tech-stack--versi-ketetapan)
12. [Struktur Proyek](#12-struktur-proyek-ketetapan)
13. [Desain Database](#13-desain-database-ketetapan)
14. [Environment Variables](#14-environment-variables-ketetapan)
15. [Containerization &amp; Traefik](#15-containerization--traefik-ketetapan)
16. [CI/CD GitHub Actions](#16-cicd-github-actions-ketetapan)
17. [Operasional](#17-operasional)
18. [Konvensi Kolaborasi](#18-konvensi-kolaborasi-ketetapan)
19. [Risiko &amp; Pertanyaan Terbuka](#19-risiko--pertanyaan-terbuka)
20. [Tahapan Pengerjaan](#20-tahapan-pengerjaan)
21. [Lampiran A — Program Agen, Jaringan Leader & Komisi](#lampiran-a-program-agen-jaringan-leader--komisi-rincian)

---

## 1. Ringkasan Produk

MasterPro adalah perusahaan yang menaungi banyak agen properti untuk **penjualan** properti *primary* (baru) dan *secondary* (bekas) — rumah, unit apartemen, ruko, gedung kos-kosan, lahan/tanah — serta **penyewaan** rumah, ruko, dan unit apartemen.

Sistem terdiri dari **tiga aplikasi** dalam satu monorepo (website, dashboard, backend); pengguna menjumpai dua produk:

| Produk                        | URL                                                    | Pengguna    | Fungsi utama                                                                                |
| ----------------------------- | ------------------------------------------------------ | ----------- | ------------------------------------------------------------------------------------------- |
| **Website Katalog**     | `masterpro.co.id/...` | Publik      | Mencari, melihat, dan menghubungi agen untuk properti dijual/disewa; informasi program agen |
| **Dashboard MasterPro** | `agen.masterpro.co.id` (landing program agen di `/`, dashboard di `/home`) | Calon agen, Agen, Admin | Landing program agen + simulator komisi; mengelola akun, agen & jaringan leader, listing, penjualan, komisi, pembayaran, invoice; ekspor laporan |

Referensi produk: brighton.co.id, rumah123.com, pinhome.id, 99.co/id.

## 2. Tujuan & Metrik Keberhasilan

| Tujuan                                   | Metrik                                          | Target 3 bulan setelah rilis                  |
| ---------------------------------------- | ----------------------------------------------- | --------------------------------------------- |
| Katalog mudah ditemukan di mesin pencari | Halaman detail terindeks Google                 | ≥ 80% listing aktif                          |
| Website cepat                            | Core Web Vitals (p75, mobile)                   | LCP ≤ 2,5 dtk · INP ≤ 200 ms · CLS ≤ 0,1 |
| Menghasilkan prospek                     | Klik tombol WhatsApp per listing aktif          | Dipantau via `whatsapp_click_count`         |
| Agen mandiri mengelola listing           | Listing dibuat oleh agen (bukan admin)          | ≥ 70%                                        |
| Pelaporan rapi                           | Admin mengekspor laporan Excel tanpa olah ulang | 100% kolom siap pakai                         |

## 3. Pengguna & Hak Akses

### 3.1 Persona

- **Pengunjung (publik)** — calon pembeli/penyewa; mencari properti, membandingkan, menghitung KPR, menghubungi agen via WhatsApp. Juga calon agen yang ingin bergabung.
- **Calon agen** — pengunjung `agen.masterpro.co.id` yang mempelajari program agen dan mendaftar lewat WhatsApp admin (tanpa akun).
- **Agen** — mitra freelance MasterPro; mengelola listing miliknya, melihat listing aktif agen lain, memantau komisi, dan (bila punya member) jaringan serta sharing profit-nya. Setiap agen adalah *member* dari tepat satu leader (atau perusahaan untuk generasi pertama).
- **Leader** — **bukan role terpisah**: agen mana pun yang memiliki member langsung. Hak aksesnya sama dengan agen; yang bertambah hanya data jaringan (Lampiran A §Pendaftaran agen & struktur leader–member).
- **Admin** — staf MasterPro; mengelola seluruh akun, agen, struktur leader–member, listing, penandaan terjual, pembayaran komisi, invoice, dan laporan.

### 3.2 Matriks Hak Akses **[KETETAPAN]**

| Aksi                                                   | Publik |       Agen       |           Admin           |
| ------------------------------------------------------ | :----: | :---------------: | :------------------------: |
| Melihat katalog & detail properti berstatus `active` |   ✅   |        ✅        |             ✅             |
| Login / logout / ubah profil & password sendiri        |   —   |        ✅        |             ✅             |
| Melihat daftar & detail akun (admin & agen)            |   —   |        —        |             ✅             |
| Membuat akun admin                                     |   —   |        —        |             ✅             |
| Membuat agen (sekaligus akun agen) & memilih leader-nya (sponsoring / distribusi / generasi pertama) |   —   |        —        |             ✅             |
| Mengedit akun / profil agen lain                       |   —   |        —        |             ✅             |
| Menonaktifkan / mengaktifkan akun                      |   —   |        —        | ✅ (bukan dirinya sendiri) |
| Mengganti password akun lain                           |   —   |        —        |             ✅             |
| Melihat listing                                        |   —   | Milik sendiri (semua status) + listing **aktif** agen lain beserta agen listing & kontak pemilik |           Semua (termasuk nonaktif)           |
| Membuat listing                                        |   —   | Atas nama sendiri |  Atas nama agen mana pun atau **Perusahaan/Admin** (`listing_agent_id` kosong) |
| Mengedit listing & mengubah status                     |   —   |   Milik sendiri   |           Semua           |
| Mengganti agen pemilik listing                         |   —   |        —        |             ✅             |
| Menandai listing *jual* terjual + menetapkan agen closing (B1) |   —   |        —        |             ✅             |
| Melihat struktur leader–member seluruh jaringan; mengoreksi leader agen yang belum bertransaksi (A6, A8) |   —   |        —        |             ✅ (dengan dialog konfirmasi + log) |
| Melihat daftar member, akumulasi omset, dan saldo sharing profit **sendiri** (B4) |   —   | ✅ (bila punya member) |        —       |
| Melihat ringkasan & log komisi, serta invoice **sendiri** (B3, B6) |   —   |        ✅        |   Semua agen       |
| Mencatat pembayaran komisi & menerbitkan invoice (B5)  |   —   |        —        |             ✅             |
| Mengeluarkan agen secara resmi (B7)                    |   —   |        —        |             ✅ (permanen, dengan dialog konfirmasi) |
| Laporan komisi perusahaan (B8)                         |   —   |        —        |             ✅             |
| Menggunakan simulator komisi (B9)                      |   ✅   |        ✅        |             ✅             |
| Menghapus listing                                      |   —   |        —        |             ✅             |
| Ekspor Excel                                           |   —   |        —        |             ✅             |

## 4. Ruang Lingkup

Dibagi dua rilis: **v1.0** (katalog + dashboard dasar, sudah dikerjakan) dan **v1.1 — Program Agen** (Sprint A & B, Lampiran A).

### 4.1 Termasuk

- Website katalog berbahasa Indonesia (tanpa prefix bahasa; versi Inggris ditunda ke v2): Beranda, Properti (katalog + pencarian + filter), Detail Properti, halaman 404. Halaman Daftar Agen versi rekrutmen (§5.5) **dihapus**; kontennya pindah ke landing page program agen di `agen.masterpro.co.id`. Sejak 24 Des 2026 website punya halaman **Agen** (`/agen`) berupa direktori agen aktif dan profil tiap agen (§5.5.1, WEB-AG-01..03).
- **Cakupan wilayah: khusus Kota Batam** (Kepulauan Riau). Website hanya menampilkan listing di Kota Batam dan formulir dashboard mengunci kota ke Kota Batam. Data referensi provinsi/kota di DB tetap utuh.
- SEO teknis: metadata, Open Graph, JSON-LD, `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `/.well-known/security.txt`.
- Analitik: Google Analytics 4 (gtag) hanya di website publik; aktif bila `NEXT_PUBLIC_GA_ID` terisi (§14). GA memasang cookie non-esensial; halaman Kebijakan Privasi/consent belum ada (lihat WEB-G-02) dan menjadi tindak lanjut.
- Dashboard: autentikasi, manajemen pengguna, modul agen, modul properti (CRUD, status, foto), ekspor Excel, akun saya, ringkasan.
- **v1.1 — Program Agen** (rincian di Lampiran A, ringkasan §6.7 & §7.8–7.10):
  - Pemisahan repo web / dashboard / backend dan pindah dashboard ke `agen.masterpro.co.id` (A1, A2).
  - Landing page program agen, CTA pendaftaran WhatsApp, simulator komisi (A3, A4, B9).
  - Jaringan leader–member satu tingkat yang diatur admin, log koreksi leader, pesan kredensial untuk WhatsApp (A5–A8).
  - Listing aktif agen lain + kontak pemilik untuk agen (A9); kontak pemilik tidak pernah ke publik.
  - Penandaan terjual, mesin komisi per sisi, ledger komisi, sharing profit (B1–B4).
  - Pencatatan pembayaran, invoice bernomor + PDF, agen keluar & takeover listing, laporan komisi perusahaan (B5–B8).
- Backend REST API Go, PostgreSQL, object storage RustFS, deployment Docker + Traefik + GitHub Actions.

### 4.2 Tidak termasuk (kandidat v2)

- Registrasi agen mandiri / formulir lamaran online, laporan penjualan agen, dan pengajuan penarikan komisi di dalam aplikasi (tetap via WhatsApp ke admin).
- Lupa password via email (v1: admin yang mereset).
- Alur persetujuan (moderasi) listing oleh admin — **[KONFIRMASI KLIEN]**.
- Konten listing dwibahasa (v1: judul & deskripsi satu bahasa sesuai input agen; UI yang diterjemahkan).
- Halaman profil publik agen, favorit/simpan properti, akun pengunjung, perbandingan properti.
- Pajak penghasilan agen pada invoice; konfirmasi legal atas skema jaringan agen.
- Komisi properti **sewa** (listing sewa tidak menghasilkan komisi).
- Input harga deal terpisah dari harga listing (komisi memakai harga listing saat ditandai terjual).
- Pemindahan leader untuk agen yang sudah punya transaksi.
- Pembatalan/koreksi penjualan yang sudah dikonfirmasi **[KONFIRMASI TIM]** (tidak dibahas di Lampiran A; lihat §19.3).
- Manajemen konten (partner, banner, kontak) lewat dashboard — dikelola sebagai konfigurasi di kode.
- Halaman landing SEO berbasis path (mis. `/properti/dijual/rumah/kota-batam`).

---

## 5. Kebutuhan Fungsional — Website Katalog

### 5.0 Peta URL **[KETETAPAN]**

| Halaman          | URL                                                                        | Folder App Router                 |
| ---------------- | -------------------------------------------------------------------------- | --------------------------------- |
| Beranda          | `/`                                                                        | `app/page.tsx`                    |
| Katalog properti | `/properti`                                                                | `app/properti/page.tsx`           |
| Detail properti  | `/properti/{slug}`                                                         | `app/properti/[slug]/page.tsx`    |
| Agen (direktori) | `/agen` (24 Des 2026, §5.5). URL lama `/daftar-agen` tetap 404; rekrutmen agen di landing `agen.masterpro.co.id` | `app/agen/page.tsx`               |
| Profil agen      | `/agen/{slug}`; profil kantor `/agen/masterpro` (§5.5.1)                    | `app/agen/[slug]/page.tsx`        |
| Simulasi KPR     | `/simulasi-kpr` (§5.5.2)                                                    | `app/simulasi-kpr/page.tsx`       |

Website berbahasa Indonesia saja (keputusan produk: pasar fokus Indonesia, terutama Kota Batam). Tidak ada segmen `[locale]`, prefix bahasa, `proxy.ts` routing bahasa, maupun pengalih bahasa; versi Inggris ditunda ke v2 (R-05).

**Parameter query katalog**: `listing` (`sale`\|`rent`), `market` (`primary`\|`secondary`), `type` (slug, boleh dipisah koma), `city` (slug; website selalu memakai `kota-batam`, nilai lain diabaikan), `province` (slug, diabaikan), `q`, `min_price`, `max_price`, `min_land_area`, `max_land_area`, `min_building_area`, `max_building_area`, `bedrooms` (minimum), `bathrooms` (minimum), `certificate`, `furnishing`, `sort`, `page`.

### 5.1 Elemen Global

| ID       | Kebutuhan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WEB-G-01 | **Header** sticky 80 px: **logo horizontal** (ke beranda); menu *Beranda*, *Rumah* (`/properti?type=rumah`), *Apartemen* (`?type=apartemen`), *Gudang* (`?type=gudang`), *Lahan* (`?type=tanah`), *Agen* (`/agen`), *Simulasi KPR* (`/simulasi-kpr`, ditambahkan 31 Des 2026) — item aktif bergaris bawah biru (menu tipe aktif bila filter `type` katalog persis tipe itu); kanan: **tombol akun**: bila belum login, **tombol ikon** *Masuk* (label "Masuk" untuk pembaca layar + tooltip) → `https://agen.masterpro.co.id/login` (dari `NEXT_PUBLIC_DASHBOARD_URL`, §14); bila sedang login di dashboard, **foto profil** akun admin/agen (tanpa foto: inisial) yang membuka menu berisi nama, peran, *Dashboard* (→ `/home` di subdomain agen), dan *Keluar*. Setelah *Keluar* pengguna tetap di halaman yang sama dan tombol kembali menjadi ikon *Masuk* (§10.5). Menu *Properti* dihapus dari header (24 Des 2026); katalog lengkap tetap dari *Lihat Semua* Beranda dan footer. Di bawah 1024 px (mobile & tablet): menu hamburger (sheet) berisi menu yang sama + tombol *Masuk* berlabel (atau *Dashboard* dan *Keluar* bila sedang login).                                                                                                                                                                                                                                                                  |
| WEB-G-02 | **Footer** (desain Stitch): kolom brand (logo putih, tagline, alamat, telepon, email, ikon media sosial); kolom *Tipe Properti* (Rumah Dijual, Apartemen Disewa, Ruko, Gedung Kos, Lahan, Perumahan Baru/Primary — masing-masing tautan katalog berfilter); kolom *Area Populer* (kecamatan Kota Batam → katalog `?q={kecamatan}`); kolom *Perusahaan* (Beranda, Properti, Simulasi KPR, Hubungi Kantor); baris hak cipta. Tautan *Tentang Kami*, *KPR Partner*, *Kebijakan Privasi*, *Syarat & Ketentuan* yang ada di desain **belum** dirender sampai halamannya masuk scope — **[KONFIRMASI KLIEN]**. |
| WEB-G-03 | Data kontak, alamat, & media sosial perusahaan dari `lib/config.ts` (PT Persada Properti Indonesia; telepon/WhatsApp +62 812-6602-2918; email `cs@` & `career@masterpro.co.id`; Instagram, Facebook, TikTok resmi).                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| WEB-G-04 | Semua teks UI berasal dari `i18n/id.ts`. Tidak ada string UI hardcoded di komponen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| WEB-G-05 | Format angka & mata uang berbahasa Indonesia: `Rp 1,25 M`, `Rp 850 jt` (ringkas di kartu) dan `Rp 1.250.000.000` (lengkap di detail).                                                                                                                                                                                                                                                                                                                                                                                                    |
| WEB-G-06 | Halaman 404 dengan tautan ke katalog dan beranda.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| WEB-G-07 | **Banner ajakan** di atas footer pada **semua halaman** website: judul "Jual atau sewakan properti Anda *bersama MasterPro*", teks singkat, foto serah kunci, dan dua tombol: **Titip lewat WhatsApp** → WhatsApp admin (`lib/config.ts`) dengan pesan §7.6 *Titip properti*; **Jadi agen** → landing program agen (`NEXT_PUBLIC_DASHBOARD_URL`). |

### 5.2 Beranda

| ID       | Section                           | Kebutuhan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| WEB-H-01 | **Hero + Pencarian**        | Desain Stitch: foto full-bleed dengan overlay gradien navy; judul "Tanyakan Properti Impianmu ke *Master-nya Properti*" (aksen Playfair italic) + subjudul. Kotak pencarian putih: **Nama Properti** (isian teks bebas, maks 100 karakter), **Lokasi** (pilihan kecamatan Kota Batam dari `lib/config.ts`), **Tipe Properti** (kategori), **Rentang Harga** (preset di `lib/config.ts`), dan tombol cari **berupa ikon saja** (label *Cari Properti* tetap ada sebagai `aria-label`/tooltip) → `/[locale]/properti?q={nama} {kecamatan}&type=..&min_price=..&max_price=..`. Nama dan kecamatan digabung menjadi satu `q` (pencarian teks API mencocokkan judul, kecamatan, dan alamat sekaligus; API.md §7.1); bila hanya nama yang diisi, pencocokan judul bersifat parsial. Tanpa tab Beli/Sewa — hasil mencakup jual & sewa; filter Jual/Sewa tersedia di halaman katalog. |
| WEB-H-02 | **Carousel properti (4 section)** | Empat carousel berurutan, masing-masing 10 item, 3 terlihat di desktop, tombol panah & *Lihat Semua* ke katalog dengan filter yang sama: (1) **Properti Dijual Terbaru** (`listing=sale`, `sort=newest`); (2) **Rumah Dijual Terjangkau** (`listing=sale`, `property_type=rumah`, `max_price` = batas terjangkau, `sort=price_asc`); (3) **Apartemen Terjangkau** (`listing=sale`, `property_type=apartemen`, `max_price` = batas terjangkau, `sort=price_asc`); (4) **Dijual Lahan** (`listing=sale`, `property_type=tanah`, `sort=newest`). Batas terjangkau default **Rp 1.000.000.000**, diatur di `lib/config.ts`. Setiap listing tampil **sekali** per carousel (kartu tidak digandakan walau listing sedikit); panah disembunyikan bila semua kartu sudah terlihat. Section berlatar bergantian putih/`blue-50`. Semua memakai **kartu properti** WEB-H-07.
| WEB-H-03 | ~~Properti Disewa Terbaru~~ | **Dihapus** (v1.2, diganti WEB-H-02). Listing sewa tetap dapat dicari di halaman Properti (`/properti?listing=rent`). |
| WEB-H-04 | **Mitra Kami**              | *Infinite carousel* (marquee) logo partner: BCA, BTN, OCBC, Permata, Panin Bank. Berhenti saat hover, menghormati `prefers-reduced-motion`. Data dari `lib/config.ts`, logo SVG di `public/partners/`. **[KONFIRMASI KLIEN]** file logo resmi.                                                                                                                                                                                                                                                                                                          |
| WEB-H-05 | ~~CTA Properti Populer~~ | **Dihapus** (30 Des 2026). Setelah *Mitra Kami* langsung banner ajakan WEB-G-07. Urutan *Terpopuler* tetap ada di katalog (`/properti?sort=popular`). |
| WEB-H-06 | Kosong                            | Bila carousel tidak memiliki data, section disembunyikan (bukan ditampilkan kosong).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| WEB-H-07 | **Kartu properti** (dipakai bersama beranda, katalog §5.3, dan properti serupa §5.4) | Mengacu gaya kartu Brighton: **carousel foto** di dalam kartu (maks. 5 foto dari `images`, panah + titik, rasio 4:3, tanpa penanda jumlah foto); **badge tipe properti** (Rumah, Ruko, Apartemen, Lahan, dst.); **badge status**: *Dijual – Baru* (`sale` + `primary`), *Dijual – Bekas* (`sale` + `secondary`), *Disewa* (`rent` + `open`) berwarna aktif, *Tersewa* (`rent` + `rented`) dan *Terjual* berwarna nonaktif (abu-abu; *Terjual* hanya gaya cadangan karena listing terjual tidak tampil di publik, §7.2); harga ringkas (WEB-G-05, + periode sewa) dan **tanggal tayang**, badge tipe di depan judul, lokasi, spesifikasi ringkas (LT · LB · KT · KM, yang kosong dilewati); **baris agen**: foto profil, nama, keterangan kantor, tombol **WhatsApp** ke nomor agen dengan pesan otomatis §7.6 (tanpa tombol telepon; listing perusahaan: logo & nama MasterPro, nomor WhatsApp admin dari `lib/config.ts`); kode agen tidak ditampilkan (§7.3); seluruh kartu menaut ke detail. Klik WhatsApp mencatat `whatsapp_click`. |

### 5.3 Halaman Properti (Katalog & Hasil Pencarian)

| ID       | Kebutuhan                                                                                                                                                                                                                                                                                                  |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WEB-P-01 | Bar pencarian di atas (kata kunci, Beli/Sewa, tipe, lokasi) yang tersinkron dengan query URL.                                                                                                                                                                                                              |
| WEB-P-02 | **Filter**: tipe listing, pasar (primary/secondary), tipe properti (multi), kota/provinsi, rentang harga, rentang LT & LB, minimal KT & KM, sertifikat, furnishing. Desktop: sidebar kiri; mobile: tombol *Filter* membuka bottom sheet. Tombol *Reset filter*. Jumlah filter aktif ditampilkan. |
| WEB-P-03 | **Urutan**: Terbaru (default), Harga terendah, Harga tertinggi, Terpopuler, Luas tanah terbesar.                                                                                                                                                                                                     |
| WEB-P-04 | **Kartu properti**: memakai kartu yang sama dengan beranda (**WEB-H-07**, v1.2): carousel foto, badge tipe & status, harga, judul, lokasi, spesifikasi ringkas, dan baris agen + tombol WhatsApp. Foto, judul, dan harga menaut ke detail. |
| WEB-P-05 | Jumlah hasil ("128 properti ditemukan"), chip filter aktif yang bisa dihapus satu per satu.                                                                                                                                                                                                                |
| WEB-P-06 | Paginasi bernomor (12 item/halaman) dengan URL `?page=n` (SEO-friendly, bukan infinite scroll).                                                                                                                                                                                                          |
| WEB-P-07 | State kosong dengan saran mengubah filter; state loading berupa skeleton.                                                                                                                                                                                                                                  |

### 5.4 Detail Properti

| ID       | Kebutuhan                                                                                                                                                                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| WEB-D-01 | Breadcrumb: Beranda › Properti › {Tipe} › {Judul}.                                                                                                                                                                                                                          |
| WEB-D-02 | **Galeri**: grid 1 foto besar + 4 foto kecil (judul listing di atas foto besar, tanpa label tambahan); tombol *Lihat semua foto (n)* membuka lightbox (geser, keyboard, swipe mobile). Mobile: carousel penuh dengan indikator.                                                                                                 |
| WEB-D-03 | Judul, badge (Dijual/Disewa, Primary/Secondary, Tipe), lokasi, **harga** (+ label "Bisa nego" bila `is_price_negotiable`), tanggal tayang.                                                                                                     |
| WEB-D-04 | **Spesifikasi**: chip ringkas (KT, KM, LT, LB) + tabel lengkap (sertifikat, listrik, jumlah lantai, lantai unit, carport, garasi, furnishing, hadap, tahun dibangun, jumlah kamar kos, sumber air) — hanya field yang terisi.                                           |
| WEB-D-05 | **Deskripsi** (teks dengan baris baru dipertahankan, tombol *Baca selengkapnya* bila panjang) dan **fasilitas** (ikon + label), termasuk fasilitas tambahan per listing (PRP-18) dengan ikon umum.                                                                                                                                  |
| WEB-D-06 | **Kartu agen**: foto, nama, tombol **Hubungi via WhatsApp** dengan pesan template otomatis (§7.6). Listing tanpa agen (milik admin/takeover, §7.9) menampilkan **MasterPro** dengan kontak admin dari `lib/config.ts`. **Data pemilik properti (`owner_*`) tidak pernah ditampilkan.** Desktop: sidebar sticky; mobile: bar bawah sticky berisi harga + tombol WhatsApp. Klik tombol mengirim event `whatsapp_click` (§API).            |
| WEB-D-07 | **Simulasi KPR** (hanya `listing=sale`): input harga (terisi otomatis, berformat ribuan), DP (%, slider), tenor (tahun, pilihan dari `lib/config.ts`), bunga (% p.a.); output plafon pinjaman, cicilan per bulan, total pembayaran, estimasi penghasilan minimum. Rumus di §7.7. Disclaimer "estimasi, bukan penawaran bank". Tautan *Buka simulasi lengkap* → `/simulasi-kpr?harga={harga}` (§5.5.2). |
| WEB-D-08 | **Lokasi**: kartu alamat lengkap (alamat, kecamatan, kota, provinsi) **tanpa peta dan tanpa tautan Google Maps** (keputusan pemilik produk, 11 Des 2026). Koordinat tetap disimpan dan diisi lewat dashboard (PRP-03). Video (YouTube) tersemat bila `video_url` terisi. |
| WEB-D-09 | Tombol **Bagikan**: bagikan via WhatsApp (pesan §7.6 *Bagikan listing*), salin tautan, dan Web Share API bila didukung perangkat. Meta `description`/`og:description` halaman detail memuat ringkasan yang sama (judul, lokasi, spesifikasi, harga, agen) agar pratinjau tautan di WhatsApp informatif.                                                                                                                                                                                                                            |
| WEB-D-10 | **Properti serupa**: carousel 8 item (tipe & kota sama, harga ±30%, fallback tipe sama).                                                                                                                                                                                |
| WEB-D-11 | **CTA** di bawah: banner ajakan global WEB-G-07 (titip jual/sewa lewat WhatsApp dan *Jadi agen*). |
| WEB-D-12 | Event `view` dikirim sekali per kunjungan halaman (client-side, setelah render) untuk menghitung popularitas.                                                                                                                                                                |
| WEB-D-13 | Listing yang tidak `active` → 404.                                                                                                                                                                                                                                          |

### 5.5 Daftar Agen (Program Kemitraan) — **dipindahkan ke `agen.masterpro.co.id`**

Mulai v1.1 website tidak lagi memuat halaman Daftar Agen. Komponen `join-agent/*` dan `config/commission.ts` **dihapus dari `masterpro-web`** (tabel komisi bertingkat v1.0 sudah tidak berlaku) dan digantikan landing page program agen di aplikasi dashboard (§6.7, ID **A3, A4, B9**). Isi wajib landing (Lampiran A §Landing page): alur program agen freelance di bawah lisensi MasterPro; skema komisi + contoh rumah Rp1 M; jaringan leader (referral & sharing profit); fasilitas dari management fee; CTA *Daftar* → WhatsApp admin dengan template pesan. Kebutuhan lama `WEB-A-01..06` **dicabut**; kontak perusahaan tetap di footer (WEB-G-02/03).

#### 5.5.1 Halaman Agen (direktori) — `/agen` **[KEPUTUSAN PM 24 Des 2026]**

Halaman ini **berbeda** dari halaman rekrutmen v1.0: isinya daftar agen untuk pembeli, bukan ajakan bergabung (rekrutmen tetap di landing `agen.masterpro.co.id`).

| ID | Kebutuhan |
| -- | --------- |
| WEB-AG-01 | **Direktori agen** dari `GET /public/agents` (API.md §7.11). Kartu pertama **MasterPro (kantor)**: logo, nama, keterangan kantor, jumlah **Listing Jual** dan **Listing Sewa**, tombol WhatsApp admin (`lib/config.ts`). Lalu **semua agen aktif** (akun & status agen aktif) urut jumlah listing tayang terbanyak lalu nama: foto profil (inisial bila kosong), nama, jumlah **Listing Jual** dan **Listing Sewa** yang tayang, tombol **WhatsApp** ke nomor agen dengan pesan otomatis dari `i18n/id.ts`, dan tombol **Lihat info agen** → profil (WEB-AG-02). Kode agen, email, dan data jaringan/komisi tidak ditampilkan. Tanpa agen aktif: hanya kartu kantor. |
| WEB-AG-02 | **Profil agen** `/agen/{slug}` dari `GET /public/agents/{slug}` (API.md §7.12); kantor di `/agen/masterpro`. Bagian atas: foto bulat besar (kantor: logo; tanpa foto: inisial), nama, keterangan (*Agen Properti* / *Kantor MasterPro Batam*) dan kota layanan, tiga kotak angka **Listing** (total tayang), **Jual**, **Sewa**, serta tombol **WhatsApp** (kantor: WhatsApp admin). Di bawahnya grid kartu properti tayang milik agen itu (WEB-H-07) dari `GET /public/properties?agent={id\|company}`, berpaginasi `?page=n`, dengan **pencarian** (`?q=`: judul, kode, kecamatan, alamat, kota, deskripsi) dan **urutan** (`?sort=`: *Terbaru* default, *Harga termurah*, *Harga termahal*) khusus listing agen itu; pencarian tanpa hasil: pesan *tidak ditemukan* + tombol reset; tanpa listing: *Belum memiliki properti* + tombol *Ke Beranda*. Tanpa email, kode QR, dan kode agen. Slug tidak dikenal / agen tidak aktif → 404. |
| WEB-AG-03 | SEO: judul & deskripsi halaman direktori dan profil (nama agen), kanonis `/agen` dan `/agen/{slug}` (tanpa `page`, `q`, `sort`), semua profil aktif + `/agen/masterpro` masuk `sitemap.xml`. |

#### 5.5.2 Halaman Simulasi KPR — `/simulasi-kpr` **[31 Des 2026]**

| ID | Kebutuhan |
| -- | --------- |
| WEB-K-01 | **Kalkulator**: harga properti (berformat ribuan + pilihan cepat), uang muka (slider %), jangka waktu (pilihan tahun), bunga per tahun (slider). Rentang, pilihan, dan default dari `lib/config.ts`, rumus §7.7. Hasil **baru muncul setelah tombol *Hitung KPR* ditekan**: cicilan per bulan, porsi pokok/bunga, uang muka, pokok pinjaman, total bunga, total bayar, penghasilan minimal. Sebelum dihitung panel hasil tampil dengan nilai `–`. Bila isian diubah setelah dihitung, hasil lama diredupkan dengan pesan untuk menghitung lagi. |
| WEB-K-02 | Isian terhitung disimpan di URL `?harga=&dp=&tenor=&bunga=` agar bisa dibagikan; nilai di luar rentang disesuaikan. Hanya `?harga=` (dari WEB-D-07) mengisi harga tanpa menghitung. |
| WEB-K-03 | Setelah dihitung tampil juga: **tabel banding** semua pilihan jangka waktu (cicilan, total bunga, penghasilan minimal; pilihan aktif disorot) dan **maks. 3 listing jual** dengan harga ≤ harga yang diisi (termahal dulu) beserta cicilannya, dengan tautan *Lihat semua* ke katalog. Tanpa listing yang cocok, bagian ini disembunyikan. |
| WEB-K-04 | Bagian *Sebelum mengajukan KPR* (bunga bisa berubah, biaya di luar uang muka, batas cicilan 30%) dan disclaimer estimasi selalu tampil. Pintu masuk: menu header (WEB-G-01), footer (WEB-G-02), dan detail properti (WEB-D-07). Kanonis `/simulasi-kpr` tanpa query, masuk `sitemap.xml`. |

---

## 6. Kebutuhan Fungsional — Dashboard

Dashboard berbahasa Indonesia (tidak dilokalisasi), berada di `agen.masterpro.co.id/home` (aplikasi `masterpro-dashboard`), `noindex`, dan seluruhnya dirender di sisi klien setelah autentikasi. URL lama `masterpro.co.id/dashboard/*` dialihkan **301** ke padanannya di subdomain (A2, §15). Halaman depan `agen.masterpro.co.id/` adalah landing page publik (§6.7) dan **boleh diindeks**; seluruh halaman aplikasi selain landing yang `noindex`.

URL lama `/dashboard/login` dan `/dashboard/{modul}` di subdomain dialihkan 301 ke `/login` dan `/{modul}`. Ringkasan berada di `/home`; URL lama `/dashboard` dialihkan 301. Semua halaman aplikasi selain landing memakai `noindex` dan semua halaman selain landing/login memerlukan sesi.

### 6.1 Modul Autentikasi

| ID      | Kebutuhan                                                                                                                                                                                  |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AUTH-01 | Login dengan email + password di `/login`. Pesan error generik ("Email atau password salah"). Akun `inactive` ditolak dengan pesan "Akun Anda dinonaktifkan, hubungi admin". |
| AUTH-02 | Sesi: access token JWT 15 menit + refresh token 7 hari, keduanya cookie `HttpOnly` (§10.5). Refresh otomatis & transparan.                                                              |
| AUTH-03 | Logout mencabut refresh token sesi saat ini dan menghapus cookie.                                                                                                                          |
| AUTH-04 | Rate limit login: 5 percobaan/menit per IP+email; ke-11 gagal dalam 15 menit mengunci email tsb. 15 menit.                                                                                 |
| AUTH-05 | "Lupa password?" menampilkan instruksi menghubungi admin (v1).                                                                                                                             |
| AUTH-06 | Halaman aplikasi selain landing dan login mengarahkan ke login bila tidak ada sesi; setelah login kembali ke URL semula (`?next=`).                                                          |

### 6.2 Manajemen Pengguna (Admin)

| ID     | Kebutuhan                                                                                                                                        |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| USR-01 | Daftar akun (admin & agen): pencarian nama/email, filter peran & status, paginasi. Kolom: nama, email, peran, status, login terakhir, dibuat.    |
| USR-02 | Tambah akun **admin** (nama, email, telepon, password awal). Akun agen dibuat lewat modul Agen (USR tidak membuat agen).                   |
| USR-03 | Edit akun (nama, email, telepon). Email unik (case-insensitive).                                                                                 |
| USR-04 | Nonaktifkan / aktifkan akun. Tidak bisa menonaktifkan diri sendiri; minimal harus ada 1 admin aktif. Menonaktifkan mencabut semua sesi akun tsb. |
| USR-05 | Ganti password akun lain (tanpa password lama) → semua sesi akun tsb. dicabut.                                                                  |
| USR-06 | Setiap aksi pada USR-02..05 dicatat di `audit_logs`.                                                                                           |

### 6.3 Akun Saya (Semua Peran)

| ID     | Kebutuhan                                                                                                                     |
| ------ | ----------------------------------------------------------------------------------------------------------------------------- |
| ACC-01 | Edit profil: nama, telepon, foto (avatar). Agen juga: nomor WhatsApp, bio, area layanan. Email hanya dapat diubah oleh admin. |
| ACC-02 | Ubah password: password lama, password baru, konfirmasi. Sesi lain dicabut, sesi saat ini tetap.                              |
| ACC-03 | Tidak ada menu *Akun Saya* di sidebar; halaman dibuka dengan mengeklik **kartu profil** di bawah sidebar (foto akun atau inisial nama, nama, peran). |

### 6.4 Modul Agen (Admin)

| ID     | Kebutuhan                                                                                                                                                                                                                   |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AGT-01 | Daftar agen: foto, nama, email, WhatsApp, status akun, jumlah listing per status, tanggal bergabung. Pencarian & filter status.                                                                                  |
| AGT-02 | **Tambah agen** dalam satu formulir & satu transaksi DB: data akun (nama, email, telepon, password awal) + profil agen (WhatsApp, bio, area layanan, tanggal bergabung, foto) + **cara masuk & leader** (sponsoring / distribusi / generasi pertama; A5, §6.7). Kode agen `AG-0001` dibuat otomatis. |
| AGT-03 | Detail agen: profil + tab **Listing** (tabel listing milik agen, memakai filter `agent_id` pada modul properti).                                                                                                    |
| AGT-04 | Edit profil agen di `/agents/[id]/edit`; detail profil dan daftar listing di `/agents/[id]`; aktif/nonaktif & reset password memakai aksi USR (untuk agen, aksi nonaktif/aktif menyinkronkan `agents.status`; agen berstatus **keluar** tidak bisa diaktifkan lagi, §7.9).                                                                                                                                                         |

### 6.5 Modul Properti

| ID     | Peran       | Kebutuhan                                                                                                                                                                                                                             |
| ------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRP-01 | Admin, Agen | Daftar listing (admin: semua; agen: miliknya). Kolom: thumbnail, judul, tipe, Jual/Sewa, harga, kota, agen (admin), status, dilihat, klik WA, diperbarui.                                                                       |
| PRP-02 | Admin, Agen | Pencarian (judul/kode/alamat) dan filter: status, tipe listing, pasar, tipe properti, kota, rentang harga, rentang tanggal dibuat, agen (admin). Filter tersimpan di query URL.                                                       |
| PRP-03 | Admin, Agen | Tambah listing: formulir bertahap (Informasi dasar → Harga → Lokasi [provinsi & kota terkunci ke Kepulauan Riau / Kota Batam; koordinat dipilih dengan klik/geser pin di peta satelit, diisi manual, atau ditempel dari tautan Google Maps] → Spesifikasi dinamis per tipe → Fasilitas → Foto). Simpan sebagai **Draf** atau **Tayangkan**. Admin memilih agen **atau “Perusahaan/Admin”** (`listing_agent_id` kosong); agen otomatis dirinya. Tambah kolom opsional **kontak pemilik** (`owner_name`, `owner_phone`) yang hanya terlihat di dashboard (A9). |
| PRP-04 | Admin, Agen | Foto: unggah multi (drag & drop, maks 20, maks 10 MB/foto, JPG/PNG/WebP), progress per file, urutkan ulang (drag), pilih cover, hapus.                                                                                                |
| PRP-05 | Admin, Agen | Edit listing (semua field kecuali kode & slug) di **halaman detail bertab** (*Informasi Properti*, *Skema Komisi*, *Audit Trail*); tombol Edit di tabel menuju halaman ini dan ikon *lihat detail* dihapus. Informasi properti tersimpan otomatis (autosave); listing yang sudah Publish hanya menyimpan bila lolos syarat tayang. Tiap field punya toggle Publik/Privat (§7.11).                                                                                                                                                                                       |
| PRP-06 | Admin, Agen | Ubah status properti dan penayangan sesuai §7.2 **hanya dari halaman detail** (tombol *Nonaktifkan* (permanen), *Buka kembali* (hanya dari *Tersewa*), *Tersewa*, *Tayangkan/Sembunyikan*, *Properti Terjual*) dengan dialog konfirmasi; tidak ada ubah-cepat di tabel. Status *Terjual* **tidak** diubah lewat aksi ini, melainkan lewat **Tandai terjual** (B1, §6.7).                                                                                                                           |
| PRP-07 | Admin       | Ganti agen pemilik listing.                                                                                                                                                                                                           |
| PRP-08 | Admin       | Hapus listing (soft delete) dengan dialog yang menampilkan judul properti dan meminta admin mengetik `HAPUS`. Listing yang sudah punya penjualan terkonfirmasi ditolak (`409 PROPERTY_HAS_SALE`); listing yang tidak laku dinonaktifkan, bukan dihapus.                                                                                                                          |
| PRP-09 | Admin       | **Ekspor Excel** sesuai filter aktif (§6.6).                                                                                                                                                                                   |
| PRP-10 | Admin, Agen | Tombol *Lihat di website* ke `masterpro.co.id/properti/{slug}` (bukan subdomain agen) untuk listing yang tampil di publik.                                                                                                                                                                                 |
| PRP-11 | Sistem      | Setiap perubahan listing memicu revalidasi cache halaman publik terkait (§10.4).                                                                                                                                                      |
| PRP-12 | Agen        | **Listing agen lain** (A9): tab/filter *Listing agen lain* menampilkan listing berstatus `active` milik agen lain lengkap dengan agen listing dan kontak pemilik. Listing `draft`/`inactive`/`sold`/`rented` agen lain tidak tampil (404). Hanya-baca. |
| PRP-13 | Admin       | Penanda **Takeover** pada listing hasil pengambilalihan: “Takeover dari {nama agen} (keluar {tanggal})” (§7.9).                                                                                                                                                     |
| PRP-14 | Admin | **Skema Komisi per properti** (§7.8): tab di formulir tambah dan detail; default sistem, admin bebas mengubah; terkunci saat Terjual/Nonaktif. |
| PRP-15 | Admin, Agen | **Draf otomatis**: formulir tambah listing menyimpan draf otomatis; draf muncul lagi di daftar properti dengan tombol *Lanjutkan*. |
| PRP-16 | Admin | **Toggle Publik/Privat** per field informasi properti (§7.11). |
| PRP-17 | Admin | **Audit Trail**: modul daftar dengan pencarian/filter (§7.12) dan tab per properti. |
| PRP-18 | Admin, Agen | **Fasilitas tambahan per listing** di kartu *Fasilitas Unit*: bila daftar fasilitas tetap kurang, pengguna mengetik fasilitas lain (maks. 20 item, masing-masing ≤ 40 karakter) yang bisa **ditambah, diubah, dan dihapus**. Hanya berlaku untuk listing tersebut (daftar `facilities` tidak berubah); spasi dipangkas dan duplikat (tanpa membedakan huruf besar/kecil) dibuang. Tampil di halaman detail website bersama fasilitas lain (WEB-D-05) dan ikut tersembunyi bila field *Fasilitas* privat (§7.11). |
| PRP-19 | Sistem | **Watermark foto properti**: setiap foto listing yang diunggah otomatis diberi logo MasterPro transparan di tengah foto (lebar 30% foto; 45% untuk foto potret), menyatu dengan file (§10.6). Foto lama diproses sekali dengan perintah §17.5. Foto profil agen tidak diberi watermark. |

### 6.6 Spesifikasi Ekspor Excel **[KETETAPAN]**

Dibuat di backend dengan `excelize`, `GET /api/v1/properties/export` (filter sama dengan daftar). Nama file: `masterpro-properti-YYYYMMDD-HHmm.xlsx` (WIB). Batas 10.000 baris per ekspor.

**Sheet 1 — "Daftar Properti"**

- Logo MasterPro (`Maspro-01.png`, di-embed di backend, ±92×76 px, muat di kotak logo) di pojok kiri atas, sel `A1:B3` digabung.
- Baris 1: judul "Laporan Data Properti — MasterPro Real Estate" (bold 14pt, merge `C1:AD1`).
- Baris 2: "Dibuat: {tanggal jam WIB} oleh {nama admin}" (merge `C2:AD2`). Baris 3: "Filter: {ringkasan filter atau 'Semua'}" (merge `C3:AD3`).
- Baris 5: header — latar navy `#0D2B6B`, teks putih bold, rata tengah, wrap.
- Kolom: No · Kode · Judul · Jual/Sewa · Pasar · Tipe Properti · Provinsi · Kota · Kecamatan · Alamat · Harga (Rp) · Periode Sewa · Nego · LT (m²) · LB (m²) · KT · KM · Sertifikat · Furnishing · Status · Agen · Kode Agen · WhatsApp Agen · Dilihat · Klik WA · Tayang · Ditutup · Dibuat · Diperbarui · URL Publik.
- Format: harga `#,##0`; luas `#,##0.00`; tanggal `dd/mm/yyyy hh:mm`; baris zebra abu sangat muda; border tipis; freeze pane di bawah header; autofilter; lebar kolom disesuaikan; kolom Status diwarnai sesuai status.
- Baris akhir: total listing & total nilai harga listing *sale* yang berstatus `active`.

**Sheet 2 — "Ringkasan"**: logo di `A1:A3`, judul di `B1:Z1`, tanggal data di `B2:Z2`; tabel mulai baris 5. Isi: jumlah listing per status, per tipe properti, per Jual/Sewa, dan per agen (agen × status).

### 6.7 Program Agen, Jaringan Leader & Komisi (v1.1)

Rincian alur, rumus, contoh angka, dan kriteria penerimaan ada di Lampiran A; tabel ini hanya memetakan ID kebutuhan ke aplikasi dan modul. Aplikasi: **D** = `masterpro-dashboard`, **B** = `masterpro-backend`, **W** = `masterpro-web`, **I** = infra/CI.

**Sprint A — fondasi & akuisisi agen**

| ID | Kebutuhan | App | Modul / catatan |
| -- | --------- | :-: | --------------- |
| A1 | Repo dipecah web/dashboard/backend, satu workflow CI/CD, 3 image GHCR, deploy via Traefik, `agen.masterpro.co.id` aktif HTTPS | I | §12, §15, §16 |
| A2 | `masterpro.co.id/dashboard/*` → 301 ke `agen.masterpro.co.id/dashboard/*`; login & logout berjalan di subdomain | I, D, B | §10.5, §15.1 |
| A3 | Landing page: lima konten wajib + contoh Rp1 M | D | `app/page.tsx` pada dashboard, konfigurasi di `lib/config.ts` |
| A4 | CTA *Daftar* membuka WhatsApp admin dengan template (nama, domisili, sponsor) | D | §7.6 |
| A5 | Admin menambah agen & memilih leader (sponsoring / distribusi / generasi pertama) dengan dialog konfirmasi | D, B | modul `agent`, `leader` |
| A6 | Koreksi leader hanya bila agen belum punya transaksi; konfirmasi wajib; tercatat di `leader_change_logs` | D, B | modul `leader` |
| A7 | Tombol salin pesan kredensial (URL login, username, password sementara) | D | Lampiran A §Pendaftaran, langkah 4 |
| A8 | Struktur leader–member: daftar agen + leader, filter per leader, jumlah member | D, B | modul `leader` |
| A9 | Agen melihat listing aktif agen lain + agen listing + kontak pemilik; API publik tanpa kontak pemilik | D, B | PRP-12, §8 |

**Sprint B — transaksi & komisi**

| ID | Kebutuhan | App | Modul / catatan |
| -- | --------- | :-: | --------------- |
| B1 | **Tandai terjual** (admin): pilih agen closing / Perusahaan, tanggal terjual → pratinjau pembagian → konfirmasi; snapshot harga, persen, leader | D, B | modul `sale` |
| B2 | Mesin komisi per sisi, teruji; total entri = komisi kotor | B | modul `commission` (§7.8) |
| B3 | Agen: ringkasan saldo per jenis komisi (belum/sudah dibayar) + log komisi per transaksi | D, B | modul `commission` |
| B4 | Leader: daftar member, akumulasi omset, saldo sharing profit, sisa menuju Rp100 jt | D, B | modul `commission` / `leader` |
| B5 | Admin mencatat pembayaran (tanggal, metode, catatan); validasi syarat sharing profit; akumulasi berkurang sesuai rumus | D, B | modul `payout` |
| B6 | Invoice bernomor otomatis per payout, tampil di dashboard agen, unduh PDF | D, B | modul `invoice` |
| B7 | Admin mengeluarkan agen secara resmi (dialog ringkasan dana dialihkan & member terdampak); aturan §7.9 | D, B | modul `agent` |
| B8 | Laporan komisi perusahaan: pendapatan bersih, komisi terutang, saldo sharing tertahan, filter periode | D, B | modul `report` |
| B9 | Simulator komisi di landing; hasil sama dengan backend | D, B | §7.8 (satu sumber rumus, lihat catatan) |

> **Tampilan dashboard B3–B8 (v1.2).** **Admin** tidak punya menu Komisi, Jaringan, Pembayaran, Invoice, dan Laporan; semuanya menjadi **tab di halaman detail agen** (`/agents/{id}?tab=commissions|network|payouts|invoices|reports`, di samping tab Listing Aktif dan Riwayat Transaksi). Tombol *Catat Pembayaran* di tab Pembayaran membuka `/payouts/new?agent_id={id}` dengan agen terpilih. **Laporan komisi perusahaan** (B8, semua agen) tampil di bagian bawah **Ringkasan** admin; tab Laporan di detail agen memakai filter `agent_id`. URL lama `/payouts` dialihkan ke `/agents` dan `/reports` ke `/home`. **Agen** tetap memakai menu Komisi, Jaringan, dan Invoice untuk datanya sendiri.

> **Satu sumber rumus (B9).** Rumus komisi ditulis di backend (`internal/modules/commission`) dan diekspos lewat endpoint publik `GET /public/commission/simulate` (API.md §7.10); simulator di landing **memanggil endpoint itu**, tidak menduplikasi rumus di frontend. Persentase tampilan di landing berasal dari `config/commission.ts` hanya untuk teks, bukan perhitungan. **[KONFIRMASI TIM]**

---

## 7. Aturan Bisnis **[KETETAPAN]**

### 7.1 Tipe Properti

| Slug          | Nama ID / EN                | Boleh dijual | Boleh disewa |
| ------------- | --------------------------- | :----------: | :----------: |
| `rumah`     | Rumah / House               |      ✅      |      ✅      |
| `apartemen` | Apartemen / Apartment       |      ✅      |      ✅      |
| `ruko`      | Ruko / Shophouse            |      ✅      |      ✅      |
| `kos`       | Gedung Kos / Boarding House |      ✅      |      —      |
| `tanah`     | Lahan / Land                |      ✅      |      —      |
| `soho`      | Soho / SOHO                 |      ✅      |      ✅      |
| `gudang`    | Gudang / Warehouse          |      ✅      |      ✅      |
| `villa`     | Villa / Villa               |      ✅      |      ✅      |

Daftar jenis properti **baku di sistem** (bukan diatur admin). `soho` memakai aturan field seperti `apartemen`, termasuk syarat publikasi (tanpa luas tanah; **dikonfirmasi 24 Des 2026**). `gudang` seperti `ruko` (tanpa kamar tidur) dan `villa` seperti `rumah` **[KONFIRMASI TIM]**. Data primary developer (§7.11) mengikuti format lembar *Data Listing Primary Developer* per jenis.

### 7.2 Siklus Listing: Publikasi, Tayang, dan Status Properti **[KETETAPAN v1.2]**

Satu kolom `status` lama dipecah menjadi **tiga sumbu terpisah** (memperbaiki bug "Listing belum memenuhi syarat untuk ditayangkan" saat menayangkan ulang listing nonaktif):

| Sumbu | Nilai | Aturan |
| ----- | ----- | ------ |
| **Publikasi** (`published_at`) | *Draf* (kosong) → *Publish* (terisi) | Satu arah, **tidak bisa dibatalkan**. Draf tersimpan otomatis (autosave) sehingga muncul lagi di daftar properti. Publish menjalankan validasi syarat tayang (≥ 1 foto dengan cover, field wajib per tipe §7.4). |
| **Penayangan** (`visibility`) | `public` (*Tayang*), `hidden` (*Sembunyikan*) | Hanya bermakna setelah Publish. Admin bebas membalik pada properti *Terbuka*/*Tersewa*. Otomatis `hidden` saat properti *Nonaktif* atau *Terjual*. |
| **Status properti** (`availability`) | Jual: `open` (Terbuka), `sold` (Terjual), `inactive` (Nonaktif). Sewa: `open` (Terbuka untuk disewa), `rented` (Tersewa), `inactive` (Nonaktif) | Perubahan lewat **halaman detail properti** dengan dialog konfirmasi, tidak lewat tabel. |

Transisi status properti (admin; agen hanya untuk listing miliknya, kecuali Terjual yang khusus admin):

```
open     → inactive | rented (sewa)        # modal konfirmasi
open     → sold (jual)                     # HANYA lewat Tandai terjual (B1): membuat data penjualan + komisi
inactive → (final)                         # permanen, tidak bisa dibuka kembali (409 INVALID_STATUS_TRANSITION)
rented   → open                            # masa sewa berakhir
sold     → (final)                         # penjualan terkonfirmasi mengunci listing (409 PROPERTY_HAS_SALE)
```

- **Penguncian.** Saat *Terjual* atau *Nonaktif*, data properti dan skema komisi **terkunci permanen** (tidak dapat diubah). *Nonaktif* bersifat final seperti *Terjual* (keputusan PM, 24 Des 2026); untuk menurunkan listing sementara dari website gunakan *Sembunyikan*. Dialog konfirmasi Nonaktifkan wajib memperingatkan bahwa aksi ini tidak bisa dibatalkan.
- **Tersewa** tetap tampil di publik dengan label *Sedang disewa* (bila `visibility = public`). **Terjual** dan **Nonaktif** tidak tampil.
- `closed_at` diisi saat `sold`/`rented`, dikosongkan saat kembali `open`. Listing **sewa** tidak menghasilkan komisi.
- **Kompatibilitas.** Kolom `properties.status` lama dipertahankan sebagai nilai **turunan read-only** (trigger database): `draft` bila belum Publish; `sold`/`rented`/`inactive` mengikuti `availability`; `active` bila Publish + `public` + `open`; selain itu `inactive`. Kode baru memakai tiga sumbu di atas.
- **Kontak pemilik** (`owner_name`, `owner_phone`): disimpan di `properties`, hanya dikirim ke pengguna terautentikasi sesuai matriks §3.2, **tidak pernah** ada di respons `/public/*`, `llms*.txt`, sitemap, JSON-LD, atau meta/OG halaman website. Tidak punya toggle publik/privat (§7.11).
- **Visibilitas publik** = Publish **dan** `visibility = 'public'` **dan** `availability IN ('open','rented')` **dan** `deleted_at IS NULL` **dan** (`listing_agent_id IS NULL` **atau** akun agen listing `active`). Listing milik admin (`listing_agent_id` kosong, termasuk hasil takeover §7.9) selalu memenuhi syarat agen.

### 7.3 Identitas Listing

- `code`: `MP-` + 6 digit dari sequence (`MP-000123`), tidak bisa diubah. Kode listing dan kode agen tetap disimpan sebagai identitas internal. Dashboard dan website publik menggunakan judul properti serta nama agen. Laporan Excel menyertakan kedua kode.
- `slug`: `kebab(judul, maks 80 karakter)-{6 karakter acak base36}`, mis. `rumah-minimalis-batam-centre-k3x9q2`. Dibuat sekali saat create, **tidak berubah** walau judul diedit (menjaga tautan & SEO).

### 7.4 Field per Tipe Properti

W = wajib · O = opsional · – = tidak dipakai (disimpan `NULL`, disembunyikan di form)

| Field                                 |              rumah              | apartemen | ruko | kos | tanah |
| ------------------------------------- | :------------------------------: | :-------: | :--: | :-: | :---: |
| `land_area` (LT, m²)               |                W                |    –    |  W  |  W  |   W   |
| `building_area` (LB/luas unit, m²) |                W                |     W     |  W  |  W  |  –  |
| `bedrooms`                          |                W                |     W     |  O  | – |  –  |
| `bathrooms`                         |                W                |     W     |  O  |  O  |  –  |
| `maid_bedrooms`                     |                O                |     O     |  –  | – |  –  |
| `floors` (jumlah lantai)            |                O                |    –    |  W  |  O  |  –  |
| `floor_level` (lantai unit)         |                –                |     O     |  –  | – |  –  |
| `total_rooms` (jumlah kamar kos)    |                –                |    –    |  –  |  W  |  –  |
| `carports`, `garages`             |                O                |     O     |  O  |  O  |  –  |
| `electricity_va`                    |                O                |     O     |  O  |  O  |  –  |
| `water_source`                      |                O                |     O     |  O  |  O  |  –  |
| `furnishing`                        |                O                |     O     |  O  |  O  |  –  |
| `facing`                            |                O                |     O     |  O  |  O  |   O   |
| `year_built`                        |                O                |     O     |  O  |  O  |  –  |
| `certificate`                       | W jika `sale`, O jika `rent` |    ←    |  ←  | ← |  ←  |

Field umum wajib: `listing_type`, `market_type`, `property_type`, `title` (10–160 karakter), `description` (≥ 50 karakter), `price` (> 0), `rent_period` (wajib jika `rent`), `province`, `city`, `agent`. Opsional: `district`, `address`, `latitude`, `longitude`, `video_url` (YouTube), `facilities`, `is_price_negotiable`.

### 7.5 Harga & Satuan

- Harga disimpan `BIGINT` dalam **rupiah utuh** (tanpa desimal). Sewa memiliki `rent_period` = `monthly` | `yearly`.
- Luas dalam m², `NUMERIC(10,2)`.

### 7.6 Template WhatsApp

Nomor disimpan format internasional tanpa `+` (mis. `6281234567890`). URL: `https://wa.me/{nomor}?text={urlencode(pesan)}`. Dibuat di `lib/utils.ts`.

- `Halo {nama_agen}, saya tertarik dengan properti "{judul}" (Kode: {kode}) seharga {harga_lengkap} di {kota}. Apakah masih tersedia? {url_detail}`
- **Bagikan listing**: `{judul}
📍 {kecamatan}, {kota}
🏠 {spesifikasi ringkas: KT · KM · LT · LB}
💰 {harga_lengkap}{/periode}
👤 Agen: {nama_agen} ({kode_agen})
{url_detail}` — baris tanpa data dilewati.
- **Daftar agen (ke admin)**, dari landing `agen.masterpro.co.id` (A4): `Halo Admin MasterPro, saya ingin mendaftar menjadi agen. Nama: … Domisili: … Sponsor (jika ada): …` — kolom sponsor membantu admin menentukan jalur sponsoring atau distribusi. Nomor admin dari `lib/config.ts` **[KONFIRMASI KLIEN]**.
- **Titip properti (ke admin)**, dari banner ajakan website (WEB-G-07): `Halo Admin MasterPro, saya ingin titip properti untuk dijual/disewakan. Tipe properti: … Lokasi: …`
- **Kredensial akun (admin → agen)**, hasil tombol salin (A7): berisi URL login `https://agen.masterpro.co.id/login`, username (email), dan password sementara; dikirim admin sendiri lewat WhatsApp.

### 7.7 Simulasi KPR

Default di `lib/config.ts` — **[KONFIRMASI KLIEN]**: DP 20% (rentang 0–90%), tenor 15 tahun (1–30), bunga 7,5% p.a. (1–20%), rasio cicilan maksimum 30% penghasilan.

```
pokok  P = harga × (1 − DP%)
r      = bunga_tahunan / 12
n      = tenor_tahun × 12
cicilan_bulanan M = P × r / (1 − (1 + r)^−n)        (jika r = 0 → M = P / n)
total_bayar      = M × n
penghasilan_min  = M / 0,30
```

Semua dibulatkan ke rupiah terdekat. Fungsi murni di `lib/utils.ts` dengan unit test.

### 7.8 Skema Komisi **[KETETAPAN]** (menggantikan skema bertingkat v1.0)

Sumber rinci, contoh enam kasus, dan kasus tepi: Lampiran A §Skema komisi. Ringkasan baku:

- **Skema komisi per properti (v1.2).** Persen komisi kotor di lapangan bervariasi, jadi tiap listing punya skema sendiri: `commission_gross_bps` (basis point; 300 = 3%, boleh desimal seperti 250 = 2,5%), `commission_listing_side_bps` (porsi sisi listing; closing = sisanya), dan `commission_agent_bps` (bagian agen dari sisinya). **Default sistem** 300 / 2500 / 8000 (3% / listing 25% / agen 80%); hanya **admin** yang boleh mengubahnya (tab *Skema Komisi*, juga saat membuat listing). Skema **terkunci** saat listing Terjual/Nonaktif dan disalin ke `sales.rates_snapshot` saat penjualan dikonfirmasi. Referral (25%) dan sharing profit (4%) tetap kebijakan global jaringan.
- **Komisi kotor** = skema `gross` × harga jual listing saat ditandai terjual (default 3%, flat, tanpa tier). Listing **sewa** tidak menghasilkan komisi.
- Dibagi **per sisi** dan tiap sisi dihitung sendiri: **listing** (default 25%) dan **closing** (sisanya, default 75%) dari komisi kotor.
- Sisi dikerjakan **admin/perusahaan** → seluruh porsi sisi masuk perusahaan (`company_side`).
- Sisi dikerjakan **agen** → **bagian agen (default 80%)**; **20% management fee** dipecah: **71% pendapatan bersih perusahaan**, **25% referral** untuk leader agen sisi itu, **4% sharing profit** untuk leader agen sisi itu (masuk saldo, §7.10).
- Agen sisi itu **generasi pertama** (tanpa leader) → referral & sharing masuk perusahaan; 80% agen tetap dibayar.
- Agen listing sudah **keluar** saat terjual → sisi listing diperlakukan seperti sisi perusahaan (§7.9).
- Satu layer: leader hanya menerima dari member langsungnya.

Contoh rumah Rp1 M (komisi kotor Rp30 jt): closing Rp22,5 jt → agen Rp18 jt, perusahaan Rp3,195 jt, referral Rp1,125 jt, sharing Rp180 rb; listing Rp7,5 jt → agen Rp6 jt, perusahaan Rp1,065 jt, referral Rp375 rb, sharing Rp60 rb.

**Urutan perhitungan & pembulatan (rupiah bulat) — dikonfirmasi**, melengkapi aturan Lampiran A “referral dan sharing dihitung dulu, perusahaan = sisa”:

```
gross          = floor(price × gross_bps / 10000)         # default 300 bps = 3%
listing_side   = floor(gross × listing_side_bps / 10000)  # default 2500 bps = 25%
closing_side   = gross − listing_side               # jumlah dua sisi selalu = gross
untuk tiap sisi yang dikerjakan agen:
  agent_amount = floor(side × agent_bps / 10000)         # default 8000 bps = 80%
  fee          = side − agent_amount                # bukan 20% dihitung terpisah
  referral     = floor(fee × 25 / 100)  (ke leader; 0 bila tanpa leader → ke perusahaan)
  sharing      = floor(fee × 4 / 100)   (ke leader; 0 bila tanpa leader → ke perusahaan)
  company_net  = fee − referral_dibayar − sharing_dibayar   # sisa
```

**Snapshot** per penjualan (tabel `sales`, §13.6): harga, komisi kotor, persentase yang dipakai (`rates_snapshot`), serta agen & leader tiap sisi, agar perubahan kebijakan/status agen tidak mengubah riwayat. Setiap penjualan menghasilkan baris `commission_entries` yang **tidak pernah diubah** (ledger); total entri satu penjualan wajib = komisi kotor (invarian yang diuji).

**Unit test wajib** (`internal/modules/commission`): enam kasus di Lampiran A, agen generasi pertama, agen listing yang sudah keluar, pembulatan (harga yang tidak habis dibagi), serta penarikan sharing profit sebagian dan penolakan di bawah Rp100 jt.

Konfigurasi tampilan (teks, contoh) di `lib/config.ts` pada `masterpro-dashboard`; persentase perhitungan hanya ada di backend (konstanta di `internal/modules/commission`).

### 7.9 Status Agen & Agen Keluar **[KETETAPAN]**

| Status | Arti | Akibat ke komisi |
| ------ | ---- | ---------------- |
| `aktif` | Agen normal | Semua hak berjalan |
| `nonaktif` | Dinonaktifkan sementara oleh admin (sinkron dengan `users.status = inactive`) | Tidak ada yang hangus; saldo tetap tertahan |
| `keluar` | Resmi mundur atau dikeluarkan (`exited_at`) — **permanen** | Lihat di bawah |

Saat agen berstatus **keluar** (aksi B7, dialog konfirmasi wajib merangkum jumlah yang dialihkan & jumlah member terdampak):

| Hak | Perlakuan |
| --- | --------- |
| Komisi listing & closing dari penjualan **sebelum** `exited_at` | Tetap dicairkan |
| Komisi listing dari properti yang terjual **setelah** `exited_at` | Sisi listing masuk perusahaan |
| Referral & saldo sharing profit yang belum ditarik | Dialihkan ke perusahaan (`forfeited`) |
| Member-member agen tersebut | Leader menjadi perusahaan (setara generasi pertama) |

Listing milik agen yang keluar tetap tayang dan diambil alih admin: di website tampil atas nama MasterPro; di dashboard bertanda “Takeover dari {nama agen} (keluar {tanggal})”; `listing_agent_id` menjadi `NULL`, `original_listing_agent_id` dan `taken_over_at` diisi; saat terjual sisi listing dihitung sebagai sisi perusahaan.

Untuk B1, hanya agen `aktif` yang bisa dipilih sebagai agen closing. Admin juga bisa memilih Perusahaan/Admin. Leader `nonaktif` tetap menerima pencatatan referral dan sharing profit dari member-nya. Saat agen resmi keluar, akun login langsung dinonaktifkan dan semua sesinya dicabut.

Tanggal keluar dihitung sejak awal hari di WIB. Jika tanggal yang dipilih berbenturan dengan penjualan agen yang sudah dicatat pada tanggal itu atau sesudahnya, admin harus memilih tanggal yang lebih baru agar atribusi dan komisi transaksi yang sudah tercatat tetap konsisten.

### 7.10 Sharing Profit, Penarikan & Invoice **[KETETAPAN]**

Rincian & contoh: Lampiran A §Sharing profit dan §Penarikan & invoice. Ringkasan baku:

- **Omset agen** = bagian 80% yang diterima agen dari sisinya. **Akumulasi omset leader** = jumlah omset semua member langsung, tanpa batas periode dan tanpa reset; omset leader sendiri tidak dihitung. **Saldo sharing profit = 1% × akumulasi** (= 4% dari management fee).
- Syarat tarik: akumulasi saat penarikan **≥ Rp100 jt**; boleh sebagian, maksimal sebesar saldo. Setelah ditarik: `akumulasi_baru = akumulasi_lama − (tarikan ÷ 1%)`; bila < Rp100 jt, penarikan terkunci sampai kembali ≥ Rp100 jt.
- **Pencatatan sharing:** saldo sharing dihitung dari 1% × `SUM(omset_delta)` pada `sharing_profit_ledger`. Baris `commission_entries` berjenis `sharing` mencatat nilai per penjualan. Setiap penarikan menambah baris ledger negatif (`−tarikan ÷ 1%`) dan mempertahankan catatan penjualan. Jenis komisi lain (listing, closing, referral) dibayar per entri utuh.
- Alur: agen mengajukan penarikan ke admin lewat WhatsApp → admin membuka saldo agen → memilih entri/jumlah → transfer di luar sistem → **mencatat payout** (tanggal, metode, catatan) → sistem menerbitkan **invoice** bernomor otomatis, tampil di dashboard agen dan dapat diunduh PDF.
- **Nomor invoice (sementara)**: `YYYYMMDD/URUT-HARIAN/URUT-KESELURUHAN/PERUNTUKAN/MASTERPRO`, mis. `20261120/003/0127/CLOSING/MASTERPRO`. Tanggal mengikuti hari admin mencatat pembayaran di WIB. Urut harian kembali ke `001` tiap hari dan urut keseluruhan terus naik. Peruntukan ∈ `LISTING`, `CLOSING`, `REFERRAL`, `SHARING`, sehingga **satu invoice = satu jenis komisi = satu payout**. Backend menaikkan counter dengan penguncian baris dalam transaksi yang sama dengan payout.
- Identitas perusahaan yang tercetak di invoice: sementara dari konfigurasi; **[KONFIRMASI KLIEN]** format resmi.

---

### 7.11 Visibilitas Field Publik/Privat & Data Primary Developer **[KETETAPAN v1.2]**

Sistem menyimpan data lengkap tiap listing, tetapi **tidak semua field tampil di publik** (kebutuhan tim marketing). Setiap field informasi properti punya toggle **Publik/Privat** di form tambah/edit (admin dan tim marketing). Disimpan di `properties.private_fields` (daftar kunci field privat); field yang tidak ada di daftar = publik.

- **Default sistem**: semua field yang tampil di halaman detail produksi = publik. **Privat secara default**: peta (`latitude`, `longitude`) dan field internal developer: `agent_commission_note`, `booking_fee_text`, `kpr_banks`, `payment_scheme` **[KONFIRMASI TIM]**. Admin bebas mengubah per listing.
- Backend menyaring DTO `/public/*` berdasarkan `private_fields` sebelum dikirim (`internal/modules/property`); dashboard selalu menerima data lengkap sesuai peran. Tes wajib: field privat dan `owner_name`/`owner_phone` tidak pernah muncul di respons publik.
- **Data primary developer** (listing `market_type = primary`; satu *Tipe Unit* = satu listing) mengikuti kolom lembar CSV tim marketing per jenis properti: Nama Developer, Nama Proyek, Nama Produk, Tipe Unit, Tipe Produk, Luas Tanah/Bangunan, Jumlah Lantai, Kamar Tidur/Mandi, Carport, UWTO, Harga Mulai/Cash, Booking Fee, DP, Promo Berjalan, Periode Promo, Estimasi Cicilan, Bank Rekanan KPR, Skema Bayar, Estimasi Serah Terima, Unit Tersedia, Spesifikasi Bangunan, Fasilitas Cluster, Komisi Agen. Nilai berupa teks bebas (isi sumber berupa rentang/teks seperti "1 M-an", "10–20 juta", "2%–3%"); luas, kamar, lantai, dan carport memakai kolom angka yang sudah ada.

### 7.12 Audit Trail **[KETETAPAN v1.2]**

- Semua aksi penting pada listing dicatat di `audit_logs`: `property.created`, `property.updated`, `property.published`, `property.visibility_changed`, `property.availability_changed`, `property.commission_scheme_changed`, `property.field_privacy_changed`, `property.delete`, serta `sale.confirmed` dan aksi lain yang sudah ada. `changes` berisi `{field: {from, to}}` tanpa data sensitif.
- **Modul Audit Trail** (admin): tabel dengan pencarian (aksi, aktor, entitas), filter aksi, jenis entitas, pengguna, dan rentang tanggal, paginasi. **Tab Audit Trail** pada detail properti menampilkan log listing itu saja.

## 8. Kebutuhan Non-Fungsional

| Kategori                 | Kebutuhan                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Performa**       | Core Web Vitals p75 mobile: LCP ≤ 2,5 dtk, INP ≤ 200 ms, CLS ≤ 0,1. Lighthouse Performance ≥ 90 (mobile) untuk Beranda & Detail. API publik p95 ≤ 300 ms pada 10.000 listing.                                                                                                                                                                         |
| **SEO**            | Lihat §9. Lighthouse SEO = 100 pada halaman publik.                                                                                                                                                                                                                                                                                                       |
| **Aksesibilitas**  | WCAG 2.1 AA: kontras, label form, fokus terlihat, navigasi keyboard (carousel, lightbox, dialog), `alt` foto = judul + urutan.                                                                                                                                                                                                                           |
| **Keamanan**       | Perhitungan uang memakai integer rupiah (tanpa float); ledger komisi tidak diubah/dihapus (koreksi = entri baru); nomor invoice dibuat dalam transaksi DB; bcrypt cost 12; password min 8 karakter berisi huruf & angka; cookie `HttpOnly`/`Secure`/`SameSite=Lax`; header wajib `X-Requested-With` untuk request mutasi; rate limit; validasi upload berdasarkan *magic bytes*; metadata EXIF (termasuk GPS) dibuang; query ter-parameterisasi (GORM); tidak ada secret di repo; log tanpa password/token. |
| **Keandalan**      | Satu VPS, *best effort*. Backup DB harian + object storage harian ke lokasi di luar VPS. RPO 24 jam, RTO 4 jam.                                                                                                                                                                                                                                          |
| **Kompatibilitas** | 2 versi terakhir Chrome, Edge, Firefox, Safari (macOS/iOS), Samsung Internet. Lebar layar 360 px – 1920 px.                                                                                                                                                                                                                                               |
| **Observabilitas** | Log JSON terstruktur (`log/slog`) dengan `request_id`; access log Traefik JSON; rotasi log Docker (10 MB × 3).                                                                                                                                                                                                                                        |
| **Privasi**        | Tampilan publik memuat nama, foto, dan nomor WhatsApp agen. Kode agen tetap tersedia di data API. Email & telepon pribadi tidak diekspos API publik. **Kontak pemilik properti (`owner_name`, `owner_phone`) tidak pernah dikirim oleh API publik**: DTO publik dibuat sebagai struct terpisah tanpa field itu (bukan menyaring dari model), dan ada test yang gagal bila field `owner_*` muncul di respons `/public/*`. Data komisi, saldo, dan leader hanya untuk pemilik data & admin.                                                                                                                                                                                                                         |

## 9. SEO, i18n & Rendering **[KETETAPAN]**

### 9.1 Bahasa

- Aplikasi **berbahasa Indonesia saja** (keputusan produk: segmen pasar fokus di Indonesia, terutama Kota Batam). Tidak ada routing bahasa: tanpa segmen `[locale]`, tanpa prefix di URL, tanpa pengalih bahasa, tanpa `hreflang`. Versi Inggris ditunda ke v2 (R-05).
- Library: **next-intl** hanya sebagai penyimpan teks UI (locale tetap `id`, zona waktu `Asia/Jakarta`), dikonfigurasi di `i18n/request.ts` pada masing-masing aplikasi (`masterpro-web` dan `masterpro-dashboard`).
- Pesan UI: `i18n/id.ts` per aplikasi, diekspor lewat `i18n/index.ts`, dengan namespace per halaman (web: `common`, `home`, `properties`, `propertyDetail`, `seo`). Kunci camelCase; tipe kunci diperiksa TypeScript lewat deklarasi `AppConfig` di `i18n/request.ts`. Tidak ada string UI hardcoded di komponen (AGENTS §2.5).
- Konten listing tetap satu bahasa; label referensi (tipe properti, fasilitas) memakai `name_id` dari API (kolom `name_en` tetap ada di DB untuk v2).

### 9.2 Rendering & Cache

Next.js 16 App Router, `output: 'standalone'`. Fitur `cacheComponents` **tidak** diaktifkan di v1; strategi memakai render dinamis untuk halaman web, fetch berlabel tag, dan ISR untuk route keluaran statis yang mendukungnya.

| Halaman                                          | Strategi                                                                     | Revalidate | Tag fetch                                |
| ------------------------------------------------ | ---------------------------------------------------------------------------- | ---------- | ---------------------------------------- |
| Beranda | Dinamis; daftar properti diambil per request | 300 dtk (tipe properti) | `reference`, `properties:list` (tipe properti) |
| Katalog `/properti` | Dinamis; filter dibaca dari request dan daftar diambil per request | 300 dtk (tipe properti) | `reference`, `properties:list` (tipe properti) |
| Detail `/properti/{slug}` | Dinamis; detail dan properti serupa diambil per request | ? | ? |
| Landing agen (`agen.masterpro.co.id/`, aplikasi dashboard) | Statis (SSG); simulator memanggil API di sisi klien | — | — |
| `sitemap.xml`, `llms.txt`, `llms-full.txt` | ISR                                                                          | 3600 dtk   | `properties:list`                      |
| Halaman dashboard dan modul terautentikasi                       | Client-side rendering                                                        | —         | —                                       |

**Build tanpa API** (berlaku untuk `masterpro-web`; landing dashboard statis tanpa data API): saat `next build` di CI, API tidak tersedia. Lapisan `lib/api-server.ts` mengembalikan data kosong bila `process.env.NEXT_PHASE === 'phase-production-build'`. Karena halaman hasil build belum memiliki tag, setelah deploy pipeline memanggil `POST /internal/revalidate` dengan `{"all": true}` (→ `revalidatePath("/", "layout")`) sehingga seluruh halaman diregenerasi dengan data nyata; regenerasi berikutnya mencatat tag sehingga revalidasi per-tag dari backend berlaku.

### 9.3 Metadata

- Setiap halaman memakai `generateMetadata`: `title` (template `%s | MasterPro Real Estate`), `description`, `alternates.canonical`, Open Graph (`og:image` = cover listing atau `public/brand/og-default.jpg` 1200×630), Twitter card `summary_large_image`.
- Halaman katalog dengan filter: `canonical` ke URL tanpa query kecuali `listing`, `type`, `city`, `page`; kombinasi filter lain diberi `robots: noindex, follow`.
- Halaman aplikasi dashboard selain landing serta `/internal/*`: `noindex, nofollow`. Landing `agen.masterpro.co.id/` diindeks (title/description/OG sendiri, canonical ke dirinya).

### 9.4 Data Terstruktur (JSON-LD)

| Halaman     | Schema                                                                                                                              |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Semua       | `Organization` + `RealEstateAgent` (nama, logo, alamat, kontak, sosmed) di layout                                               |
| Beranda     | `WebSite` + `SearchAction` (`/properti?q={search_term_string}`)                                                            |
| Katalog     | `ItemList` (URL listing di halaman) + `BreadcrumbList`                                                                          |
| Detail      | `RealEstateListing` (name, url, image[], datePosted, `offers`: price, priceCurrency `IDR`, availability) + `BreadcrumbList` |
| Landing agen (`agen.masterpro.co.id`) | `Organization` + `FAQPage` (bila FAQ ada)                                                                       |

### 9.5 File SEO & Keamanan

| File                          | Implementasi                        | Isi                                                                                                                                                                                                                                                                          |
| ----------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/robots.txt`               | `app/robots.ts`                   | Web: `Allow: /`; `Disallow: /api/`, `/internal/`; `Sitemap: https://masterpro.co.id/sitemap.xml`. Dashboard (`agen.masterpro.co.id/robots.txt`): `Allow: /`; `Disallow: /home`, `/login`, path modul dashboard, `/api/`                                                                                                                                                          |
| `/sitemap.xml`              | `app/sitemap.ts`                  | Halaman statis + semua listing aktif (dari `GET /public/sitemap/properties`), `lastModified` = `updated_at`. Pakai `generateSitemaps` bila > 45.000 URL.                                                                       |
| `/llms.txt`                 | `app/llms.txt/route.ts`           | Format llmstxt.org: `# MasterPro Real Estate`, ringkasan perusahaan, bagian *Halaman utama*, *Tipe properti*, *Kota*, tautan ke `llms-full.txt`.                                                                                                                   |
| `/llms-full.txt`            | `app/llms-full.txt/route.ts`      | Markdown: profil perusahaan, cara mencari & menghubungi agen, tautan ke program agen (`agen.masterpro.co.id`; tanpa tabel komisi), lalu daftar listing aktif (judul, kode, tipe, harga, lokasi, spesifikasi ringkas, URL), maks 2.000 listing terbaru.                                                                     |
| `/.well-known/security.txt` | `public/.well-known/security.txt` | `Contact: mailto:security@masterpro.co.id`, `Expires:` (≤ 1 tahun, diperbarui tiap rilis tahunan), `Preferred-Languages: id, en`, `Canonical: https://masterpro.co.id/.well-known/security.txt`, `Policy:` (opsional). **[KONFIRMASI KLIEN]** alamat email. |

### 9.6 Optimasi Gambar

- Semua gambar memakai `next/image`. `next.config.ts`:

```ts
images: {
  formats: ['image/webp'],
  deviceSizes: [640, 750, 828, 1080, 1200, 1920],
  imageSizes: [96, 128, 256, 384],
  qualities: [60, 75, 85],
  minimumCacheTTL: 2678400, // 31 hari; object key immutable
  remotePatterns: [{ protocol: 'https', hostname: 'images.unsplash.com' }],
},
```

- Cache optimizer disimpan di volume `frontend_cache` (`/app/.next/cache`).
- Pipeline unggah di backend (§10.6) sudah mengonversi foto ke WebP, dan aplikasi menampilkan foto dari `/media/` langsung melalui Traefik.
- Foto di atas lipatan (hero, foto pertama galeri, 2 kartu pertama) memakai `priority`/`fetchPriority="high"`; lainnya lazy; `sizes` wajib diisi; placeholder warna latar (bukan blur base64) untuk menghemat payload.

---

## 10. Arsitektur Sistem **[KETETAPAN]**

### 10.1 Gambaran Umum

```mermaid
flowchart LR
  U[Browser] -->|HTTPS| CF[Cloudflare DNS/CDN<br/>opsional]
  CF --> T[Traefik v3.7<br/>:80 / :443]
  T -->|Host masterpro.co.id<br/>PathPrefix /api| BE[masterpro-backend<br/>Go + Gin :8080]
  T -->|Host agen.masterpro.co.id<br/>PathPrefix /api| BE
  T -->|Host masterpro.co.id| WEB[masterpro-web<br/>Next.js :3000]
  T -->|Host agen.masterpro.co.id| DASH[masterpro-dashboard<br/>Next.js :3000]
  T -->|Host web atau dashboard<br/>/media/ GET/HEAD + stripPrefix + addPrefix| S3[rustfs :9000<br/>bucket masterpro-media]
  WEB -->|RSC fetch internal<br/>http://mp-backend:8080| BE
  BE --> DB[(PostgreSQL 17)]
  BE -->|S3 API internal| S3
  BE -->|POST /internal/revalidate| WEB
```

- **Tiga aplikasi, dua host publik**: `masterpro.co.id` (web) dan `agen.masterpro.co.id` (dashboard + landing agen). **Routing berdasarkan path di tiap host**: `…/api/*` → backend; sisanya → aplikasi host itu. Dengan begitu browser selalu memanggil API di host yang sama dengan halamannya (*same-origin*): cookie sesi tidak lintas-situs. **Satu pengecualian** (disetujui 30 Des 2026): tombol akun di header website (WEB-G-01) memanggil `GET /auth/session`, `POST /auth/refresh`, dan `POST /auth/logout` di host dashboard dengan `credentials: include`. Origin website sudah diizinkan `CORS_ALLOWED_ORIGINS`, dan cookie tetap *host-only* di host dashboard (kedua host satu *site*, sehingga `SameSite=Lax` tetap terkirim).
- **Media** di path `/media/` pada domain website dan dashboard, dilayani langsung oleh RustFS lewat Traefik (hanya GET/HEAD; bucket publik baca-saja untuk objek, tanpa listing).
- Server Components `masterpro-web` mengambil data dari `http://mp-backend:8080` lewat jaringan Docker. Nama `mp-backend` adalah alias service `backend` di lokal dan nama service di produksi. Dashboard memanggil API dari browser ke `agen.masterpro.co.id/api`.
- **Pengalihan URL lama (A2)**: router Traefik `Host(masterpro.co.id) && PathPrefix(/dashboard)` memakai `redirectregex` **permanent (301)** ke `https://agen.masterpro.co.id/dashboard/…` (path & query dipertahankan, termasuk `?next=`). Sesi lama (cookie `masterpro.co.id`) tidak ikut pindah: pengguna login ulang sekali.

### 10.2 Frontend (dua aplikasi Next.js)

Keduanya: Next.js 16 App Router + TypeScript strict + Tailwind CSS v4 + komponen buatan sendiri + react-icons; **tanpa paket bersama** (masing-masing `package.json` & `pnpm-lock.yaml`; komponen primitif yang sama disalin, bukan diimpor lintas aplikasi — **[KONFIRMASI TIM]**).

**`masterpro-web`** (publik, bahasa Indonesia):
- Root layout `app/layout.tsx` menetapkan `lang="id"`. Tidak ada `proxy.ts` routing bahasa. Tidak ada kode dashboard; tombol akun (*Masuk*/foto profil) mengarah ke `NEXT_PUBLIC_DASHBOARD_URL`.
- Komunikasi API: `lib/api-server.ts` (server, `next: { revalidate, tags }`) dan `lib/api.ts` (browser) untuk event publik (`view`, `whatsapp_click`) dan sesi tombol akun di header (§10.1).

**`masterpro-dashboard`** (landing agen + dashboard, Bahasa Indonesia):
- Root layout bersama di `app/layout.tsx` menetapkan bahasa Indonesia, metadata, font, dan provider terjemahan. Landing publik di `app/page.tsx`, login di `app/login/`. Route group `app/(dashboard)/` memuat home, account, agents, commissions, invoices, network, payouts, properties, reports, dan users. `app/(dashboard)/layout.tsx` adalah Client Component yang menangani sesi, menyediakan AuthContext, dan merender kerangka dashboard. Definisi konteks dan hook pembacanya ada di `hooks/use-auth.ts`. Ringkasan berada di `/home`. Nama grup tidak menjadi bagian URL. Metadata noindex berlaku untuk aplikasi, sementara landing mengizinkan indeks.
- `proxy.ts` memeriksa keberadaan cookie sesi untuk semua halaman aplikasi selain `/` dan `/login` (validasi sebenarnya tetap di API).
- Dashboard: TanStack Query (data server), React Hook Form + Zod (form), TanStack Table (tabel), dnd-kit (urutan foto), sonner (toast). Simulator komisi di landing memanggil `GET /public/commission/simulate` (§6.7 catatan B9).
- Komunikasi API: `lib/api.ts` (browser, `credentials: 'include'`, header `X-Requested-With`, retry sekali setelah `POST /auth/refresh` bila 401 `TOKEN_EXPIRED`). Tidak ada ISR/revalidate.

### 10.3 Backend

Arsitektur modular berlapis per modul:

```
HTTP (Gin) → handler → service → repository → GORM → PostgreSQL
                         │
                         ├── storage (RustFS via minio-go)
                         ├── imaging (decode/resize/WebP)
                         ├── revalidate (client ke masterpro-web)
                         └── audit (pencatatan aksi)
```

- **handler**: binding & validasi request (DTO + `go-playground/validator`), memanggil service, menulis respons standar. Tidak boleh mengakses GORM.
- **service**: aturan bisnis, otorisasi level data (kepemilikan listing), transaksi DB. Bergantung pada *interface* repository.
- **repository**: query GORM; satu-satunya lapisan yang menyentuh `*gorm.DB`.
- Antar-modul hanya lewat interface service, tidak saling memanggil repository modul lain.
- Migrasi DB: **golang-migrate** dengan file SQL ter-embed; dijalankan otomatis saat start bila `RUN_MIGRATIONS=true` (advisory lock mencegah eksekusi ganda). `AutoMigrate` GORM **dilarang**.

### 10.4 Revalidasi Cache

Berlaku hanya untuk `masterpro-web`. Setelah create/update/status/delete listing, penandaan terjual, takeover listing, atau perubahan profil agen, service backend memanggil (asinkron, retry 3× dengan backoff):

```
POST http://mp-web:3000/internal/revalidate
X-Revalidate-Secret: ${REVALIDATE_SECRET}
{"tags": ["properties:list", "property:<slug>"]}        // atau {"all": true} untuk seluruh situs
```

Route handler `masterpro-web/app/internal/revalidate/route.ts` memverifikasi secret (perbandingan *constant-time*) lalu menjalankan `revalidateTag(tag, { expire: 0 })` per tag (sesuaikan bila signature Next.js berubah). Path `/internal/*` diblokir dari publik oleh Traefik (§15.1). Untuk profil agen: tag semua slug listing milik agen tsb.

### 10.5 Autentikasi & Sesi

| Item            | Ketetapan                                                                                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hash password   | bcrypt, cost 12                                                                                                                                                       |
| Access token    | JWT HS256, TTL 15 menit, klaim: `sub` (user id), `role`, `sid` (id refresh token/sesi), `iss=masterpro-api`, `aud=masterpro-dashboard` (tidak berubah), `iat`, `exp`    |
| Refresh token   | 32 byte acak (base64url), TTL 7 hari, disimpan sebagai SHA-256 di `refresh_tokens`, **rotasi** setiap refresh; reuse token lama → seluruh *family* dicabut |
| Cookie          | `mp_access` (Path `/`, Max-Age 900) dan `mp_refresh` (Path `/api/v1/auth`, Max-Age 604800); `HttpOnly`, `Secure` (produksi), `SameSite=Lax`. **Host-only** (tanpa atribut `Domain`) sehingga hanya berlaku di `agen.masterpro.co.id`; website mengetahui status login hanya lewat `GET /auth/session` di host itu (§10.1) — jangan set `Domain=.masterpro.co.id`. |
| CSRF            | `SameSite=Lax` + request non-GET wajib header `X-Requested-With: XMLHttpRequest` (ditolak 403 bila tidak ada)                                                     |
| Status akun     | Middleware memeriksa `users.status` setiap request terautentikasi (akun nonaktif langsung tertolak walau token belum kedaluwarsa)                                   |
| Pencabutan sesi | Logout, ganti/reset password, nonaktif akun → `revoked_at` diisi                                                                                                   |

### 10.6 Pipeline Unggah Foto

1. `POST /api/v1/properties/{id}/images` (multipart, `files[]`), batas body 60 MB per request, maks 10 MB per file.
2. Validasi tipe dari *magic bytes* (JPEG, PNG, WebP); tolak lainnya (415). Maksimal 50 megapiksel (dicek dari header sebelum decode). Dimensi minimal 600 px sisi terpendek **ditunda** (belum diberlakukan).
3. Decode → resize sisi terpanjang maks 2400 px (Lanczos) → orientasi EXIF → **watermark MasterPro** (PRP-19) → encode **WebP kualitas 82** → metadata (termasuk lokasi GPS) dibuang. Foto diolah satu per satu dan diperkecil sebelum diputar karena memori backend dibatasi (512 MB, `GOMEMLIMIT=400MiB` di compose produksi). File asli tidak disimpan.
4. Simpan ke RustFS: `properties/{property_id}/{uuid}.webp`, `Content-Type: image/webp`, `Cache-Control: public, max-age=31536000, immutable`.
5. Simpan baris `property_images` (key, width, height, size, `watermarked`). Foto pertama otomatis menjadi cover.
6. Avatar (**belum diimplementasi**, file masih disimpan apa adanya): `avatars/{user_id}/{uuidv7}.webp`, crop persegi 512 px.
7. Hapus foto → hapus objek dari RustFS + baris DB.

Library: `github.com/disintegration/imaging` (resize/rotasi/overlay), `github.com/gen2brain/webp` (decode + encode WebP tanpa cgo).

### 10.7 Object Storage (RustFS)

- Image `rustfs/rustfs:1.0.4` (rilis stabil 1.0.x; GA 16 Sep 2026). Tag dipin, upgrade lewat PR.
- Satu bucket `masterpro-media`. Saat start, backend memastikan bucket ada dan memasang *bucket policy* `s3:GetObject` anonim untuk `arn:aws:s3:::masterpro-media/*` (tanpa `ListBucket`).
- Container berjalan sebagai UID 10001; service init `rustfs-perms` melakukan `chown` volume data sebelum RustFS start.
- Console RustFS (:9001) **tidak** diekspos publik di produksi; akses via SSH tunnel.

---

## 11. Tech Stack & Versi **[KETETAPAN]**

| Lapisan               | Teknologi                                                                                                                          | Versi (pin minor)                            |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Runtime frontend (web & dashboard) | Node.js                                                                                                                            | 24 LTS (`node:24-alpine`)                  |
| Package manager       | pnpm (via corepack)                                                                                                                | 10.x, `packageManager` di `package.json` |
| Framework             | Next.js (App Router, standalone, `proxy.ts`)                                                                                     | 16.4.x                                       |
| UI                    | React 19.3, Tailwind CSS 4.3, komponen buatan sendiri (`cn()` dari clsx + tailwind-merge), react-icons 5.7.0, embla-carousel 8, Leaflet 1.9 (peta satelit PRP-03, hanya di dashboard), GSAP 3 + `@gsap/react` + Lenis 1 (animasi scroll-driven & smooth scroll khusus landing `agen.masterpro.co.id/`) |                                              |
| i18n                  | next-intl                                                                                                                          | 4.14.x                                       |
| Data & form           | Zod 4 (terpasang); TanStack Query 5, TanStack Table 8, React Hook Form 7, dnd-kit, sonner (dipasang saat modul dashboard dibangun) |                                              |
| Test FE               | Vitest 5 (+ Testing Library saat ada test komponen)                                                                                |                                              |
| Lint FE               | ESLint 9 (flat config, `eslint-config-next` 16), Prettier 3 (+ plugin Tailwind), TypeScript 5.9                                  |                                              |
| Bahasa backend        | Go                                                                                                                                 | 1.26.x (`golang:1.26-alpine`)              |
| HTTP                  | Gin                                                                                                                                | 1.12.x                                       |
| ORM                   | GORM + driver `gorm.io/driver/postgres`                                                                                          | 1.31.x / 1.6.x                               |
| Auth                  | `golang.org/x/crypto/bcrypt`, `github.com/golang-jwt/jwt/v5`                                                                   |                                              |
| Migrasi               | `github.com/golang-migrate/migrate/v4` (driver pgx5)                                                                             | 4.20.x                                       |
| Validasi              | `github.com/go-playground/validator/v10`                                                                                         |                                              |
| Storage client        | `github.com/minio/minio-go/v7`                                                                                                   | 7.4.x                                        |
| Excel                 | `github.com/xuri/excelize/v2`                                                                                                    |                                              |
| PDF invoice (B6) | `github.com/signintech/gopdf` untuk membuat PDF di Go dan Go Fonts dari `golang.org/x/image/font/gofont` untuk menyematkan font Unicode. | `gopdf` v0.38.7 dan `x/image` v0.44.0 |
| Lint BE               | golangci-lint v2.15                                                                                                                |                                              |
| Hot reload BE (lokal) | air                                                                                                                                |                                              |
| Database              | PostgreSQL                                                                                                                         | 17 (`postgres:17-alpine`)                  |
| Object storage        | RustFS                                                                                                                             | 1.0.4                                        |
| Reverse proxy         | Traefik                                                                                                                            | v3.7                                         |
| Runtime image BE      | `gcr.io/distroless/static-debian12:nonroot`                                                                                      |                                              |
| CI/CD                 | GitHub Actions, GHCR                                                                                                               |                                              |

> Versi di atas adalah patokan per 28 Okt 2026. Kenaikan **mayor** wajib lewat PR terpisah yang memperbarui tabel ini.

---

## 12. Struktur Proyek **[KETETAPAN]**

Struktur di bawah **baku**. Tidak boleh menambah folder level atas, memindahkan, atau mengganti nama folder tanpa PR docs-first. File baru wajib ditempatkan sesuai aturan §12.4.

> **Status A1 (pemisahan repo).** Struktur di bawah **sudah diterapkan di kode lokal**: `backend/` → `masterpro-backend/`, dan `frontend/` dipecah menjadi `masterpro-web/` dan `masterpro-dashboard/`; `AGENTS.md`, `README.md`, compose, dan workflow ikut diperbarui. Modul Go tetap bernama `github.com/bidtech-solutions/masterpro/backend` (path impor tidak diubah). Rujukan `frontend/` pada bagian lain dokumen ini dibaca sebagai `masterpro-web/` atau `masterpro-dashboard/` sesuai konteks, dan `backend/` sebagai `masterpro-backend/`.

### 12.1 Root

```
.
├── .github/
│   └── workflows/
│       ├── masterpro.yml          # satu-satunya workflow CI/CD (tiga image)
│       └── watermark-foto-lama.yml # operasional, manual: watermark foto lama (§17.5)
├── masterpro-web/                  # Next.js — website katalog (masterpro.co.id)
├── masterpro-dashboard/            # Next.js — landing program agen + dashboard (agen.masterpro.co.id)
├── masterpro-backend/              # Go API (mesin komisi)
├── docs/
│   ├── PRD.md                      # dokumen ini
│   ├── API.md                      # kontrak API
│   ├── DESIGN.md                   # design system & prompt desain
│   └── stitch/                     # ekspor Google Stitch (referensi, read-only): DESIGN.stitch.md, home.html, home.png
├── docker-compose.yml              # lokal (development)
├── docker-compose.prod.yml         # produksi (semua service; memakai Traefik yang sudah ada di VPS)
├── .env.example                    # daftar lengkap env (tanpa nilai rahasia)
├── .gitignore
├── README.md                       # cara menjalankan, struktur singkat, daftar GitHub Secrets
├── CLAUDE.md                       # instruksi Claude Code (mengimpor AGENTS.md)
└── AGENTS.md                       # aturan untuk AI coding agent
```

### 12.2 Frontend — `masterpro-web` dan `masterpro-dashboard`

Ikon UI pada kedua aplikasi memakai `react-icons@5.7.0`. Impor ikon outline dari `react-icons/lu`, ikon solid dan merek dari `react-icons/fa6`, serta tipe `IconType` dari `react-icons`.

Komponen yang hanya dipakai satu halaman digabung sebagai fungsi lokal di `page.tsx`. Untuk halaman server dengan interaksi browser, bagian interaktif digabung di `page-client.tsx` pada folder halaman yang sama. Folder `components/` menyimpan komponen yang dipakai bersama oleh beberapa halaman atau layout. Pemilih agen, riwayat pembayaran/invoice, dan keterangan takeover digabung sebagai fungsi lokal pada halaman masing-masing. Field nama dan telepon pemilik ditulis langsung pada `app/(dashboard)/properties/new/page.tsx` dan `app/(dashboard)/properties/[id]/page.tsx`.

Simpan file gambar statis di `public/` pada tiap aplikasi. Ikon `public/icon.png` dan `public/apple-icon.png` didaftarkan melalui `metadata.icons` pada `app/layout.tsx` masing-masing.

#### `masterpro-web` (website publik)

Isi sama dengan `frontend/` v1.0 **dikurangi** semua kode dashboard, halaman `join-agent`, `components/join-agent/`, `components/dashboard/`, `config/commission.ts`, `hooks/use-auth.ts`, `providers/*`, dan skema/tipe khusus dashboard.

```
masterpro-web/
├── public/                         # .well-known/security.txt, brand/, images/, partners/, icon.png, apple-icon.png
├── app/
│   ├── layout.tsx              # root layout (lang="id"), header, footer
│   ├── page.tsx                # Beranda
│   ├── not-found.tsx · error.tsx
│   ├── properti/               # page.tsx (Katalog), [slug]/page.tsx (Detail)
│   ├── agen/                   # page.tsx (direktori agen), [slug]/page.tsx (profil agen) — §5.5.1
│   ├── simulasi-kpr/           # page.tsx (simulasi KPR) — §5.5.2
│   ├── internal/               # revalidate/route.ts, health/route.ts
│   └── llms.txt/route.ts · llms-full.txt/route.ts · robots.ts · sitemap.ts
├── components/                 # komponen yang dipakai lebih dari satu file
├── i18n/                       # kamus terjemahan
│   └── index.ts, id.ts, request.ts
├── lib/                        # api.ts, api-server.ts, config.ts (situs, navigasi, lokasi, pencarian, mitra, KPR), seo.ts, utils.ts (cn, format harga/luas, WhatsApp, hitung KPR)
├── types/                      # property.ts (termasuk data referensi), i18n.d.ts
├── styles/globals.css
├── proxy.ts
├── .dockerignore Dockerfile  eslint.config.mjs
└── next.config.ts  package.json  pnpm-lock.yaml  postcss.config.mjs  tsconfig.json
```

#### `masterpro-dashboard` (landing agen + dashboard)

```
masterpro-dashboard/
├── public/                         # brand/, icon.png, apple-icon.png, og-default.jpg
├── app/
│   ├── layout.tsx              # root layout (lang="id")
│   ├── page.tsx                # landing publik (A3/A4/B9)
│   ├── login/                  # page.tsx, page-client.tsx
│   ├── (dashboard)/            # route group, URL tanpa prefix grup
│   │   ├── layout.tsx          # Client Component: sesi, AuthContext, kerangka dashboard
│   │   ├── home/               # page.tsx (Ringkasan), commission-report.tsx (laporan B8, dipakai juga tab detail agen)
│   │   ├── account/
│   │   ├── agents/             # [id]/page.tsx: detail agen bertab (listing, komisi, jaringan, pembayaran, invoice, laporan)
│   │   ├── commissions/        # page.tsx (menu agen), commission-records.tsx (dipakai juga tab detail agen)
│   │   ├── invoices/           # page.tsx (menu agen), payout-records.tsx (tab Pembayaran & Invoice)
│   │   ├── network/            # page.tsx (menu agen), network-details.tsx (dipakai juga tab detail agen)
│   │   ├── payouts/            # new/page.tsx: formulir Catat Pembayaran (admin)
│   │   ├── properties/
│   │   └── users/
│   └── robots.ts
├── i18n/                       # kamus terjemahan
│   └── index.ts, id.ts, request.ts
├── lib/                        # api.ts (klien + endpoint + tipe), auth.ts, config.ts (situs, navigasi, lokasi, peta, tampilan komisi; BUKAN rumus), utils.ts (cn, format, peta, pengalihan login)
├── schemas/                    # Zod: auth.ts, user.ts, agent.ts, property.ts, sale.ts, payout.ts
├── types/                      # agent.ts (termasuk payout, network), api.ts, dashboard.ts, property.ts, user.ts, i18n.d.ts
├── styles/globals.css
├── proxy.ts
└── .dockerignore Dockerfile  eslint.config.mjs  next.config.ts  package.json  pnpm-lock.yaml  postcss.config.mjs  tsconfig.json
```

### 12.3 Backend — `masterpro-backend`

```
masterpro-backend/
├── cmd/
│   ├── api/main.go                 # entrypoint server (+ subcommand `healthcheck`, `watermark-photos`)
│   └── seed/                       # main.go: admin pertama (SEED_ADMIN_*); demo.go + demo/*.webp: data demo lokal
├── internal/
│   ├── app/app.go                  # wiring dependency & lifecycle (graceful shutdown)
│   ├── config/config.go            # load & validasi env
│   ├── database/                   # postgres.go (koneksi GORM + pool), migrate.go (golang-migrate dari embed FS)
│   ├── http/
│   │   ├── router.go               # registrasi semua route /api/v1
│   │   └── middleware/             # request_id.go, logger.go, recovery.go, cors.go, cache_control.go,
│   │                               # auth.go, rbac.go, csrf.go, rate_limit.go, body_limit.go
│   ├── modules/
│   │   ├── auth/                   # login, refresh, logout, me
│   │   ├── account/                # profil & password sendiri
│   │   ├── user/                   # manajemen akun (admin)
│   │   ├── agent/                  # manajemen agen (admin), status aktif/nonaktif/keluar, takeover listing (B7)
│   │   ├── leader/                 # [baru] penetapan & koreksi leader, log, struktur jaringan, member & akumulasi omset (A5, A6, A8, B4)
│   │   ├── property/               # CRUD, status, gambar, publik, event; listing agen lain (A9)
│   │   ├── sale/                   # [baru] tandai terjual + pratinjau + snapshot (B1)
│   │   ├── commission/             # [baru] mesin komisi murni (engine.go, tanpa I/O) + ledger + simulator publik (B2, B3, B9)
│   │   ├── payout/                 # [baru] pencatatan pembayaran + validasi sharing profit (B5)
│   │   ├── invoice/                # [baru] penomoran transaksional + PDF (B6)
│   │   ├── reference/              # tipe properti, fasilitas, provinsi, kota
│   │   ├── report/                 # ekspor Excel properti + laporan komisi perusahaan (B8)
│   │   └── dashboard/              # ringkasan statistik
│   ├── models/                     # struct GORM (cermin skema §13), enum bertipe
│   ├── storage/s3.go · imaging/ (webp.go, orientation.go, watermark.png) · revalidate/client.go · audit/audit.go · testutil/
│   └── pkg/                        # apperror/, response/, pagination/, validation/, security/, slug/, money/ (helper integer rupiah)
├── migrations/                     # embed.go, 000001_… 000002_… (sudah ada), 000003_… dst. (lihat §13.7), data/
├── testdata/init-test-db.sql
└── .air.toml  .dockerignore  .golangci.yml  Dockerfile  Makefile  go.mod  go.sum
```

**Isi wajib setiap folder modul** (`internal/modules/<nama>/`):

| File              | Tanggung jawab                                                   |
| ----------------- | ---------------------------------------------------------------- |
| `routes.go`     | `func RegisterRoutes(rg *gin.RouterGroup, h *Handler, mw ...)` |
| `handler.go`    | Handler Gin                                                      |
| `service.go`    | Interface `Service` + implementasi                             |
| `repository.go` | Interface `Repository` + implementasi GORM                     |
| `dto.go`        | Struct request/response + tag `json` & `binding`             |
| `*_test.go`     | Unit test service (mock repository) & test repository (Postgres) |

Modul besar boleh memecah file dengan prefix (mis. `property/image_handler.go`, `property/public_handler.go`, `property/query.go`). Modul `commission` memisahkan **fungsi murni** `engine.go` (input: harga, agen & leader tiap sisi, status; output: daftar entri) dari akses data, agar dapat diuji tanpa DB dan dipakai ulang oleh pratinjau B1, penjualan B1, dan simulator B9.

### 12.4 Aturan Penamaan & Penempatan

| Hal                 | Aturan                                                                                                                              |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| File TS/TSX         | `kebab-case.tsx`; komponen di-export `PascalCase` dengan named export (kecuali file khusus Next.js: `page`, `layout`, dst.) |
| Komponen            | Spesifik domain → `components/<domain>/`; dipakai ≥ 2 domain → `components/common/`; primitive → `components/ui/`         |
| Akses API FE        | Hanya lewat `lib/api.ts` (browser) dan `lib/api-server.ts` (server, web); dilarang `fetch` langsung di komponen                                           |
| Konstanta bisnis FE | Hanya di `lib/config.ts` (tiap aplikasi). **Rumus & persentase komisi hanya di backend**; FE tidak menghitung komisi (simulator memanggil API)    |
| Tipe API FE         | `types/*` (di web & dashboard) harus cermin `API.md`                                                                        |
| Package Go          | huruf kecil satu kata; file `snake_case.go`                                                                                       |
| JSON                | `snake_case` di semua request/response; uang integer rupiah (tanpa float) di semua lapisan                                       |
| Tabel DB            | `snake_case`, jamak (`properties`); kolom `snake_case`; FK `<tunggal>_id`                                                   |
| Migrasi             | `NNNNNN_deskripsi_singkat.{up,down}.sql`; file yang sudah di-merge ke `main` **tidak boleh diedit** — buat migrasi baru  |
| Env                 | `UPPER_SNAKE_CASE`; variabel baru wajib ditambahkan ke `.env.example` & §14                                                    |

---

## 13. Desain Database **[KETETAPAN]**

### 13.1 ERD

```mermaid
erDiagram
  users ||--o| agents : "memiliki profil"
  users ||--o{ refresh_tokens : "sesi"
  users ||--o{ audit_logs : "aktor"
  agents ||--o{ properties : "listing (listing_agent_id, nullable)"
  agents ||--o{ agents : "leader_id (member → leader)"
  agents ||--o{ leader_change_logs : "koreksi leader"
  properties ||--o| sales : "tandai terjual (jual)"
  sales ||--|{ commission_entries : "ledger komisi"
  agents ||--o{ commission_entries : "penerima"
  agents ||--o{ sharing_profit_ledger : "leader"
  agents ||--o{ payouts : "dibayar"
  payouts ||--o{ commission_entries : "melunasi"
  property_types ||--o{ properties : ""
  provinces ||--o{ cities : ""
  provinces ||--o{ properties : ""
  cities ||--o{ properties : ""
  properties ||--o{ property_images : ""
  properties ||--o{ property_facilities : ""
  facilities ||--o{ property_facilities : ""
```

### 13.2 Konvensi

- PK entitas utama `UUID` (v7, dibuat di aplikasi dengan `github.com/google/uuid`), tabel referensi `SMALLINT/INTEGER`.
- Semua timestamp `TIMESTAMPTZ` (UTC). `updated_at` diisi oleh GORM.
- Soft delete hanya untuk `properties` (`deleted_at`). Akun tidak dihapus, hanya dinonaktifkan.
- Enum memakai tipe `ENUM` PostgreSQL; di Go sebagai `type X string` + konstanta.

### 13.3 Migrasi `000001_init_schema.up.sql`

> Salinan untuk dibaca. Sumber kebenaran: `masterpro-backend/migrations/000001_init_schema.up.sql` (sudah diterapkan & diuji). Perubahan skema berikutnya = migrasi baru, lalu perbarui bagian ini.

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TYPE user_role        AS ENUM ('admin', 'agent');
CREATE TYPE user_status      AS ENUM ('active', 'inactive');
CREATE TYPE listing_type     AS ENUM ('sale', 'rent');
CREATE TYPE market_type      AS ENUM ('primary', 'secondary');
CREATE TYPE property_status  AS ENUM ('draft', 'active', 'sold', 'rented', 'inactive');
CREATE TYPE rent_period      AS ENUM ('monthly', 'yearly');
CREATE TYPE certificate_type AS ENUM ('shm', 'hgb', 'strata', 'girik', 'ajb', 'ppjb', 'other');
CREATE TYPE furnishing_type  AS ENUM ('unfurnished', 'semi_furnished', 'fully_furnished');
CREATE TYPE facing_direction AS ENUM ('north', 'south', 'east', 'west', 'northeast', 'northwest', 'southeast', 'southwest');

CREATE SEQUENCE property_code_seq START 1;
CREATE SEQUENCE agent_code_seq START 1;

-- Akun ------------------------------------------------------------
CREATE TABLE users (
  id                  UUID PRIMARY KEY,
  name                VARCHAR(120) NOT NULL,
  email               VARCHAR(160) NOT NULL,
  phone               VARCHAR(20),
  password_hash       VARCHAR(100) NOT NULL,
  role                user_role    NOT NULL,
  status              user_status  NOT NULL DEFAULT 'active',
  avatar_key          VARCHAR(255),
  last_login_at       TIMESTAMPTZ,
  password_changed_at TIMESTAMPTZ  NOT NULL DEFAULT now(),
  created_at          TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_users_email_lower ON users (lower(email));
CREATE INDEX idx_users_role_status ON users (role, status);

CREATE TABLE agents (
  id              UUID PRIMARY KEY,
  user_id         UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE RESTRICT,
  agent_code      VARCHAR(12)  NOT NULL UNIQUE,          -- AG-0001
  slug            VARCHAR(70)  NOT NULL UNIQUE,          -- siti-rahma (000008, diisi trigger)
  whatsapp_number VARCHAR(20)  NOT NULL,                 -- 6281234567890
  bio             TEXT,
  service_area    VARCHAR(160),
  joined_at       DATE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_agents_whatsapp CHECK (whatsapp_number ~ '^62[0-9]{8,13}$')
);

CREATE TABLE refresh_tokens (
  id          UUID PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  family_id   UUID NOT NULL,
  token_hash  CHAR(64) NOT NULL UNIQUE,                  -- SHA-256 hex
  expires_at  TIMESTAMPTZ NOT NULL,
  revoked_at  TIMESTAMPTZ,
  replaced_by UUID REFERENCES refresh_tokens(id),
  user_agent  VARCHAR(255),
  ip_address  INET,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id) WHERE revoked_at IS NULL;
CREATE INDEX idx_refresh_tokens_family ON refresh_tokens (family_id);

-- Referensi -------------------------------------------------------
CREATE TABLE property_types (
  id         SMALLINT PRIMARY KEY,
  slug       VARCHAR(30) NOT NULL UNIQUE,
  name_id    VARCHAR(50) NOT NULL,
  name_en    VARCHAR(50) NOT NULL,
  allow_sale BOOLEAN NOT NULL DEFAULT true,
  allow_rent BOOLEAN NOT NULL DEFAULT false,
  sort_order SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE facilities (
  id         SMALLINT PRIMARY KEY,
  slug       VARCHAR(40) NOT NULL UNIQUE,
  name_id    VARCHAR(60) NOT NULL,
  name_en    VARCHAR(60) NOT NULL,
  icon       VARCHAR(40) NOT NULL,                       -- nama ikon lucide
  sort_order SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE provinces (
  id   SMALLINT PRIMARY KEY,
  code CHAR(2)      NOT NULL UNIQUE,                     -- kode Kemendagri
  name VARCHAR(80)  NOT NULL,
  slug VARCHAR(80)  NOT NULL UNIQUE
);

CREATE TABLE cities (
  id          INTEGER PRIMARY KEY,
  province_id SMALLINT    NOT NULL REFERENCES provinces(id),
  code        VARCHAR(5)  NOT NULL UNIQUE,               -- mis. 21.71
  name        VARCHAR(100) NOT NULL,                     -- mis. Kota Batam
  slug        VARCHAR(100) NOT NULL UNIQUE,              -- mis. kota-batam
  kind        VARCHAR(10)  NOT NULL CHECK (kind IN ('kota', 'kabupaten'))
);
CREATE INDEX idx_cities_province ON cities (province_id);
CREATE INDEX idx_cities_name_trgm ON cities USING gin (name gin_trgm_ops);

-- Properti --------------------------------------------------------
CREATE TABLE properties (
  id                   UUID PRIMARY KEY,
  code                 VARCHAR(12)  NOT NULL UNIQUE,     -- MP-000123
  slug                 VARCHAR(100) NOT NULL UNIQUE,
  agent_id             UUID NOT NULL REFERENCES agents(id) ON DELETE RESTRICT,
  created_by           UUID NOT NULL REFERENCES users(id),
  updated_by           UUID REFERENCES users(id),

  listing_type         listing_type    NOT NULL,
  market_type          market_type     NOT NULL,
  property_type_id     SMALLINT        NOT NULL REFERENCES property_types(id),
  status               property_status NOT NULL DEFAULT 'draft',

  title                VARCHAR(160) NOT NULL,
  description          TEXT         NOT NULL,
  price                BIGINT       NOT NULL CHECK (price > 0),
  rent_period          rent_period,
  is_price_negotiable  BOOLEAN      NOT NULL DEFAULT false,

  province_id          SMALLINT NOT NULL REFERENCES provinces(id),
  city_id              INTEGER  NOT NULL REFERENCES cities(id),
  district             VARCHAR(100),
  address              VARCHAR(255),
  latitude             NUMERIC(9,6),
  longitude            NUMERIC(9,6),

  land_area            NUMERIC(10,2) CHECK (land_area > 0),
  building_area        NUMERIC(10,2) CHECK (building_area > 0),
  bedrooms             SMALLINT CHECK (bedrooms >= 0),
  bathrooms            SMALLINT CHECK (bathrooms >= 0),
  maid_bedrooms        SMALLINT CHECK (maid_bedrooms >= 0),
  floors               SMALLINT CHECK (floors > 0),
  floor_level          SMALLINT,
  total_rooms          SMALLINT CHECK (total_rooms > 0),
  carports             SMALLINT CHECK (carports >= 0),
  garages              SMALLINT CHECK (garages >= 0),
  electricity_va       INTEGER  CHECK (electricity_va > 0),
  water_source         VARCHAR(40),
  certificate          certificate_type,
  furnishing           furnishing_type,
  facing               facing_direction,
  year_built           SMALLINT CHECK (year_built BETWEEN 1900 AND 2100),
  video_url            VARCHAR(255),
  custom_facilities    JSONB NOT NULL DEFAULT '[]',   -- fasilitas tambahan per listing (000010, PRP-18)

  view_count           INTEGER NOT NULL DEFAULT 0,
  whatsapp_click_count INTEGER NOT NULL DEFAULT 0,
  is_featured          BOOLEAN NOT NULL DEFAULT false,

  published_at         TIMESTAMPTZ,
  closed_at            TIMESTAMPTZ,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at           TIMESTAMPTZ,

  search_vector tsvector GENERATED ALWAYS AS (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(code, '') || ' ' || coalesce(district, '') || ' ' || coalesce(address, '')), 'B') ||
    setweight(to_tsvector('simple', coalesce(description, '')), 'C')
  ) STORED,

  CONSTRAINT chk_properties_rent_period CHECK (
    (listing_type = 'rent' AND rent_period IS NOT NULL) OR
    (listing_type = 'sale' AND rent_period IS NULL)
  ),
  CONSTRAINT chk_properties_status_listing CHECK (
    NOT (status = 'sold'   AND listing_type <> 'sale') AND
    NOT (status = 'rented' AND listing_type <> 'rent')
  )
);

CREATE INDEX idx_properties_public  ON properties (status, listing_type, published_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_agent   ON properties (agent_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_type    ON properties (property_type_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_city    ON properties (city_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_price   ON properties (price) WHERE deleted_at IS NULL;
CREATE INDEX idx_properties_popular ON properties (view_count DESC) WHERE status = 'active' AND deleted_at IS NULL;
CREATE INDEX idx_properties_search  ON properties USING gin (search_vector);
CREATE INDEX idx_properties_title_trgm ON properties USING gin (title gin_trgm_ops);

CREATE TABLE property_images (
  id          UUID PRIMARY KEY,
  property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  object_key  VARCHAR(255) NOT NULL UNIQUE,
  width       INTEGER  NOT NULL,
  height      INTEGER  NOT NULL,
  size_bytes  INTEGER  NOT NULL,
  sort_order  SMALLINT NOT NULL DEFAULT 0,
  is_cover    BOOLEAN  NOT NULL DEFAULT false,
  watermarked BOOLEAN  NOT NULL DEFAULT false,   -- sudah diolah + watermark (000011, PRP-19)
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_property_images_property ON property_images (property_id, sort_order);
CREATE UNIQUE INDEX uq_property_images_cover ON property_images (property_id) WHERE is_cover;

CREATE TABLE property_facilities (
  property_id UUID     NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
  facility_id SMALLINT NOT NULL REFERENCES facilities(id),
  PRIMARY KEY (property_id, facility_id)
);

-- Audit -----------------------------------------------------------
CREATE TABLE audit_logs (
  id            BIGSERIAL PRIMARY KEY,
  actor_user_id UUID REFERENCES users(id),
  action        VARCHAR(60) NOT NULL,     -- mis. property.status_changed, user.password_reset
  entity_type   VARCHAR(40) NOT NULL,     -- user | agent | property
  entity_id     UUID,
  changes       JSONB,                    -- {"field": {"from": .., "to": ..}}; tanpa data sensitif
  ip_address    INET,
  user_agent    VARCHAR(255),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_entity ON audit_logs (entity_type, entity_id, created_at DESC);
CREATE INDEX idx_audit_logs_actor  ON audit_logs (actor_user_id, created_at DESC);
```

`000001_init_schema.down.sql` menghapus semua objek di atas dengan urutan terbalik.

> Bagian 13.3 adalah skema **v1.0 sebagaimana sudah diterapkan**. Perubahan v1.1 **tidak** mengedit migrasi ini; lihat §13.6–13.7.

### 13.4 Data Referensi `000002_seed_reference.up.sql`

- `property_types`: 5 baris sesuai §7.1.
- `facilities` (awal, dapat ditambah lewat migrasi): `carport`, `garasi`, `taman`, `kolam-renang`, `keamanan-24-jam`, `cctv`, `one-gate-system`, `ac`, `water-heater`, `dapur`, `ruang-kerja`, `gudang`, `balkon`, `lift`, `gym`, `akses-internet`, `parkir-luas`, `dekat-tol`, `dekat-sekolah`, `dekat-pusat-belanja`.
- `provinces` & `cities`: seluruh provinsi dan kabupaten/kota Indonesia dari data wilayah Kemendagri terbaru (file sumber CSV disimpan di repo saat migrasi dibuat; slug = `kebab(name)`).

### 13.5 Query Kunci

- **Katalog publik**: filter visibilitas §7.2 + filter query; pencarian `q` = `search_vector @@ websearch_to_tsquery('simple', :q) OR title ILIKE '%' || :q || '%' OR cities.name ILIKE ...`; urutan `newest` = `published_at DESC`, `popular` = `view_count DESC, published_at DESC`.
- **Ringkasan dashboard**: `COUNT(*) FILTER (WHERE status = ...)` per status, dibatasi `agent_id` untuk agen.
- **Counter**: `UPDATE properties SET view_count = view_count + 1 WHERE slug = ? AND status = 'active'` (dibatasi 1 hitungan per IP per listing per 30 menit, cache in-memory LRU).

### 13.6 Tambahan Skema v1.1 — Program Agen **[KETETAPAN: nama tabel & kolom kunci]**

Usulan DDL final ditulis di migrasi (§13.7); tabel ini adalah kontrak kolom penting. Semua uang `BIGINT` rupiah. Enum baru: `agent_status` (`active`, `inactive`, `exited`), `join_method` (`sponsoring`, `distribusi`, `generasi_pertama`), `commission_side` (`listing`, `closing`), `commission_kind` (`agent`, `referral`, `sharing`, `company_net`, `company_side`); nilai enum berbahasa Inggris, label UI Indonesia (`active` → *aktif*, `inactive` → *nonaktif*, `exited` → *keluar*), `entry_status` (`unpaid`, `paid`, `forfeited`), `payout_kind` (`listing`, `closing`, `referral`, `sharing`).

**Perubahan tabel yang ada**

| Tabel | Perubahan |
| ----- | --------- |
| `agents` | `+leader_id UUID NULL REFERENCES agents(id)` (NULL = perusahaan; `CHECK (leader_id <> id)`), `+join_method`, `+status agent_status NOT NULL DEFAULT 'active'` (backfill dari `users.status`), `+exited_at TIMESTAMPTZ NULL`; indeks `(leader_id)`. Siklus leader dicegah di service (leader satu layer; hanya agen `active` yang boleh menjadi leader baru). |
| `properties` | `listing_agent_id UUID NULL REFERENCES agents(id)` menggantikan `agent_id` (NULL = admin/perusahaan); `+original_listing_agent_id`, `+taken_over_at` (takeover §7.9); `+owner_name VARCHAR(120)`, `+owner_phone VARCHAR(20)` (opsional, **tidak pernah di API publik**). Indeks `idx_properties_agent` dibangun ulang pada `listing_agent_id`. |
| `audit_logs.entity_type` | nilai baru: `sale`, `payout`, `leader`. |

**Tabel baru**

| Tabel | Kolom penting | Catatan |
| ----- | ------------- | ------- |
| `leader_change_logs` | `agent_id`, `from_leader_id`, `to_leader_id`, `changed_by`, `changed_at`, `reason`, `join_method` | Dicatat untuk **setiap** penetapan awal & koreksi (A5, A6). |
| `sales` | `property_id` **UNIQUE**, `price_snapshot`, `gross_commission`, `listing_agent_id`, `closing_agent_id`, `listing_leader_id`, `closing_leader_id`, `rates_snapshot JSONB`, `sold_at DATE`, `created_by`, `created_at` | Satu penjualan per listing; snapshot tidak diubah. Hanya listing `sale`. |
| `commission_entries` | `sale_id`, `side commission_side`, `beneficiary_type` (`agent`/`company`), `agent_id NULL`, `kind commission_kind`, `amount`, `status entry_status`, `payout_id NULL`, `created_at` | Ledger tak-berubah; hanya `status` & `payout_id` yang diperbarui saat dibayar/hangus. `SUM(amount)` per `sale_id` = `sales.gross_commission`. |
| `sharing_profit_ledger` | `leader_id`, `sale_id NULL`, `payout_id NULL`, `omset_delta BIGINT`, `created_at` (`CHECK` tepat satu dari `sale_id`/`payout_id`, atau keduanya NULL untuk baris hangus karena keluar) | Akumulasi = `SUM(omset_delta)`; saldo = 1% × akumulasi (§7.10). |
| `payouts` | `agent_id`, `kind payout_kind`, `amount`, `paid_at DATE`, `method`, `note`, `invoice_no UNIQUE`, `created_by`, `created_at`, `request_hash BYTEA NULL` | Satu payout = satu invoice = satu jenis komisi. UUID `Idempotency-Key` opsional dipakai sebagai ID payout. Hash mengikat kunci pada isi permintaan. |
| `invoice_counters` | `scope TEXT PK` (`overall` atau `YYYYMMDD`), `last_value INT` | Upsert yang mengunci baris dalam transaksi pembuat payout menjaga nomor unik dan tanpa celah (§7.10). |

**Indeks & aturan integritas yang wajib:** `commission_entries (agent_id, kind, status)`, `(sale_id)`, `(payout_id)`; `sharing_profit_ledger (leader_id)`; `payouts (agent_id, paid_at DESC)`; `sales (sold_at)`. Penjualan, entri, ledger, dan payout dibuat **dalam satu transaksi** per aksi admin; tidak ada `UPDATE`/`DELETE` pada `amount` atau `omset_delta`.

Koreksi leader (A6) hanya memeriksa transaksi terkonfirmasi di `sales`. Sebelum migrasi `000005`, belum ada transaksi jenis ini. Status listing lama `sold` tidak mengunci koreksi. Saat B1 diterapkan, konfirmasi penjualan harus mengunci baris agen listing dan closing dalam urutan ID sebelum membaca leader saat ini dan mencatat snapshot. A6 mengunci baris agen yang akan dikoreksi sebelum memeriksa `sales`.

### 13.7 Rencana Migrasi v1.1

Tiap file memiliki pasangan `.up/.down`, backward-compatible satu versi (§17.2: expand → migrate → contract). File di atas `000002` baru; jangan edit `000001`/`000002`.

| File | Isi | Sprint |
| ---- | --- | ------ |
| `000003_agent_network` | Kolom jaringan & status di `agents`, `leader_change_logs`, dan enum terkait. Agen yang sudah ada ditempatkan di bawah perusahaan (`join_method = generasi_pertama`, `leader_id = NULL`) sampai ada data sponsor yang valid. Migrasi mencatat penempatan ini tanpa aktor admin. Perubahan status akun menyinkronkan status agen aktif/nonaktif. | A5 |
| `000004_property_listing_owner` | **expand:** `listing_agent_id` (disalin dari `agent_id`), `original_listing_agent_id`, `taken_over_at`, `owner_name`, `owner_phone`; `agent_id` dibiarkan sementara (nullable), dan down migration menyalin kembali `listing_agent_id` untuk listing beragen. Listing perusahaan perlu dialihkan sebelum kembali ke skema yang mewajibkan agen | A9 |
| `000005_sales_commission` | `sales`, `commission_entries`, `sharing_profit_ledger`, enum | B1 |
| `000006_payouts_invoices` | `payouts`, `invoice_counters` | B5 |
| `000008_agent_slug` | `agents.slug VARCHAR(70) NOT NULL UNIQUE` untuk URL profil agen publik `/agen/{slug}` (§5.5.1). Trigger `BEFORE INSERT` mengisi slug dari `users.name` (huruf kecil, selain huruf/angka → `-`, maks 60 karakter, kosong → `agen`); nama kembar diberi akhiran `-2`, `-3`, …; `masterpro` dicadangkan untuk profil kantor. Slug **tidak berubah** saat nama diedit. Backfill agen lama urut `created_at`. | 24 Des 2026 |
| `000009_rename_tanah_to_lahan` | Nama tampilan tipe `tanah` diganti **Lahan** (`property_types.name_id`; `name_en` tetap *Land*). Slug `tanah` dan URL `?type=tanah` tidak berubah agar tautan lama tetap berlaku. Istilah ukuran *Luas Tanah* (LT) tetap. | 28 Des 2026 |
| `000010_property_custom_facilities` | `properties.custom_facilities JSONB NOT NULL DEFAULT '[]'`: daftar teks fasilitas tambahan khusus listing (PRP-18), di luar daftar tetap `facilities`. | 28 Des 2026 |
| `000011_property_image_watermarked` | `property_images.watermarked BOOLEAN NOT NULL DEFAULT false`: penanda foto yang sudah diolah dan diberi watermark (PRP-19). Foto lama `false` sampai §17.5 dijalankan. | 29 Des 2026 |
| `000007_property_lifecycle` | **v1.2.** `properties`: `visibility`, `availability`, `private_fields`, `commission_gross_bps`/`commission_listing_side_bps`/`commission_agent_bps`, kolom data primary developer; `status` menjadi turunan (trigger); kolom wajib dilonggarkan untuk draf (CHECK bersyarat saat Publish); jenis properti `soho`/`gudang`/`villa`; indeks `audit_logs` (aksi, entitas). Backfill dari `status` lama. | v1.2 |
| `0000NN_drop_property_agent_id` | **contract:** hapus `properties.agent_id` setelah satu rilis stabil | setelah B1 |

---

## 14. Environment Variables **[KETETAPAN]**

Satu file `.env` di root dipakai oleh kedua compose (dan oleh ketiga aplikasi). `.env.example` wajib memuat semua variabel di bawah dengan nilai contoh non-rahasia.

| Variabel                                                             | Dipakai oleh    | Contoh lokal                                  | Produksi                                                        |
| -------------------------------------------------------------------- | --------------- | --------------------------------------------- | --------------------------------------------------------------- |
| `COMPOSE_PROJECT_NAME`                                             | compose         | `masterpro`                                 | `masterpro` (jangan diubah — nama volume bergantung padanya) |
| `DOMAIN`                                                           | compose, FE, BE | `localhost`                                 | `masterpro.co.id`                                             |
| `DASHBOARD_DOMAIN`                                                 | compose, dashboard, BE | `agen.localhost`                     | `agen.masterpro.co.id`                                        |
| `IMAGE_REGISTRY`                                                   | compose prod    | —                                            | `ghcr.io/<owner-lowercase>`                                   |
| `IMAGE_TAG`                                                        | compose prod    | —                                            | SHA commit (diisi CI)                                           |
| `POSTGRES_DB` / `POSTGRES_USER` / `POSTGRES_PASSWORD`          | postgres, BE    | `masterpro` / `masterpro` / `masterpro` | secret                                                          |
| `APP_ENV`                                                          | BE              | `development`                               | `production`                                                  |
| `APP_PORT`                                                         | BE              | `8080`                                      | `8080`                                                        |
| `LOG_LEVEL`                                                        | BE              | `debug`                                     | `info`                                                        |
| `DB_HOST` / `DB_PORT` / `DB_SSLMODE`                           | BE              | `postgres` / `5432` / `disable`         | `mp-postgres` / `5432` / `disable`                        |
| `RUN_MIGRATIONS`                                                   | BE              | `true`                                      | `true`                                                        |
| `JWT_SECRET`                                                       | BE              | string acak ≥ 64 karakter                    | secret                                                          |
| `JWT_ACCESS_TTL` / `JWT_REFRESH_TTL`                             | BE              | `15m` / `168h`                            | sama                                                            |
| `COOKIE_SECURE`                                                    | BE              | `false`                                     | `true`                                                        |
| `CORS_ALLOWED_ORIGINS`                                             | BE              | Opsional; default `http://localhost,http://masterpro.localhost,http://agen.localhost` | CI mengisi origin web dan dashboard. Tanpa konfigurasi, izin CORS kosong (§10.1). |
| `APP_TIMEZONE`                                                     | BE              | `Asia/Jakarta`                              | `Asia/Jakarta` (hari pada nomor invoice & laporan periode)    |
| `TRUSTED_PLATFORM`                                                 | BE              | kosong                                        | `cloudflare` bila diproksi Cloudflare                         |
| `S3_ENDPOINT` / `S3_USE_SSL` / `S3_REGION`                     | BE              | `rustfs:9000` / `false` / `us-east-1`   | `mp-rustfs:9000` / `false` / `us-east-1`                  |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY`                                | BE, rustfs      | `masterpro` / `masterpro-secret`          | secret                                                          |
| `S3_BUCKET`                                                        | BE, traefik     | `masterpro-media`                           | `masterpro-media`                                             |
| `REVALIDATE_SECRET`                                                | BE, web         | string acak                                   | secret                                                          |
| `SEED_ADMIN_NAME` / `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | seed            | nilai contoh di `.env.example`; password 8–72 karakter dengan huruf besar, huruf kecil, angka, dan simbol | diisi manual saat seed, lalu dihapus |
| `NEXT_PUBLIC_SITE_URL`                                             | web (build)     | `http://localhost`                          | `https://masterpro.co.id`                                     |
| `NEXT_PUBLIC_DASHBOARD_URL`                                        | web, dashboard (build) | `http://agen.masterpro.localhost`              | `https://agen.masterpro.co.id` (tautan *Masuk*/*Bergabung jadi agen*; juga canonical landing) |
| `NEXT_PUBLIC_WEB_URL`                                              | dashboard (build) | `http://localhost`                        | `https://masterpro.co.id`                                     |
| `NEXT_PUBLIC_GA_ID`                                                | web (build)     | `G-L84CL85R4S` (publik)                     | sama; CI membacanya dari `.env.example` saat build image (bukan GitHub Variable); kosong = analytics mati |

> `NEXT_PUBLIC_*` di-*inline* saat build → di CI diberikan sebagai build-arg dari GitHub Variables, **per image** (web dan dashboard punya set build-arg masing-masing). Jangan menambahkan `COOKIE_DOMAIN`: cookie sesi sengaja *host-only* (§10.5).

---

## 15. Containerization & Traefik **[KETETAPAN]**

Sejak repo di-scaffold (28 Okt 2026), **file berikut adalah sumber kebenaran** — dokumen ini hanya merangkum keputusan. Mengubah file-file ini tetap wajib lewat PR yang memperbarui ringkasan di bawah bila ada keputusan yang berubah.

| File                        | Isi                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `masterpro-web/Dockerfile` & `masterpro-dashboard/Dockerfile` (sebelum A1: `frontend/Dockerfile`) | Multi-stage `base → deps → dev / builder → runner`. Runner: `node:24-alpine`, output standalone, user non-root `nextjs` (1001), folder `.next/cache` dimiliki `nextjs` agar volume `frontend_cache` dapat ditulis, `HEALTHCHECK` ke `/robots.txt` (berlaku untuk kedua Dockerfile Next.js; folder `.next/cache` volume `web_cache` dan `dashboard_cache`). `NEXT_PUBLIC_*` sebagai build-arg.                                                                        |
| `masterpro-backend/Dockerfile` (sebelum A1: `backend/Dockerfile`) | `base → dev (air) / builder → runner`. Build memakai `-tags nodynamic` (wajib: tanpa itu library WebP membuat binary butuh glibc dan gagal start di distroless static). Runner: `gcr.io/distroless/static-debian12:nonroot`, binary `/app/api` & `/app/seed`, `-X main.version=${GIT_SHA}`, `HEALTHCHECK ["/app/api","healthcheck"]`.                                                                                                                                                                     |
| `docker-compose.prod.yml` | Satu file untuk seluruh produksi: `mp-web`, `mp-dashboard`, `mp-backend`, `mp-postgres`, `mp-rustfs-perms` (chown sekali jalan), `mp-rustfs`. Tanpa Traefik sendiri: bergabung ke network eksternal `traefik-network` milik Traefik di VPS (entrypoint `websecure`, certresolver `letsencrypt`). Awalan `mp-` mencegah bentrok nama dengan project lain di network bersama itu. |
| `docker-compose.yml`      | Development lokal (target `dev`, hot reload, port debug di `127.0.0.1`).                                                                                                                                                                                                                                                                                                           |

### 15.1 Keputusan Traefik (produksi)

- MasterPro **tidak menjalankan Traefik sendiri**; ia memakai Traefik yang sudah ada di VPS tujuan (`Traefik-Proxy`, v3.6, provider Docker `exposedByDefault=false`), lewat label container dan network eksternal `traefik-network` (`traefik.docker.network=traefik-network` di tiap container yang punya router).
- Entrypoint HTTP `http :80` sudah dialihkan ke HTTPS oleh Traefik itu; router MasterPro memakai entrypoint `websecure`. Sertifikat Let's Encrypt via **TLS challenge** (`certresolver=letsencrypt`, `acme.json` dikelola Traefik tersebut). Bila nama entrypoint/resolver/network berubah, sesuaikan label di `docker-compose.prod.yml`.
- Router & prioritas:

| Router              | Rule                                                    | Prioritas | Middleware                                                      |
| ------------------- | ------------------------------------------------------- | --------- | --------------------------------------------------------------- |
| `mp-api`          | `Host(DOMAIN \|\| www.DOMAIN) && PathPrefix(/api)`      | 50        | www-redirect, secure-headers, api-ratelimit (30/dtk, burst 60)  |
| `mp-dash-api`     | `Host(DASHBOARD_DOMAIN) && PathPrefix(/api)`            | 50        | secure-headers, api-ratelimit (30/dtk, burst 60) → service `mp-backend` |
| `mp-dash`         | `Host(DASHBOARD_DOMAIN)`                                | 10        | secure-headers, compress → service `mp-dashboard`               |
| `mp-old-dash`     | `Host(DOMAIN \|\| www.DOMAIN) && PathPrefix(/dashboard)` | 80        | `redirectregex` **permanent (301)** ke `https://DASHBOARD_DOMAIN/dashboard/$1` (A2); menggantikan route dashboard pada `mp-web` |
| `mp-web-internal` | `Host(...) && PathPrefix(/internal)`                  | 100       | `ipallowlist 127.0.0.1/32` → publik mendapat 403             |
| `mp-web`          | `Host(DOMAIN \|\| www.DOMAIN)`                          | 10        | www-redirect, secure-headers, compress                          |
| `mp-media`        | `Host web atau dashboard, path `/media/properties/` atau `/media/avatars/`, metode GET/HEAD` | —        | `stripprefix /media`, `addprefix /${S3_BUCKET}`, tanpa cookie dan Authorization; `passhostheader=false` |

- Secure headers: HSTS 1 tahun + subdomain, `nosniff`, `frameDeny`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` kamera/mikrofon/lokasi mati.
- Jaringan: `masterpro_edge` (Traefik + app) dan `masterpro_internal` (`internal: true`; Postgres hanya di sini). Hanya Traefik yang membuka port publik; console RustFS hanya `127.0.0.1:9101` (akses via SSH tunnel).
- Batas memori: traefik 128 MB, web 640 MB, dashboard 512 MB (usulan; ukur ulang saat A1), backend 256 MB, postgres 512 MB, rustfs 512 MB. Log Docker dirotasi 10 MB × 3.
- Bila domain diproksi Cloudflare (oranye): SSL/TLS **Full (strict)**, pastikan "Always Use HTTPS" tidak menghalangi HTTP-01 (atau ganti ke `dnsChallenge` Cloudflare + `CF_DNS_API_TOKEN`), aktifkan `forwardedheaders.trustedips` Cloudflare, `ratelimit.sourcecriterion.requestheadername=CF-Connecting-IP`, dan `TRUSTED_PLATFORM=cloudflare`.

### 15.2 Lokal

`cp .env.example .env` → `docker compose up -d --build` → `docker compose exec backend go run ./cmd/seed` (admin; nama service compose diperbarui saat A1) → opsional `docker compose exec backend go run ./cmd/seed demo` (agen + 7 listing demo berfoto).

Akses: website `http://localhost` atau `http://masterpro.localhost`, landing agen `http://agen.localhost` atau `http://agen.masterpro.localhost` (pasangan `masterpro.localhost` diperlukan agar foto profil di header website muncul: browser menganggap `localhost` dan `agen.localhost` dua *site* berbeda), dashboard `http://agen.localhost/home`, API `http://localhost/api/v1/health` dan `http://agen.localhost/api/v1/health`, media `http://localhost/media/...` dan `http://agen.localhost/media/...`, console RustFS `http://localhost:9001`, dashboard Traefik `http://localhost:8081`, Postgres `127.0.0.1:5432` (database tambahan `masterpro_test` untuk test integrasi).

---

## 16. CI/CD GitHub Actions **[KETETAPAN]**

### 16.1 Alur

```mermaid
flowchart LR
  M[meta] --> WI
  M --> DI
  M --> BI
  WQ[web-quality<br/>lint · typecheck · test] --> WI[web-image<br/>build + push GHCR]
  DQ[dashboard-quality<br/>lint · typecheck · test] --> DI[dashboard-image<br/>build + push GHCR]
  BQ[backend-quality<br/>gofmt · vet · golangci · test] --> BI[backend-image<br/>build + push GHCR]
  DB[deploy-bundle<br/>artifact compose + .env.example]
  WI --> D[deploy<br/>scp → /opt/masterpro<br/>pull · up · revalidate · smoke]
  DI --> D
  BI --> D
  DB --> D
```

- Jalur **web**, **dashboard**, dan **backend** berjalan **paralel dan independen** dalam **satu workflow** (`masterpro.yml`). `deploy-bundle` juga paralel sejak awal. Filter path per aplikasi hanya boleh ditambahkan bila job `deploy` tetap berjalan ketika job image dilewati (jebakan `needs` pada job yang di-skip); keputusan di PR A1.
- **Pull request** → quality + build image (tanpa push) sebagai *build test*.
- **Push ke `main`** → quality + build + push ke GHCR (`:<sha>` & `:latest`) untuk **tiga image** (`masterpro-web`, `masterpro-dashboard`, `masterpro-backend`) + deploy (environment `production`).
- Artifact hanya berisi `docker-compose.prod.yml` dan `.env.example` (**tanpa secret**). File `.env` dibuat di runner dari GitHub Secrets/Variables lalu dikirim langsung via `scp` dengan izin `600`.

### 16.2 GitHub Secrets & Variables

| Nama                                                                                               | Jenis    | Isi                                                                         |
| -------------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------- |
| `VPS_HOST`, `VPS_PORT`, `VPS_USER`                                                           | Secret   | Alamat & user SSH deploy (disarankan user non-root anggota grup `docker`) |
| `VPS_SSH_KEY`                                                                                    | Secret   | Private key deploy (ed25519)                                                |
| `VPS_KNOWN_HOSTS`                                                                                | Secret   | Output `ssh-keyscan` VPS yang sudah diverifikasi                          |
| `POSTGRES_PASSWORD`, `JWT_SECRET`, `S3_ACCESS_KEY`, `S3_SECRET_KEY`, `REVALIDATE_SECRET` | Secret   | Nilai rahasia aplikasi                                                      |
| `DOMAIN`, `DASHBOARD_DOMAIN`                                                   | Variable | `masterpro.co.id`, `agen.masterpro.co.id`      |

Langkah membuat setiap nilai ada di `README.md` → *GitHub Secrets & Variables*.

### 16.3 `.github/workflows/masterpro.yml`

File workflow adalah sumber kebenaran (divalidasi `actionlint`). Ringkasan job:

| Job                                    | Kapan                                     | Isi                                                                                                                                                                                                                                                                    |
| -------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `meta`                               | selalu                                    | registry `ghcr.io/<owner-lowercase>`, tag = SHA commit                                                                                                                                                                                                               |
| `web-quality` / `dashboard-quality`  | selalu                                    | `pnpm install --frozen-lockfile`, `lint`, `typecheck` (`next typegen && tsc`)                                                                                                                                                      |
| `backend-quality`                    | selalu                                    | service Postgres 17, `gofmt`, `go vet`, golangci-lint v2.15, `go test -race` (+ test integrasi via `TEST_DATABASE_URL`)                                                                                                                                        |
| `web-image` / `dashboard-image` / `backend-image` | setelah quality masing-masing | Buildx + cache GHA; PR: build saja; `main`: push `:<sha>` & `:latest` ke GHCR (tiga repositori image); `NEXT_PUBLIC_*` sebagai build-arg per image |
| `deploy-bundle`                      | paralel                                   | validasi `docker compose -f docker-compose.prod.yml config`, upload artifact (compose + `.env.example`)                                                                                                                                                            |
| `deploy`                             | push `main`, environment `production` | `.env` dari Secrets (izin 600, salinan `.env.previous`), `scp` ke `/opt/masterpro`, login GHCR, `pull` + `up -d`, tunggu `healthy`, `image prune`, revalidasi ISR **seluruh situs web** (`{"all": true}`), smoke test `/api/v1/health`, `/` (web) serta `https://agen…/` dan `https://agen…/api/v1/health` (dashboard) |

> Versi mayor action patokan per Okt 2026; perbarui lewat PR bila ada peringatan deprecation runtime.

---

## 17. Operasional

### 17.1 Deploy Pertama (sekali)

1. VPS tujuan (RAM lapang, lihat §19 R-01) dengan Docker Engine + Compose plugin dan **Traefik yang sudah berjalan** (container `Traefik-Proxy`, network `traefik-network`, entrypoint `websecure`, certresolver `letsencrypt` dengan TLS challenge); firewall hanya membuka 22, 80, 443.
2. Buat user `deploy` (grup `docker`), pasang public key, lalu sebagai root: `install -d -m 750 -o deploy -g deploy /opt/masterpro`. Isi semua Secrets/Variables §16.2.
3. DNS: `A masterpro.co.id`, `A www`, `A agen` → IP VPS (harus sudah aktif saat deploy pertama; bila lewat Cloudflare, awan abu-abu dulu sampai sertifikat terbit karena TLS challenge).
   - Email (SPF/DMARC): aplikasi v1 tidak mengirim email, tetapi domain dipakai untuk mailbox `info@`/`security@`. Tanpa rekaman ini email domain mudah dipalsukan dan deliverability turun.
     - Domain **tidak** dipakai mengirim email: `TXT @ "v=spf1 -all"` dan `TXT _dmarc "v=DMARC1; p=reject; adkim=s; aspf=s"`.
     - Memakai penyedia email (mis. Google Workspace): `TXT @ "v=spf1 include:_spf.google.com ~all"` (sesuaikan penyedia), aktifkan DKIM dari penyedia, lalu mulai dengan `TXT _dmarc "v=DMARC1; p=none; rua=mailto:<alamat laporan>"` dan naikkan ke `quarantine`/`reject` setelah laporan bersih.
     - Rekaman DNS diterapkan manual di panel DNS (registrar/Cloudflare); cek dengan `dig TXT masterpro.co.id` dan `dig TXT _dmarc.masterpro.co.id`.
4. Merge ke `main` → pipeline deploy.
5. Seed admin: `docker compose -f docker-compose.prod.yml exec -e SEED_ADMIN_NAME=.. -e SEED_ADMIN_EMAIL=.. -e SEED_ADMIN_PASSWORD=.. mp-backend /app/seed`. Admin mengganti password setelah login pertama. (`/app/seed demo` ditolak di produksi.)

### 17.2 Rollback

Di VPS: ubah `IMAGE_TAG` di `/opt/masterpro/.env` ke SHA sebelumnya (atau `cp .env.previous .env`) → `docker compose -f docker-compose.prod.yml up -d --wait`. Migrasi DB harus *backward compatible* satu versi (expand → migrate → contract) agar rollback aman.

### 17.3 Backup

- Cron harian 02:00 WIB di host: `pg_dump -Fc` dari container postgres → `/opt/masterpro/backups/db-YYYYMMDD.dump` (simpan 14 hari).
- Data komisi, ledger, payout, dan nomor invoice adalah **data keuangan**: dump harian wajib, retensi minimal sesuai kebutuhan akuntansi (**[KONFIRMASI KLIEN]**), dan uji restore memverifikasi `SUM(commission_entries) = SUM(sales.gross_commission)`.
- Sinkronisasi harian bucket `masterpro-media` (mis. `rclone sync`) dan file dump ke storage di luar VPS.
- Uji restore minimal sebulan sekali.

### 17.4 Pemantauan

Uptime monitor eksternal untuk `/api/v1/health`, `/`, dan `https://agen.masterpro.co.id/`; alarm disk > 80%; `docker stats` berkala.

### 17.5 Watermark foto lama (sekali jalan, PRP-19)

Foto asli dihapus setelah penggantinya tersimpan dan tidak bisa dikembalikan tanpa backup, jadi backup DB **dan** bucket `masterpro-media` wajib lebih dulu.

**Lewat GitHub (disarankan):** Actions → *Watermark foto lama* → *Run workflow* (`.github/workflows/watermark-foto-lama.yml`, antre dengan deploy).

1. Mode `cek`: hanya menghitung foto yang belum diberi watermark.
2. Mode `jalankan`: cek ruang disk → backup ke `/opt/masterpro/backups/watermark-<waktu UTC>/` (`db.dump` + folder `foto/`) → periksa backup → beri watermark → segarkan cache website. Backup gagal = berhenti sebelum foto disentuh. Log lengkap ada di `watermark.log` dalam folder backup; log Actions menyamarkan alamat foto.
3. Folder backup tidak dihapus otomatis. Hapus manual setelah hasilnya disetujui.

**Langsung di VPS:** backup manual, lalu `docker compose -f docker-compose.prod.yml exec mp-backend /app/api watermark-photos --dry-run`, kemudian perintah yang sama tanpa `--dry-run`.

Foto yang gagal dibiarkan apa adanya dan dicatat di log; perintah aman diulang.

**Mengembalikan foto asli:** salin `foto/` kembali ke bucket (`rclone copy`), pulihkan tabel `property_images` dari `db.dump` ke database sementara, lalu kembalikan `object_key`, `width`, `height`, `size_bytes`, dan `watermarked` per `id`. Jangan me-restore seluruh DB karena data setelah backup akan hilang.

Lokal: `docker compose exec backend go run ./cmd/api watermark-photos [--dry-run]`.

---

## 18. Konvensi Kolaborasi **[KETETAPAN]**

| Hal        | Aturan                                                                                                                                                                                  |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Branch     | `main` (produksi, terlindungi). Kerja di `feat/<scope>-<deskripsi>`, `fix/...`, `chore/...`, `docs/...`. Scope: `web`, `dashboard`, `api`, `db`, `infra`, `docs`. |
| Commit     | Conventional Commits: `feat(api): tambah endpoint ekspor properti`.                                                                                                                   |
| PR         | Wajib CI hijau + 1 approval. Deskripsi berisi: ringkasan, ID kebutuhan (mis. `PRP-03`), screenshot untuk UI, catatan migrasi. Squash merge.                                           |
| Docs-first | Perubahan kontrak API, skema DB, struktur folder, env, atau versi mayor → ubah `docs/*` dalam PR yang sama, sebelum kode.                                                            |
| Kode FE    | TypeScript `strict`, tanpa `any` (kecuali dengan komentar alasan); Server Component default, `"use client"` hanya bila perlu; tidak ada string UI hardcoded.                      |
| Kode BE    | `gofmt`, golangci-lint bersih; error dibungkus `apperror`; `context.Context` diteruskan sampai repository; tidak ada `panic` di jalur request.                                  |
| Test       | Fungsi murni FE (`kpr`, `format`, `whatsapp`) & service BE wajib ada unit test. Bug fix disertai test regresi.                                                                    |
| Secret     | Tidak pernah di-commit. `.env` ada di `.gitignore`.                                                                                                                                 |

## 19. Risiko & Pertanyaan Terbuka

### 19.1 Risiko

| ID   | Risiko                                                                                                                                       | Mitigasi                                                                                                                                                                                                                                                                                           |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R-01 | **Konflik port 80/443 dengan VPS existing.** VPS `srv1828434` memakai Nginx host di 80/443 dengan RAM ~4 GB yang sudah memakai swap. | **Diputuskan:** MasterPro di-deploy ke VPS lain (RAM lapang) yang sudah memakai Traefik (`Traefik-Proxy`). Compose produksi tidak membawa Traefik sendiri dan bergabung ke `traefik-network`; semua service diberi awalan `mp-` agar tidak bentrok dengan project lain di network itu. |
| R-02 | RustFS baru GA (Sep 2026).                                                                                                                   | Pin versi, backup harian off-server, uji restore. Klien S3 standar (minio-go) memudahkan pindah ke penyedia S3 lain.                                                                                                                                                                               |
| R-03 | Build Next.js tanpa API menghasilkan halaman kosong sementara.                                                                               | Revalidasi `{"all": true}` otomatis pasca-deploy (§16.3); halaman juga beregenerasi sendiri sesuai `revalidate`.                                                                                                                                                                              |
| R-04 | Spam klik/view menggelembungkan popularitas.                                                                                                 | Rate limit per IP + dedup 30 menit.                                                                                                                                                                                                                                                                |
| R-05 | Versi Inggris (`/en`) ditunda.                                                                                               | Keputusan produk: v1 hanya bahasa Indonesia (§9.1). v2: routing bahasa, kamus EN, dan field konten EN opsional. | | R-06 | **Skema jaringan agen belum dikonfirmasi legal** (ditunda di Lampiran A). Referral + sharing profit bergaya jaringan dapat berisiko regulasi. | Konfirmasi legal sebelum go-live Sprint B; skema ada di konstanta backend sehingga mudah diubah; snapshot `rates_snapshot` menjaga riwayat. |
| R-07 | **Kesalahan hitung uang tidak terdeteksi** (ledger, pembulatan, sharing profit). | Mesin komisi murni dengan unit test wajib (§7.8), invarian total entri = komisi kotor, integer rupiah, ledger tak-berubah, uji restore memeriksa jumlah (§17.3). |
| R-08 | **Pindah ke subdomain memutus sesi dan tautan lama.** | 301 dari `/dashboard/*`; pengguna login ulang sekali; cookie host-only; umumkan ke agen sebelum rilis A2. |
| R-09 | **Kebocoran kontak pemilik ke publik** (A9). | DTO publik terpisah + test yang gagal bila `owner_*` muncul; tidak dimasukkan ke JSON-LD/sitemap/llms (§8). |

### 19.2 Pertanyaan untuk MasterPro

1. Apakah listing agen perlu **persetujuan admin** sebelum tayang?
2. Data kontak final: nomor WhatsApp admin, email, alamat kantor, akun media sosial, email `security.txt`.
3. Isi landing program agen: teks keuntungan, fasilitas management fee, FAQ, dan **nomor WhatsApp admin** untuk CTA (isi halaman Daftar Agen v1.0 dipindahkan ke sini).
4. ~~Batas tier komisi~~ — **gugur** di v1.1 (komisi 3% flat per sisi, §7.8). Masih terbuka: apakah ada tarif khusus daerah.
5. Default simulasi KPR (bunga, DP, tenor) — apakah mengikuti salah satu bank partner?
6. File logo resmi partner bank + izin penggunaan; varian logo MasterPro putih/monokrom (SVG).
7. Apakah listing berstatus *Terjual/Tersewa* ingin tetap ditampilkan publik sebagai portofolio (v1: tidak)?
8. Wilayah operasional utama (untuk default lokasi & konten SEO).
9. Identitas perusahaan dan format nomor invoice resmi (sementara: §7.10); retensi data keuangan; konfirmasi legal skema jaringan agen.

### 19.3 Keputusan Penyusun v1.1 yang Perlu Dikonfirmasi Tim **[KONFIRMASI TIM]**

Butir di bawah menutup celah antara PRD v1.0 dan program agen (Lampiran A). Semuanya sudah ditulis di dokumen ini sebagai default; ubah di sini bila tim tidak setuju.

| # | Keputusan (default) | Bagian |
| - | ------------------- | ------ |
| 1 | Dua host sama-origin: `…/api` di-route ke backend pada `masterpro.co.id` **dan** `agen.masterpro.co.id`; cookie host-only; CORS hanya untuk tombol akun di header website (**disetujui 30 Des 2026**) | §10.1, §10.5, §15.1 |
| 2 | Ringkasan di `/home`, login di `/login`, modul lain di root subdomain; landing di `/` | §6, §10.1 |
| 3 | `masterpro-web` dan `masterpro-dashboard` tanpa paket bersama (komponen primitif disalin) | §10.2 |
| 4 | Simulator B9 memanggil endpoint backend (satu sumber rumus), bukan duplikasi rumus di FE | §6.7, API.md §7.10 |
| 5 | **Dikonfirmasi.** Urutan pembulatan: `floor`, `fee = side − agent`, perusahaan = sisa | §7.8 |
| 6 | **Dikonfirmasi.** Saldo sharing profit dihitung dari `sharing_profit_ledger`. Entri `sharing` mencatat nilai per penjualan. | §7.10 |
| 7 | **Dikonfirmasi untuk B1 dan B7.** Agen closing harus `aktif` atau Perusahaan/Admin. Leader `nonaktif` tetap mengakumulasi referral dan sharing. Akun agen yang keluar dinonaktifkan dan semua sesinya dicabut. | §7.9 |
| 8 | **Dikonfirmasi.** Koreksi diizinkan bila agen belum pernah menjadi agen listing/closing pada `sales` mana pun. Status listing lama dan transaksi member tidak dihitung. | A6, API.md §16.3 |
| 9 | **Dikonfirmasi untuk B1:** status listing terkunci bila ada penjualan (`PROPERTY_HAS_SALE`). **Celah Lampiran A:** belum ada pembatalan/koreksi penjualan; disarankan sprint lanjutan dengan entri pembalik (reversal), bukan edit ledger | §7.2, §4.2 |
| 10 | **Dikonfirmasi.** Satu invoice per jenis komisi. Urut harian mengikuti tanggal pencatatan di WIB. Urut keseluruhan terus naik. | §7.10, §13.6 |
| 11 | **Dikonfirmasi untuk B6.** Gunakan `signintech/gopdf` untuk membuat PDF di backend Go. | §11 |
| 12 | Halaman Daftar Agen (rekrutmen) di website **dihapus** (bukan sekadar disembunyikan). **Diperbarui 24 Des 2026 (PM):** website kembali punya halaman *Agen* `/agen` sebagai **direktori** agen aktif + jumlah listing jual/sewa; rekrutmen tetap di landing agen | §5.5, §5.5.1 |
| 13 | `agents.status` disinkronkan dengan `users.status` untuk aktif/nonaktif; `keluar` hanya lewat aksi B7 | §7.9, API.md §16 |
| 14 | Backend menghubungi website melalui hostname Docker `mp-web`; env baru `DASHBOARD_DOMAIN`, `NEXT_PUBLIC_DASHBOARD_URL`, `NEXT_PUBLIC_WEB_URL`, `APP_TIMEZONE`. **Dikonfirmasi untuk B6:** identitas di PDF adalah PT Persada Properti Indonesia (Masterpro), Kompleks Ruko KBC Tunas Batam Centre A5 No. 3, Kel. Belian, Kec. Batam Kota, Kota Batam, Kepulauan Riau. | §14 |
| 15 | **Bahasa Indonesia saja (17 Des 2026).** Website dan dashboard berbahasa Indonesia tanpa routing bahasa (tanpa `[locale]`, prefix `/id`, `proxy.ts`, pengalih bahasa, `hreflang`, `en.ts`); URL website `/`, `/properti`, `/properti/{slug}`. Versi Inggris ditunda ke v2 (R-05). Struktur FE diratakan: `lib/config.ts`, `lib/utils.ts`, `lib/api.ts` (+ `lib/api-server.ts` di web), komponen dipindah ke halaman pemakainya | §5.0, §9.1, §12 |
| 16 | **Siklus listing & komisi per properti (17 Des 2026).** Status dipecah menjadi Publikasi (Draf→Publish, tak terbalik), Penayangan (Tayang/Sembunyikan), dan Status properti (Terbuka/Terjual-Tersewa/Nonaktif); skema komisi per properti (kotor, pembagian sisi, bagian agen, dalam basis point); toggle Publik/Privat per field; jenis properti Soho/Gudang/Villa; data primary developer; modul Audit Trail. Terjual final; Nonaktif semula boleh dibuka kembali, **sejak 24 Des 2026 Nonaktif juga final** (keputusan PM, §7.2); daftar field privat default dan aturan field Soho/Gudang/Villa masih **[KONFIRMASI TIM]** | §6.5, §7.1, §7.2, §7.8, §7.11, §7.12 |

## 20. Tahapan Pengerjaan

| Fase             | Keluaran                                                                                           |
| ---------------- | -------------------------------------------------------------------------------------------------- |
| 0. Fondasi       | Repo & struktur, compose lokal, CI quality, migrasi skema, seed referensi, desain Stitch disetujui |
| 1. Backend inti  | Auth, user, agent, reference, property CRUD + gambar, publik API, ekspor Excel                     |
| 2. Dashboard     | Login, shell, properti (list/form/foto/status), agen, pengguna, akun, ringkasan                    |
| 3. Website       | Layout global, Beranda, Katalog, Detail, Daftar Agen, i18n, SEO files                              |
| 4. Infra & rilis | Compose prod + Traefik, pipeline deploy, backup, uji performa & aksesibilitas, UAT klien, go-live  |
| 5. Sprint A — fondasi & akuisisi agen (v1.1) | Urutan disarankan: **A1** pecah repo + CI/CD 3 image → **A2** subdomain + redirect 301 + sesi → **A3/A4** landing & CTA WhatsApp → migrasi `000003`–`000004` → **A5–A8** jaringan leader–member → **A9** listing agen lain + `owner_*` |
| 6. Sprint B — transaksi & komisi (v1.1) | **B2** mesin komisi + unit test (lebih dulu, tanpa UI) → migrasi `000005` → **B1** tandai terjual → **B3/B4** ringkasan agen & leader → migrasi `000006` → **B5/B6** payout & invoice PDF → **B7** agen keluar → **B8** laporan → **B9** simulator. Konfirmasi legal skema jaringan (R-06) sebelum go-live |

---

## Lampiran A. Program Agen, Jaringan Leader & Komisi (rincian)

> Lampiran ini memuat isi dokumen pendamping `PRD-AGEN.md` (20 November 2026) yang kini digabung ke dokumen ini sehingga hanya ada satu PRD. Ringkasan bakunya ada di §6.7 dan §7.8–7.10; bila ada perbedaan, **bagian bernomor di atas yang berlaku** (sudah menyelesaikan konflik dengan v1.0: PRD Agen menang). ID kebutuhan `A1`–`A9` dan `B1`–`B9` dipakai di §6.7 dan §20.

### Ringkasan & ruang lingkup

Sprint berikutnya menerapkan model bisnis agen MasterPro: rekrutmen agen freelance lewat `agen.masterpro.co.id`, jaringan leader–member satu tingkat, serta perhitungan komisi, referral, dan sharing profit otomatis di dashboard.

Yang sudah ada (v1): katalog publik (beranda, daftar properti, detail properti), dashboard dengan login/logout admin dan agen, pengelolaan properti oleh agen dan admin, pengelolaan akun oleh admin, serta pengaturan akun.

Yang ditambahkan di sprint ini:

- Pemisahan repo menjadi web, dashboard, dan backend, dengan dashboard pindah ke subdomain `agen.masterpro.co.id`.
- Landing page program agen dengan CTA pendaftaran via WhatsApp.
- Struktur leader–member yang diatur admin (sponsoring dan distribusi).
- Penandaan properti terjual dan mesin komisi per sisi transaksi.
- Sharing profit untuk leader dengan batas penarikan Rp100 jt omset.
- Pencatatan pembayaran komisi dan invoice otomatis di dashboard.

Proses di luar sistem (tetap manual): pendaftaran agen via WhatsApp, laporan penjualan agen ke admin via WhatsApp, dan pengajuan penarikan komisi ke admin.

### Struktur proyek & domain

Repo dipecah menjadi tiga aplikasi dalam satu monorepo dengan satu workflow CI/CD.

```
.
├── .github/workflows/masterpro.yml
├── masterpro-web
├── masterpro-dashboard
└── masterpro-backend
```

| Aplikasi | Domain | Pengguna | Isi |
| --- | --- | --- | --- |
| masterpro-web | masterpro.co.id | Calon pembeli (publik) | Katalog properti, detail properti |
| masterpro-dashboard | agen.masterpro.co.id | Calon agen, agen, admin | Landing page program agen + dashboard admin/agen |
| masterpro-backend | (API) | Web dan dashboard | Go (Gin, GORM), PostgreSQL, mesin komisi |

Catatan teknis:

- `masterpro.yml` membangun tiga image ke GHCR dan men-deploy ke VPS lewat Traefik yang sudah ada; tambahkan router untuk `agen.masterpro.co.id`.
- Dashboard pindah dari `masterpro.co.id/dashboard` ke subdomain: sesuaikan domain cookie/JWT, CORS, dan redirect dari URL lama.
- API publik untuk masterpro-web tidak boleh mengirim data kontak pemilik properti sama sekali (lihat bagian Listing).

### Landing page agen.masterpro.co.id

Halaman depan `agen.masterpro.co.id` mempromosikan program agen dan mengarahkan calon agen mendaftar lewat WhatsApp admin.

Konten wajib:

1. **Program agen MasterPro**: alur kerja agen freelance (100% freelance, tanpa jalur in-house) bernaung di bawah lisensi resmi MasterPro, mulai dari pendaftaran, pemasaran listing/pembeli, pendampingan transaksi, hingga pencairan komisi.
2. **Skema komisi**: komisi kotor 3% dari harga jual; agen mendapat 80% dari sisinya (listing 20% + closing 60% dari komisi kotor, atau 80% bila listing dan closing sendiri). Tampilkan contoh angka rumah Rp1 M.
3. **Jaringan leader**: komisi referral (5% dari komisi kotor sisi member) dan sharing profit (1% dari akumulasi omset member, cair mulai Rp100 jt omset).
4. **Fasilitas dari management fee**: notaris (akad/balik nama), perbankan untuk KPR, proses jual beli, lisensi, training, koneksi ke developer dan bank.
5. **CTA Daftar** yang membuka WhatsApp admin dengan template pesan.

Template pesan WhatsApp (usulan):

> Halo Admin MasterPro, saya ingin mendaftar menjadi agen. Nama: … Domisili: … Sponsor (jika ada): …

Kolom sponsor di template membantu admin langsung tahu jalur sponsoring atau distribusi.

Sprint B: simulator komisi interaktif (input harga properti → rincian komisi agen dan leader) yang memakai rumus yang sama dengan backend.

### Pendaftaran agen & struktur leader–member

Setiap agen adalah member dari tepat satu leader; leader generasi pertama dianggap member dari perusahaan.

Alur pendaftaran:

1. Calon agen menghubungi admin lewat WhatsApp dari landing page.
2. Admin bertanya "Apakah kamu ada sponsor?"
3. Admin membuat akun agen di dashboard dan memilih leader-nya:
   - **Sponsoring**: leader = agen sponsor yang disebut calon agen.
   - **Distribusi**: tanpa sponsor, admin memilih leader berdasarkan keputusan bisnis.
   - **Generasi pertama**: admin menetapkan agen tanpa leader (leader = perusahaan).
4. Admin mengirim kredensial akun ke agen lewat WhatsApp.

Aturan:

- "Leader" bukan role terpisah: setiap agen yang punya member adalah leader.
- Perhitungan hanya satu layer: leader hanya menerima dari member langsungnya, bukan dari member milik member-nya.
- Koreksi leader diizinkan apabila agen belum tercatat sebagai agen listing atau closing di transaksi penjualan. Status listing lama **Terjual** dan transaksi member-nya tidak ikut dihitung (A6).
- Setiap pemilihan dan pemindahan leader wajib lewat dialog konfirmasi admin yang menampilkan nama agen dan nama leader tujuan.
- Setiap penetapan dan koreksi leader dicatat di log (siapa, kapan, dari siapa ke siapa).
- Saat migrasi, agen yang sudah ada ditempatkan di bawah perusahaan sampai data sponsor yang valid tersedia. Perubahan berikutnya mengikuti aturan koreksi leader (A6).
- Fitur kode redeem dari briefing awal **dihapus**; penempatan member sepenuhnya oleh admin.

### Skema komisi

Komisi kotor = 3% × harga jual properti di listing, lalu dibagi per sisi: listing 25% dan closing 75%, masing-masing dihitung sendiri.

> *[Konten sematan pada PRD asli: diagram pembagian komisi kotor per sisi, rumah Rp1 M. Tidak ikut tersalin; angkanya ada pada tabel di bawah.]*

Bila agen sisi itu generasi pertama, atau sisi dikerjakan admin, porsi kotak berwarna (di diagram) masuk ke perusahaan.

Aturan per sisi:

1. Sisi dikerjakan **admin/perusahaan** → seluruh porsi sisi itu masuk perusahaan.
2. Sisi dikerjakan **agen** → 80% untuk agen; 20% menjadi management fee yang dibagi:
   - 71% pendapatan bersih perusahaan;
   - 25% komisi referral untuk leader agen sisi itu;
   - 4% sharing profit untuk leader agen sisi itu (masuk saldo, lihat bagian Sharing profit).
3. Agen sisi itu **generasi pertama** → referral dan sharing profit masuk perusahaan.
4. Agen listing sudah **keluar** saat properti terjual → sisi listing diperlakukan seperti sisi perusahaan.

Karena dihitung per sisi, leader yang bertransaksi bersama member-nya tidak butuh aturan khusus: referral dan sharing dari sisi leader naik ke leader di atasnya (atau perusahaan), sisi member masuk ke leader-nya.

#### Rincian per sisi (rumah Rp1 M, komisi kotor Rp30 jt)

| Komponen | Sisi closing (Rp22,5 jt) | Sisi listing (Rp7,5 jt) | Total | % komisi kotor |
| --- | --- | --- | --- | --- |
| Agen (80%) | Rp18.000.000 | Rp6.000.000 | Rp24.000.000 | 80% |
| Pendapatan bersih perusahaan (71% fee) | Rp3.195.000 | Rp1.065.000 | Rp4.260.000 | 14,2% |
| Referral leader (25% fee) | Rp1.125.000 | Rp375.000 | Rp1.500.000 | 5% |
| Sharing profit leader (4% fee) | Rp180.000 | Rp60.000 | Rp240.000 | 0,8% |

#### Kasus transaksi (rumah Rp1 M)

| Kasus | Agen listing | Agen closing | Leader listing | Leader closing | Perusahaan |
| --- | --- | --- | --- | --- | --- |
| Agen sama (punya leader) | Rp24 jt (gabungan) | — | Rp1,5 jt + sharing Rp240 rb (satu leader) | — | Rp4,26 jt |
| Agen berbeda, leader berbeda | Rp6 jt | Rp18 jt | Rp375 rb + sharing Rp60 rb | Rp1,125 jt + sharing Rp180 rb | Rp4,26 jt |
| Admin listing, agen closing | — | Rp18 jt | — | Rp1,125 jt + sharing Rp180 rb | Rp10,695 jt |
| Agen listing, admin closing | Rp6 jt | — | Rp375 rb + sharing Rp60 rb | — | Rp23,565 jt |
| Admin listing & closing | — | — | — | — | Rp30 jt |
| Agen generasi pertama, listing & closing | Rp24 jt (gabungan) | — | — | — | Rp6 jt |

Setiap baris berjumlah Rp30 jt.

Aturan implementasi:

- Simpan snapshot harga, persentase, dan leader setiap sisi di transaksi, agar perubahan kebijakan atau status agen tidak mengubah riwayat.
- Hitung dalam rupiah bulat; referral dan sharing dihitung dulu, pendapatan bersih perusahaan = sisa, agar tidak ada selisih pembulatan. Ikuti urutan pembulatan ke bawah yang dikonfirmasi di §7.8.
- Properti sewa tidak menghasilkan komisi.

### Sharing profit

Leader mendapat 1% dari akumulasi omset member langsungnya, dan baru bisa menarik saat akumulasi itu ≥ Rp100 jt (setara saldo Rp1 jt).

- **Omset agen** = bagian 80% yang diterima agen dari sisinya (Rp18 jt untuk closing, Rp6 jt untuk listing pada rumah Rp1 M).
- **Akumulasi omset** leader = jumlah omset semua member langsung, tanpa batas periode dan tanpa reset. Omset leader sendiri tidak dihitung.
- **Saldo sharing profit** = 1% × akumulasi omset (sama dengan 4% dari management fee).
- **Syarat tarik**: akumulasi omset saat penarikan ≥ Rp100 jt.
- **Boleh sebagian**, maksimal sebesar saldo. Setelah ditarik: akumulasi omset baru = akumulasi lama − (jumlah tarikan ÷ 1%).
- Kalau akumulasi baru < Rp100 jt, penarikan terkunci sampai kembali ≥ Rp100 jt.

Contoh:

| Akumulasi omset | Ditarik | Akumulasi sesudah | Bisa tarik lagi? |
| --- | --- | --- | --- |
| Rp150 jt | Rp1 jt | Rp50 jt | Tidak, tunggu ≥ Rp100 jt |
| Rp300 jt | Rp1 jt | Rp200 jt | Ya |
| Rp150 jt | Rp1,5 jt | Rp0 | Tidak |

Saldo tetap tertahan selama leader masih berstatus agen, meski lama tidak ada transaksi. Saldo hanya dialihkan ke perusahaan bila leader keluar (lihat bagian berikut). Laporan admin perlu menampilkan total saldo sharing profit tertahan sebagai kewajiban perusahaan.

### Status agen & aturan agen keluar

Sistem membedakan agen yang sekadar tidak aktif dari agen yang resmi keluar, karena hanya status keluar yang mengalihkan saldo ke perusahaan.

| Status | Arti | Akibat ke komisi |
| --- | --- | --- |
| Aktif | Agen normal | Semua hak berjalan |
| Nonaktif | Dinonaktifkan sementara oleh admin | Tidak ada yang hangus; saldo tetap tertahan |
| Keluar | Resmi mengundurkan diri atau dikeluarkan (dicatat dengan tanggal keluar) | Lihat tabel di bawah |

Komisi listing dan closing adalah hasil kerja agen. Sebaliknya, komisi referral dan sharing profit adalah reward perusahaan bagi agen yang ikut skema jaringan. Karena itu agen yang keluar atau dikeluarkan kehilangan seluruh reward yang belum ditarik dan tidak menerima reward baru.

Saat agen berstatus keluar:

| Hak | Perlakuan |
| --- | --- |
| Komisi closing dari penjualan sebelum tanggal keluar | Tetap dicairkan |
| Komisi listing dari properti yang terjual sebelum tanggal keluar | Tetap dicairkan |
| Komisi listing dari properti yang terjual setelah tanggal keluar | Sisi listing masuk perusahaan |
| Komisi referral yang belum ditarik | Dialihkan ke perusahaan |
| Saldo sharing profit yang belum ditarik | Dialihkan ke perusahaan |
| Member-member agen tersebut | Leader-nya menjadi perusahaan (setara generasi pertama); referral dan sharing dari mereka selanjutnya masuk perusahaan |

Listing milik agen yang keluar tetap tayang dan diambil alih admin:

- Di masterpro.co.id, listing tampil atas nama admin/MasterPro.
- Di dashboard, listing diberi penanda "Takeover dari [nama agen] (keluar [tanggal])" agar riwayatnya jelas.
- Saat properti itu terjual, sisi listing dihitung sebagai sisi perusahaan.
- Data model: simpan `original_listing_agent_id` dan `taken_over_at`, sedangkan `listing_agent_id` menjadi null (admin).

Aksi "keluarkan agen" bersifat permanen, jadi admin wajib melewati dialog konfirmasi yang merangkum jumlah yang akan dialihkan ke perusahaan dan jumlah member yang terdampak.

Saat aksi dikonfirmasi, akun agen langsung dinonaktifkan dan semua sesi login dicabut.

### Listing, visibilitas & penjualan

Agen dapat melihat listing aktif agen lain lengkap dengan kontak pemiliknya, tetapi kontak pemilik tidak pernah sampai ke publik.

Status listing: aktif, disembunyikan/nonaktif, terjual (jual), tersewa (sewa).

| Aksi | Agen | Admin |
| --- | --- | --- |
| Tambah, edit, ubah status listing sendiri | Ya | Ya |
| Lihat listing aktif agen lain + info agen listing + kontak pemilik | Ya | Ya |
| Lihat listing nonaktif agen lain | Tidak | Ya |
| Lihat dan edit semua listing, filter per agen | Tidak | Ya |
| Tandai terjual dan menetapkan agen closing | Tidak | Ya |
| Melihat kontak pemilik di masterpro.co.id | Tidak berlaku (publik tidak pernah melihat) | Tidak berlaku |

Alur penjualan:

1. Agen melaporkan penjualan ke admin lewat WhatsApp (di luar sistem).
2. Admin membuka listing, memilih **Tandai terjual**, lalu memilih agen closing (atau "Perusahaan/Admin") dan tanggal terjual.
3. Sistem mengambil harga jual listing saat itu sebagai dasar komisi, menampilkan pratinjau pembagian komisi, lalu meminta konfirmasi.
4. Setelah dikonfirmasi, sistem mencatat transaksi dan entri komisi untuk setiap penerima.

Pada listing terjual, admin melihat agen listing, agen closing, harga, tanggal, dan rincian komisi.

### Penarikan & invoice

Semua jenis komisi ditarik lewat pengajuan manual ke admin; sistem mencatat pembayaran dan menerbitkan invoice yang muncul di dashboard agen.

1. Agen mengajukan penarikan ke admin di luar sistem (WhatsApp).
2. Admin membuka saldo agen di dashboard: komisi listing, closing, referral, dan sharing profit yang belum dibayar.
3. Admin memilih entri atau jumlah yang dibayar. Untuk sharing profit, sistem menolak bila akumulasi omset < Rp100 jt atau jumlah > saldo.
4. Admin mentransfer di luar sistem, lalu mencatat pembayaran (tanggal, metode, catatan).
5. Sistem menerbitkan invoice bernomor otomatis berisi rincian entri yang dibayar, dan invoice tampil di dashboard agen.

Format nomor invoice (sementara, sampai ada format resmi):

```
TANGGAL/URUT-HARIAN/URUT-KESELURUHAN/PERUNTUKAN/MASTERPRO
```

Contoh: `20261120/003/0127/CLOSING/MASTERPRO` = invoice ke-3 pada 20 November 2026, ke-127 sejak awal, untuk komisi closing.

- Tanggal ditulis YYYYMMDD agar nomor mudah diurutkan.
- Urut harian kembali ke 001 setiap hari; urut keseluruhan tidak pernah direset.
- Peruntukan: LISTING, CLOSING, REFERRAL, atau SHARING. Karena peruntukan ada di nomor, satu invoice hanya untuk satu jenis komisi; penarikan beberapa jenis sekaligus menerbitkan beberapa invoice.
- Nomor dibuat oleh backend dalam satu transaksi database agar tidak ada nomor ganda.

Dashboard agen menampilkan:

- Ringkasan saldo per jenis komisi (belum dibayar dan sudah dibayar).
- Log komisi per transaksi: properti, sisi, jenis (listing/closing/referral/sharing), jumlah, status.
- Untuk leader: daftar member, akumulasi omset member, saldo sharing profit, dan sisa menuju Rp100 jt.
- Daftar invoice yang bisa diunduh (PDF).

Dashboard admin menampilkan pendapatan bersih perusahaan, total komisi terutang ke agen, dan total saldo sharing profit tertahan.

### Model data (usulan)

Komisi disimpan sebagai ledger: setiap penjualan menghasilkan baris-baris entri yang tidak diubah, sehingga saldo dan laporan selalu bisa ditelusuri.

| Tabel | Kolom penting | Catatan |
| --- | --- | --- |
| `agents` | `user_id`, `leader_id` (null = perusahaan), `join_method` (sponsoring/distribusi/generasi_pertama), `status` (aktif/nonaktif/keluar), `exited_at` | Satu leader per agen |
| `leader_change_logs` | `agent_id`, `from_leader_id`, `to_leader_id`, `changed_by`, `changed_at`, `reason` | Untuk koreksi salah input |
| `properties` | `listing_agent_id` (null = admin), `offer_type` (jual/sewa), `price`, `owner_name`, `owner_phone`, `status` | `owner_*` tidak pernah ada di API publik |
| `sales` | `property_id`, `price_snapshot`, `gross_commission`, `listing_agent_id`, `closing_agent_id`, `listing_leader_id`, `closing_leader_id`, `rates_snapshot` (JSON), `sold_at`, `created_by` | Snapshot saat terjual |
| `commission_entries` | `sale_id`, `side` (listing/closing), `beneficiary_type` (agen/perusahaan), `agent_id`, `kind` (agent/referral/sharing/company_net/company_side), `amount`, `status` (unpaid/paid/forfeited), `payout_id` | Satu baris per penerima per sisi |
| `sharing_profit_ledger` | `leader_id`, `sale_id` atau `payout_id`, `omset_delta` (+ dari penjualan, − dari penarikan) | Akumulasi = SUM(`omset_delta`) |
| `payouts` | `agent_id`, `amount`, `paid_at`, `method`, `note`, `invoice_no`, `created_by` | Satu payout = satu invoice |

Unit test wajib untuk mesin komisi: keenam kasus di bagian Skema komisi, agen generasi pertama, agen listing yang sudah keluar, pembulatan, serta penarikan sharing profit sebagian dan penolakan di bawah Rp100 jt.

### User story per sprint

Pekerjaan dibagi dua sprint: Sprint A menyiapkan fondasi dan akuisisi agen, Sprint B membangun transaksi dan komisi.

#### Sprint A: fondasi & akuisisi agen

| ID | User story | Kriteria penerimaan |
| --- | --- | --- |
| A1 | Sebagai tim dev, saya ingin repo dipecah menjadi web, dashboard, backend dengan satu workflow CI/CD | Tiga image ter-build di GHCR; deploy lewat Traefik; `agen.masterpro.co.id` aktif dengan HTTPS |
| A2 | Sebagai pengguna lama, saya ingin URL `/dashboard` lama dialihkan ke subdomain baru | Redirect 301; login dan logout berjalan di subdomain |
| A3 | Sebagai calon agen, saya ingin memahami program agen dan skema komisi | Landing page memuat lima konten wajib dan contoh angka Rp1 M |
| A4 | Sebagai calon agen, saya ingin mendaftar lewat WhatsApp | CTA membuka WhatsApp admin dengan template pesan terisi |
| A5 | Sebagai admin, saya ingin menambah agen dan memilih leader-nya | Pilihan sponsoring/distribusi/generasi pertama; dialog konfirmasi menampilkan agen dan leader tujuan |
| A6 | Sebagai admin, saya ingin mengoreksi leader yang salah input | Hanya bisa bila agen belum punya transaksi; konfirmasi wajib; tercatat di log |
| A7 | Sebagai admin, saya ingin menyalin pesan kredensial akun untuk dikirim via WhatsApp | Tombol salin teks berisi URL login, username, password sementara |
| A8 | Sebagai admin, saya ingin melihat struktur leader–member | Daftar agen dengan leader-nya; filter per leader; jumlah member |
| A9 | Sebagai agen, saya ingin melihat listing aktif agen lain beserta agen listing dan kontak pemilik | Listing nonaktif agen lain tidak tampil; API publik tidak memuat kontak pemilik |

#### Sprint B: transaksi & komisi

| ID | User story | Kriteria penerimaan |
| --- | --- | --- |
| B1 | Sebagai admin, saya ingin menandai properti terjual dan menetapkan agen closing | Pratinjau komisi sebelum konfirmasi; snapshot harga, persen, leader tersimpan |
| B2 | Sebagai tim dev, saya ingin mesin komisi per sisi yang teruji | Semua unit test di bagian Model data lulus; total entri = komisi kotor |
| B3 | Sebagai agen, saya ingin melihat ringkasan dan log komisi saya | Per jenis komisi, status dibayar/belum, per transaksi |
| B4 | Sebagai leader, saya ingin memantau member dan sharing profit saya | Akumulasi omset, saldo, sisa menuju Rp100 jt |
| B5 | Sebagai admin, saya ingin mencatat pembayaran komisi | Validasi syarat sharing profit; akumulasi omset berkurang sesuai rumus |
| B6 | Sebagai agen, saya ingin menerima invoice otomatis | Invoice bernomor tampil di dashboard dan bisa diunduh PDF |
| B7 | Sebagai admin, saya ingin mengeluarkan agen secara resmi | Dialog merangkum dana yang dialihkan; member pindah ke perusahaan; aturan tabel status keluar berlaku |
| B8 | Sebagai admin, saya ingin laporan komisi perusahaan | Pendapatan bersih, komisi terutang, saldo sharing tertahan, filter periode |
| B9 | Sebagai pengunjung, saya ingin landing page memuat simulator komisi | Hasil simulator sama dengan perhitungan backend |

### Ditunda & pertanyaan terbuka

Ditunda (bukan bagian sprint ini):

- Pajak penghasilan agen pada invoice.
- Konfirmasi legal atas skema jaringan agen.
- Komisi properti sewa.
- Pendaftaran agen, laporan penjualan, dan pengajuan penarikan di dalam aplikasi (tetap lewat WhatsApp).
- Input harga deal terpisah dari harga listing.
- Pemindahan leader untuk agen yang sudah punya transaksi.

Pertanyaan (sudah diputuskan):

- [ ] Listing milik agen yang keluar: tetap tayang dan dikelola admin, atau otomatis dinonaktifkan? Diputuskan: tetap tayang atas nama admin dengan penanda takeover (lihat bagian Status agen).
- [ ] Format nomor invoice: lihat format sementara di bagian Penarikan & invoice.
- [x] Identitas di PDF invoice: PT Persada Properti Indonesia (Masterpro), Kompleks Ruko KBC Tunas Batam Centre A5 No. 3, Kel. Belian, Kec. Batam Kota, Kota Batam, Kepulauan Riau.

> Struktur URL aplikasi agen mengikuti keputusan terbaru di PRD utama: landing program di `/`, ringkasan di `/home`, login di `/login`, dan modul lain di `/properties`, `/agents`, serta path root masing-masing. URL lama di subdomain dengan prefix `/dashboard/` dialihkan 301.
