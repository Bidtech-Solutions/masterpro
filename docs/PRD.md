# PRD — MasterPro v1.1

|                           |                                                                                                           |
| ------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Produk**          | MasterPro Real Estate — Website Katalog Properti + Dashboard + Program Agen & Komisi                     |
| **Domain**          | `masterpro.co.id` (publik), `agen.masterpro.co.id` (landing program agen + dashboard), `media.masterpro.co.id` (aset) |
| **Klien**           | MasterPro Real Estate                                                                                     |
| **Pelaksana**       | Tim Bidtech                                                                                               |
| **Versi dokumen**   | 1.1 (draft untuk review) — memasukkan program agen, jaringan leader & komisi ([`PRD-AGEN.md`](./PRD-AGEN.md))    |
| **Tanggal**         | 28 Oktober 2026 (v1.0) · 1 Desember 2026 (v1.1)                                                           |
| **Dokumen terkait** | [`PRD-AGEN.md`](./PRD-AGEN.md) · [`API.md`](./API.md) · [`DESIGN.md`](./DESIGN.md) · [`../AGENTS.md`](../AGENTS.md) |

> **Perubahan v1.1 (1 Des 2026).** Versi ini menyelesaikan konflik antara PRD v1.0 dan [`PRD-AGEN.md`](./PRD-AGEN.md) dengan keputusan **PRD Agen menang**: (1) repo dipecah menjadi `masterpro-web`, `masterpro-dashboard`, `masterpro-backend` (§12); (2) dashboard pindah ke `agen.masterpro.co.id` (§10, §15); (3) skema komisi bertingkat §7.8 v1.0 diganti komisi per sisi (3% flat; agen 80%) beserta jaringan leader–member, sharing profit, status agen keluar, invoice, dan laporan komisi; (4) halaman Daftar Agen di website digantikan landing page program agen di subdomain (§5.5); (5) kontak pemilik properti tidak pernah ada di API publik (§8). Rincian rumus dan alur program agen ada di `PRD-AGEN.md`, yang kini menjadi **dokumen pendamping baku** untuk §6.7 dan §7.8–7.10. Butir yang saya (penyusun v1.1) putuskan sendiri untuk menutup celah antara dua dokumen diberi tanda **[KONFIRMASI TIM]** dan terkumpul di §19.3.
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

---

## 1. Ringkasan Produk

MasterPro adalah perusahaan yang menaungi banyak agen properti untuk **penjualan** properti *primary* (baru) dan *secondary* (bekas) — rumah, unit apartemen, ruko, gedung kos-kosan, lahan/tanah — serta **penyewaan** rumah, ruko, dan unit apartemen.

Sistem terdiri dari **tiga aplikasi** dalam satu monorepo (website, dashboard, backend); pengguna menjumpai dua produk:

| Produk                        | URL                                                    | Pengguna    | Fungsi utama                                                                                |
| ----------------------------- | ------------------------------------------------------ | ----------- | ------------------------------------------------------------------------------------------- |
| **Website Katalog**     | `masterpro.co.id/id/...`, `masterpro.co.id/en/...` | Publik      | Mencari, melihat, dan menghubungi agen untuk properti dijual/disewa; informasi program agen |
| **Dashboard MasterPro** | `agen.masterpro.co.id` (landing program agen di `/`, dashboard di `/dashboard`) | Calon agen, Agen, Admin | Landing program agen + simulator komisi; mengelola akun, agen & jaringan leader, listing, penjualan, komisi, pembayaran, invoice; ekspor laporan |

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
- **Leader** — **bukan role terpisah**: agen mana pun yang memiliki member langsung. Hak aksesnya sama dengan agen; yang bertambah hanya data jaringan (PRD-AGEN §Pendaftaran agen & struktur leader–member).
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

Dibagi dua rilis: **v1.0** (katalog + dashboard dasar, sudah dikerjakan) dan **v1.1 — Program Agen** (Sprint A & B pada `PRD-AGEN.md`).

### 4.1 Termasuk

- Website katalog bilingual (`/id`, `/en`): Beranda, Properti (katalog + pencarian + filter), Detail Properti, halaman 404. Halaman Daftar Agen di website (§5.5) **dihapus**; kontennya pindah ke landing page program agen di `agen.masterpro.co.id`.
- **Cakupan wilayah: khusus Kota Batam** (Kepulauan Riau). Website hanya menampilkan listing di Kota Batam dan formulir dashboard mengunci kota ke Kota Batam. Data referensi provinsi/kota di DB tetap utuh.
- SEO teknis: metadata, Open Graph, JSON-LD, `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `/.well-known/security.txt`.
- Analitik: Google Analytics 4 (gtag) hanya di website publik, bukan `/dashboard`; aktif bila `NEXT_PUBLIC_GA_ID` terisi (§14). GA memasang cookie non-esensial; halaman Kebijakan Privasi/consent belum ada (lihat WEB-G-02) dan menjadi tindak lanjut.
- Dashboard: autentikasi, manajemen pengguna, modul agen, modul properti (CRUD, status, foto), ekspor Excel, akun saya, ringkasan.
- **v1.1 — Program Agen** (rincian di `PRD-AGEN.md`, ringkasan §6.7 & §7.8–7.10):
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
- Pembatalan/koreksi penjualan yang sudah dikonfirmasi **[KONFIRMASI TIM]** (tidak dibahas di `PRD-AGEN.md`; lihat §19.3).
- Manajemen konten (partner, banner, kontak) lewat dashboard — dikelola sebagai konfigurasi di kode.
- Halaman landing SEO berbasis path (mis. `/id/properti/dijual/rumah/kota-batam`).

---

## 5. Kebutuhan Fungsional — Website Katalog

### 5.0 Peta URL **[KETETAPAN]**

| Halaman          | Bahasa Indonesia                                                           | English                   | Folder App Router                           |
| ---------------- | -------------------------------------------------------------------------- | ------------------------- | ------------------------------------------- |
| Beranda          | `/id`                                                                    | `/en`                   | `app/[locale]/page.tsx`                   |
| Katalog properti | `/id/properti`                                                           | `/en/properties`        | `app/[locale]/properties/page.tsx`        |
| Detail properti  | `/id/properti/{slug}`                                                    | `/en/properties/{slug}` | `app/[locale]/properties/[slug]/page.tsx` |
| Daftar Agen      | **Dihapus dari website** (v1.1): `/id/daftar-agen` & `/en/join-as-agent` → 404. Pengganti: landing `agen.masterpro.co.id` (§5.5) | —                       | —                                           |
| Root             | `/` → redirect 307 ke `/id` (atau `/en` sesuai `Accept-Language`) |                           | `proxy.ts` (next-intl)                    |

Pemetaan path lokal memakai konfigurasi `pathnames` next-intl di `src/i18n/routing.ts`.

**Parameter query katalog** (sama di kedua bahasa, tidak diterjemahkan): `listing` (`sale`\|`rent`), `market` (`primary`\|`secondary`), `type` (slug, boleh dipisah koma), `city` (slug; website selalu memakai `kota-batam`, nilai lain diabaikan), `province` (slug, diabaikan), `q`, `min_price`, `max_price`, `min_land_area`, `max_land_area`, `min_building_area`, `max_building_area`, `bedrooms` (minimum), `bathrooms` (minimum), `certificate`, `furnishing`, `sort`, `page`.

### 5.1 Elemen Global

| ID       | Kebutuhan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WEB-G-01 | **Header** sticky 80 px (desain Stitch): logo (ke beranda); menu *Beranda*, *Properti* (item aktif bergaris bawah biru); kanan: pengalih bahasa pill ID/EN (mempertahankan halaman & query yang sama) dan tombol primary *Masuk* → `https://agen.masterpro.co.id/dashboard/login` (dari `NEXT_PUBLIC_DASHBOARD_URL`, §14). Mobile: menu hamburger (sheet).                                                                                                                                                                                                                                                                  |
| WEB-G-02 | **Footer** (desain Stitch): kolom brand (logo putih, tagline, alamat, telepon, email, ikon media sosial); kolom *Tipe Properti* (Rumah Dijual, Apartemen Disewa, Ruko, Gedung Kos, Tanah, Perumahan Baru/Primary — masing-masing tautan katalog berfilter); kolom *Area Populer* (kecamatan Kota Batam → katalog `?q={kecamatan}`); kolom *Perusahaan* (Beranda, Properti, Hubungi Kantor); baris hak cipta. Tautan *Tentang Kami*, *KPR Partner*, *Kebijakan Privasi*, *Syarat & Ketentuan* yang ada di desain **belum** dirender sampai halamannya masuk scope — **[KONFIRMASI KLIEN]**. |
| WEB-G-03 | Data kontak, alamat, & media sosial perusahaan dari `src/config/site.ts` — **[KONFIRMASI KLIEN]** isi final.                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| WEB-G-04 | Semua teks UI berasal dari `messages/id.json` & `messages/en.json`. Tidak ada string UI hardcoded di komponen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| WEB-G-05 | Format angka & mata uang mengikuti locale: `Rp 1,25 M`, `Rp 850 jt` (ringkas di kartu) dan `Rp 1.250.000.000` (lengkap di detail). Untuk `/en`: `IDR 1.25B`, `IDR 850M`.                                                                                                                                                                                                                                                                                                                                                                                                    |
| WEB-G-06 | Halaman 404 bilingual dengan tautan ke katalog dan beranda.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

