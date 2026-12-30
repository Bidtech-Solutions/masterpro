
# MasterPro Real Estate

Website katalog properti **masterpro.co.id** (publik) serta landing program agen dan **Dashboard MasterPro** di **agen.masterpro.co.id** (`/home`, admin & agen). Dikerjakan oleh tim Bidtech.

|          |                                                                                |
| -------- | ------------------------------------------------------------------------------ |
| Website  | Next.js 16 (App Router, ISR, next-intl), Tailwind CSS 4 — `masterpro-web/`  |
| Dashboard | Next.js 16 (landing agen + dashboard, Indonesia saja) — `masterpro-dashboard/` |
| Backend  | Go 1.26, Gin, GORM, PostgreSQL 17, RustFS (S3) — `masterpro-backend/`        |
| Infra    | Docker Compose, Traefik v3.7, GitHub Actions → GHCR → VPS `/opt/masterpro` |

**Wajib dibaca sebelum menulis kode:** [`AGENTS.md`](./AGENTS.md) (aturan kolaborasi, juga untuk AI agent) → [`docs/PRD.md`](./docs/PRD.md) → [`docs/API.md`](./docs/API.md) → [`docs/DESIGN.md`](./docs/DESIGN.md). Struktur folder & kontrak API bersifat **baku**; perubahan wajib *docs-first*.

---

## Mulai cepat (lokal)

Untuk setup pertama, siapkan Docker Desktop atau Docker Engine dengan Compose v2 dan pastikan port **80** bebas.

```bash
cp .env.example .env
docker compose up -d --build

docker compose exec backend go run ./cmd/seed        # admin dari SEED_ADMIN_EMAIL dan SEED_ADMIN_PASSWORD
docker compose exec backend go run ./cmd/seed demo   # opsional: agen demo + 7 listing berfoto
```

Login admin awal memakai `SEED_ADMIN_EMAIL` dan `SEED_ADMIN_PASSWORD` di `.env`. Password 8–72 karakter harus memuat huruf besar, huruf kecil, angka, dan simbol. Jika menjalankan seed demo, akun agen lokalnya `budi.santoso@masterpro.co.id` dengan password `AgenDemo123!`.

| URL                            | Isi                                                                                   |
| ------------------------------ | ------------------------------------------------------------------------------------- |
| http://localhost               | Website (Beranda)                                                                  |
| http://agen.localhost          | Landing program agen                                                                   |
| http://agen.localhost/home | Dashboard admin dan agen. `http://localhost/dashboard` dialihkan 301 ke sini |
| http://localhost/api/v1/health | Health API (juga di `http://agen.localhost/api/v1/health`)                           |
| http://localhost/media/?      | Media RustFS lewat Traefik, juga tersedia di host dashboard                                                          |
| http://localhost:9001          | Console RustFS (`S3_ACCESS_KEY` / `S3_SECRET_KEY`)                                |
| http://localhost:8081          | Dashboard Traefik                                                                     |
| `127.0.0.1:5432`             | PostgreSQL (`masterpro` + `masterpro_test`)                                       |

Web, dashboard, dan backend berjalan dengan hot reload (`next dev`, `air`). Setelah mengubah `package.json`/`go.mod`: `docker compose up -d --build web dashboard backend`.

> Untuk menguji foto profil di header website, buka `http://masterpro.localhost` dan login di `http://agen.masterpro.localhost` (isi `NEXT_PUBLIC_DASHBOARD_URL` seperti `.env.example`). Pasangan `localhost`/`agen.localhost` dianggap dua situs berbeda oleh browser sehingga status login tidak terbaca.
>
> `*.localhost` otomatis mengarah ke 127.0.0.1 di Chrome, Edge, Firefox, dan curl. Bila browser Anda tidak, tambahkan `127.0.0.1 agen.localhost` ke file hosts.

## Perintah harian

