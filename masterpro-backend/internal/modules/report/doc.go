// Package report — ekspor Excel listing properti (excelize) dan laporan komisi perusahaan.
//
// Kebutuhan: PRP-09, spesifikasi file di docs/PRD.md §6.6. Kontrak: docs/API.md §12.10
// (GET /properties/export, admin saja, maks 10.000 baris).
//
// B8: laporan komisi perusahaan per periode `sold_at` + posisi kewajiban saat ini.
// Kontrak: docs/API.md §18 (GET /reports/commissions, admin saja).
//
// Status: DIIMPLEMENTASI.
package report
