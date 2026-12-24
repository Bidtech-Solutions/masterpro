// Package agent — manajemen agen oleh admin (membuat users + agents dalam satu transaksi).
//
// Kebutuhan: AGT-01..AGT-04 (docs/PRD.md §6.4). Kontrak: docs/API.md §11
// (GET/POST /agents, GET /agents/options, GET/PATCH /agents/{id}, POST /agents/{id}/photo).
// Direktori publik GET /public/agents dan profil GET /public/agents/{slug} untuk halaman Agen website
// (PRD §5.5.1, API.md §7.11–7.12).
//
// Pendaftaran sekaligus menetapkan leader dan mencatat penetapan awal (A5).
// B7 menampilkan pratinjau dampak, mencatat pengeluaran resmi, mencabut sesi,
// dan mengalihkan dana, member, serta listing secara atomik.
package agent