### 5.2 Beranda

| ID       | Section                           | Kebutuhan                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| -------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| WEB-H-01 | **Hero + Pencarian**        | Desain Stitch: foto full-bleed dengan overlay gradien navy; judul "Tanyakan Properti Impianmu ke *Master-nya Properti*" (aksen Playfair italic) + subjudul. Kotak pencarian putih: **Nama Properti** (isian teks bebas, maks 100 karakter), **Lokasi** (pilihan kecamatan Kota Batam dari `src/config/locations.ts`), **Tipe Properti** (kategori), **Rentang Harga** (preset di `src/config/search.ts`), dan tombol cari **berupa ikon saja** (label *Cari Properti* tetap ada sebagai `aria-label`/tooltip) → `/[locale]/properti?q={nama} {kecamatan}&type=..&min_price=..&max_price=..`. Nama dan kecamatan digabung menjadi satu `q` (pencarian teks API mencocokkan judul, kecamatan, dan alamat sekaligus; API.md §7.1); bila hanya nama yang diisi, pencocokan judul bersifat parsial. Tanpa tab Beli/Sewa — hasil mencakup jual & sewa; filter Jual/Sewa tersedia di halaman katalog. |
| WEB-H-02 | **Properti Dijual Terbaru** | Carousel kartu ringkas (`listing=sale`, `sort=newest`, 10 item, 3 terlihat di desktop) dengan tombol panah & *Lihat Semua*. Kartu ringkas: foto 4:3, harga, judul, lokasi, tombol *Detail* dan *Hubungi Agen* (WhatsApp, §7.6).                                                                                                                                                                                                                                                                                                                                     |
| WEB-H-03 | **Properti Disewa Terbaru** | Sama dengan WEB-H-02 untuk `listing=rent`, latar `blue-50`, harga + "/bulan" atau "/tahun".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| WEB-H-04 | **Mitra Kami**              | *Infinite carousel* (marquee) logo partner: BCA, BTN, OCBC, Permata, Panin Bank. Berhenti saat hover, menghormati `prefers-reduced-motion`. Data dari `src/config/partners.ts`, logo SVG di `public/partners/`. **[KONFIRMASI KLIEN]** file logo resmi.                                                                                                                                                                                                                                                                                                          |
| WEB-H-05 | **CTA Properti Populer**    | Banner ajakan dengan tombol *Lihat Properti Populer* → `/[locale]/properti?sort=popular`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| WEB-H-06 | Kosong                            | Bila carousel tidak memiliki data, section disembunyikan (bukan ditampilkan kosong).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |

### 5.3 Halaman Properti (Katalog & Hasil Pencarian)

| ID       | Kebutuhan                                                                                                                                                                                                                                                                                                  |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| WEB-P-01 | Bar pencarian di atas (kata kunci, Beli/Sewa, tipe, lokasi) yang tersinkron dengan query URL.                                                                                                                                                                                                              |
| WEB-P-02 | **Filter**: tipe listing, pasar (primary/secondary), tipe properti (multi), kota/provinsi, rentang harga, rentang LT & LB, minimal KT & KM, sertifikat, furnishing. Desktop: sidebar kiri; mobile: tombol *Filter* membuka bottom sheet. Tombol *Reset filter*. Jumlah filter aktif ditampilkan. |
| WEB-P-03 | **Urutan**: Terbaru (default), Harga terendah, Harga tertinggi, Terpopuler, Luas tanah terbesar.                                                                                                                                                                                                     |
| WEB-P-04 | **Kartu properti**: foto cover (rasio 4:3), badge *Dijual/Disewa* & *Primary/Secondary* (tanpa badge tipe properti), judul, lokasi (kecamatan, kota), harga (+ "/bulan" atau "/tahun" untuk sewa), spesifikasi ringkas ikon (KT, KM, LT, LB sesuai tipe), jumlah foto. Seluruh kartu dapat diklik ke detail.  |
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
| WEB-D-05 | **Deskripsi** (teks dengan baris baru dipertahankan, tombol *Baca selengkapnya* bila panjang) dan **fasilitas** (ikon + label).                                                                                                                                  |
| WEB-D-06 | **Kartu agen**: foto, nama, tombol **Hubungi via WhatsApp** dengan pesan template otomatis (§7.6). Listing tanpa agen (milik admin/takeover, §7.9) menampilkan **MasterPro** dengan kontak admin dari `src/config/site.ts`. **Data pemilik properti (`owner_*`) tidak pernah ditampilkan.** Desktop: sidebar sticky; mobile: bar bawah sticky berisi harga + tombol WhatsApp. Klik tombol mengirim event `whatsapp_click` (§API).            |
| WEB-D-07 | **Simulasi KPR** (hanya `listing=sale`): input harga (terisi otomatis, berformat ribuan), DP (%, slider), tenor (tahun, pilihan dari `src/config/kpr.ts`), bunga (% p.a.); output plafon pinjaman, cicilan per bulan, total pembayaran, estimasi penghasilan minimum. Rumus di §7.7. Disclaimer "estimasi, bukan penawaran bank". |
| WEB-D-08 | **Lokasi**: kartu alamat lengkap (alamat, kecamatan, kota, provinsi) **tanpa peta dan tanpa tautan Google Maps** (keputusan pemilik produk, 11 Des 2026). Koordinat tetap disimpan dan diisi lewat dashboard (PRP-03). Video (YouTube) tersemat bila `video_url` terisi. |
| WEB-D-09 | Tombol **Bagikan**: bagikan via WhatsApp (pesan §7.6 *Bagikan listing*), salin tautan, dan Web Share API bila didukung perangkat. Meta `description`/`og:description` halaman detail memuat ringkasan yang sama (judul, lokasi, spesifikasi, harga, agen) agar pratinjau tautan di WhatsApp informatif.                                                                                                                                                                                                                            |
| WEB-D-10 | **Properti serupa**: carousel 8 item (tipe & kota sama, harga ±30%, fallback tipe sama).                                                                                                                                                                                |
| WEB-D-11 | **CTA** di bawah (mis. "Punya properti untuk dijual? Hubungi kami" / "Bergabung jadi agen" → `https://agen.masterpro.co.id`).                                                                                                                                                                             |
| WEB-D-12 | Event `view` dikirim sekali per kunjungan halaman (client-side, setelah render) untuk menghitung popularitas.                                                                                                                                                                |
| WEB-D-13 | Listing yang tidak `active` → 404.                                                                                                                                                                                                                                          |

### 5.5 Daftar Agen (Program Kemitraan) — **dipindahkan ke `agen.masterpro.co.id`**

Mulai v1.1 website tidak lagi memuat halaman Daftar Agen. Komponen `join-agent/*` dan `src/config/commission.ts` **dihapus dari `masterpro-web`** (tabel komisi bertingkat v1.0 sudah tidak berlaku) dan digantikan landing page program agen di aplikasi dashboard (§6.7, ID **A3, A4, B9**). Isi wajib landing (PRD-AGEN §Landing page): program agen & jalur in-house; skema komisi + contoh rumah Rp1 M; jaringan leader (referral & sharing profit); fasilitas dari management fee; CTA *Daftar* → WhatsApp admin dengan template pesan. Kebutuhan lama `WEB-A-01..06` **dicabut**; kontak perusahaan tetap di footer (WEB-G-02/03).

---

## 6. Kebutuhan Fungsional — Dashboard

Dashboard berbahasa Indonesia (tidak dilokalisasi), berada di `agen.masterpro.co.id/dashboard` (aplikasi `masterpro-dashboard`), `noindex`, dan seluruhnya dirender di sisi klien setelah autentikasi. URL lama `masterpro.co.id/dashboard/*` dialihkan **301** ke padanannya di subdomain (A2, §15). Halaman depan `agen.masterpro.co.id/` adalah landing page publik (§6.7) dan **boleh diindeks**; hanya `/dashboard/*` yang `noindex`.

### 6.1 Modul Autentikasi

| ID      | Kebutuhan                                                                                                                                                                                  |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| AUTH-01 | Login dengan email + password di `/dashboard/login`. Pesan error generik ("Email atau password salah"). Akun `inactive` ditolak dengan pesan "Akun Anda dinonaktifkan, hubungi admin". |
| AUTH-02 | Sesi: access token JWT 15 menit + refresh token 7 hari, keduanya cookie `HttpOnly` (§10.5). Refresh otomatis & transparan.                                                              |
| AUTH-03 | Logout mencabut refresh token sesi saat ini dan menghapus cookie.                                                                                                                          |
| AUTH-04 | Rate limit login: 5 percobaan/menit per IP+email; ke-11 gagal dalam 15 menit mengunci email tsb. 15 menit.                                                                                 |
| AUTH-05 | "Lupa password?" menampilkan instruksi menghubungi admin (v1).                                                                                                                             |
| AUTH-06 | Halaman `/dashboard/*` selain login mengarahkan ke login bila tidak ada sesi; setelah login kembali ke URL semula (`?next=`).                                                          |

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

### 6.4 Modul Agen (Admin)