```bash
# masterpro-web/ dan masterpro-dashboard/ (masing-masing)
pnpm install
pnpm lint && pnpm typecheck

# masterpro-backend/
make lint            # gofmt + go vet + golangci-lint
make test            # unit test
make test-integration   # unit + integrasi ke Postgres lokal (DB masterpro_test dikosongkan)
make migrate-new name=add_xxx
```

CI menjalankan perintah yang sama; PR tidak bisa di-merge bila merah.

## Status pengerjaan lokal

- **Website publik:** beranda, katalog, dan detail properti dalam bahasa Indonesia.
- **Dashboard:** manajemen properti dan akun agen, penempatan serta koreksi leader, dan ekspor Excel properti untuk admin.
- **B1–B5:** konfirmasi penjualan, pembagian komisi, saldo dan riwayat komisi, jaringan leader, serta pencatatan pembayaran dengan nomor bukti.
- **B6:** agen bisa mengunduh invoice komisi sendiri dari menu **Invoice**. Admin bisa mengunduh semua invoice. PDF memakai data pembayaran yang sudah dicatat dan identitas PT Persada Properti Indonesia (Masterpro), Kompleks Ruko KBC Tunas Batam Centre A5 No. 3, Kel. Belian, Kec. Batam Kota, Kota Batam, Kepulauan Riau.
- **B7:** admin memeriksa pratinjau pada profil agen, mengisi alasan, lalu mengonfirmasi pengeluaran permanen. Akun dikunci dan sesi dicabut. Listing, member, dan saldo yang terdampak dialihkan ke perusahaan.
- **B8–B9:** laporan komisi perusahaan dan simulator komisi masuk tahap berikutnya.

Rincian kebutuhan dan keputusan klien ada di [PRD MasterPro](./docs/PRD.md). Konfigurasi situs ada di `masterpro-web/lib/config.ts` dan `masterpro-dashboard/lib/config.ts`.

---

## GitHub Secrets & Variables

Isi di **GitHub → repo → Settings → Secrets and variables → Actions**. Disarankan membuat *Environment* `production` (Settings → Environments) dan menyimpan semua nilai di sana, opsional dengan *required reviewers* agar deploy perlu persetujuan.

### Secrets

