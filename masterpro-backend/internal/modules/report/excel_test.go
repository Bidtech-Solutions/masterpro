package report

import (
	"os"
	"testing"
	"time"

	"github.com/xuri/excelize/v2"
)

func sampleExcelRows() ([]ExportPropertyRow, *SummaryStats) {
	land, bld := 0.0, 28.0
	bed, bath := int16(1), int16(1)
	now := time.Date(2026, 12, 1, 9, 5, 0, 0, time.UTC)
	rows := []ExportPropertyRow{{
		Code: "MP-000020", Title: "Apartemen tipe Studio", Slug: "apartemen-tipe-studio", ListingType: "Jual",
		MarketType: "Primer", PropertyTypeName: "Apartemen", Province: "Kepulauan Riau", City: "Kota Batam",
		District: "Batam Kota", Address: "Tamarama Residence", Price: 980000000, RentPeriod: "-",
		LandArea: &land, BuildingArea: &bld, Bedrooms: &bed, Bathrooms: &bath, Certificate: "SHM",
		Furnishing: "Unfurnished", Status: "Tayang", AgentName: "Raihan", AgentCode: "AG-0001",
		AgentWhatsapp: "6281234567890", PublishedAt: &now, CreatedAt: now, UpdatedAt: now,
	}}
	stats := &SummaryStats{ActiveCount: 1, TotalCount: 1, SaleCount: 1,
		TypeCounts: []TypeCount{{TypeName: "Apartemen", Count: 1}},
		AgentStats: []AgentStat{{AgentName: "Raihan", AgentCode: "AG-0001", ActiveCount: 1, TotalCount: 1}}}
	return rows, stats
}

func TestGenerateExcelLayout(t *testing.T) {
	rows, stats := sampleExcelRows()
	f, err := GenerateExcel(rows, stats, "Admin MasterPro", "Semua Data Properti", "https://masterpro.co.id/")
	if err != nil {
		t.Fatal(err)
	}
	if out := os.Getenv("EXCEL_SAMPLE_OUT"); out != "" {
		if err := f.SaveAs(out); err != nil {
			t.Fatal(err)
		}
	}
	defer func() { _ = f.Close() }()

	// Logo di kiri atas kedua sheet.
	for _, sheet := range []string{"Daftar Properti", "Ringkasan"} {
		pics, err := f.GetPictures(sheet, "A1")
		if err != nil || len(pics) != 1 {
			t.Fatalf("logo %q: pics=%d err=%v", sheet, len(pics), err)
		}
	}

	// Judul & metadata digeser ke kanan logo.
	cases := map[string]string{
		"C1": "Laporan Data Properti — MasterPro Real Estate",
		"C3": "Filter: Semua Data Properti",
	}
	for cell, want := range cases {
		if got, _ := f.GetCellValue("Daftar Properti", cell); got != want {
			t.Errorf("%s = %q, want %q", cell, got, want)
		}
	}
	if got, _ := f.GetCellValue("Daftar Properti", "A5"); got != "No" {
		t.Errorf("header A5 = %q", got)
	}
	if got, _ := f.GetCellValue("Daftar Properti", "AD6"); got != "https://masterpro.co.id/properti/apartemen-tipe-studio" {
		t.Errorf("URL publik = %q", got)
	}
	if got, _ := f.GetCellValue("Ringkasan", "B1"); got != "Ringkasan & Statistik Data Properti" {
		t.Errorf("Ringkasan B1 = %q", got)
	}
	if got, _ := f.GetCellValue("Ringkasan", "A5"); got != "1. Rekapitulasi Berdasarkan Status" {
		t.Errorf("Ringkasan A5 = %q", got)
	}
	if got, _ := f.GetCellValue("Ringkasan", "A6"); got != "Status" {
		t.Errorf("Ringkasan A6 = %q", got)
	}
	merges, _ := f.GetMergeCells("Daftar Properti")
	want := map[string]bool{"A1:B3": false, "C1:AD1": false, "C2:AD2": false, "C3:AD3": false}
	for _, m := range merges {
		if _, ok := want[m.GetStartAxis()+":"+m.GetEndAxis()]; ok {
			want[m.GetStartAxis()+":"+m.GetEndAxis()] = true
		}
	}
	for k, ok := range want {
		if !ok {
			t.Errorf("merge %s tidak ada", k)
		}
	}
	var _ = excelize.Picture{}
}