| ID     | Kebutuhan                                                                                                                                                                                                                   |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| AGT-01 | Daftar agen: foto, nama, email, WhatsApp, status akun, jumlah listing per status, tanggal bergabung. Pencarian & filter status.                                                                                  |
| AGT-02 | **Tambah agen** dalam satu formulir & satu transaksi DB: data akun (nama, email, telepon, password awal) + profil agen (WhatsApp, bio, area layanan, tanggal bergabung, foto) + **cara masuk & leader** (sponsoring / distribusi / generasi pertama; A5, §6.7). Kode agen `AG-0001` dibuat otomatis. |
| AGT-03 | Detail agen: profil + tab **Listing** (tabel listing milik agen, memakai filter `agent_id` pada modul properti).                                                                                                    |
| AGT-04 | Edit profil agen; aktif/nonaktif & reset password memakai aksi USR (untuk agen, aksi nonaktif/aktif menyinkronkan `agents.status`; agen berstatus **keluar** tidak bisa diaktifkan lagi, §7.9).                                                                                                                                                         |

### 6.5 Modul Properti

| ID     | Peran       | Kebutuhan                                                                                                                                                                                                                             |
| ------ | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PRP-01 | Admin, Agen | Daftar listing (admin: semua; agen: miliknya). Kolom: thumbnail, judul, tipe, Jual/Sewa, harga, kota, agen (admin), status, dilihat, klik WA, diperbarui.                                                                       |
| PRP-02 | Admin, Agen | Pencarian (judul/kode/alamat) dan filter: status, tipe listing, pasar, tipe properti, kota, rentang harga, rentang tanggal dibuat, agen (admin). Filter tersimpan di query URL.                                                       |
| PRP-03 | Admin, Agen | Tambah listing: formulir bertahap (Informasi dasar → Harga → Lokasi [provinsi & kota terkunci ke Kepulauan Riau / Kota Batam; koordinat dipilih dengan klik/geser pin di peta satelit, diisi manual, atau ditempel dari tautan Google Maps] → Spesifikasi dinamis per tipe → Fasilitas → Foto). Simpan sebagai **Draf** atau **Tayangkan**. Admin memilih agen **atau “Perusahaan/Admin”** (`listing_agent_id` kosong); agen otomatis dirinya. Tambah kolom opsional **kontak pemilik** (`owner_name`, `owner_phone`) yang hanya terlihat di dashboard (A9). |
| PRP-04 | Admin, Agen | Foto: unggah multi (drag & drop, maks 20, maks 10 MB/foto, JPG/PNG/WebP), progress per file, urutkan ulang (drag), pilih cover, hapus.                                                                                                |
| PRP-05 | Admin, Agen | Edit listing (semua field kecuali kode & slug).                                                                                                                                                                                       |
| PRP-06 | Admin, Agen | Ubah status sesuai §7.2 (mis. *Tersewa*, *Nonaktif*, tayangkan ulang). Konfirmasi dialog. Status *Terjual* **tidak** diubah lewat aksi ini, melainkan lewat **Tandai terjual** (B1, §6.7).                                                                                                                           |
| PRP-07 | Admin       | Ganti agen pemilik listing.                                                                                                                                                                                                           |
| PRP-08 | Admin       | Hapus listing (soft delete) dengan dialog yang menampilkan judul properti dan meminta admin mengetik `HAPUS`. Listing yang sudah punya penjualan terkonfirmasi ditolak (`409 PROPERTY_HAS_SALE`); listing yang tidak laku dinonaktifkan, bukan dihapus.                                                                                                                          |
| PRP-09 | Admin       | **Ekspor Excel** sesuai filter aktif (§6.6).                                                                                                                                                                                   |
| PRP-10 | Admin, Agen | Tombol *Lihat di website* untuk listing `active`.                                                                                                                                                                                 |
| PRP-11 | Sistem      | Setiap perubahan listing memicu revalidasi cache halaman publik terkait (§10.4).                                                                                                                                                      |
| PRP-12 | Agen        | **Listing agen lain** (A9): tab/filter *Listing agen lain* menampilkan listing berstatus `active` milik agen lain lengkap dengan agen listing dan kontak pemilik. Listing `draft`/`inactive`/`sold`/`rented` agen lain tidak tampil (404). Hanya-baca. |
| PRP-13 | Admin       | Penanda **Takeover** pada listing hasil pengambilalihan: “Takeover dari {nama agen} (keluar {tanggal})” (§7.9).                                                                                                                                                     |

### 6.6 Spesifikasi Ekspor Excel **[KETETAPAN]**

Dibuat di backend dengan `excelize`, `GET /api/v1/properties/export` (filter sama dengan daftar). Nama file: `masterpro-properti-YYYYMMDD-HHmm.xlsx` (WIB). Batas 10.000 baris per ekspor.

**Sheet 1 — "Daftar Properti"**

- Baris 1: judul "Laporan Data Properti — MasterPro Real Estate" (bold 14pt, merge).
- Baris 2: "Dibuat: {tanggal jam WIB} oleh {nama admin}". Baris 3: "Filter: {ringkasan filter atau 'Semua'}".
- Baris 5: header — latar navy `#0D2B6B`, teks putih bold, rata tengah, wrap.
- Kolom: No · Kode · Judul · Jual/Sewa · Pasar · Tipe Properti · Provinsi · Kota · Kecamatan · Alamat · Harga (Rp) · Periode Sewa · Nego · LT (m²) · LB (m²) · KT · KM · Sertifikat · Furnishing · Status · Agen · Kode Agen · WhatsApp Agen · Dilihat · Klik WA · Tayang · Ditutup · Dibuat · Diperbarui · URL Publik.
- Format: harga `#,##0`; luas `#,##0.00`; tanggal `dd/mm/yyyy hh:mm`; baris zebra abu sangat muda; border tipis; freeze pane di bawah header; autofilter; lebar kolom disesuaikan; kolom Status diwarnai sesuai status.
- Baris akhir: total listing & total nilai harga listing *sale* yang berstatus `active`.

**Sheet 2 — "Ringkasan"**: jumlah listing per status, per tipe properti, per Jual/Sewa, dan per agen (agen × status).

### 6.7 Program Agen, Jaringan Leader & Komisi (v1.1)

Rincian alur, rumus, contoh angka, dan kriteria penerimaan ada di [`PRD-AGEN.md`](./PRD-AGEN.md); tabel ini hanya memetakan ID kebutuhan ke aplikasi dan modul. Aplikasi: **D** = `masterpro-dashboard`, **B** = `masterpro-backend`, **W** = `masterpro-web`, **I** = infra/CI.

**Sprint A — fondasi & akuisisi agen**

| ID | Kebutuhan | App | Modul / catatan |
| -- | --------- | :-: | --------------- |
| A1 | Repo dipecah web/dashboard/backend, satu workflow CI/CD, 3 image GHCR, deploy via Traefik, `agen.masterpro.co.id` aktif HTTPS | I | §12, §15, §16 |
| A2 | `masterpro.co.id/dashboard/*` → 301 ke `agen.masterpro.co.id/dashboard/*`; login & logout berjalan di subdomain | I, D, B | §10.5, §15.1 |
| A3 | Landing page: lima konten wajib + contoh Rp1 M | D | `app/page.tsx` pada dashboard, konfigurasi di `src/config/commission.ts` |
| A4 | CTA *Daftar* membuka WhatsApp admin dengan template (nama, domisili, sponsor) | D | §7.6 |
| A5 | Admin menambah agen & memilih leader (sponsoring / distribusi / generasi pertama) dengan dialog konfirmasi | D, B | modul `agent`, `leader` |
| A6 | Koreksi leader hanya bila agen belum punya transaksi; konfirmasi wajib; tercatat di `leader_change_logs` | D, B | modul `leader` |
| A7 | Tombol salin pesan kredensial (URL login, username, password sementara) | D | PRD-AGEN §Pendaftaran, langkah 4 |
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

> **Satu sumber rumus (B9).** Rumus komisi ditulis di backend (`internal/modules/commission`) dan diekspos lewat endpoint publik `GET /public/commission/simulate` (API.md §7.10); simulator di landing **memanggil endpoint itu**, tidak menduplikasi rumus di frontend. Persentase tampilan di landing berasal dari `src/config/commission.ts` hanya untuk teks, bukan perhitungan. **[KONFIRMASI TIM]**

---

## 7. Aturan Bisnis **[KETETAPAN]**

### 7.1 Tipe Properti

| Slug          | Nama ID / EN                | Boleh dijual | Boleh disewa |
| ------------- | --------------------------- | :----------: | :----------: |
| `rumah`     | Rumah / House               |      ✅      |      ✅      |
| `apartemen` | Apartemen / Apartment       |      ✅      |      ✅      |
| `ruko`      | Ruko / Shophouse            |      ✅      |      ✅      |
| `kos`       | Gedung Kos / Boarding House |      ✅      |      —      |
| `tanah`     | Tanah / Land                |      ✅      |      —      |

### 7.2 Status Listing & Transisi

| Status       | Label                    | Tampil publik |
| ------------ | ------------------------ | :-----------: |
| `draft`    | Draf                     |      —      |
| `active`   | Tayang                   |      ✅      |
| `sold`     | Terjual (hanya `sale`; hanya lewat **Tandai terjual**, B1) |      —      |
| `rented`   | Tersewa (hanya `rent`) |      —      |
| `inactive` | Nonaktif (disembunyikan) |      —      |

