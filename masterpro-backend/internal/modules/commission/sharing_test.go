package commission

import (
	"errors"
	"math"
	"testing"
)

func TestCalculateSharingWithdrawal(t *testing.T) {
	tests := []struct {
		name    string
		omset   int64
		amount  int64
		want    SharingWithdrawal
		wantErr error
	}{
		{
			name: "sebagian hingga omset tersisa di bawah ambang", omset: 150_000_000, amount: 1_000_000,
			want: SharingWithdrawal{OmsetDelta: -100_000_000, RemainingOmset: 50_000_000},
		},
		{
			name: "sebagian dengan omset masih memenuhi ambang", omset: 300_000_000, amount: 1_000_000,
			want: SharingWithdrawal{OmsetDelta: -100_000_000, RemainingOmset: 200_000_000},
		},
		{
			name: "tarik seluruh saldo", omset: 150_000_000, amount: 1_500_000,
			want: SharingWithdrawal{OmsetDelta: -150_000_000, RemainingOmset: 0},
		},
		{
			name: "tepat pada ambang", omset: 100_000_000, amount: 1,
			want: SharingWithdrawal{OmsetDelta: -100, RemainingOmset: 99_999_900},
		},
		{
			name: "di bawah ambang", omset: 99_999_999, amount: 1,
			wantErr: ErrSharingThresholdNotMet,
		},
		{
			name: "saldo kurang walau ambang terpenuhi", omset: 100_000_099, amount: 1_000_001,
			wantErr: ErrPayoutExceedsBalance,
		},
		{name: "jumlah nol", omset: 100_000_000, wantErr: ErrInvalidWithdrawalAmount},
		{name: "jumlah negatif", omset: 100_000_000, amount: -1, wantErr: ErrInvalidWithdrawalAmount},
		{name: "jumlah sangat besar", omset: math.MaxInt64, amount: math.MaxInt64, wantErr: ErrPayoutExceedsBalance},
		{
			name:  "omset maksimum dengan pecahan rupiah",
			omset: math.MaxInt64, amount: 92_233_720_368_547_758,
			want: SharingWithdrawal{OmsetDelta: -9_223_372_036_854_775_800, RemainingOmset: 7},
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := CalculateSharingWithdrawal(tt.omset, tt.amount)
			if !errors.Is(err, tt.wantErr) || got != tt.want {
				t.Errorf("hasil (%+v, %v), ingin (%+v, %v)", got, err, tt.want, tt.wantErr)
			}
		})
	}
}

func TestSharingCannotBeWithdrawnAgainBelowThreshold(t *testing.T) {
	withdrawal, err := CalculateSharingWithdrawal(150_000_000, 1_000_000)
	if err != nil {
		t.Fatal(err)
	}
	if balance := SharingBalance(withdrawal.RemainingOmset); balance != 500_000 {
		t.Fatalf("sisa saldo = %d, ingin 500000", balance)
	}
	if _, err := CalculateSharingWithdrawal(withdrawal.RemainingOmset, 1); !errors.Is(err, ErrSharingThresholdNotMet) {
		t.Errorf("ingin ErrSharingThresholdNotMet, dapat %v", err)
	}
}
