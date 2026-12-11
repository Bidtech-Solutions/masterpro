# CLAUDE.md

Instruksi untuk Claude Code di repositori MasterPro. Semua aturan proyek ada di AGENTS.md dan wajib diikuti:

@AGENTS.md

## Tambahan khusus Claude Code

- Baca `docs/PRD.md`, `docs/API.md`, atau `docs/DESIGN.md` sesuai kebutuhan tugas (jangan memuat semuanya bila tidak perlu). Rujuk ID kebutuhan (mis. `AUTH-02`, `PRP-04`) di ringkasan kerja.
- `docs/PRD-AGEN.md` (program agen, leader–member, komisi, invoice; ID `A1`–`B9`) adalah dokumen pendamping baku PRD v1.1; konfliknya dengan v1.0 sudah diselesaikan di `docs/PRD.md` (PRD Agen menang) dan kontraknya ada di `docs/API.md` §14–§19. Baca hanya untuk tugas terkait agen/komisi. Kerjakan per sprint (PRD §20) dan tetap docs-first. **Jangan menulis kode, migrasi, atau mengubah struktur folder** untuk item A/B sebelum pengguna menyetujui PR dokumen v1.1 (di branch `feat/docs-program-agen`) dan memerintahkan implementasinya; berhenti dan tanyakan bila tugas bergantung pada butir **[KONFIRMASI TIM]** (PRD §19.3).
- Untuk tugas besar, susun rencana singkat yang menyebut file yang akan dibuat/diubah sesuai struktur PRD §12 sebelum menulis kode.
- Jalankan perintah verifikasi di AGENTS.md §3 untuk bagian yang disentuh sebelum menyatakan tugas selesai; laporkan bila ada yang tidak bisa dijalankan.
- Bila menemukan dokumen yang saling bertentangan, berhenti dan tanyakan kepada pengguna.