Transisi yang diizinkan (agen pada listing miliknya, admin pada semua):

```
draft    → active | inactive
active   → sold (sale; HANYA lewat alur Tandai terjual oleh admin, §7.8) | rented (rent) | inactive
inactive → active
sold     → active        (hanya admin untuk listing lama tanpa transaksi; penjualan terkonfirmasi mengunci status, 409 `PROPERTY_HAS_SALE`)
rented   → active        (agen & admin — unit kembali tersedia)
```

- `active` mensyaratkan: ≥ 1 foto dengan cover, dan semua field wajib per tipe (§7.4) terisi. Saat pertama `active`, `published_at` diisi.
- `sold`/`rented` mengisi `closed_at`; kembali ke `active` mengosongkan `closed_at`. Listing **sewa** tidak menghasilkan komisi; `rented` tetap perubahan status biasa.
- **Kontak pemilik** (`owner_name`, `owner_phone`): disimpan di `properties`, hanya dikirim ke pengguna terautentikasi sesuai matriks §3.2, **tidak pernah** ada di respons `/public/*`, `llms*.txt`, sitemap, JSON-LD, atau meta/OG halaman website (A9, §8).
- **Visibilitas publik** = `status = 'active'` **dan** `deleted_at IS NULL` **dan** (`listing_agent_id IS NULL` **atau** akun agen listing `active`). Listing milik admin (`listing_agent_id` kosong, termasuk hasil takeover §7.9) selalu memenuhi syarat agen. Agen **dinonaktifkan** → listing-nya otomatis tidak tampil sampai dialihkan admin (PRP-07) atau agen diaktifkan lagi. Agen **keluar** → listing diambil alih admin dan tetap tayang (§7.9).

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
| `water_source`                      |                O                |    –    |  O  |  O  |  –  |
| `furnishing`                        |                O                |     O     |  O  |  O  |  –  |
| `facing`                            |                O                |     O     |  O  |  O  |   O   |
| `year_built`                        |                O                |     O     |  O  |  O  |  –  |
| `certificate`                       | W jika `sale`, O jika `rent` |    ←    |  ←  | ← |  ←  |

Field umum wajib: `listing_type`, `market_type`, `property_type`, `title` (10–160 karakter), `description` (≥ 50 karakter), `price` (> 0), `rent_period` (wajib jika `rent`), `province`, `city`, `agent`. Opsional: `district`, `address`, `latitude`, `longitude`, `video_url` (YouTube), `facilities`, `is_price_negotiable`.

### 7.5 Harga & Satuan

- Harga disimpan `BIGINT` dalam **rupiah utuh** (tanpa desimal). Sewa memiliki `rent_period` = `monthly` | `yearly`.
- Luas dalam m², `NUMERIC(10,2)`.

### 7.6 Template WhatsApp

Nomor disimpan format internasional tanpa `+` (mis. `6281234567890`). URL: `https://wa.me/{nomor}?text={urlencode(pesan)}`. Dibuat di `src/lib/whatsapp.ts`.

- **ID**: `Halo {nama_agen}, saya tertarik dengan properti "{judul}" (Kode: {kode}) seharga {harga_lengkap} di {kota}. Apakah masih tersedia? {url_detail}`
- **EN**: `Hi {agent_name}, I'm interested in the property "{title}" (Code: {code}) priced at {full_price} in {city}. Is it still available? {detail_url}`
- **Bagikan listing (ID)**: `{judul}
📍 {kecamatan}, {kota}
🏠 {spesifikasi ringkas: KT · KM · LT · LB}
💰 {harga_lengkap}{/periode}
👤 Agen: {nama_agen} ({kode_agen})
{url_detail}` — baris tanpa data dilewati. Versi EN memakai label bahasa Inggris.
- **Daftar agen (ke admin)**, dari landing `agen.masterpro.co.id` (A4): `Halo Admin MasterPro, saya ingin mendaftar menjadi agen. Nama: … Domisili: … Sponsor (jika ada): …` — kolom sponsor membantu admin menentukan jalur sponsoring atau distribusi. Nomor admin dari `src/config/site.ts` **[KONFIRMASI KLIEN]**.
- **Kredensial akun (admin → agen)**, hasil tombol salin (A7): berisi URL login `https://agen.masterpro.co.id/dashboard/login`, username (email), dan password sementara; dikirim admin sendiri lewat WhatsApp.

### 7.7 Simulasi KPR

Default di `src/config/kpr.ts` — **[KONFIRMASI KLIEN]**: DP 20% (rentang 0–90%), tenor 15 tahun (1–30), bunga 7,5% p.a. (1–20%), rasio cicilan maksimum 30% penghasilan.

```
pokok  P = harga × (1 − DP%)
r      = bunga_tahunan / 12
n      = tenor_tahun × 12
cicilan_bulanan M = P × r / (1 − (1 + r)^−n)        (jika r = 0 → M = P / n)
total_bayar      = M × n
penghasilan_min  = M / 0,30
```

Semua dibulatkan ke rupiah terdekat. Fungsi murni di `src/lib/kpr.ts` dengan unit test.

### 7.8 Skema Komisi **[KETETAPAN]** (menggantikan skema bertingkat v1.0)

Sumber rinci, contoh enam kasus, dan kasus tepi: [`PRD-AGEN.md`](./PRD-AGEN.md) §Skema komisi. Ringkasan baku:

- **Komisi kotor** = 3% × harga jual listing saat ditandai terjual (flat, tanpa tier). Listing **sewa** tidak menghasilkan komisi.
- Dibagi **per sisi** dan tiap sisi dihitung sendiri: **listing 25%**, **closing 75%** dari komisi kotor.
- Sisi dikerjakan **admin/perusahaan** → seluruh porsi sisi masuk perusahaan (`company_side`).
- Sisi dikerjakan **agen** → **80% agen**; **20% management fee** dipecah: **71% pendapatan bersih perusahaan**, **25% referral** untuk leader agen sisi itu, **4% sharing profit** untuk leader agen sisi itu (masuk saldo, §7.10).
- Agen sisi itu **generasi pertama** (tanpa leader) → referral & sharing masuk perusahaan; 80% agen tetap dibayar.
- Agen listing sudah **keluar** saat terjual → sisi listing diperlakukan seperti sisi perusahaan (§7.9).
- Satu layer: leader hanya menerima dari member langsungnya.

Contoh rumah Rp1 M (komisi kotor Rp30 jt): closing Rp22,5 jt → agen Rp18 jt, perusahaan Rp3,195 jt, referral Rp1,125 jt, sharing Rp180 rb; listing Rp7,5 jt → agen Rp6 jt, perusahaan Rp1,065 jt, referral Rp375 rb, sharing Rp60 rb.

**Urutan perhitungan & pembulatan (rupiah bulat) — dikonfirmasi**, melengkapi aturan PRD-AGEN “referral dan sharing dihitung dulu, perusahaan = sisa”:

```
gross          = floor(price × 3 / 100)
listing_side   = floor(gross × 25 / 100)
closing_side   = gross − listing_side               # jumlah dua sisi selalu = gross
untuk tiap sisi yang dikerjakan agen:
  agent_amount = floor(side × 80 / 100)
  fee          = side − agent_amount                # bukan 20% dihitung terpisah
  referral     = floor(fee × 25 / 100)  (ke leader; 0 bila tanpa leader → ke perusahaan)
  sharing      = floor(fee × 4 / 100)   (ke leader; 0 bila tanpa leader → ke perusahaan)
  company_net  = fee − referral_dibayar − sharing_dibayar   # sisa
```

**Snapshot** per penjualan (tabel `sales`, §13.6): harga, komisi kotor, persentase yang dipakai (`rates_snapshot`), serta agen & leader tiap sisi, agar perubahan kebijakan/status agen tidak mengubah riwayat. Setiap penjualan menghasilkan baris `commission_entries` yang **tidak pernah diubah** (ledger); total entri satu penjualan wajib = komisi kotor (invarian yang diuji).

**Unit test wajib** (`internal/modules/commission`): enam kasus di PRD-AGEN, agen generasi pertama, agen listing yang sudah keluar, pembulatan (harga yang tidak habis dibagi), serta penarikan sharing profit sebagian dan penolakan di bawah Rp100 jt.

Konfigurasi tampilan (teks, contoh) di `src/config/commission.ts` pada `masterpro-dashboard`; persentase perhitungan hanya ada di backend (konstanta di `internal/modules/commission`).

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

Rincian & contoh: `PRD-AGEN.md` §Sharing profit dan §Penarikan & invoice. Ringkasan baku:

