# API.md — Kontrak REST API MasterPro v1.1

> **[KETETAPAN]** Dokumen ini adalah kontrak antara `masterpro-backend/` dan klien-kliennya: `masterpro-web/` dan `masterpro-dashboard/` (sebelum PR A1: `backend/` dan `frontend/`). Endpoint, nama field, tipe, dan kode error **tidak boleh** berubah tanpa PR docs-first yang memperbarui dokumen ini terlebih dahulu. Tipe TypeScript di `types/*` kedua aplikasi frontend dan DTO Go di `internal/modules/*/dto.go` wajib mencerminkan dokumen ini.
>
> **v1.1 (1 Des 2026)** menambah endpoint program agen (§14–§18, §7.10) dan mengubah beberapa objek/endpoint v1 (ringkasan di §19). Sumber aturan bisnis: [`PRD.md`](./PRD.md) §7.8–7.10 dan Lampiran A.

Konteks produk, aturan bisnis, dan skema database: lihat [`PRD.md`](./PRD.md) (§7 aturan bisnis, §13 database).

---

## Daftar Isi

1. [Konvensi Umum](#1-konvensi-umum)
2. [Autentikasi & Keamanan](#2-autentikasi--keamanan)
3. [Format Respons & Error](#3-format-respons--error)
4. [Objek Data](#4-objek-data)
5. [Ringkasan Endpoint](#5-ringkasan-endpoint)
6. [Health](#6-health)
7. [Publik](#7-publik)
8. [Auth](#8-auth)
9. [Akun Saya](#9-akun-saya)
10. [Pengguna (Admin)](#10-pengguna-admin)
11. [Agen (Admin)](#11-agen-admin)
12. [Properti (Dashboard)](#12-properti-dashboard)
13. [Ringkasan Dashboard](#13-ringkasan-dashboard)
14. [Penjualan](#14-penjualan)
15. [Komisi](#15-komisi)
16. [Jaringan Leader & Status Agen](#16-jaringan-leader--status-agen)
17. [Pembayaran & Invoice](#17-pembayaran--invoice)
18. [Laporan Komisi (Admin)](#18-laporan-komisi-admin)
19. [Ringkasan Perubahan v1.1](#19-ringkasan-perubahan-v11)
20. [Siklus Listing, Skema Komisi & Audit (v1.2)](#20-siklus-listing-skema-komisi--audit-v12)

---

## 1. Konvensi Umum

| Item | Ketetapan |
|---|---|
| Base URL produksi | `https://masterpro.co.id/api/v1` (dipakai `masterpro-web`) dan `https://agen.masterpro.co.id/api/v1` (dipakai `masterpro-dashboard`, same-origin; backend yang sama, PRD §10.1) |
| Base URL lokal | `http://localhost/api/v1` dan `http://agen.localhost/api/v1` (via Traefik; juga `masterpro.localhost` dan `agen.masterpro.localhost`) · internal Docker: `http://mp-backend:8080/api/v1` |
| Versi | Prefix path `/api/v1`. Perubahan *breaking* → `/api/v2`. Penambahan field opsional bukan breaking. |
| Format | `application/json; charset=utf-8`, kecuali upload (`multipart/form-data`) dan ekspor (`.xlsx`). |
| Penamaan field | `snake_case` |
| ID | UUID string untuk entitas (`users`, `agents`, `properties`, `property_images`, `sales`, `commission_entries`, `payouts`); integer untuk data referensi. |
| Waktu | ISO 8601 UTC, mis. `2026-10-28T03:15:00Z`. Tanggal saja: `YYYY-MM-DD`. |
| Uang | Integer rupiah utuh (`1250000000`). Tidak ada desimal, tidak ada string berformat. Berlaku juga untuk komisi, saldo, omset, dan jumlah pembayaran. Persentase dikirim sebagai integer (`25` = 25%). |
| Luas | Angka desimal m² (`120.5`). |
| Nilai kosong | Field opsional tanpa nilai dikirim sebagai `null` (bukan dihilangkan) pada respons. |
| Paginasi | `page` (mulai 1), `per_page`. Default publik 12 (maks 48), dashboard 20 (maks 100). |
| Pencarian | `q` minimal 2 karakter; lebih pendek diabaikan. |
| Filter multi | Nilai dipisah koma: `status=active,draft`. |
| Header permintaan | `X-Request-ID` opsional (diteruskan); server selalu mengembalikan `X-Request-ID`. |
| Cache | Endpoint `/public/*` (GET): `Cache-Control: public, max-age=60, stale-while-revalidate=300`. Endpoint lain: `Cache-Control: no-store`. |
| Bahasa pesan error | Bahasa Indonesia. Frontend memetakan tampilan berdasarkan `error.code`, bukan `message`. |

### 1.1 Pemetaan Query URL Website → API

Website memakai kunci query pendek (PRD §5.0); `masterpro-web/lib/api-server.ts` memetakannya:

| URL website | Parameter API |
|---|---|
| `listing` | `listing_type` |
| `market` | `market_type` |
| `type` | `property_type` |
| lainnya (`city`, `province`, `q`, `min_price`, …) | sama |

---

## 2. Autentikasi & Keamanan

### 2.1 Cookie Sesi

| Cookie | Isi | Atribut |
|---|---|---|
| `mp_access` | JWT access token (TTL 15 menit) | `HttpOnly; Path=/; Max-Age=900; SameSite=Lax; Secure`* |
| `mp_refresh` | Refresh token opaque (TTL 7 hari, rotasi) | `HttpOnly; Path=/api/v1/auth; Max-Age=604800; SameSite=Lax; Secure`* |

\* `Secure` aktif bila `COOKIE_SECURE=true` (produksi).

Klien browser memanggil API dengan `credentials: 'include'`. Token **tidak pernah** dikirim di body respons atau disimpan di `localStorage`.

### 2.2 Perlindungan CSRF

Semua request **terautentikasi** dengan metode `POST`, `PUT`, `PATCH`, `DELETE` wajib menyertakan header:

```
X-Requested-With: XMLHttpRequest
```

Tanpa header → `403 CSRF_HEADER_MISSING`. Endpoint `/public/*` dan `POST /auth/login` dikecualikan.

### 2.3 Alur Refresh

1. Request dashboard mendapat `401` dengan `error.code = "TOKEN_EXPIRED"`.
2. Klien memanggil `POST /auth/refresh` sekali (request paralel menunggu promise yang sama).
3. Sukses → ulangi request asli. Gagal (`401 REFRESH_INVALID`) → arahkan ke `/login?next=<url>`.

### 2.4 Otorisasi

| Label di dokumen | Arti |
|---|---|
| 🌐 Publik | Tanpa autentikasi |
| 🔐 Login | Admin atau agen |
| 👑 Admin | Hanya admin (`403 FORBIDDEN` untuk agen) |
| 🧑 Agen | Hanya agen (`403 FORBIDDEN` untuk admin); data selalu milik agen pemanggil |

Agen yang mengakses properti **non-`active`** milik agen lain menerima `404 NOT_FOUND` (bukan 403), agar keberadaan data tidak bocor. Properti **`active`** milik agen lain **dapat dibaca** (hanya-baca) beserta agen listing dan kontak pemilik (PRD §3.2, A9); mengubahnya tetap `404`. Data komisi, saldo, invoice, dan jaringan milik agen lain tidak pernah dapat dibaca agen: `404 NOT_FOUND`. Pada `/public/*` **kontak pemilik (`owner_name`, `owner_phone`) tidak pernah dikirim** dalam kondisi apa pun.

### 2.5 Rate Limit

| Endpoint | Batas | Kunci |
|---|---|---|
| Semua `/api/*` (Traefik) | 30 req/dtk, burst 60 | IP |
| `POST /auth/login` | 5/menit; 10 gagal dalam 15 menit → kunci email 15 menit | IP + email |
| `POST /auth/refresh` | 30/menit | IP |
| `POST /public/properties/{slug}/events` | 1 per jenis event per listing per 30 menit (sisanya diterima tapi tidak dihitung) | IP |
| Upload (`/images`, `/avatar`, `/photo`) | 30/menit | user |

Melebihi batas → `429 RATE_LIMITED` + header `Retry-After` (detik).

---

## 3. Format Respons & Error

### 3.1 Sukses

```json
{
  "success": true,
  "data": { },
  "meta": { "page": 1, "per_page": 12, "total": 128, "total_pages": 11 }
}
```

- `data`: objek atau array. `meta` hanya ada pada respons berpaginasi.
- `201 Created` untuk pembuatan, `204 No Content` (tanpa body) untuk aksi tanpa data balik, `202 Accepted` untuk event.

### 3.2 Error

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Data yang dikirim tidak valid",
    "details": [
      { "field": "price", "code": "required", "message": "Harga wajib diisi" },
      { "field": "land_area", "code": "required_for_type", "message": "Luas tanah wajib untuk tipe Rumah" }
    ]
  }
}
```

`details` hanya ada pada error validasi. `field` memakai nama field JSON (nested: `images[2]`).

### 3.3 Kode Error

| HTTP | `code` | Kapan |
|---|---|---|
| 400 | `BAD_REQUEST` | JSON rusak / query tidak bisa di-parse |
| 401 | `UNAUTHENTICATED` | Tidak ada / tidak valid access token |
| 401 | `TOKEN_EXPIRED` | Access token kedaluwarsa (klien harus refresh) |
| 401 | `INVALID_CREDENTIALS` | Email atau password salah |
| 401 | `REFRESH_INVALID` | Refresh token tidak ada, kedaluwarsa, dicabut, atau dipakai ulang |
| 401 | `INVALID_CURRENT_PASSWORD` | Password lama salah saat ganti password |
| 403 | `FORBIDDEN` | Peran tidak berhak |
| 403 | `ACCOUNT_INACTIVE` | Akun dinonaktifkan |
| 403 | `CSRF_HEADER_MISSING` | Header `X-Requested-With` tidak ada |
| 404 | `NOT_FOUND` | Resource tidak ada / bukan milik agen / listing publik tidak `active` |
| 409 | `EMAIL_TAKEN` | Email sudah dipakai |
| 409 | `ALREADY_AUTHENTICATED` | Browser sudah memiliki sesi login aktif (harus logout terlebih dahulu) |
| 409 | `INVALID_STATUS_TRANSITION` | Transisi status tidak diizinkan (PRD §7.2) |
| 409 | `LAST_ACTIVE_ADMIN` | Menonaktifkan admin aktif terakhir |
| 409 | `PROPERTY_ALREADY_SOLD` | Menandai terjual listing yang sudah punya penjualan |
| 409 | `PROPERTY_HAS_SALE` | Mengubah status atau menghapus listing yang punya penjualan terkonfirmasi (PRD §7.2, §12.5) |
| 409 | `PRICE_CHANGED` | Harga listing berbeda dari `expected_price` pada konfirmasi penjualan (admin harus meninjau pratinjau lagi) |
| 409 | `SALE_PREVIEW_CHANGED` | Pembagian komisi berubah sejak pratinjau (admin harus meninjau pratinjau baru) |
| 409 | `LEADER_CHANGE_NOT_ALLOWED` | Koreksi leader pada agen yang sudah menjadi agen listing/closing pada penjualan mana pun |
| 409 | `AGENT_EXITED` | Aksi terhadap agen berstatus `exited` yang tidak diizinkan (aktifkan kembali, jadikan leader, jadikan agen closing, bayar referral/sharing) |
| 409 | `EXIT_PREVIEW_CHANGED` | Dampak pengeluaran agen berubah. Muat ulang pratinjau sebelum konfirmasi |
| 409 | `EXIT_DATE_CONFLICT` | Agen sudah tercatat dalam penjualan pada atau setelah tanggal keluar yang dipilih |
| 409 | `ENTRY_NOT_PAYABLE` | Entri komisi tidak ditemukan untuk agen/jenis itu, sudah `paid`, atau `forfeited` |
| 409 | `IDEMPOTENCY_KEY_REUSED` | Kunci pencatatan pembayaran sudah terikat pada permintaan lain |
| 413 | `PAYLOAD_TOO_LARGE` | File > 10 MB atau body > 60 MB |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Bukan JPEG/PNG/WebP |
| 422 | `VALIDATION_ERROR` | Validasi field gagal |
| 422 | `PUBLISH_REQUIREMENTS_NOT_MET` | Menayangkan listing tanpa foto/field wajib (`details` berisi yang kurang) |
| 422 | `IMAGE_LIMIT_EXCEEDED` | Total foto > 20 |
| 422 | `IMAGE_TOO_SMALL` | Sisi terpendek < 600 px (ditunda, belum diberlakukan) |
| 422 | `CANNOT_DEACTIVATE_SELF` | Admin menonaktifkan dirinya sendiri |
| 422 | `LISTING_NOT_FOR_SALE` | Menandai terjual listing `rent` (sewa tidak menghasilkan komisi) |
| 422 | `SALE_STATUS_NOT_ALLOWED` | Mengubah status ke `sold` lewat `PATCH /properties/{id}/status` (harus lewat §14) |
| 422 | `LEADER_INVALID` | Leader sendiri, agen `exited`, siklus, atau kombinasi `join_method`/`leader_id` tidak valid |
| 422 | `CLOSING_AGENT_NOT_ACTIVE` | Agen closing tidak berstatus `active` |
| 422 | `SHARING_THRESHOLD_NOT_MET` | Penarikan sharing profit saat akumulasi omset < Rp100.000.000 |
| 422 | `PAYOUT_EXCEEDS_BALANCE` | Jumlah penarikan sharing profit melebihi saldo |
| 422 | `CONFIRMATION_REQUIRED` | Aksi permanen/berisiko dikirim tanpa `confirm: true` |
| 422 | `TYPE_NOT_ALLOWED_FOR_LISTING` | Mis. tanah untuk disewa |
| 422 | `EXPORT_TOO_LARGE` | Ekspor > 10.000 baris |
| 429 | `RATE_LIMITED` | Melebihi rate limit |
| 500 | `INTERNAL_ERROR` | Kesalahan server (detail hanya di log) |
| 503 | `SERVICE_UNAVAILABLE` | DB/storage tidak tersedia |

### 3.4 Kode Validasi (`details[].code`)

`required`, `required_for_type`, `not_allowed_for_type`, `min`, `max`, `min_length`, `max_length`, `email`, `oneof`, `uuid`, `url`, `phone_id`, `password_weak`, `mismatch`, `unique`, `exists`.

---

## 4. Objek Data

### 4.1 Referensi

```jsonc
// PropertyType
{ "id": 1, "slug": "rumah", "name_id": "Rumah", "name_en": "House", "allow_sale": true, "allow_rent": true }

// Facility
{ "id": 4, "slug": "kolam-renang", "name_id": "Kolam Renang", "name_en": "Swimming Pool", "icon": "waves" }

// Province
{ "id": 21, "slug": "kepulauan-riau", "name": "Kepulauan Riau" }

// City
{ "id": 2171, "slug": "kota-batam", "name": "Kota Batam", "kind": "kota",
  "province": { "id": 21, "slug": "kepulauan-riau", "name": "Kepulauan Riau" } }
```

### 4.2 Image

```json
{
  "id": "0192f0c4-8b7e-7c3a-9a51-2f6d1e0b9a10",
  "url": "/media/properties/0192f0c4-.../0192f0c5-....webp",
  "width": 2400,
  "height": 1600,
  "sort_order": 0,
  "is_cover": true
}
```

`url` = `/media/` + `object_key` dan diakses dari origin website atau dashboard. `width`/`height` dipakai `next/image`.

### 4.3 PropertyCard (publik, daftar)

```json
{
  "id": "0192f0c4-8b7e-7c3a-9a51-2f6d1e0b9a10",
  "code": "MP-000123",
  "slug": "rumah-minimalis-batam-centre-k3x9q2",
  "title": "Rumah Minimalis 2 Lantai di Batam Centre",
  "listing_type": "sale",
  "market_type": "secondary",
  "property_type": { "id": 1, "slug": "rumah", "name_id": "Rumah", "name_en": "House" },
  "price": 1250000000,
  "rent_period": null,
  "is_price_negotiable": true,
  "location": {
    "district": "Batam Kota",
    "city": { "id": 2171, "slug": "kota-batam", "name": "Kota Batam" },
    "province": { "id": 21, "slug": "kepulauan-riau", "name": "Kepulauan Riau" }
  },
  "land_area": 120,
  "building_area": 140,
  "bedrooms": 3,
  "bathrooms": 2,
  "total_rooms": null,
  "cover_image": { "url": "/media/properties/.../....webp", "width": 2400, "height": 1600 },
  "image_count": 12,
  "images": [
    { "url": "/media/properties/.../cover.webp", "width": 2400, "height": 1600 },
    { "url": "/media/properties/.../ruang-tamu.webp", "width": 2400, "height": 1600 }
  ],
  "agent": {
    "agent_code": "AG-0007",
    "name": "Budi Santoso",
    "photo_url": "/media/.../avatar.webp",
    "whatsapp_number": "6281234567890"
  },
  "published_at": "2026-10-20T02:00:00Z",
  "availability": "open"
}
```

`agent` dimuat agar tombol *WhatsApp* di kartu (PRD WEB-H-02) dapat membentuk tautan WhatsApp tanpa request tambahan; `agent.photo_url` (foto profil agen, `null` bila belum ada) ditampilkan di baris agen kartu.

`images` (v1.2, kartu properti baru) berisi **maksimal 5** foto untuk carousel di dalam kartu, berurutan sama dengan detail (cover dulu, lalu `sort_order`); `[]` bila tidak ada foto. `image_count` tetap jumlah seluruh foto. `cover_image` dipertahankan untuk kompatibilitas (= elemen pertama `images`). Foto semua kartu dalam satu respons dimuat dengan satu query (tanpa N+1). **v1.1:** `agent` bernilai `null` untuk listing milik admin/perusahaan (termasuk hasil takeover, PRD §7.9); klien menampilkan MasterPro dengan kontak admin dari konfigurasi.

### 4.4 PropertyDetail (publik)

Semua field `PropertyCard`, ditambah:

```jsonc
{
  "description": "Rumah siap huni ...\nDekat sekolah dan pusat belanja.",
  "address": "Perumahan Contoh Indah Blok A No. 5",
  "latitude": 1.128,
  "longitude": 104.053,
  "maid_bedrooms": 1,
  "floors": 2,
  "floor_level": null,
  "carports": 2,
  "garages": 0,
  "electricity_va": 2200,
  "water_source": "PDAM",
  "certificate": "shm",
  "furnishing": "semi_furnished",
  "facing": "north",
  "year_built": 2019,
  "video_url": "https://www.youtube.com/watch?v=xxxx",
  "facilities": [ { "id": 1, "slug": "carport", "name_id": "Carport", "name_en": "Carport", "icon": "car" } ],
  "custom_facilities": ["Rooftop", "Smart Lock"],   // fasilitas tambahan per listing (PRD PRP-18); [] bila kosong/privat
  "images": [ { "id": "...", "url": "...", "width": 2400, "height": 1600, "sort_order": 0, "is_cover": true } ],
  "agent": {                       // memperluas agent dari PropertyCard
    "agent_code": "AG-0007",
    "name": "Budi Santoso",
    "photo_url": "/media/avatars/.../....webp",
    "whatsapp_number": "6281234567890"
  },
  "updated_at": "2026-10-25T08:30:00Z"
}
```

Agen publik **tidak** memuat email, telepon pribadi, atau id internal. `PropertyCard`/`PropertyDetail` **tidak memiliki** field `owner_name`/`owner_phone` (DTO publik adalah struct terpisah; ada test yang menjamin ini).

### 4.5 Property (dashboard)

Semua field `PropertyDetail`, ditambah/diubah:

```json
{
  "status": "active",
  "agent": {
    "id": "0192...",
    "agent_code": "AG-0007",
    "name": "Budi Santoso",
    "photo_url": "...",
    "whatsapp_number": "6281234567890",
    "status": "active"
  },
  "view_count": 342,
  "whatsapp_click_count": 18,
  "is_featured": false,
  "public_url": "https://masterpro.co.id/id/properti/rumah-minimalis-batam-centre-k3x9q2",
  "owner_name": "Bapak Andi",
  "owner_phone": "6281298765432",
  "takeover": null,
  "sale": null,
  "closed_at": null,
  "created_by": { "id": "0192...", "name": "Budi Santoso" },
  "updated_by": { "id": "0192...", "name": "Admin MasterPro" },
  "created_at": "2026-10-19T09:00:00Z",
  "updated_at": "2026-10-25T08:30:00Z"
}
```

`public_url` bernilai `null` bila status bukan `active`.

**v1.1:**
- `agent` bernilai `null` bila listing milik admin/perusahaan (`listing_agent_id` kosong). Pada request tetap bernama `agent_id` (§12.2).
- `owner_name`, `owner_phone`: kontak pemilik (opsional, `null` bila kosong). Hanya dikirim ke admin, agen pemilik listing, dan agen lain **untuk listing `active`** (A9). Tidak pernah ada di `/public/*`.
- `takeover`: `null`, atau `{ "original_agent": { "id", "agent_code", "name" }, "taken_over_at": "ISO8601", "exited_at": "ISO8601" }` pada daftar dan detail listing dashboard admin. Gunakan `exited_at` untuk tanggal keluar dan `taken_over_at` untuk waktu tindakan admin. Metadata pengambilalihan khusus dashboard admin.
- `sale`: `null`, atau ringkasan penjualan `{ "id", "sold_at", "price_snapshot" }` (hanya untuk admin; rincian di §14.3).
- Bila pemanggil adalah agen dan listing milik agen lain (hanya `active`), objek bersifat hanya-baca (perubahan detail, status, dan foto → `404`; penghapusan listing memerlukan peran admin). Daftar dashboard (`GET /properties`) mengembalikan versi ringkas: field `PropertyCard` + `status`, `agent` (id, agent_code, name), `view_count`, `whatsapp_click_count`, `created_at`, `updated_at`. Kontak pemilik tersedia dari detail dashboard (`GET /properties/{id}`). Pada katalog publik, listing perusahaan memakai nama MasterPro dan tidak memakai nomor agen.

### 4.6 User

```json
{
  "id": "0192...",
  "name": "Budi Santoso",
  "email": "budi@contoh.id",
  "phone": "081234567890",
  "role": "agent",
  "status": "active",
  "avatar_url": "/media/avatars/.../....webp",
  "last_login_at": "2026-10-27T01:12:00Z",
  "created_at": "2026-09-01T03:00:00Z",
  "updated_at": "2026-10-27T01:12:00Z",
  "agent": {
    "id": "0192...",
    "agent_code": "AG-0007",
    "whatsapp_number": "6281234567890",
    "bio": "Spesialis properti Batam Centre.",
    "service_area": "Batam Kota, Nongsa",
    "joined_at": "2026-09-01"
  }
}
```

`agent` bernilai `null` untuk admin.

### 4.7 Agent (admin)

```json
{
  "id": "0192...",
  "agent_code": "AG-0007",
  "whatsapp_number": "6281234567890",
  "bio": "Spesialis properti Batam Centre.",
  "service_area": "Batam Kota, Nongsa",
  "joined_at": "2026-09-01",
  "status": "active",
  "join_method": "sponsoring",
  "leader": { "id": "0192...", "agent_code": "AG-0003", "name": "Siti Rahma" },
  "member_count": 4,
  "exited_at": null,
  "user": {
    "id": "0192...",
    "name": "Budi Santoso",
    "email": "budi@contoh.id",
    "phone": "081234567890",
    "status": "active",
    "avatar_url": "...",
    "last_login_at": "2026-10-27T01:12:00Z"
  },
  "listing_counts": { "total": 14, "draft": 1, "active": 9, "sold": 3, "rented": 0, "inactive": 1 },
  "created_at": "2026-09-01T03:00:00Z",
  "updated_at": "2026-10-01T03:00:00Z"
}
```

**v1.1:** `status` ∈ `active` | `inactive` | `exited` (PRD §7.9; `active`/`inactive` sinkron dengan `user.status`). `join_method` ∈ `sponsoring` | `distribusi` | `generasi_pertama`. `leader` bernilai `null` bila leader adalah perusahaan (`generasi_pertama`, atau member agen keluar yang dialihkan ke perusahaan). `member_count` = jumlah member langsung (semua status). `exited_at` terisi hanya bila `status = exited`.

### 4.8 Enum

| Field | Nilai |
|---|---|
| `role` | `admin`, `agent` |
| `status` (user) | `active`, `inactive` |
| `status` (agen) | `active`, `inactive`, `exited` |
| `join_method` | `sponsoring`, `distribusi`, `generasi_pertama` |
| `side` (komisi) | `listing`, `closing` |
| `kind` (entri komisi, mentah) | `agent`, `referral`, `sharing`, `company_net`, `company_side` |
| `kind` (payout & ringkasan agen) | `listing`, `closing`, `referral`, `sharing` |
| `status` (entri komisi) | `unpaid`, `paid`, `forfeited` |
| `listing_type` | `sale`, `rent` |
| `market_type` | `primary`, `secondary` |
| `status` (properti) | `draft`, `active`, `sold`, `rented`, `inactive` |
| `rent_period` | `monthly`, `yearly` |
| `certificate` | `shm`, `hgb`, `strata`, `girik`, `ajb`, `ppjb`, `other` |
| `furnishing` | `unfurnished`, `semi_furnished`, `fully_furnished` |
| `facing` | `north`, `south`, `east`, `west`, `northeast`, `northwest`, `southeast`, `southwest` |
| `sort` publik | `newest` (default), `price_asc`, `price_desc`, `popular`, `land_area_desc` |
| `sort` dashboard | `updated` (default), `newest`, `oldest`, `price_asc`, `price_desc`, `popular` |
| `scope` (daftar properti, khusus agen) | `mine` (default), `others` (listing `active` milik agen lain, A9). Diabaikan untuk admin (admin selalu melihat semua; gunakan `agent_id`). |

---

## 5. Ringkasan Endpoint

| Metode | Path | Akses | Keterangan |
|---|---|---|---|
| GET | `/health` | 🌐 | Status layanan |
| GET | `/public/properties` | 🌐 | Katalog + pencarian + filter |
| GET | `/public/properties/{slug}` | 🌐 | Detail listing aktif |
| GET | `/public/properties/{slug}/similar` | 🌐 | Properti serupa |
| POST | `/public/properties/{slug}/events` | 🌐 | Catat `view` / `whatsapp_click` |
| GET | `/public/property-types` | 🌐 | Tipe properti |
| GET | `/public/facilities` | 🌐 | Fasilitas |
| GET | `/public/locations/provinces` | 🌐 | Provinsi |
| GET | `/public/locations/cities` | 🌐 | Kabupaten/kota |
| GET | `/public/sitemap/properties` | 🌐 | Slug + `updated_at` untuk sitemap |
| GET | `/public/commission/simulate` | 🌐 | Simulator komisi (rumus sama dengan mesin komisi) |
| GET | `/public/agents` | 🌐 | Direktori agen aktif + jumlah listing tayang |
| GET | `/public/agents/{slug}` | 🌐 | Profil agen / kantor (`masterpro`) + jumlah listing tayang |
| POST | `/auth/login` | 🌐 | Login |
| POST | `/auth/refresh` | 🌐 (cookie) | Rotasi sesi |
| POST | `/auth/logout` | 🔐 | Logout |
| GET | `/auth/me` | 🔐 | Pengguna saat ini |
| PATCH | `/account/profile` | 🔐 | Ubah profil sendiri |
| POST | `/account/avatar` | 🔐 | Unggah foto profil |
| DELETE | `/account/avatar` | 🔐 | Hapus foto profil |
| PUT | `/account/password` | 🔐 | Ganti password sendiri |
| GET | `/users` | 👑 | Daftar akun |
| POST | `/users` | 👑 | Buat akun admin |
| GET | `/users/{id}` | 👑 | Detail akun |
| PATCH | `/users/{id}` | 👑 | Ubah akun |
| PATCH | `/users/{id}/status` | 👑 | Aktif/nonaktif |
| PUT | `/users/{id}/password` | 👑 | Reset password |
| GET | `/agents` | 👑 | Daftar agen |
| GET | `/agents/options` | 👑 | Daftar ringkas untuk pilihan |
| POST | `/agents` | 👑 | Buat agen + akun |
| GET | `/agents/{id}` | 👑 | Detail agen |
| PATCH | `/agents/{id}` | 👑 | Ubah agen |
| POST | `/agents/{id}/photo` | 👑 | Unggah foto agen |
| PATCH | `/agents/{id}/leader` | 👑 | Koreksi leader (agen belum bertransaksi) |
| GET | `/agents/{id}/leader-logs` | 👑 | Riwayat penetapan/koreksi leader |
| GET | `/agents/{id}/network` | 👑 | Member, akumulasi omset, saldo sharing agen tsb. |
| POST | `/agents/{id}/exit/preview` | 👑 | Pratinjau dana dialihkan & member terdampak |
| POST | `/agents/{id}/exit` | 👑 | Keluarkan agen (permanen) |
| GET | `/network/me` | 🧑 | Member, akumulasi omset, saldo sharing profit saya |
| GET | `/properties` | 🔐 | Daftar listing (agen: miliknya) |
| POST | `/properties` | 🔐 | Buat listing (draf) |
| GET | `/properties/export` | 👑 | Ekspor Excel |
| GET | `/properties/{id}` | 🔐 | Detail listing |
| PATCH | `/properties/{id}` | 🔐 | Ubah listing |
| PATCH | `/properties/{id}/status` | 🔐 | Ubah status |
| DELETE | `/properties/{id}` | 👑 | Hapus (soft delete) |
| POST | `/properties/{id}/images` | 🔐 | Unggah foto |
| PATCH | `/properties/{id}/images` | 🔐 | Urutan & cover |
| DELETE | `/properties/{id}/images/{image_id}` | 🔐 | Hapus foto |
| POST | `/properties/{id}/sale/preview` | 👑 | Pratinjau pembagian komisi |
| POST | `/properties/{id}/sale` | 👑 | Tandai terjual + catat komisi |
| GET | `/properties/{id}/sale` | 👑 | Rincian penjualan & komisi |
| GET | `/commissions/summary` | 🔐 | Ringkasan saldo per jenis komisi |
| GET | `/commissions/entries` | 🔐 | Log komisi per transaksi |
| POST | `/payouts` | 👑 | Catat pembayaran + terbitkan invoice |
| GET | `/payouts` | 🔐 | Daftar pembayaran/invoice (agen: miliknya) |
| GET | `/payouts/{id}` | 🔐 | Detail pembayaran + rincian entri |
| GET | `/payouts/{id}/invoice.pdf` | 🔐 | Unduh invoice PDF |
| GET | `/reports/commissions` | 👑 | Laporan komisi perusahaan |
| GET | `/dashboard/summary` | 🔐 | Statistik ringkas |

Semua path di atas relatif terhadap `/api/v1`.

---

## 6. Health

### `GET /health` 🌐

```json
200 { "success": true, "data": { "status": "ok", "database": "ok", "storage": "ok", "version": "3f2a9c1" } }
503 { "success": false, "error": { "code": "SERVICE_UNAVAILABLE", "message": "Database tidak tersedia" } }
```

---

## 7. Publik

### 7.1 `GET /public/properties` 🌐

Hanya listing yang memenuhi visibilitas publik (PRD §7.2).

| Query | Tipe | Keterangan |
|---|---|---|
| `q` | string | Judul, kode, alamat, kecamatan, deskripsi, nama kota |
| `listing_type` | enum | `sale` \| `rent` |
| `market_type` | enum | `primary` \| `secondary` |
| `property_type` | slug, multi | mis. `rumah,ruko` |
| `province` | slug | |
| `city` | slug, multi | |
| `min_price`, `max_price` | int | rupiah |
| `min_land_area`, `max_land_area` | number | m² |
| `min_building_area`, `max_building_area` | number | m² |
| `bedrooms`, `bathrooms` | int | minimum |
| `certificate` | enum, multi | |
| `furnishing` | enum, multi | |
| `agent` | uuid \| `company` | Hanya listing agen listing ini (`id` dari §7.11); `company` = listing milik perusahaan (tanpa agen listing). Nilai lain → `422 VALIDATION_ERROR`; uuid yang tidak dikenal menghasilkan daftar kosong. |
| `sort` | enum | lihat §4.8 |
| `page`, `per_page` | int | default 1, 12; maks 48 |

**200** → `data: PropertyCard[]` + `meta`.

### 7.2 `GET /public/properties/{slug}` 🌐

**200** → `data: PropertyDetail`. **404** bila tidak ada / tidak tayang.

### 7.3 `GET /public/properties/{slug}/similar` 🌐

Query: `limit` (default 8, maks 12). Kriteria: tipe & kota sama, `listing_type` sama, harga ±30%, bukan listing itu sendiri; bila kurang, dilengkapi tipe & `listing_type` sama di provinsi sama, lalu terbaru. **200** → `data: PropertyCard[]`.

### 7.4 `POST /public/properties/{slug}/events` 🌐

```json
{ "type": "view" }            // atau "whatsapp_click"
```

**202** tanpa body (selalu, termasuk saat dedup). **404** bila listing tidak tayang. **422** bila `type` tidak valid.

### 7.5 `GET /public/property-types` 🌐

Query: `listing_type` (opsional, menyaring `allow_sale`/`allow_rent`). **200** → `data: (PropertyType & { "active_listing_count": int })[]`, urut `sort_order`.

### 7.6 `GET /public/facilities` 🌐

**200** → `data: Facility[]`, urut `sort_order`.

### 7.7 `GET /public/locations/provinces` 🌐

Query: `has_listings` (`true` → hanya yang punya listing tayang). **200** → `data: Province[]`.

### 7.8 `GET /public/locations/cities` 🌐

| Query | Keterangan |
|---|---|
| `province` | slug provinsi |
| `q` | cari nama (trigram, min 2 karakter) |
| `has_listings` | `true` → hanya yang punya listing tayang |
| `limit` | default 50, maks 600 |

**200** → `data: (City & { "active_listing_count": int })[]`, urut `active_listing_count DESC, name ASC`.

### 7.9 `GET /public/sitemap/properties` 🌐

**200** → `data: [{ "slug": "...", "updated_at": "..." }]` — semua listing tayang (maks 50.000, urut `updated_at DESC`).

### 7.10 `GET /public/commission/simulate` 🌐

Simulator komisi (B9). Memakai **fungsi mesin komisi yang sama** dengan penjualan sungguhan (PRD §7.8), tanpa membaca data agen/leader; hasil identik dengan perhitungan backend untuk skenario yang sama.

| Query | Wajib | Keterangan |
|---|---|---|
| `price` | ya | harga jual, integer rupiah, `1`–`1000000000000` |
| `listing_by` | tidak | `agent` (default) \| `company` — siapa yang mengerjakan sisi listing |
| `closing_by` | tidak | `agent` (default) \| `company` — sisi closing |
| `listing_has_leader` | tidak | `true` (default) \| `false` (agen generasi pertama) — hanya bila `listing_by=agent` |
| `closing_has_leader` | tidak | `true` (default) \| `false` — hanya bila `closing_by=agent` |

**200**:

```json
{
  "success": true,
  "data": {
    "price": 1000000000,
    "gross_commission": 30000000,
    "rates": { "gross_percent": 3, "listing_side_percent": 25, "closing_side_percent": 75, "agent_percent": 80, "company_percent": 71, "referral_percent": 25, "sharing_percent": 4 },
    "sides": [
      { "side": "closing", "amount": 22500000, "worked_by": "agent", "agent": 18000000, "company_net": 3195000, "company_side": 0, "referral": 1125000, "sharing": 180000 },
      { "side": "listing", "amount": 7500000,  "worked_by": "agent", "agent": 6000000,  "company_net": 1065000, "company_side": 0, "referral": 375000,  "sharing": 60000 }
    ],
    "totals": { "agent": 24000000, "company": 4260000, "referral": 1500000, "sharing": 240000 }
  }
}
```

`totals.company` = `Σ company_net + Σ company_side` dan selalu: `agent + company + referral + sharing = gross_commission`. Error: `422 VALIDATION_ERROR` (mis. `price` tidak valid). Bagian `rates` dikirim agar landing menampilkan persentase tanpa menduplikasi konstanta.

Aturan tambahan (B9):

- Urutan `sides` selalu `closing` lalu `listing`. Sisi yang dikerjakan perusahaan memakai `worked_by: "company"`: seluruh `amount` masuk `company_side`, sedangkan `agent`, `company_net`, `referral`, dan `sharing` bernilai 0.
- Agen tanpa leader (`*_has_leader=false`) membuat `referral` dan `sharing` sisi itu bernilai 0 dan porsinya masuk `company_net`, sama seperti penjualan sungguhan. `*_has_leader` diabaikan bila sisi itu dikerjakan perusahaan.
- Validasi: `price` wajib berupa bilangan bulat tanpa pecahan dan tanpa tanda (**422** `field: price`); `listing_by`/`closing_by` hanya `agent` atau `company`; `*_has_leader` hanya `true` atau `false`. Nilai lain → **422** dengan `field` yang bersangkutan.
- Endpoint murni hitung: tidak membaca atau menulis database, tidak memakai cookie, dan responsnya ikut `Cache-Control` publik (§2).
- Simulasi memakai agen dan leader rekaan berstatus aktif; kasus agen listing yang sudah keluar tidak disimulasikan.

### 7.11 `GET /public/agents` 🌐

Direktori agen untuk halaman Agen website (PRD §5.5, WEB-AG-01). Tanpa query dan tanpa paginasi.

```json
{
  "data": {
    "company_listing_counts": { "total": 3, "sale": 2, "rent": 1 },
    "agents": [
      {
        "id": "0f8b2c1e-3d4a-4b5c-9e6f-7a8b9c0d1e2f",
        "slug": "siti-rahmawati",
        "name": "Siti Rahmawati",
        "photo_url": "/media/avatars/....webp",
        "whatsapp_number": "6281234567890",
        "listing_counts": { "total": 5, "sale": 4, "rent": 1 }
      }
    ]
  }
}
```

- `agents` hanya berisi agen yang **akun dan status agennya aktif** (`users.status = active` dan `agents.status = active`), urut `listing_counts.total DESC, name ASC`. Agen tanpa listing tayang tetap muncul dengan hitungan `0`.
- `listing_counts` dan `company_listing_counts` menghitung listing yang memenuhi visibilitas publik (PRD §7.2), `total = sale + rent`; `company_listing_counts` = listing tanpa agen listing.
- `photo_url` `null` bila agen belum mengunggah foto. Email, kode agen, leader, dan data komisi **tidak** dikirim.
- `id` adalah id agen yang dipakai filter `agent` pada §7.1; `slug` dipakai URL profil `/agen/{slug}` (§7.12).

### 7.12 `GET /public/agents/{slug}` 🌐

Profil agen untuk halaman `/agen/{slug}` website (PRD WEB-AG-02). Slug `masterpro` = profil kantor (listing tanpa agen listing).

```json
{
  "data": {
    "kind": "agent",
    "id": "0f8b2c1e-3d4a-4b5c-9e6f-7a8b9c0d1e2f",
    "slug": "siti-rahmawati",
    "name": "Siti Rahmawati",
    "photo_url": "/media/avatars/....webp",
    "whatsapp_number": "6281234567890",
    "listing_counts": { "total": 5, "sale": 4, "rent": 1 }
  }
}
```

- `kind`: `agent` | `company`. Untuk `company`: `id`, `photo_url`, dan `whatsapp_number` bernilai `null`, `name` = `"MasterPro"`; website memakai logo dan WhatsApp admin dari `lib/config.ts`.
- `listing_counts` menghitung listing tayang (PRD §7.2): `total = sale + rent`.
- Daftar listingnya diambil dari §7.1 dengan `agent={id}` (atau `agent=company`), ditambah `q` dan `sort` dari pencarian di halaman profil.
- **404** bila slug tidak dikenal atau agen tidak aktif (akun/status agen bukan `active`). Email, kode agen, leader, dan data komisi tidak dikirim.

---

## 8. Auth

### 8.1 `POST /auth/login` 🌐

```json
{ "email": "admin@masterpro.co.id", "password": "rahasia123" }
```

**200** → set cookie `mp_access` & `mp_refresh`; body:

```json
{ "success": true, "data": { "user": { /* User */ }, "access_expires_at": "2026-10-28T03:30:00Z" } }
```

Error: `401 INVALID_CREDENTIALS`, `403 ACCOUNT_INACTIVE`, `409 ALREADY_AUTHENTICATED`, `422 VALIDATION_ERROR`, `429 RATE_LIMITED`. Sukses memperbarui `last_login_at`.

### 8.2 `POST /auth/refresh` 🌐 (cookie `mp_refresh`)

Body kosong. **200** → cookie baru; `data: { "access_expires_at": "..." }`. **401 REFRESH_INVALID** → cookie dihapus. Pemakaian ulang refresh token yang sudah dirotasi mencabut seluruh sesi dalam *family* tersebut. Pengecualian *race* multi-tab: token lama yang dipakai ≤ 30 detik setelah dirotasi → `401 REFRESH_INVALID` **tanpa** mencabut sesi dan **tanpa** menghapus cookie (cookie baru sudah diterima tab lain).

### 8.3 `POST /auth/logout` 🔐

**204**. Mencabut sesi saat ini & menghapus kedua cookie. Idempoten.

### 8.4 `GET /auth/me` 🔐

**200** → `data: User`.

### 8.5 `GET /auth/session` 🌐 (cookie `mp_access`/`mp_refresh` bila ada)

Status login untuk tombol akun di header website (PRD WEB-G-01), dipanggil dari `masterpro.co.id` ke host dashboard dengan `credentials: 'include'`. Pengunjung tanpa sesi mendapat **200**, bukan 401.

```json
{ "success": true, "data": { "user": { "name": "Budi Santoso", "role": "agent", "avatar_url": "/media/avatars/…webp" }, "can_refresh": false } }
```

- Tanpa cookie access: `user: null`; `can_refresh: true` bila cookie refresh masih ada → klien memanggil `POST /auth/refresh` sekali lalu mengulang.
- Cookie access tidak berlaku lagi: error sama dengan §8.4 (`401`/`403`); klien menganggap belum login.

---

## 9. Akun Saya

### 9.1 `PATCH /account/profile` 🔐

```json
{
  "name": "Budi Santoso",
  "phone": "081234567890",
  "whatsapp_number": "6281234567890",
  "bio": "Spesialis properti Batam Centre.",
  "service_area": "Batam Kota, Nongsa"
}
```

Semua field opsional. `whatsapp_number`, `bio`, `service_area` hanya untuk agen (diabaikan untuk admin). Validasi: `name` 2–120; `phone` pola `^(\+62|62|0)8[0-9]{7,12}$`; `whatsapp_number` pola `^62[0-9]{8,13}$` (frontend menormalkan `08…`/`+62…` → `62…`). **200** → `data: User`. Memicu revalidasi listing agen.

### 9.2 `POST /account/avatar` 🔐

`multipart/form-data`, field `file` (JPEG/PNG/WebP, ≤ 10 MB). Diproses jadi WebP persegi 512 px. **200** → `data: User`.

### 9.3 `DELETE /account/avatar` 🔐

**200** → `data: User` (`avatar_url: null`).

### 9.4 `PUT /account/password` 🔐

```json
{ "current_password": "lama123", "new_password": "BaruAman2026", "new_password_confirmation": "BaruAman2026" }
```

Aturan password (*Password Complexity Policy*): 8–72 karakter, minimal 1 huruf besar (A–Z), 1 huruf kecil (a–z), 1 angka (0–9), dan 1 karakter spesial/simbol, serta tidak sama dengan password lama. **204**. Sesi lain dicabut; sesi saat ini tetap. Error: `401 INVALID_CURRENT_PASSWORD`, `422 VALIDATION_ERROR`.

---

## 10. Pengguna (Admin)

### 10.1 `GET /users` 👑

Query: `q` (nama/email), `role`, `status`, `sort` (`newest` default, `name`, `last_login`), `page`, `per_page`. **200** → `data: User[]` + `meta`.

### 10.2 `POST /users` 👑

Membuat akun **admin**.

```json
{ "name": "Siti Admin", "email": "siti@masterpro.co.id", "phone": "081200000000", "password": "AwalAman2026" }
```

**201** → `data: User`. Error: `409 EMAIL_TAKEN`, `422`.

### 10.3 `GET /users/{id}` 👑

**200** → `data: User`.

### 10.4 `PATCH /users/{id}` 👑

```json
{ "name": "Siti Admin", "email": "siti.admin@masterpro.co.id", "phone": "081200000001" }
```

**200** → `data: User`. Error: `409 EMAIL_TAKEN`.

### 10.5 `PATCH /users/{id}/status` 👑

```json
{ "status": "inactive" }
```

**200** → `data: User`. Menonaktifkan mencabut semua sesi akun tsb. dan (untuk agen) memicu revalidasi listing-nya. Error: `422 CANNOT_DEACTIVATE_SELF`, `409 LAST_ACTIVE_ADMIN`.

**v1.1:** untuk akun agen, aksi ini juga menyinkronkan `agents.status` (`active` ↔ `inactive`). Agen berstatus `exited` tidak dapat diaktifkan kembali → `409 AGENT_EXITED`. Nonaktif **tidak** menghanguskan komisi atau saldo (PRD §7.9). Status `exited` hanya dapat ditetapkan lewat §16.5.

### 10.6 `PUT /users/{id}/password` 👑

```json
{ "new_password": "ResetAman2026" }
```

**204**. Semua sesi akun tsb. dicabut. Dicatat di `audit_logs` (tanpa password).

---

## 11. Agen (Admin)

### 11.1 `GET /agents` 👑

Query: `q` (nama/email/kode/WhatsApp), `status` (status agen: `active`, `inactive`, `exited`; multi), `leader_id` (uuid leader, atau `company` untuk agen tanpa leader — A8), `sort` (`newest` default, `name`, `listings`, `members`), `page`, `per_page`. **200** → `data: Agent[]` (dengan `leader`, `member_count`) + `meta`.

### 11.2 `GET /agents/options` 👑

Untuk pilihan agen di form properti, pilihan leader, dan pilihan agen closing. Query: `q`, `status` (default `active`; agen `exited` tidak pernah dikembalikan). **200**:

```json
{ "success": true, "data": [ { "id": "0192...", "agent_code": "AG-0007", "name": "Budi Santoso", "status": "active" } ] }
```

### 11.3 `POST /agents` 👑

Membuat `users` (role `agent`) + `agents` dalam **satu transaksi**.

```json
{
  "name": "Budi Santoso",
  "email": "budi@contoh.id",
  "phone": "081234567890",
  "password": "ContohAman2026!",
  "whatsapp_number": "6281234567890",
  "bio": "Spesialis properti Batam Centre.",
  "service_area": "Batam Kota, Nongsa",
  "joined_at": "2026-09-01",
  "join_method": "sponsoring",
  "leader_id": "0192...",
  "confirm": true
}
```

Wajib: `name`, `email`, `password`, `whatsapp_number`, **`join_method`**, **`confirm: true`** (admin sudah melewati dialog konfirmasi yang menampilkan nama agen dan leader tujuan; tanpa itu `422 CONFIRMATION_REQUIRED`). `password` mengikuti aturan kompleksitas §9.4. `leader_id`: wajib bila `join_method` = `sponsoring`/`distribusi`; **harus kosong/`null`** bila `generasi_pertama` (leader = perusahaan). Leader harus agen `active`. `agent_code` dibuat otomatis. Penetapan awal dicatat di `leader_change_logs` (`from_leader_id` = null). **201** → `data: Agent`. Error: `409 EMAIL_TAKEN`, `422 LEADER_INVALID`, `422`.

Agen lama hasil migrasi memakai `join_method: generasi_pertama` dan `leader: null`. Log penempatan oleh migrasi memiliki `changed_by: null`.

### 11.4 `GET /agents/{id}` 👑

**200** → `data: Agent`. Listing agen diambil lewat `GET /properties?agent_id={id}`.

### 11.5 `PATCH /agents/{id}` 👑

Field sama dengan §11.3 kecuali `password` (semua opsional); **`join_method`, `leader_id`, dan `confirm` tidak diterima di sini** — leader hanya diubah lewat §16.3. **200** → `data: Agent`. Memicu revalidasi listing agen.

### 11.6 `POST /agents/{id}/photo` 👑

`multipart/form-data`, field `file`. Menyimpan ke avatar akun agen. **200** → `data: Agent`.

---

## 12. Properti (Dashboard)

Cakupan data otomatis: **admin** = semua listing (tidak termasuk yang dihapus); **agen** = listing miliknya (semua status), ditambah — hanya-baca — listing `active` milik agen lain bila `scope=others` atau saat membuka detailnya (A9). `agent_id` pada dokumen ini berarti **agen listing** (`listing_agent_id` di database); `null` = admin/perusahaan.

### 12.1 `GET /properties` 🔐

| Query | Keterangan |
|---|---|
| `q` | judul, kode, alamat |
| `status` | multi |
| `listing_type`, `market_type` | |
| `property_type` | slug, multi |
| `city` | slug |
| `agent_id` | 👑 saja (diabaikan untuk agen). Nilai `company` menyaring listing milik admin/perusahaan (termasuk takeover) |
| `scope` | 🧑 agen saja: `mine` (default) \| `others` (listing `active` agen lain). Diabaikan untuk admin |
| `takeover` | 👑 `true` = hanya listing hasil takeover. Jika digabung dengan UUID pada `agent_id`, UUID menyaring agen asal. |
| `min_price`, `max_price` | |
| `created_from`, `created_to` | `YYYY-MM-DD` (WIB, inklusif) |
| `sort` | lihat §4.8 |
| `page`, `per_page` | default 1, 20; maks 100 |

**200** → `data: PropertyListItem[]` (§4.5 versi ringkas) + `meta`.

### 12.2 `POST /properties` 🔐

Selalu membuat listing berstatus **`draft`** (foto diunggah setelahnya, lalu tayangkan via §12.6).

```json
{
  "agent_id": "0192...",
  "owner_name": "Bapak Andi",
  "owner_phone": "6281298765432",
  "listing_type": "sale",
  "market_type": "secondary",
  "property_type_id": 1,
  "title": "Rumah Minimalis 2 Lantai di Batam Centre",
  "description": "Rumah siap huni ...",
  "price": 1250000000,
  "rent_period": null,
  "is_price_negotiable": true,
  "province_id": 21,
  "city_id": 2171,
  "district": "Batam Kota",
  "address": "Perumahan Contoh Indah Blok A No. 5",
  "latitude": 1.128,
  "longitude": 104.053,
  "land_area": 120,
  "building_area": 140,
  "bedrooms": 3,
  "bathrooms": 2,
  "maid_bedrooms": 1,
  "floors": 2,
  "floor_level": null,
  "total_rooms": null,
  "carports": 2,
  "garages": 0,
  "electricity_va": 2200,
  "water_source": "PDAM",
  "certificate": "shm",
  "furnishing": "semi_furnished",
  "facing": "north",
  "year_built": 2019,
  "video_url": "https://www.youtube.com/watch?v=xxxx",
  "facility_ids": [1, 3, 6],
  "custom_facilities": ["Rooftop", "Smart Lock"]
}
```

- `custom_facilities` (opsional): fasilitas tambahan khusus listing ini (PRD PRP-18), maks. 20 item, masing-masing ≤ 40 karakter. Spasi dipangkas, item kosong dan duplikat (tanpa membedakan huruf besar/kecil) dibuang. Pada `PATCH`, field yang dikirim **mengganti seluruh daftar** (`[]` = hapus semua); tidak dikirim = tidak berubah. Ikut disembunyikan di respons publik bila `facilities` termasuk `private_fields`.

- `agent_id`: untuk admin **opsional**: UUID agen `active`, atau `null`/dihilangkan = **listing milik admin/perusahaan**; untuk agen diabaikan (diisi agen pemanggil). Agen `exited` tidak boleh dipilih (`422 AGENT_EXITED`).
- `owner_name` (≤ 120), `owner_phone` (`phone_id`) — opsional, kontak pemilik properti; hanya tampil di dashboard (§4.5).
- Draf hanya mewajibkan: `listing_type`, `market_type`, `property_type_id`, `title`, `price`, `province_id`, `city_id` (+ `rent_period` bila `rent`). Kelengkapan penuh dicek saat tayang (PRD §7.4).
- Field yang "tidak dipakai" untuk tipe tsb. → `422 not_allowed_for_type` bila diisi non-null.
- `city_id` harus milik `province_id`. `video_url` hanya domain `youtube.com`/`youtu.be`.
- Tipe tidak mengizinkan sewa → `422 TYPE_NOT_ALLOWED_FOR_LISTING`.

**201** → `data: Property`.

### 12.3 `GET /properties/{id}` 🔐

**200** → `data: Property`.

### 12.4 `PATCH /properties/{id}` 🔐

Body: field §12.2, semua opsional (`code`, `slug`, `status` tidak dapat diubah di sini). Untuk kontak pemilik, field yang dihilangkan mempertahankan nilai lama; `null` atau teks kosong menghapus nilai. `agent_id` hanya diterima dari admin (agen → `403 FORBIDDEN`); admin dapat mengisinya `null` (jadikan milik perusahaan). Mengganti `agent_id` pada listing yang **sudah terjual** → `409 PROPERTY_ALREADY_SOLD` (sisi listing sudah ter-snapshot). Bila listing `active` dan perubahan membuat syarat tayang tidak terpenuhi → `422 PUBLISH_REQUIREMENTS_NOT_MET`. **200** → `data: Property`. Memicu revalidasi.

### 12.5 `DELETE /properties/{id}` 👑

**204**. Soft delete (`deleted_at`). Memicu revalidasi. Dicatat di audit. Listing yang sudah punya penjualan terkonfirmasi **tidak dapat dihapus** → `409 PROPERTY_HAS_SALE`, karena komisi dan pembayarannya masih merujuk ke listing itu. Listing yang tidak laku cukup dinonaktifkan (§12.6).

### 12.6 `PATCH /properties/{id}/status` 🔐 — **dihapus (v1.2)**

Status listing dipecah menjadi tiga sumbu (PRD §7.2). Gunakan `POST /properties/{id}/publish`, `PATCH /properties/{id}/visibility`, dan `PATCH /properties/{id}/availability` (§20.3–§20.5); penjualan tetap lewat Tandai terjual (§14). Kode error `PUBLISH_REQUIREMENTS_NOT_MET` (422) kini dikembalikan oleh `publish` dengan bentuk yang sama:

```json
{
  "success": false,
  "error": {
    "code": "PUBLISH_REQUIREMENTS_NOT_MET",
    "message": "Listing belum memenuhi syarat untuk ditayangkan",
    "details": [
      { "field": "images", "code": "required", "message": "Minimal 1 foto" },
      { "field": "certificate", "code": "required_for_type", "message": "Sertifikat wajib untuk properti dijual" }
    ]
  }
}
```

### 12.7 `POST /properties/{id}/images` 🔐

`multipart/form-data`, field `files` (berulang, 1–20 file per request). Batas: 10 MB/file, 60 MB/request, total foto per listing ≤ 20.

**201**:

```json
{
  "success": true,
  "data": {
    "uploaded": [ { /* Image */ } ],
    "failed": [ { "filename": "IMG_0001.HEIC", "code": "UNSUPPORTED_MEDIA_TYPE", "message": "Format harus JPG, PNG, atau WebP" } ]
  }
}
```

Foto pertama pada listing tanpa cover otomatis menjadi cover. Total melebihi 20 → `422 IMAGE_LIMIT_EXCEEDED` (tidak ada yang diunggah).

Foto diolah di server (PRD §10.6, PRP-19): jenis file dicek dari isinya, sisi terpanjang diperkecil ke maks 2400 px, diputar sesuai EXIF, diberi watermark MasterPro, lalu disimpan sebagai WebP tanpa metadata. `width`/`height` adalah ukuran hasil olahan.

Kode per file di `failed`: `UNSUPPORTED_MEDIA_TYPE`, `FILE_TOO_LARGE` (> 10 MB), `IMAGE_TOO_LARGE` (> 50 megapiksel), `INVALID_IMAGE` (rusak), `OPEN_FAILED`, `PROCESSING_FAILED`, `STORAGE_FAILED`.

### 12.8 `PATCH /properties/{id}/images` 🔐

```json
{ "order": ["id-foto-3", "id-foto-1", "id-foto-2"], "cover_image_id": "id-foto-3" }
```

`order` harus memuat **semua** id foto listing tsb. tepat sekali. **200** → `data: Image[]` (urut baru). Memicu revalidasi.

### 12.9 `DELETE /properties/{id}/images/{image_id}` 🔐

**204**. Objek di storage ikut dihapus. Bila cover dihapus, foto urutan pertama berikutnya menjadi cover. Menghapus foto terakhir dari listing `active` → `422 PUBLISH_REQUIREMENTS_NOT_MET`.

### 12.10 `GET /properties/export` 👑

Query: sama dengan §12.1 (tanpa `page`/`per_page`). Respons:

```
200 OK
Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet
Content-Disposition: attachment; filename="masterpro-properti-20261028-1015.xlsx"
```

Isi file sesuai PRD §6.6. Error: `422 EXPORT_TOO_LARGE`. Frontend mengunduh via `fetch` → `blob` (bukan tautan langsung) agar error JSON dapat ditampilkan.

---

## 13. Ringkasan Dashboard

### `GET /dashboard/summary` 🔐

Data dibatasi milik agen untuk peran agen.

```json
{
  "success": true,
  "data": {
    "properties": { "total": 124, "draft": 6, "active": 88, "sold": 17, "rented": 5, "inactive": 8 },
    "agents": { "total": 23, "active": 21 },
    "totals": { "view_count": 15320, "whatsapp_click_count": 812 },
    "top_viewed": [ { "id": "...", "code": "MP-000123", "title": "...", "view_count": 342, "whatsapp_click_count": 18, "cover_image": { } } ],
    "recently_updated": [ { "id": "...", "code": "MP-000140", "title": "...", "status": "draft", "updated_at": "..." } ]
  }
}
```

`agents` bernilai `null` untuk peran agen. `top_viewed` & `recently_updated` masing-masing maks 5.

---

## 14. Penjualan

Menandai listing **jual** terjual dan mencatat komisi (B1). Aturan perhitungan: PRD §7.8. Semua endpoint 👑 Admin. Listing `rent` → `422 LISTING_NOT_FOR_SALE`.

### 14.1 `POST /properties/{id}/sale/preview` 👑

Tidak menyimpan apa pun. Harga dasar = `price` listing **saat ini**.

```json
{ "closing_agent_id": "0192...", "sold_at": "2026-11-20" }
```

- `closing_agent_id`: UUID agen `active`, atau `null` = **Perusahaan/Admin** mengerjakan closing. Agen `inactive` → `422 CLOSING_AGENT_NOT_ACTIVE`; agen `exited` → `409 AGENT_EXITED`.
- `sold_at`: `YYYY-MM-DD` (hari WIB), tidak di masa depan dan tidak sebelum tanggal listing dibuat (`created_at` dalam WIB). Pelanggaran → `422 VALIDATION_ERROR` dengan `details[].field = "sold_at"` dan `code` `invalid_date` (format/masa depan) atau `before_listing`.
- Agen listing diambil dari listing: `agent_id` listing, atau perusahaan bila `null`.

**200** → `data: SalePreview`:

```json
{
  "property": { "id": "0192...", "code": "MP-000123", "title": "Rumah Minimalis ..." },
  "price_snapshot": 1000000000,
  "gross_commission": 30000000,
  "preview_key": "...",
  "rates": { "gross_percent": 3, "listing_side_percent": 25, "closing_side_percent": 75, "agent_percent": 80, "company_percent": 71, "referral_percent": 25, "sharing_percent": 4 },
  "sides": [
    {
      "side": "closing",
      "amount": 22500000,
      "worked_by": "agent",
      "agent":  { "id": "0192...", "agent_code": "AG-0009", "name": "Dewi" },
      "leader": { "id": "0192...", "agent_code": "AG-0003", "name": "Siti Rahma" },
      "entries": [
        { "kind": "agent",       "beneficiary": { "type": "agent", "agent_id": "0192..." }, "amount": 18000000 },
        { "kind": "referral",    "beneficiary": { "type": "agent", "agent_id": "0192..." }, "amount": 1125000 },
        { "kind": "sharing",     "beneficiary": { "type": "agent", "agent_id": "0192..." }, "amount": 180000 },
        { "kind": "company_net", "beneficiary": { "type": "company", "agent_id": null },     "amount": 3195000 }
      ]
    },
    { "side": "listing", "amount": 7500000, "worked_by": "company", "agent": null, "leader": null,
      "entries": [ { "kind": "company_side", "beneficiary": { "type": "company", "agent_id": null }, "amount": 7500000 } ] }
  ],
  "warnings": [ { "code": "LISTING_AGENT_EXITED", "message": "Agen listing sudah keluar; sisi listing masuk perusahaan" } ]
}
```

`worked_by` ∈ `agent` | `company`. Pada `entries`, `beneficiary.agent_id` di baris `referral`/`sharing` adalah **leader** agen sisi itu. Bila agen sisi itu generasi pertama (leader `null`), `referral` & `sharing` tidak muncul dan jumlahnya sudah masuk `company_net` (PRD §7.8). Jumlah semua `entries[].amount` = `gross_commission` (invarian). `warnings[].code` ∈ `LISTING_AGENT_EXITED`, `NO_LEADER` (informasi untuk admin). Respons juga berisi `preview_key`, yang dipakai dashboard saat mengonfirmasi pembagian yang sudah ditinjau.

### 14.2 `POST /properties/{id}/sale` 👑

Mengonfirmasi penjualan. Dalam **satu transaksi DB**: memperbarui status listing menjadi `sold` (`closed_at` = `sold_at` pukul 00.00 UTC, sehingga tanggal kalendernya sama dengan `sold_at`), membuat `sales` (snapshot harga, persentase, agen & leader tiap sisi), `commission_entries`, dan `sharing_profit_ledger` (omset bagi leader yang berhak). Memicu revalidasi website.

```json
{ "closing_agent_id": "0192...", "sold_at": "2026-11-20", "expected_price": 1000000000, "preview_key": "...", "confirm": true }
```

`expected_price` = `price_snapshot` dari pratinjau; bila listing sudah berubah harga → `409 PRICE_CHANGED` (tinjau pratinjau lagi). Dashboard mengirim `preview_key` dari pratinjau; bila diisi dan pembagian sudah berubah → `409 SALE_PREVIEW_CHANGED`. `confirm: true` wajib (`422 CONFIRMATION_REQUIRED`). Listing harus berstatus `active`, selain itu `409 INVALID_STATUS_TRANSITION`; sudah punya penjualan → `409 PROPERTY_ALREADY_SOLD`.

**201** → `data: Sale` (§14.3).

### 14.3 `GET /properties/{id}/sale` 👑

Rincian penjualan listing terjual: agen listing, agen closing, harga, tanggal, dan rincian komisi.

```json
{
  "success": true,
  "data": {
    "id": "0192...",
    "property": { "id": "0192...", "code": "MP-000123", "title": "..." },
    "price_snapshot": 1000000000,
    "gross_commission": 30000000,
    "rates_snapshot": { "gross_percent": 3, "listing_side_percent": 25, "closing_side_percent": 75, "agent_percent": 80, "company_percent": 71, "referral_percent": 25, "sharing_percent": 4 },
    "listing_agent":  { "id": "0192...", "agent_code": "AG-0007", "name": "Budi Santoso" },
    "closing_agent":  { "id": "0192...", "agent_code": "AG-0009", "name": "Dewi" },
    "listing_leader": null,
    "closing_leader": { "id": "0192...", "agent_code": "AG-0003", "name": "Siti Rahma" },
    "sold_at": "2026-11-20",
    "entries": [ { "id": "0192...", "side": "closing", "kind": "agent", "agent_id": "0192...", "amount": 18000000, "status": "unpaid" } ],
    "created_by": { "id": "0192...", "name": "Admin MasterPro" },
    "created_at": "2026-11-20T03:00:00Z"
  }
}
```

`listing_agent`/`closing_agent`/`*_leader` bernilai `null` bila perusahaan. Tidak ada penjualan → `404 NOT_FOUND`.

---

## 15. Komisi

Ledger komisi (PRD §7.8, §13.6). Entri tidak pernah diubah selain `status`/`payout_id`.

### 15.1 `GET /commissions/summary` 🔐

Agen: milik sendiri. Admin: wajib `agent_id` (query). Ringkasan per jenis (B3).

```json
{
  "success": true,
  "data": {
    "by_kind": {
      "listing":  { "unpaid": 6000000,  "paid": 12000000 },
      "closing":  { "unpaid": 18000000, "paid": 0 },
      "referral": { "unpaid": 1500000,  "paid": 0 },
      "sharing":  { "unpaid": 240000,   "paid": 1000000 }
    },
    "totals": { "unpaid": 25740000, "paid": 13000000 }
  }
}
```

`listing`/`closing` = entri `kind: agent` per `side`. **`sharing.unpaid` = saldo sharing profit** (= 1% × akumulasi omset, §16.2), bukan jumlah entri; `sharing.paid` = total penarikan sharing. Entri `forfeited` tidak dihitung.

### 15.2 `GET /commissions/entries` 🔐

Log komisi per transaksi. Agen: milik sendiri; admin: filter `agent_id`.

| Query | Keterangan |
|---|---|
| `agent_id` | 👑 saja |
| `kind` | `listing`, `closing`, `referral`, `sharing` (multi) |
| `status` | `unpaid`, `paid`, `forfeited` (multi) |
| `from`, `to` | `YYYY-MM-DD` pada `sold_at` (inklusif) |
| `page`, `per_page` | default 1, 20; maks 100 |

**200** → `data: CommissionEntry[]` + `meta`:

```json
{
  "id": "0192...",
  "sale_id": "0192...",
  "property": { "id": "0192...", "code": "MP-000123", "title": "..." },
  "side": "closing",
  "kind": "closing",
  "amount": 18000000,
  "status": "unpaid",
  "payout_id": null,
  "sold_at": "2026-11-20"
}
```

`kind` pada respons memakai nilai tampilan (`listing`/`closing`/`referral`/`sharing`). Entri `sharing` mencatat nilai per penjualan dengan `status` `unpaid` meski sebagian saldo sudah ditarik. Saldo tersedia di §15.1/§16.2 (PRD §7.10).

---

## 16. Jaringan Leader & Status Agen

### 16.1 Daftar struktur (A8)

Tidak ada endpoint khusus: gunakan `GET /agents` (§11.1) dengan `leader_id` dan `sort=members`; setiap `Agent` memuat `leader` dan `member_count`.

### 16.2 `GET /network/me` 🧑 · `GET /agents/{id}/network` 👑

Member, akumulasi omset, dan saldo sharing profit (B4). Agen tanpa member menerima `member_count: 0` dan `members` kosong.

```json
{
  "success": true,
  "data": {
    "member_count": 4,
    "accumulated_omset": 150000000,
    "sharing_balance": 1500000,
    "threshold": 100000000,
    "withdrawable": true,
    "remaining_to_threshold": 0,
    "members": [
      { "agent_id": "0192...", "agent_code": "AG-0009", "name": "Dewi", "status": "active", "omset": 90000000, "joined_at": "2026-09-01" }
    ]
  }
}
```

`accumulated_omset` = `SUM(sharing_profit_ledger.omset_delta)`; `sharing_balance` = `floor(accumulated_omset / 100)` (1%); `withdrawable` = `accumulated_omset ≥ threshold`; `remaining_to_threshold` = `max(0, threshold − accumulated_omset)`. `members[].omset` menjumlahkan bagian agen dari sisi listing dan closing yang tercatat untuk leader ini pada snapshot penjualan. Penarikan mengurangi `accumulated_omset` dan mempertahankan angka historis tiap member. `members[].joined_at` bernilai `null` jika tanggal bergabung belum diisi. `threshold` selalu `100000000` (konstanta backend).

### 16.3 `PATCH /agents/{id}/leader` 👑

Koreksi leader (A6). Perubahan diizinkan bila agen belum pernah tercatat sebagai agen listing/closing pada `sales` mana pun. Setelah ada transaksi tersebut, API mengembalikan `409 LEADER_CHANGE_NOT_ALLOWED`. Status listing lama `sold` dan transaksi member tidak dihitung. Sebelum `sales` tersedia di Sprint B, belum ada penjualan yang mengunci koreksi.

```json
{ "join_method": "distribusi", "leader_id": "0192...", "reason": "Salah pilih leader saat input", "confirm": true }
```

- `join_method`/`leader_id` mengikuti aturan §11.3 (`generasi_pertama` ⇒ `leader_id` kosong).
- Leader baru: agen `active`, bukan agen itu sendiri, bukan salah satu member langsungnya, dan tidak membentuk siklus (`422 LEADER_INVALID`).
- `reason` wajib (3–255 karakter); `confirm: true` wajib.
- Mencatat satu baris `leader_change_logs` (siapa, kapan, dari siapa ke siapa) dan audit log.
- Pengulangan penempatan yang sama (leader dan jalur bergabung sama) mengembalikan data agen tanpa mencatat riwayat perubahan baru.

**200** → `data: Agent`.

### 16.4 `GET /agents/{id}/leader-logs` 👑

```json
{
  "success": true,
  "data": [
    { "id": "42", "from_leader": null, "to_leader": { "id": "0192...", "agent_code": "AG-0003", "name": "Siti Rahma" },
      "join_method": "sponsoring", "changed_by": { "id": "0192...", "name": "Admin MasterPro" },
      "changed_at": "2026-09-01T03:00:00Z", "reason": "Penetapan awal" }
  ]
}
```

Urut terbaru dulu. `id` adalah string desimal dari ID log. `from_leader`/`to_leader` `null` = perusahaan. `changed_by` bernilai `null` untuk penempatan hasil migrasi dan `reason` bisa `null` untuk penempatan awal.

### 16.5 Keluarkan agen (B7)

**`POST /agents/{id}/exit/preview` 👑** — membaca kondisi saat ini untuk dialog konfirmasi. Jumlah listing mencakup semua listing yang belum dihapus dan masih tercatat atas nama agen. Saldo sharing dihitung dari akumulasi omset pada ledger setelah penarikan. Daftar member mencakup semua member langsung, termasuk agen nonaktif.

```json
{ "exited_at": "2026-12-01" }
```

**200**:

```json
{
  "success": true,
  "data": {
    "agent": { "id": "0192...", "agent_code": "AG-0003", "name": "Siti Rahma" },
    "exited_at": "2026-12-01",
    "forfeited": { "referral_unpaid": 1500000, "sharing_balance": 1500000, "total": 3000000 },
    "member_count": 4,
    "members": [ { "agent_id": "0192...", "agent_code": "AG-0009", "name": "Dewi" } ],
    "listings_taken_over": 5,
    "preview_key": "..."
  }
}
```

Pratinjau menerima tanggal kosong untuk menggunakan hari ini di WIB. Agen yang sudah keluar menghasilkan `409 AGENT_EXITED`. Tanggal tidak valid atau di masa depan menghasilkan `422 VALIDATION_ERROR`. Penjualan yang sudah tercatat atas nama agen pada atau setelah tanggal yang dipilih menghasilkan `409 EXIT_DATE_CONFLICT`. Gunakan `preview_key` yang baru diterima saat konfirmasi.

**`POST /agents/{id}/exit` 👑** — **permanen**.

```json
{ "exited_at": "2026-12-01", "reason": "Mengundurkan diri", "confirm": true, "preview_key": "..." }
```

`exited_at` memakai `YYYY-MM-DD` di WIB dan mengikuti tanggal pratinjau. `reason` wajib dan maksimal 255 karakter. `confirm: true` dan `preview_key` wajib. Dalam **satu transaksi**:

- `agents.status = exited` dan `exited_at` dicatat. Akun dinonaktifkan lewat `users.status = inactive` dan semua sesi dicabut.
- Entri `referral` `unpaid` agen → `forfeited`; entri `sharing` → `forfeited` dan satu baris ledger sharing menolkan akumulasi.
- Member langsung → `leader_id = null` dan `join_method = generasi_pertama`. Perpindahan dicatat di `leader_change_logs` dengan alasan “Leader keluar”.
- Listing milik agen → `original_listing_agent_id` = agen, `listing_agent_id = null`, `taken_over_at = now()`.
- Komisi listing/closing **sebelum** `exited_at` tetap mengikuti status pencairan semula. Alasan dan jumlah yang dialihkan dicatat di audit.

Memicu revalidasi website. **200** → `data: Agent`. Error: `409 AGENT_EXITED` (sudah keluar), `409 EXIT_PREVIEW_CHANGED`, `409 EXIT_DATE_CONFLICT`, atau `422 CONFIRMATION_REQUIRED`.

---

## 17. Pembayaran & Invoice

Pengajuan penarikan dan transfer dilakukan di luar sistem; sistem mencatat pembayaran dan menerbitkan invoice (B5, B6). PRD §7.10.

### 17.1 `POST /payouts` 👑

Satu payout = **satu jenis komisi** = satu invoice. Penarikan beberapa jenis sekaligus = beberapa panggilan.

Listing / closing / referral — per entri utuh:

```json
{ "agent_id": "0192...", "kind": "closing", "entry_ids": ["0192...", "0192..."], "paid_at": "2026-11-20", "method": "transfer", "note": "Transfer BCA ref 123" }
```

Sharing profit — per jumlah (boleh sebagian):

```json
{ "agent_id": "0192...", "kind": "sharing", "amount": 1000000, "paid_at": "2026-11-20", "method": "transfer", "note": "" }
```

- `kind` ∈ `listing`, `closing`, `referral`, `sharing`. `entry_ids` wajib dan `amount` tidak boleh untuk `listing`/`closing`/`referral`; kebalikannya untuk `sharing`.
- Semua `entry_ids` harus milik `agent_id`, sesuai `kind`, dan `unpaid` → selain itu `409 ENTRY_NOT_PAYABLE`. Agen `exited`: `listing`/`closing` (sebelum keluar) boleh dibayar; `referral`/`sharing` → `409 AGENT_EXITED`.
- `sharing`: akumulasi omset < Rp100.000.000 → `422 SHARING_THRESHOLD_NOT_MET`; `amount` > saldo → `422 PAYOUT_EXCEEDS_BALANCE`; `amount` integer > 0. Setelah tersimpan: baris ledger `omset_delta = −(amount ÷ 1%) = −amount × 100` (PRD §7.10).
- `paid_at` `YYYY-MM-DD`, tidak di masa depan; `method` 1–40 karakter; `note` ≤ 500.
- Header opsional `Idempotency-Key` (UUID) memungkinkan pengulangan permintaan. Admin yang sama menerima payout yang sudah tersimpan dengan `201` bila isi sama. Kunci yang terikat pada permintaan lain → `409 IDEMPOTENCY_KEY_REUSED`.
- Dalam **satu transaksi**: payout, penandaan entri `paid` (+ `payout_id`) atau baris ledger, dan pembuatan nomor invoice (kunci baris `invoice_counters`, PRD §7.10). Tanggal nomor invoice mengikuti hari pencatatan di WIB. `paid_at` tetap tanggal transfer atau pembayaran.

**201** → `data: Payout`:

```json
{
  "id": "0192...",
  "agent": { "id": "0192...", "agent_code": "AG-0009", "name": "Dewi" },
  "kind": "closing",
  "amount": 36000000,
  "paid_at": "2026-11-20",
  "method": "transfer",
  "note": "Transfer BCA ref 123",
  "invoice_no": "20261120/003/0127/CLOSING/MASTERPRO",
  "created_by": { "id": "0192...", "name": "Admin MasterPro" },
  "created_at": "2026-11-20T04:00:00Z"
}
```

### 17.2 `GET /payouts` 🔐

Admin: semua (filter `agent_id`, `kind`, `from`, `to` pada `paid_at`); agen: hanya miliknya — inilah **daftar invoice** di dashboard agen. Urut terbaru dulu. **200** → `data: Payout[]` + `meta`.

### 17.3 `GET /payouts/{id}` 🔐

`Payout` + `items`: untuk `kind` non-sharing, entri yang dibayar (`CommissionEntry` §15.2); untuk `sharing`, `items` kosong dan `omset_reduction` (`amount × 100`). Bukan milik agen pemanggil → `404`.

### 17.4 `GET /payouts/{id}/invoice.pdf` 🔐

`200` dengan `Content-Type: application/pdf` dan `Content-Disposition: attachment; filename=20261120-003-0127-CLOSING-MASTERPRO.pdf` (karakter `/` pada nomor diganti `-`). PDF dibuat dari data payout saat diminta dan masuk cakupan `Cache-Control: no-store`. Dokumen memuat nomor invoice, tanggal pembayaran, identitas perusahaan (PT Persada Properti Indonesia (Masterpro), Kompleks Ruko KBC Tunas Batam Centre A5 No. 3, Kel. Belian, Kec. Batam Kota, Kota Batam, Kepulauan Riau), data agen, rincian entri atau nominal sharing profit, metode, dan catatan bila ada. Tanggal terbit mengikuti waktu pencatatan WIB. Pajak penghasilan ditunda. Admin dapat mengunduh semua invoice. Payout yang tidak ditemukan menghasilkan `404`. Agen yang meminta invoice milik agen lain juga menerima `404`.

---

## 18. Laporan Komisi (Admin)

### `GET /reports/commissions` 👑

Query: `from`, `to` (`YYYY-MM-DD`, pada `sold_at`; default bulan berjalan WIB), `agent_id` (opsional).

```json
{
  "success": true,
  "data": {
    "period": { "from": "2026-11-01", "to": "2026-11-30" },
    "sales_count": 12,
    "gross_commission": 360000000,
    "company_net_revenue": 51120000,
    "company_side_revenue": 90000000,
    "company_revenue": 141120000,
    "paid_out": { "agent": 180000000, "referral": 12000000, "sharing": 3000000 },
    "as_of": {
      "date": "2026-12-01",
      "commission_payable": { "agent": 90000000, "referral": 6000000, "total": 96000000 },
      "sharing_balance_held": 8400000,
      "forfeited_to_company": 3000000
    }
  }
}
```

`company_revenue` = `company_net_revenue + company_side_revenue` (periode). Blok `as_of` adalah posisi **saat ini** (bukan per periode): komisi terutang ke agen (entri `unpaid` jenis `agent` dan `referral`), **total saldo sharing profit tertahan** sebagai kewajiban perusahaan (PRD §7.10), dan total yang dialihkan ke perusahaan karena agen keluar. Filter `agent_id` menyempitkan semua angka ke agen itu. Angka pada contoh hanya ilustrasi format.

Aturan perhitungan (B8):

| Field | Sumber |
|---|---|
| `sales_count`, `gross_commission` | Penjualan dengan `sold_at` dalam periode. Dengan `agent_id`: hanya **sisi** yang dikerjakan agen itu (agen listing/closing pada snapshot `sales`); `gross_commission` = jumlah porsi sisi tersebut, `sales_count` = jumlah penjualan yang memuat sisi itu |
| `company_net_revenue`, `company_side_revenue` | Entri `company_net` / `company_side` dari penjualan (dan sisi, bila `agent_id`) di atas |
| `paid_out` | Payout dengan **`paid_at`** dalam periode (penarikan sharing tidak terikat penjualan); `agent` = jenis `listing` + `closing`. Dengan `agent_id`: payout milik agen itu |
| `as_of.commission_payable` | Entri `unpaid` jenis `agent`/`referral` milik agen penerima (semua agen, atau agen `agent_id`) |
| `as_of.sharing_balance_held` | Jumlah saldo sharing tiap leader = Σ `floor(1% × akumulasi omset)` per leader dari `sharing_profit_ledger` |
| `as_of.forfeited_to_company` | Entri `referral` berstatus `forfeited` + saldo sharing yang dinolkan saat agen keluar (baris ledger negatif tanpa `sale_id` & `payout_id`, dihitung `floor(1% × omset)`). Entri `sharing` per penjualan tidak dijumlahkan agar tidak ganda |

Validasi: `from`/`to` format `YYYY-MM-DD` (**422** `field: from|to`, `code: invalid`); `from` ≤ `to` (**422** `field: to`); bila hanya salah satu diisi, yang lain memakai batas bulan berjalan WIB. `agent_id` bukan UUID → **422** `field: agent_id`; agen tidak ada → **404**. `as_of.date` = tanggal hari ini (WIB).

---

## 19. Ringkasan Perubahan v1.1

| Area | Perubahan | Jenis |
|---|---|---|
| Base URL | `https://agen.masterpro.co.id/api/v1` ditambahkan (backend sama) | tambahan |
| `Property` (dashboard) | `agent` dapat `null`; field baru `owner_name`, `owner_phone`, `takeover`, `sale` | tambahan + `agent` nullable |
| `PropertyCard`/`PropertyDetail` (publik) | `agent` dapat `null` (listing milik perusahaan); `owner_*` **tidak ada** | nullable (klien web diperbarui bersamaan, A1) |
| `Agent` | `status`, `join_method`, `leader`, `member_count`, `exited_at` | tambahan |
| `POST /agents` | `join_method`, `leader_id`, `confirm` wajib/kondisional | **breaking untuk klien dashboard lama** (diperbarui bersamaan) |
| `PATCH /properties/{id}/status` | `sold` ditolak → gunakan §14 | **breaking** |
| `POST/PATCH /properties` | `agent_id` opsional/nullable untuk admin; `owner_*` | tambahan |
| `GET /properties` | `scope=others`, `agent_id=company`, `takeover` | tambahan |
| `PATCH /users/{id}/status` | sinkron `agents.status`; `409 AGENT_EXITED` | perilaku |
| Endpoint baru | §7.10, §14–§18 | tambahan |

Karena klien web dan dashboard berada dalam satu monorepo dan dirilis bersama (satu workflow), perubahan bertanda *breaking* tidak memerlukan `/api/v2`; migrasi data mengikuti PRD §13.7.

---

## Lampiran A — Checklist Menambah Endpoint

1. Tambahkan ke dokumen ini (ringkasan §5 + detail) di PR yang sama.
2. Tambahkan DTO di `dto.go`, route di `routes.go` modul terkait, registrasi di `internal/http/router.go`.
3. Tambahkan tipe di `types/*` dan fungsi pemanggil di `lib/api-server.ts` (web) atau `lib/api.ts` (dashboard) pada aplikasi frontend yang memakainya (`masterpro-web` dan/atau `masterpro-dashboard`; sebelum A1: `frontend/`).
4. Test service (unit) + test handler untuk kode status utama.

## 20. Siklus Listing, Skema Komisi & Audit (v1.2)

Sumber aturan: PRD §7.2, §7.8, §7.11, §7.12. Menambah endpoint dan mengubah objek Property (§4.5) serta `PATCH /properties/{id}/status` (§12.6).

### 20.1 Objek Property (dashboard) — field baru

| Field | Tipe | Keterangan |
| ----- | ---- | ---------- |
| `published` | bool | `published_at` terisi (Publish, tak terbalik). |
| `visibility` | `public` \| `hidden` | Penayangan. |
| `availability` | `open` \| `sold` \| `rented` \| `inactive` | Status properti. |
| `status` | string | **Deprecated**, turunan read-only (PRD §7.2). |
| `commission_scheme` | object | `{gross_bps, listing_side_bps, agent_bps}` (integer, 300 = 3%). |
| `private_fields` | string[] | Kunci field privat (PRD §7.11). |
| `developer` | object \| null | Data primary developer: `developer_name`, `project_name`, `product_name`, `unit_type`, `unit_variant`, `leasehold_until`, `carport_text`, `booking_fee_text`, `down_payment_text`, `promo_text`, `promo_period`, `installment_estimate`, `kpr_banks[]`, `payment_scheme`, `handover_estimate`, `units_available`, `building_spec`, `cluster_facilities[]`, `agent_commission_note`. |

`property_type.slug` bertambah `soho`, `gudang`, `villa` (§4.1, §7.1). Respons publik (`/public/*`, §4.3–4.4) memuat `availability` (`open`|`rented`, untuk label *Sedang disewa*) dan hanya field yang tidak ada di `private_fields`; `developer` dan peta mengikuti toggle. `owner_name`/`owner_phone` tidak pernah dikirim.

### 20.2 `POST /properties/draft` 🔐 · `PATCH /properties/{id}` 🔐 (autosave)

`POST /properties/draft` membuat draf kosong (`201`, hanya `property_type`/`listing_type` opsional). `PATCH /properties/{id}` menerima field parsial; header/field `expected_updated_at` mencegah tabrakan (`409 CONFLICT`). Pada listing yang belum Publish validasi syarat tayang **tidak** dijalankan; pada listing Publish perubahan ditolak `422 PUBLISH_REQUIREMENTS_NOT_MET` bila melanggar syarat. Listing Terjual/Nonaktif ditolak `409 PROPERTY_LOCKED`.

### 20.3 `POST /properties/{id}/publish` 🔐

Publish draf (satu arah). `422 PUBLISH_REQUIREMENTS_NOT_MET` bila syarat tayang belum terpenuhi; `409 ALREADY_PUBLISHED` bila sudah.

### 20.4 `PATCH /properties/{id}/visibility` 🔐

```json
{ "visibility": "public" }
```
Hanya setelah Publish dan saat `availability` `open`/`rented`; selain itu `409 INVALID_STATUS_TRANSITION`.

### 20.5 `PATCH /properties/{id}/availability` 🔐

```json
{ "availability": "inactive", "confirm": true }
```
Transisi PRD §7.2 (`open→inactive|rented`, `rented→open`). `inactive` bersifat final: perubahan apa pun darinya → `409 INVALID_STATUS_TRANSITION`. `sold` → `422 SALE_STATUS_NOT_ALLOWED` (pakai §14). `confirm: true` wajib (`422 CONFIRMATION_REQUIRED`). Nonaktif otomatis menjadikan `visibility = hidden`.

### 20.6 `GET|PATCH /properties/{id}/commission-scheme` 👑

```json
{ "gross_bps": 250, "listing_side_bps": 2500, "agent_bps": 8000 }
```
`gross_bps` 0–10000 (> 0), `listing_side_bps` 0–10000, `agent_bps` 0–10000; `422 VALIDATION_ERROR` bila di luar rentang. `409 PROPERTY_LOCKED` bila Terjual/Nonaktif. `GET /commission/defaults` 🔐 mengembalikan skema default sistem. Penjualan (§14) memakai skema ini dan menyimpannya di `rates_snapshot`.

### 20.7 `PATCH /properties/{id}/field-privacy` 👑

```json
{ "private_fields": ["latitude", "longitude", "booking_fee_text"] }
```
Hanya kunci yang dikenali (`422` bila tidak). Kontak pemilik tidak termasuk.

### 20.8 `GET /audit-logs` 👑 · `GET /properties/{id}/audit` 👑

Query: `q` (cari aksi/aktor/entitas), `action`, `entity_type`, `entity_id`, `actor_id`, `from`, `to` (ISO 8601), `page`, `per_page`. Item: `{id, action, entity_type, entity_id, entity_label, actor: {id, name} | null, changes, ip_address, created_at}`. Urut `created_at` menurun; `meta` berisi paginasi (§3.1).