| Nama                  | Isi                                                                        | Cara membuat                                                                                                                                                |
| --------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VPS_HOST`          | IP publik / hostname VPS                                                   | dari penyedia VPS                                                                                                                                           |
| `VPS_PORT`          | Port SSH, mis. `22`                                                      |                                                                                                                                                             |
| `VPS_USER`          | User deploy, mis. `deploy`                                               | `adduser deploy && usermod -aG docker deploy` (jangan `root`)                                                                                           |
| `VPS_SSH_KEY`       | **Private key** deploy (isi lengkap termasuk baris `-----BEGIN…`) | `ssh-keygen -t ed25519 -C "github-actions-masterpro" -f masterpro_deploy` → isi `masterpro_deploy.pub` ke `/home/deploy/.ssh/authorized_keys` di VPS |
| `VPS_KNOWN_HOSTS`   | Fingerprint host VPS                                                       | `ssh-keyscan -p 22 <VPS_HOST>` (cocokkan dengan `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` di VPS)                                              |
| `POSTGRES_PASSWORD` | Password database                                                          | `openssl rand -base64 32 \| tr -d '/+='`                                                                                                                   |
| `JWT_SECRET`        | Kunci tanda tangan JWT (≥ 64 karakter)                                    | `openssl rand -base64 64 \| tr -d '\n'`                                                                                                                    |
| `S3_ACCESS_KEY`     | Access key RustFS                                                          | `openssl rand -hex 10`                                                                                                                                    |
| `S3_SECRET_KEY`     | Secret key RustFS                                                          | `openssl rand -base64 30 \| tr -d '/+='`                                                                                                                   |
| `REVALIDATE_SECRET` | Secret revalidasi ISR backend → frontend                                  | `openssl rand -hex 32`                                                                                                                                    |

### Variables

| Nama             | Nilai                     |
| ---------------- | ------------------------- |
| `DOMAIN`       | `masterpro.co.id`       |
| `DASHBOARD_DOMAIN` | `agen.masterpro.co.id` |

Catatan penting:

- `GITHUB_TOKEN` (otomatis) dipakai CI untuk **push** image ke GHCR dan untuk `docker login` sementara di VPS saat deploy (lalu `docker logout`); tidak perlu membuat PAT atau secret `GHCR_*`. Pastikan *Settings → Actions → General → Workflow permissions* mengizinkan workflow menulis packages (workflow sudah meminta `packages: write`).
- `POSTGRES_PASSWORD` hanya dipakai saat volume database **pertama kali** dibuat. Mengganti secret setelahnya juga butuh `ALTER USER masterpro PASSWORD '…'` di database.
- Jangan pernah menaruh nilai di atas di repo, issue, atau chat. File `.env` di VPS dibuat ulang setiap deploy (izin `600`, salinan sebelumnya di `.env.previous`).

## Deploy pertama

1. VPS tujuan harus sudah menjalankan Traefik (saat ini container `Traefik-Proxy` di network `traefik-network`, entrypoint `websecure`, certresolver `letsencrypt`). Stack MasterPro **tidak membawa Traefik sendiri**; ia bergabung ke Traefik itu. Bila nama-nama tersebut berbeda, ubah di `docker-compose.prod.yml` (network, `entrypoints`, `tls.certresolver`).
2. Sebagai root: buat user `deploy` (grup `docker`) lalu `install -d -m 750 -o deploy -g deploy /opt/masterpro`.
3. DNS `A` untuk `masterpro.co.id`, `www`, dan `agen` → IP VPS. Ketiganya harus sudah mengarah ke VPS saat pertama deploy, karena sertifikat Let's Encrypt diminta untuk semuanya. Traefik memakai TLS challenge, jadi bila memakai Cloudflare, set awan **abu-abu (DNS only)** sampai sertifikat terbit, lalu boleh dinyalakan.
4. Isi semua Secrets & Variables di atas, lalu merge ke `main` → workflow **MasterPro CI/CD** membangun, mendorong image, dan men-deploy.
5. Buat admin pertama di VPS:
   ```bash
   cd /opt/masterpro
   read -rsp "Password admin awal: " seed_admin_password
   printf '\n'
   SEED_ADMIN_PASSWORD="$seed_admin_password" docker compose -f docker-compose.prod.yml exec \
     -e SEED_ADMIN_NAME="Admin MasterPro" -e SEED_ADMIN_EMAIL=admin@masterpro.co.id -e SEED_ADMIN_PASSWORD \
     mp-backend /app/seed
   unset seed_admin_password
   ```

Rollback: ubah `IMAGE_TAG` di `/opt/masterpro/.env` ke SHA sebelumnya (atau `cp .env.previous .env`) lalu `docker compose -f docker-compose.prod.yml up -d`. Backup & pemantauan: PRD §17.

## Struktur

```
.github/workflows/masterpro.yml   CI/CD
.github/workflows/watermark-foto-lama.yml   manual: watermark foto lama (PRD §17.5)
masterpro-web/                    Next.js — website katalog (masterpro.co.id)
masterpro-dashboard/              Next.js — landing program agen + dashboard (agen.masterpro.co.id)
masterpro-backend/                Go API
docs/                             PRD, API, DESIGN (+ docs/stitch: referensi desain Stitch)
docker-compose.yml                stack lokal
docker-compose.prod.yml           stack produksi (memakai Traefik yang sudah ada di VPS)
.env.example                      seluruh env (tanpa rahasia)
AGENTS.md / CLAUDE.md             aturan agent
```

Detail lengkap: PRD §12.