- **Omset agen** = bagian 80% yang diterima agen dari sisinya. **Akumulasi omset leader** = jumlah omset semua member langsung, tanpa batas periode dan tanpa reset; omset leader sendiri tidak dihitung. **Saldo sharing profit = 1% × akumulasi** (= 4% dari management fee).
- Syarat tarik: akumulasi saat penarikan **≥ Rp100 jt**; boleh sebagian, maksimal sebesar saldo. Setelah ditarik: `akumulasi_baru = akumulasi_lama − (tarikan ÷ 1%)`; bila < Rp100 jt, penarikan terkunci sampai kembali ≥ Rp100 jt.
- **Pencatatan sharing:** saldo sharing dihitung dari 1% × `SUM(omset_delta)` pada `sharing_profit_ledger`. Baris `commission_entries` berjenis `sharing` mencatat nilai per penjualan. Setiap penarikan menambah baris ledger negatif (`−tarikan ÷ 1%`) dan mempertahankan catatan penjualan. Jenis komisi lain (listing, closing, referral) dibayar per entri utuh.
- Alur: agen mengajukan penarikan ke admin lewat WhatsApp → admin membuka saldo agen → memilih entri/jumlah → transfer di luar sistem → **mencatat payout** (tanggal, metode, catatan) → sistem menerbitkan **invoice** bernomor otomatis, tampil di dashboard agen dan dapat diunduh PDF.
- **Nomor invoice (sementara)**: `YYYYMMDD/URUT-HARIAN/URUT-KESELURUHAN/PERUNTUKAN/MASTERPRO`, mis. `20261120/003/0127/CLOSING/MASTERPRO`. Tanggal mengikuti hari admin mencatat pembayaran di WIB. Urut harian kembali ke `001` tiap hari dan urut keseluruhan terus naik. Peruntukan ∈ `LISTING`, `CLOSING`, `REFERRAL`, `SHARING`, sehingga **satu invoice = satu jenis komisi = satu payout**. Backend menaikkan counter dengan penguncian baris dalam transaksi yang sama dengan payout.
- Identitas perusahaan yang tercetak di invoice: sementara dari konfigurasi; **[KONFIRMASI KLIEN]** format resmi.

---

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

### 9.1 i18n

- Library: **next-intl**. Locale: `id` (default), `en`. `localePrefix: 'always'`. Deteksi bahasa hanya saat mengakses `/`.
- Pesan UI website: `masterpro-web/messages/{id,en}.json` dengan namespace per halaman (`common`, `home`, `properties`, `propertyDetail`, `seo`). `masterpro-dashboard` (landing + dashboard) berbahasa Indonesia saja (tanpa prefix locale di URL) tetapi **tetap menyimpan string UI di `messages/id.json` dan `messages/en.json` berkunci identik** (next-intl, locale tetap `id`) sesuai aturan AGENTS §2.5, seperti praktik dashboard v1.0. Kunci camelCase. Kedua file wajib memiliki kunci identik (dicek di CI oleh unit test).
- Konten listing (judul, deskripsi) tidak diterjemahkan di v1; label referensi (tipe properti, fasilitas) memakai `name_id`/`name_en` dari API.

### 9.2 Rendering & Cache

Next.js 16 App Router, `output: 'standalone'`. Fitur `cacheComponents` **tidak** diaktifkan di v1; strategi memakai ISR berbasis segment `revalidate` + fetch berlabel tag.

| Halaman                                          | Strategi                                                                     | Revalidate | Tag fetch                                |
| ------------------------------------------------ | ---------------------------------------------------------------------------- | ---------- | ---------------------------------------- |
| Beranda                                          | ISR                                                                          | 300 dtk    | `properties:list`, `reference`       |
| Katalog `/properti`                            | Dinamis (membaca `searchParams`), data fetch di-cache                      | 60 dtk     | `properties:list`                      |
| Detail `/properti/{slug}`                      | ISR on-demand (`generateStaticParams` → `[]`, `dynamicParams = true`) | 3600 dtk   | `property:{slug}`, `properties:list` |
| Landing agen (`agen.masterpro.co.id/`, aplikasi dashboard) | Statis (SSG); simulator memanggil API di sisi klien | — | — |
| `sitemap.xml`, `llms.txt`, `llms-full.txt` | ISR                                                                          | 3600 dtk   | `properties:list`                      |
| Dashboard (`/dashboard/*`)                       | Client-side rendering                                                        | —         | —                                       |

**Build tanpa API** (berlaku untuk `masterpro-web`; landing dashboard statis tanpa data API): saat `next build` di CI, API tidak tersedia. Lapisan `src/lib/api/server.ts` mengembalikan data kosong bila `process.env.NEXT_PHASE === 'phase-production-build'`. Karena halaman hasil build belum memiliki tag, setelah deploy pipeline memanggil `POST /internal/revalidate` dengan `{"all": true}` (→ `revalidatePath("/", "layout")`) sehingga seluruh halaman diregenerasi dengan data nyata; regenerasi berikutnya mencatat tag sehingga revalidasi per-tag dari backend berlaku.

### 9.3 Metadata

- Setiap halaman memakai `generateMetadata`: `title` (template `%s | MasterPro Real Estate`), `description`, `alternates.canonical`, `alternates.languages` (`id-ID`, `en-US`, `x-default` → versi `/id`), Open Graph (`og:image` = cover listing atau `public/brand/og-default.jpg` 1200×630), Twitter card `summary_large_image`.
- Halaman katalog dengan filter: `canonical` ke URL tanpa query kecuali `listing`, `type`, `city`, `page`; kombinasi filter lain diberi `robots: noindex, follow`.
- `/dashboard/*` (aplikasi dashboard) & `/internal/*`: `noindex, nofollow`. Landing `agen.masterpro.co.id/` diindeks (title/description/OG sendiri, canonical ke dirinya).

### 9.4 Data Terstruktur (JSON-LD)

| Halaman     | Schema                                                                                                                              |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Semua       | `Organization` + `RealEstateAgent` (nama, logo, alamat, kontak, sosmed) di layout                                               |
| Beranda     | `WebSite` + `SearchAction` (`/id/properti?q={search_term_string}`)                                                            |
| Katalog     | `ItemList` (URL listing di halaman) + `BreadcrumbList`                                                                          |
| Detail      | `RealEstateListing` (name, url, image[], datePosted, `offers`: price, priceCurrency `IDR`, availability) + `BreadcrumbList` |
| Landing agen (`agen.masterpro.co.id`) | `Organization` + `FAQPage` (bila FAQ ada)                                                                       |

### 9.5 File SEO & Keamanan

| File                          | Implementasi                        | Isi                                                                                                                                                                                                                                                                          |
| ----------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/robots.txt`               | `app/robots.ts`                   | Web: `Allow: /`; `Disallow: /api/`, `/internal/`; `Sitemap: https://masterpro.co.id/sitemap.xml`. Dashboard (`agen.masterpro.co.id/robots.txt`): `Allow: /`; `Disallow: /dashboard`, `/api/`                                                                                                                                                          |
| `/sitemap.xml`              | `app/sitemap.ts`                  | Halaman statis × 2 locale + semua listing aktif (dari `GET /public/sitemap/properties`), `lastModified` = `updated_at`, `alternates.languages`. Pakai `generateSitemaps` bila > 45.000 URL.                                                                       |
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
  remotePatterns: [{ protocol: 'https', hostname: 'media.masterpro.co.id' }, { protocol: 'http', hostname: 'media.localhost' }],
},
```

- Cache optimizer disimpan di volume `frontend_cache` (`/app/.next/cache`).
- Pipeline unggah di backend (§10.6) sudah mengonversi foto ke WebP, sehingga optimizer Next.js hanya me-resize per lebar layar.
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
  T -->|Host media.masterpro.co.id<br/>GET/HEAD + addPrefix| S3[rustfs :9000<br/>bucket masterpro-media]
  WEB -->|RSC fetch internal<br/>http://backend:8080| BE
  WEB -->|optimasi gambar| T
  BE --> DB[(PostgreSQL 17)]
  BE -->|S3 API internal| S3
  BE -->|POST /internal/revalidate| WEB
```

- **Tiga aplikasi, dua host publik**: `masterpro.co.id` (web) dan `agen.masterpro.co.id` (dashboard + landing agen). **Routing berdasarkan path di tiap host**: `…/api/*` → backend; sisanya → aplikasi host itu. Dengan begitu browser selalu memanggil API di host yang sama dengan halamannya (*same-origin*): cookie sesi tidak lintas-situs dan **tidak perlu CORS** di produksi. **[KONFIRMASI TIM]** (PRD Agen hanya menulis “sesuaikan domain cookie/JWT, CORS”; ini pilihan paling aman dan paling kecil perubahannya).
- **Media** di subdomain `media.masterpro.co.id`, dilayani langsung oleh RustFS lewat Traefik (hanya GET/HEAD; bucket publik baca-saja untuk objek, tanpa listing).
- Server Components `masterpro-web` mengambil data via jaringan Docker internal (`INTERNAL_API_URL=http://backend:8080`), tidak lewat internet. Dashboard memanggil API dari browser ke `agen.masterpro.co.id/api`.
- Traefik diberi network alias `media.masterpro.co.id` (produksi) / `media.localhost` (lokal) sehingga optimizer gambar Next.js (`masterpro-web`) mengambil foto tanpa keluar jaringan.
- **Pengalihan URL lama (A2)**: router Traefik `Host(masterpro.co.id) && PathPrefix(/dashboard)` memakai `redirectregex` **permanent (301)** ke `https://agen.masterpro.co.id/dashboard/…` (path & query dipertahankan, termasuk `?next=`). Sesi lama (cookie `masterpro.co.id`) tidak ikut pindah: pengguna login ulang sekali.

### 10.2 Frontend (dua aplikasi Next.js)

