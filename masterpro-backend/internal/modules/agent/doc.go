// Package agent — manajemen agen oleh admin (membuat users + agents dalam satu transaksi).
//
// Kebutuhan: AGT-01..AGT-04 (docs/PRD.md §6.4). Kontrak: docs/API.md §11
// (GET/POST /agents, GET /agents/options, GET/PATCH /agents/{id}, POST /agents/{id}/photo).
//
// Pendaftaran sekaligus menetapkan leader dan mencatat penetapan awal (A5).
// B7 menampilkan pratinjau dampak, mencatat pengeluaran resmi, mencabut sesi,
// dan mengalihkan dana, member, serta listing secara atomik.
package agent
