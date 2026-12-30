# AGENTS.md — Aturan untuk AI Coding Agent (MasterPro)

Proyek ini dikerjakan kolaboratif oleh tim Bidtech dan beberapa AI agent. Aturan di bawah **wajib** dipatuhi oleh setiap agent (Claude Code, Codex, Cursor, dll.).

## 1. Baca Dulu

Sebelum mengubah kode, baca bagian yang relevan dari:

| Dokumen | Isi |
|---|---|
| `docs/PRD.md` | Kebutuhan (ID seperti `PRP-03`), aturan bisnis §7, arsitektur §10, **struktur proyek §12**, **skema DB §13**, env §14, Docker/Traefik §15, CI/CD §16, konvensi §18 |
| `docs/API.md` | Kontrak REST API — sumber kebenaran endpoint, field, dan kode error |
| `docs/DESIGN.md` | Token desain, komponen, layout halaman |

Rincian program agen (jaringan leader–member, mesin komisi per sisi, sharing profit, invoice; ID kebutuhan `A1`–`A9` Sprint A dan `B1`–`B9` Sprint B) ada di **Lampiran A** `docs/PRD.md`, dan hanya dibaca bila tugas menyangkut agen/leader/komisi/penjualan/invoice. Konfliknya dengan PRD v1.0 sudah diselesaikan di `docs/PRD.md` v1.1 (**PRD Agen menang**; ringkasan di banner PRD.md): struktur repo §12, lokasi dashboard §10/§15, skema komisi §7.8, halaman Daftar Agen §5.5, kontrak di `docs/API.md` §14–§19. Pekerjaan mengikuti urutan sprint di PRD §20 dan tetap docs-first. Butir bertanda **[KONFIRMASI TIM]** (PRD §19.3) adalah default penyusun yang belum disetujui tim; bila tugas bergantung padanya dan belum ada persetujuan, **berhenti dan tanyakan**.

Bila permintaan pengguna bertentangan dengan dokumen ini, **berhenti dan tanyakan** — jangan memilih sendiri.

## 2. Aturan Keras

1. **Struktur folder baku** (PRD §12). Jangan membuat folder level atas baru, memindahkan, atau mengganti nama folder. File baru ditempatkan sesuai aturan PRD §12.4. **Sejak A1 (v1.1):** folder level atas adalah `masterpro-web/`, `masterpro-dashboard/`, `masterpro-backend/` (sebelumnya `frontend/` dan `backend/`).
2. **Docs-first.** Perubahan kontrak API, skema DB, env, struktur, atau versi mayor dependency → perbarui `docs/*` dalam perubahan yang sama, sebelum kode.
3. **Migrasi**: hanya file SQL baru di `masterpro-backend/migrations/` (`NNNNNN_nama.up.sql` + `.down.sql`). Jangan mengedit migrasi yang sudah ada di `main`. `AutoMigrate` GORM dilarang.
4. **Lapisan backend**: handler → service → repository. Handler tidak menyentuh GORM; antar-modul lewat interface service.
5. **Frontend** (berlaku di tiap aplikasi: `masterpro-web`, `masterpro-dashboard`): App Router di `app/` pada root aplikasi; panggilan API hanya lewat `lib/api.ts` (browser) dan `lib/api-server.ts` (server, khusus `masterpro-web`); konstanta bisnis hanya di `lib/config.ts`; tidak ada string UI hardcoded (pakai `i18n/id.ts`; aplikasi berbahasa Indonesia saja, tanpa routing bahasa — PRD §9.1); konfigurasi next-intl di `i18n/request.ts`; Server Component default. Ikon UI memakai `react-icons` melalui impor langsung dari subpaket ikon. Simpan file gambar statis, termasuk ikon aplikasi dan Apple Touch Icon, di `public/` masing-masing aplikasi. Daftarkan ikon melalui `metadata.icons` di `app/layout.tsx`.
6. **JSON `snake_case`**, uang integer rupiah (tanpa float di semua lapisan), waktu ISO 8601 UTC. **Rumus & persentase komisi hanya di backend** (`internal/modules/commission`); frontend tidak menghitung komisi. Ledger komisi tidak diubah/dihapus (koreksi = entri baru).
7. **Keamanan**: jangan commit secret/`.env`; jangan log password, token, atau cookie; jangan melemahkan aturan auth/CSRF/rate limit tanpa instruksi eksplisit. **Kontak pemilik properti (`owner_name`, `owner_phone`) tidak boleh muncul di respons `/public/*` atau halaman website**; jaga test yang memastikannya. Cookie sesi tetap *host-only* (jangan set `Domain`).
8. **Jangan** menjalankan perintah destruktif (`docker volume rm`, `docker system prune --volumes`, `DROP`, `rm -rf` di luar folder build) tanpa izin eksplisit.
9. Jangan menambah dependency baru bila kebutuhan bisa dipenuhi stack yang ada (PRD §11). Bila perlu, sebutkan alasannya di ringkasan perubahan.

## 3. Perintah

```bash
# Seluruh stack lokal
cp .env.example .env
docker compose up -d --build
docker compose exec backend go run ./cmd/seed        # admin pertama (SEED_ADMIN_* di .env; password wajib memuat huruf besar, kecil, angka, dan simbol)
docker compose exec backend go run ./cmd/seed demo   # opsional: agen + 7 listing demo berfoto

# Frontend (jalankan di masterpro-web/ dan masterpro-dashboard/, masing-masing)
pnpm lint && pnpm typecheck   # typecheck = next typegen + tsc

# Backend (di folder masterpro-backend/)
make lint && make test                               # gofmt, vet, golangci-lint, go test -race
make test-integration                                # + test Postgres (DB masterpro_test dikosongkan!)
make migrate-new name=add_xxx                        # membuat pasangan file migrasi baru
```

URL lokal (pasangan `http://masterpro.localhost` + `http://agen.masterpro.localhost` juga aktif dan diperlukan untuk menguji foto profil di header website): `http://localhost` · `http://agen.localhost` (landing agen) · `http://agen.localhost/home` (`http://localhost/dashboard` dialihkan 301) · `http://localhost/api/v1/health` (API juga di `http://agen.localhost/api/v1`) · `http://localhost/media/...`.

Pola acuan saat membuat modul baru: backend `internal/modules/auth` (lengkap dengan test) dan `internal/modules/property` (query publik); frontend `app/page.tsx` (Server Component + `lib/api-server.ts`) dan `app/login/page-client.tsx` (Client Component + `lib/api/client.ts`). Status tiap modul backend tertulis di `doc.go`-nya.

## 4. Definition of Done

- [ ] Sesuai ID kebutuhan di PRD dan kontrak di API.md.
- [ ] Lint dan typecheck frontend serta test backend lulus untuk bagian yang disentuh.
- [ ] Test ditambahkan untuk logika baru di backend (service) atau regresi bug.
- [ ] Teks UI baru ada di `i18n/id.ts`.
- [ ] Dokumen diperbarui bila kontrak/skema/struktur/env berubah.
- [ ] Tidak ada secret, `console.log`, atau kode mati yang tertinggal.
- [ ] Ringkasan perubahan menyebut file yang diubah, ID kebutuhan, dan hal yang belum selesai.

## 5. Commit & Branch

Conventional Commits dengan scope `web | dashboard | api | db | infra | docs`, mis. `feat(api): tambah ekspor excel properti`. Branch `feat/<scope>-<deskripsi>`. Jangan push langsung ke `main`.