Keduanya: Next.js 16 App Router + TypeScript strict + Tailwind CSS v4 + shadcn/ui (Radix) + lucide-react; **tanpa paket bersama** (masing-masing `package.json` & `pnpm-lock.yaml`; komponen primitif yang sama disalin, bukan diimpor lintas aplikasi — **[KONFIRMASI TIM]**).

**`masterpro-web`** (publik, bilingual):
- Satu root layout `app/[locale]/layout.tsx`. `src/proxy.ts` menjalankan routing next-intl. Tidak ada kode dashboard; tombol *Masuk* mengarah ke `NEXT_PUBLIC_DASHBOARD_URL`.
- Komunikasi API: `src/lib/api/server.ts` (server, `next: { revalidate, tags }`) dan `src/lib/api/client.ts` hanya untuk event publik (`view`, `whatsapp_click`).

**`masterpro-dashboard`** (landing agen + dashboard, Bahasa Indonesia):
- Dua root layout: `app/(landing)/layout.tsx` (landing publik di `/`, SSG, boleh diindeks) dan `app/dashboard/layout.tsx` (`lang="id"`, `noindex`, providers). Tidak ada `app/layout.tsx`.
- `src/proxy.ts` memeriksa keberadaan cookie sesi untuk `/dashboard/*` (validasi sebenarnya tetap di API).
- Dashboard: TanStack Query (data server), React Hook Form + Zod (form), TanStack Table (tabel), dnd-kit (urutan foto), sonner (toast). Simulator komisi di landing memanggil `GET /public/commission/simulate` (§6.7 catatan B9).
- Komunikasi API: `src/lib/api/client.ts` (browser, `credentials: 'include'`, header `X-Requested-With`, retry sekali setelah `POST /auth/refresh` bila 401 `TOKEN_EXPIRED`). Tidak ada ISR/revalidate.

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
POST http://web:3000/internal/revalidate
X-Revalidate-Secret: ${REVALIDATE_SECRET}
{"tags": ["properties:list", "property:<slug>"]}        // atau {"all": true} untuk seluruh situs
```

Route handler `masterpro-web/src/app/internal/revalidate/route.ts` memverifikasi secret (perbandingan *constant-time*) lalu menjalankan `revalidateTag(tag, { expire: 0 })` per tag (sesuaikan bila signature Next.js berubah). Path `/internal/*` diblokir dari publik oleh Traefik (§15.1). Untuk profil agen: tag semua slug listing milik agen tsb.

### 10.5 Autentikasi & Sesi

| Item            | Ketetapan                                                                                                                                                             |
| --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hash password   | bcrypt, cost 12                                                                                                                                                       |
| Access token    | JWT HS256, TTL 15 menit, klaim: `sub` (user id), `role`, `sid` (id refresh token/sesi), `iss=masterpro-api`, `aud=masterpro-dashboard` (tidak berubah), `iat`, `exp`    |
| Refresh token   | 32 byte acak (base64url), TTL 7 hari, disimpan sebagai SHA-256 di `refresh_tokens`, **rotasi** setiap refresh; reuse token lama → seluruh *family* dicabut |
| Cookie          | `mp_access` (Path `/`, Max-Age 900) dan `mp_refresh` (Path `/api/v1/auth`, Max-Age 604800); `HttpOnly`, `Secure` (produksi), `SameSite=Lax`. **Host-only** (tanpa atribut `Domain`) sehingga hanya berlaku di `agen.masterpro.co.id` — jangan set `Domain=.masterpro.co.id`. |
| CSRF            | `SameSite=Lax` + request non-GET wajib header `X-Requested-With: XMLHttpRequest` (ditolak 403 bila tidak ada)                                                     |
| Status akun     | Middleware memeriksa `users.status` setiap request terautentikasi (akun nonaktif langsung tertolak walau token belum kedaluwarsa)                                   |
| Pencabutan sesi | Logout, ganti/reset password, nonaktif akun → `revoked_at` diisi                                                                                                   |

### 10.6 Pipeline Unggah Foto

1. `POST /api/v1/properties/{id}/images` (multipart, `files[]`), batas body 60 MB per request, maks 10 MB per file.
2. Validasi tipe dari *magic bytes* (JPEG, PNG, WebP); tolak lainnya (415). Dimensi minimal 600 px sisi terpendek.
3. Decode → auto-orientasi EXIF → resize sisi terpanjang maks 2400 px (Lanczos) → encode **WebP kualitas 82** → metadata dibuang.
4. Simpan ke RustFS: `properties/{property_id}/{uuidv7}.webp`, `Content-Type: image/webp`, `Cache-Control: public, max-age=31536000, immutable`.
5. Simpan baris `property_images` (key, width, height, size). Foto pertama otomatis menjadi cover.
6. Avatar: `avatars/{user_id}/{uuidv7}.webp`, crop persegi 512 px.
7. Hapus foto → hapus objek dari RustFS + baris DB.

Library: `github.com/disintegration/imaging` (resize/orientasi), `golang.org/x/image/webp` (decode), `github.com/gen2brain/webp` (encode WebP tanpa cgo).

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
| UI                    | React 19.3, Tailwind CSS 4.3, shadcn/ui (`components.json`), lucide-react 1.x, embla-carousel 8, Leaflet 1.9 (peta satelit PRP-03, hanya di dashboard) |                                              |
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
│       └── masterpro.yml          # satu-satunya workflow CI/CD (tiga image)
├── masterpro-web/                  # Next.js — website katalog (masterpro.co.id)
├── masterpro-dashboard/            # Next.js — landing program agen + dashboard (agen.masterpro.co.id)
├── masterpro-backend/              # Go API (mesin komisi)
├── docs/
│   ├── PRD.md                      # dokumen ini
│   ├── PRD-AGEN.md                 # rincian program agen, leader & komisi (pendamping baku)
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

#### `masterpro-web` (website publik)

Isi sama dengan `frontend/` v1.0 **dikurangi** semua kode dashboard, halaman `join-agent`, `components/join-agent/`, `components/dashboard/`, `src/config/commission.ts`, `hooks/use-auth.ts`, `providers/*`, dan skema/tipe khusus dashboard.

```
masterpro-web/
├── messages/{id,en}.json
├── public/                         # .well-known/security.txt, brand/, images/, partners/
├── src/
│   ├── app/
│   │   ├── [locale]/               # layout.tsx, page.tsx (Beranda), not-found.tsx, error.tsx, [...rest]/page.tsx,
│   │   │                           # properties/page.tsx (Katalog), properties/[slug]/page.tsx (Detail)
│   │   ├── internal/               # revalidate/route.ts, health/route.ts
│   │   ├── llms.txt/route.ts · llms-full.txt/route.ts · robots.ts · sitemap.ts · icon.png · apple-icon.png
│   ├── components/                 # ui/ (shadcn), layout/, common/, home/, property/
│   ├── config/                     # site.ts, navigation.ts, partners.ts, search.ts, kpr.ts, locations.ts
│   ├── i18n/                       # routing.ts, request.ts, navigation.ts
│   ├── lib/                        # api/{server,client,endpoints,errors}.ts, fonts.ts, format.ts, kpr.ts, whatsapp.ts, seo.ts, utils.ts
│   ├── types/                      # api.ts, property.ts, reference.ts, i18n.d.ts
│   ├── styles/globals.css
│   └── proxy.ts
├── .dockerignore  .prettierrc  components.json  Dockerfile  eslint.config.mjs
└── next.config.ts  package.json  pnpm-lock.yaml  postcss.config.mjs  tsconfig.json  vitest.config.mts
```

#### `masterpro-dashboard` (landing agen + dashboard)

```
masterpro-dashboard/
├── messages/{id,en}.json           # namespace: common, landing, dashboard, … (kunci identik; UI hanya Indonesia)
├── public/                         # brand/, favicon, og-default.jpg
├── src/
│   ├── app/
│   │   ├── (landing)/
│   │   │   ├── layout.tsx          # root layout landing (lang="id", diindeks)
│   │   │   └── page.tsx            # A3/A4/B9: program, skema komisi, jaringan leader, fasilitas, CTA WhatsApp, simulator
│   │   ├── dashboard/
│   │   │   ├── layout.tsx          # root layout dashboard (lang="id", noindex, providers)
│   │   │   ├── login/page.tsx
│   │   │   └── (protected)/
│   │   │       ├── layout.tsx      # shell: sidebar + topbar + guard
│   │   │       ├── page.tsx        # Ringkasan (+ ringkasan komisi/leader)
│   │   │       ├── properties/     # page.tsx (daftar; tab "Listing agen lain" untuk agen), new/page.tsx, [id]/page.tsx (+ dialog Tandai terjual)
│   │   │       ├── agents/         # admin: page.tsx, new/page.tsx (pilih leader), [id]/page.tsx (profil, leader, keluarkan agen)
│   │   │       ├── network/page.tsx        # admin: struktur leader–member; agen/leader: member & sharing profit saya
│   │   │       ├── commissions/page.tsx    # agen: ringkasan & log komisi saya; admin: saldo per agen
│   │   │       ├── payouts/        # admin: page.tsx (riwayat), new/page.tsx (catat pembayaran)
│   │   │       ├── invoices/page.tsx       # agen: daftar & unduh PDF; admin: semua
│   │   │       ├── reports/page.tsx        # admin: laporan komisi perusahaan (B8)
│   │   │       ├── users/          # admin: page.tsx, new/page.tsx, [id]/page.tsx
│   │   │       └── account/page.tsx
│   │   ├── robots.ts · icon.png
│   ├── components/
│   │   ├── ui/                     # primitive shadcn/ui SAJA
│   │   ├── layout/                 # dashboard-shell, nav-links, landing-header, landing-footer
│   │   ├── common/                 # price (Rp), empty-state, pagination, confirm-dialog, logo
│   │   ├── landing/                # landing-header, hero, program-section, commission-section, network-section, facilities-section, register-section, register-link (CTA WhatsApp), landing-footer, section-heading, commission-simulator (B9, Client Component yang memanggil `GET /public/commission/simulate`)
│   │   └── dashboard/              # login-form, data-table, stat-card, status-badge, property-form, image-uploader, agent-form, user-form, password-form,
│   │                               # leader-select-dialog, credentials-copy, mark-sold-dialog, commission-preview, payout-form, invoice-list, exit-agent-dialog
│   ├── config/                     # site.ts (nomor WA admin, URL), commission.ts (teks & contoh; BUKAN rumus), navigation.ts
│   ├── hooks/                      # use-auth.ts, use-debounce.ts, use-query-state.ts
│   ├── i18n/                       # request.ts (locale tetap `id`)
│   ├── lib/                        # api/{client,endpoints,errors}.ts, fonts.ts, format.ts, whatsapp.ts, utils.ts
│   ├── providers/                  # query-provider.tsx, auth-provider.tsx
│   ├── schemas/                    # Zod: auth.ts, user.ts, agent.ts, property.ts, sale.ts, payout.ts
│   ├── types/                      # api.ts, property.ts, user.ts, agent.ts, reference.ts, commission.ts, payout.ts
│   ├── styles/globals.css
│   └── proxy.ts
└── .dockerignore  .prettierrc  components.json  Dockerfile  eslint.config.mjs  next.config.ts  package.json  pnpm-lock.yaml  postcss.config.mjs  tsconfig.json  vitest.config.mts
```

### 12.3 Backend — `masterpro-backend`

```
masterpro-backend/
├── cmd/
│   ├── api/main.go                 # entrypoint server (+ subcommand `healthcheck`)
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
│   ├── storage/s3.go · imaging/webp.go · revalidate/client.go · audit/audit.go · testutil/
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
| Akses API FE        | Hanya lewat `src/lib/api/*` (di tiap aplikasi); dilarang `fetch` langsung di komponen                                           |
| Konstanta bisnis FE | Hanya di `src/config/*`. **Rumus & persentase komisi hanya di backend**; FE tidak menghitung komisi (simulator memanggil API)    |
| Tipe API FE         | `src/types/*` (di web & dashboard) harus cermin `API.md`                                                                        |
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
| `0000NN_drop_property_agent_id` | **contract:** hapus `properties.agent_id` setelah satu rilis stabil | setelah B1 |

---

## 14. Environment Variables **[KETETAPAN]**

Satu file `.env` di root dipakai oleh kedua compose (dan oleh ketiga aplikasi). `.env.example` wajib memuat semua variabel di bawah dengan nilai contoh non-rahasia.

| Variabel                                                             | Dipakai oleh    | Contoh lokal                                  | Produksi                                                        |
| -------------------------------------------------------------------- | --------------- | --------------------------------------------- | --------------------------------------------------------------- |
| `COMPOSE_PROJECT_NAME`                                             | compose         | `masterpro`                                 | `masterpro` (jangan diubah — nama volume bergantung padanya) |
| `DOMAIN`                                                           | compose, FE, BE | `localhost`                                 | `masterpro.co.id`                                             |
| `DASHBOARD_DOMAIN`                                                 | compose, dashboard, BE | `agen.localhost`                     | `agen.masterpro.co.id`                                        |
| `MEDIA_DOMAIN`                                                     | compose         | `media.localhost`                           | `media.masterpro.co.id`                                       |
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
| `CORS_ALLOWED_ORIGINS`                                             | BE              | `http://localhost,http://agen.localhost`    | `https://masterpro.co.id,https://agen.masterpro.co.id` (cadangan; arsitektur §10.1 same-origin sehingga umumnya tidak terpakai) |
| `APP_TIMEZONE`                                                     | BE              | `Asia/Jakarta`                              | `Asia/Jakarta` (hari pada nomor invoice & laporan periode)    |
| `INVOICE_COMPANY_NAME` / `INVOICE_COMPANY_ADDRESS`                 | BE              | `MasterPro Real Estate` / kosong                | sementara; **[KONFIRMASI KLIEN]** identitas resmi di invoice  |
| `TRUSTED_PLATFORM`                                                 | BE              | kosong                                        | `cloudflare` bila diproksi Cloudflare                         |
| `S3_ENDPOINT` / `S3_USE_SSL` / `S3_REGION`                     | BE              | `rustfs:9000` / `false` / `us-east-1`   | `mp-rustfs:9000` / `false` / `us-east-1`                  |
| `S3_ACCESS_KEY` / `S3_SECRET_KEY`                                | BE, rustfs      | `masterpro` / `masterpro-secret`          | secret                                                          |
| `S3_BUCKET`                                                        | BE, traefik     | `masterpro-media`                           | `masterpro-media`                                             |
| `MEDIA_PUBLIC_URL`                                                 | BE              | `http://media.localhost`                    | `https://media.masterpro.co.id`                               |
| `WEB_INTERNAL_URL` (sebelum A1: `FRONTEND_INTERNAL_URL`)           | BE              | `http://web:3000`                           | `http://mp-web:3000`                                          |
| `REVALIDATE_SECRET`                                                | BE, web         | string acak                                   | secret                                                          |
| `SEED_ADMIN_NAME` / `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` | seed            | nilai contoh di `.env.example`; password 8–72 karakter dengan huruf besar, huruf kecil, angka, dan simbol | diisi manual saat seed, lalu dihapus |
| `NEXT_PUBLIC_SITE_URL`                                             | web (build)     | `http://localhost`                          | `https://masterpro.co.id`                                     |
| `NEXT_PUBLIC_DASHBOARD_URL`                                        | web, dashboard (build) | `http://agen.localhost`              | `https://agen.masterpro.co.id` (tautan *Masuk*/*Bergabung jadi agen*; juga canonical landing) |
| `NEXT_PUBLIC_WEB_URL`                                              | dashboard (build) | `http://localhost`                        | `https://masterpro.co.id`                                     |
| `NEXT_PUBLIC_MEDIA_URL`                                            | web, dashboard (build) | `http://media.localhost`                    | `https://media.masterpro.co.id`                               |
| `NEXT_PUBLIC_GA_ID`                                                | web (build)     | `G-L84CL85R4S` (publik)                     | sama; CI membacanya dari `.env.example` saat build image (bukan GitHub Variable); kosong = analytics mati |
| `INTERNAL_API_URL`                                                 | web (server)    | `http://backend:8080`                       | `http://mp-backend:8080`                                      |

