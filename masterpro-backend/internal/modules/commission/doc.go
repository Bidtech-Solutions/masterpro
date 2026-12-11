// Package commission menghitung komisi penjualan dan penarikan sharing profit dalam rupiah bulat.
//
// Kebutuhan: B2 dan B3 (PRD.md §7.8, §7.10; API.md §15).
// Mesin komisi menerima agen, leader langsung, dan status yang berlaku pada tanggal penjualan.
// Layanan penjualan memvalidasi kelayakan agen closing dan menyimpan snapshot serta ledger.
//
// B9: simulator publik (simulate.go) memanggil mesin yang sama untuk agen rekaan; API.md §7.10.
package commission