> `NEXT_PUBLIC_*` di-*inline* saat build → di CI diberikan sebagai build-arg dari GitHub Variables, **per image** (web dan dashboard punya set build-arg masing-masing). Jangan menambahkan `COOKIE_DOMAIN`: cookie sesi sengaja *host-only* (§10.5).

---

## 15. Containerization & Traefik **[KETETAPAN]**

Sejak repo di-scaffold (28 Okt 2026), **file berikut adalah sumber kebenaran** — dokumen ini hanya merangkum keputusan. Mengubah file-file ini tetap wajib lewat PR yang memperbarui ringkasan di bawah bila ada keputusan yang berubah.

| File                        | Isi                                                                                                                                                                                                                                                                                                                                                                                    |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `masterpro-web/Dockerfile` & `masterpro-dashboard/Dockerfile` (sebelum A1: `frontend/Dockerfile`) | Multi-stage `base → deps → dev / builder → runner`. Runner: `node:24-alpine`, output standalone, user non-root `nextjs` (1001), folder `.next/cache` dimiliki `nextjs` agar volume `frontend_cache` dapat ditulis, `HEALTHCHECK` ke `/internal/health` (berlaku untuk kedua Dockerfile Next.js; folder `.next/cache` volume `web_cache` dan `dashboard_cache`). `NEXT_PUBLIC_*` sebagai build-arg.                                                                        |
| `masterpro-backend/Dockerfile` (sebelum A1: `backend/Dockerfile`) | `base → dev (air) / builder → runner`. Runner: `gcr.io/distroless/static-debian12:nonroot`, binary `/app/api` & `/app/seed`, `-X main.version=${GIT_SHA}`, `HEALTHCHECK ["/app/api","healthcheck"]`.                                                                                                                                                                     |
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
| `mp-media`        | `Host(MEDIA_DOMAIN) && (Method(GET) \|\| Method(HEAD))` | —        | `addprefix /${S3_BUCKET}`, compress; `passhostheader=false` |

- Secure headers: HSTS 1 tahun + subdomain, `nosniff`, `frameDeny`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` kamera/mikrofon/lokasi mati.
- Traefik diberi **network alias `${MEDIA_DOMAIN}`** agar optimizer gambar Next.js mengambil media lewat jaringan Docker (karena itu `images.dangerouslyAllowLocalIP = true`, dibatasi `remotePatterns`; berlaku untuk `masterpro-web`, dan untuk dashboard bila memakai `next/image` untuk foto listing).
- Jaringan: `masterpro_edge` (Traefik + app) dan `masterpro_internal` (`internal: true`; Postgres hanya di sini). Hanya Traefik yang membuka port publik; console RustFS hanya `127.0.0.1:9101` (akses via SSH tunnel).
- Batas memori: traefik 128 MB, web 640 MB, dashboard 512 MB (usulan; ukur ulang saat A1), backend 256 MB, postgres 512 MB, rustfs 512 MB. Log Docker dirotasi 10 MB × 3.
- Bila domain diproksi Cloudflare (oranye): SSL/TLS **Full (strict)**, pastikan "Always Use HTTPS" tidak menghalangi HTTP-01 (atau ganti ke `dnsChallenge` Cloudflare + `CF_DNS_API_TOKEN`), aktifkan `forwardedheaders.trustedips` Cloudflare, `ratelimit.sourcecriterion.requestheadername=CF-Connecting-IP`, dan `TRUSTED_PLATFORM=cloudflare`.

### 15.2 Lokal

`cp .env.example .env` → `docker compose up -d --build` → `docker compose exec backend go run ./cmd/seed` (admin; nama service compose diperbarui saat A1) → opsional `docker compose exec backend go run ./cmd/seed demo` (agen + 7 listing demo berfoto).

Akses: website `http://localhost/id`, landing agen `http://agen.localhost`, dashboard `http://agen.localhost/dashboard`, API `http://localhost/api/v1/health` dan `http://agen.localhost/api/v1/health`, media `http://media.localhost/...`, console RustFS `http://localhost:9001`, dashboard Traefik `http://localhost:8081`, Postgres `127.0.0.1:5432` (database tambahan `masterpro_test` untuk test integrasi).

---

## 16. CI/CD GitHub Actions **[KETETAPAN]**

### 16.1 Alur

```mermaid
flowchart LR
  M[meta] --> WI
  M --> DI
  M --> BI
  WQ[web-quality<br/>lint · typecheck · test · i18n] --> WI[web-image<br/>build + push GHCR]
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
| `DOMAIN`, `DASHBOARD_DOMAIN`, `MEDIA_DOMAIN`                                                   | Variable | `masterpro.co.id`, `agen.masterpro.co.id`, `media.masterpro.co.id`      |

Langkah membuat setiap nilai ada di `README.md` → *GitHub Secrets & Variables*.

### 16.3 `.github/workflows/masterpro.yml`

File workflow adalah sumber kebenaran (divalidasi `actionlint`). Ringkasan job:

| Job                                    | Kapan                                     | Isi                                                                                                                                                                                                                                                                    |
| -------------------------------------- | ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `meta`                               | selalu                                    | registry `ghcr.io/<owner-lowercase>`, tag = SHA commit                                                                                                                                                                                                               |
| `web-quality` / `dashboard-quality`  | selalu                                    | `pnpm install --frozen-lockfile`, `format:check`, `lint`, `typecheck` (`next typegen && tsc`), `test`                                                                                                                                                      |
| `backend-quality`                    | selalu                                    | service Postgres 17, `gofmt`, `go vet`, golangci-lint v2.15, `go test -race` (+ test integrasi via `TEST_DATABASE_URL`)                                                                                                                                        |
| `web-image` / `dashboard-image` / `backend-image` | setelah quality masing-masing | Buildx + cache GHA; PR: build saja; `main`: push `:<sha>` & `:latest` ke GHCR (tiga repositori image); `NEXT_PUBLIC_*` sebagai build-arg per image |
| `deploy-bundle`                      | paralel                                   | validasi `docker compose -f docker-compose.prod.yml config`, upload artifact (compose + `.env.example`)                                                                                                                                                            |
| `deploy`                             | push `main`, environment `production` | `.env` dari Secrets (izin 600, salinan `.env.previous`), `scp` ke `/opt/masterpro`, login GHCR, `pull` + `up -d`, tunggu `healthy`, `image prune`, revalidasi ISR **seluruh situs web** (`{"all": true}`), smoke test `/api/v1/health`, `/id` (web) serta `https://agen…/` dan `https://agen…/api/v1/health` (dashboard) |

> Versi mayor action patokan per Okt 2026; perbarui lewat PR bila ada peringatan deprecation runtime.

---

## 17. Operasional

### 17.1 Deploy Pertama (sekali)

1. VPS tujuan (RAM lapang, lihat §19 R-01) dengan Docker Engine + Compose plugin dan **Traefik yang sudah berjalan** (container `Traefik-Proxy`, network `traefik-network`, entrypoint `websecure`, certresolver `letsencrypt` dengan TLS challenge); firewall hanya membuka 22, 80, 443.
2. Buat user `deploy` (grup `docker`), pasang public key, lalu sebagai root: `install -d -m 750 -o deploy -g deploy /opt/masterpro`. Isi semua Secrets/Variables §16.2.
3. DNS: `A masterpro.co.id`, `A www`, `A agen`, `A media` → IP VPS (harus sudah aktif saat deploy pertama; bila lewat Cloudflare, awan abu-abu dulu sampai sertifikat terbit karena TLS challenge).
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

Uptime monitor eksternal untuk `/api/v1/health`, `/id`, dan `https://agen.masterpro.co.id/`; alarm disk > 80%; `docker stats` berkala.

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
| R-05 | Konten listing satu bahasa di halaman `/en`.                                                                                               | Disepakati v1; label UI tetap EN. v2: field konten EN opsional.                                                                                                                                                                                                                                    |
| R-06 | **Skema jaringan agen belum dikonfirmasi legal** (ditunda di PRD-AGEN). Referral + sharing profit bergaya jaringan dapat berisiko regulasi. | Konfirmasi legal sebelum go-live Sprint B; skema ada di konstanta backend sehingga mudah diubah; snapshot `rates_snapshot` menjaga riwayat. |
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

Butir di bawah menutup celah antara PRD v1.0 dan `PRD-AGEN.md`. Semuanya sudah ditulis di dokumen ini sebagai default; ubah di sini bila tim tidak setuju.

| # | Keputusan (default) | Bagian |
| - | ------------------- | ------ |
| 1 | Dua host sama-origin: `…/api` di-route ke backend pada `masterpro.co.id` **dan** `agen.masterpro.co.id`; cookie host-only; tanpa CORS | §10.1, §10.5, §15.1 |
| 2 | Dashboard tetap di path `/dashboard/*` pada subdomain (pemetaan 301 1-ke-1); landing di `/` | §6, §10.1 |
| 3 | `masterpro-web` dan `masterpro-dashboard` tanpa paket bersama (komponen primitif disalin) | §10.2 |
| 4 | Simulator B9 memanggil endpoint backend (satu sumber rumus), bukan duplikasi rumus di FE | §6.7, API.md §7.10 |
| 5 | **Dikonfirmasi.** Urutan pembulatan: `floor`, `fee = side − agent`, perusahaan = sisa | §7.8 |
| 6 | **Dikonfirmasi.** Saldo sharing profit dihitung dari `sharing_profit_ledger`. Entri `sharing` mencatat nilai per penjualan. | §7.10 |
| 7 | **Dikonfirmasi untuk B1 dan B7.** Agen closing harus `aktif` atau Perusahaan/Admin. Leader `nonaktif` tetap mengakumulasi referral dan sharing. Akun agen yang keluar dinonaktifkan dan semua sesinya dicabut. | §7.9 |
| 8 | **Dikonfirmasi.** Koreksi diizinkan bila agen belum pernah menjadi agen listing/closing pada `sales` mana pun. Status listing lama dan transaksi member tidak dihitung. | A6, API.md §16.3 |
| 9 | **Dikonfirmasi untuk B1:** status listing terkunci bila ada penjualan (`PROPERTY_HAS_SALE`). **Celah PRD-AGEN:** belum ada pembatalan/koreksi penjualan; disarankan sprint lanjutan dengan entri pembalik (reversal), bukan edit ledger | §7.2, §4.2 |
| 10 | **Dikonfirmasi.** Satu invoice per jenis komisi. Urut harian mengikuti tanggal pencatatan di WIB. Urut keseluruhan terus naik. | §7.10, §13.6 |
| 11 | **Dikonfirmasi untuk B6.** Gunakan `signintech/gopdf` untuk membuat PDF di backend Go. | §11 |
| 12 | Halaman Daftar Agen di website **dihapus** (bukan sekadar disembunyikan) | §5.5 |
| 13 | `agents.status` disinkronkan dengan `users.status` untuk aktif/nonaktif; `keluar` hanya lewat aksi B7 | §7.9, API.md §16 |
| 14 | Rename env `FRONTEND_INTERNAL_URL` → `WEB_INTERNAL_URL`; env baru `DASHBOARD_DOMAIN`, `NEXT_PUBLIC_DASHBOARD_URL`, `NEXT_PUBLIC_WEB_URL`, `APP_TIMEZONE`. **Dikonfirmasi untuk B6:** `INVOICE_COMPANY_*` memakai nama sementara MasterPro Real Estate dan alamat kosong sampai identitas resmi tersedia. | §14 |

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
