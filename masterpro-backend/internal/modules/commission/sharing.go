package commission

import "errors"

const (
	MinimumSharingOmset   int64 = 100_000_000
	omsetPerSharingRupiah int64 = 100
)

var (
	ErrInvalidWithdrawalAmount = errors.New("nominal penarikan harus lebih dari nol")
	ErrSharingThresholdNotMet  = errors.New("akumulasi omset belum memenuhi syarat penarikan")
	ErrPayoutExceedsBalance    = errors.New("penarikan melebihi saldo sharing profit")
)

type SharingWithdrawal struct {
	OmsetDelta     int64
	RemainingOmset int64
}

// SharingBalance adalah saldo rupiah bulat yang berasal dari 1% akumulasi omset.
func SharingBalance(accumulatedOmset int64) int64 {
	return accumulatedOmset / omsetPerSharingRupiah
}

// CalculateSharingWithdrawal menerapkan ambang pada omset sebelum penarikan.
// Penarikan yang sah boleh membuat sisa omset berada di bawah ambang.
func CalculateSharingWithdrawal(accumulatedOmset, amount int64) (SharingWithdrawal, error) {
	if amount <= 0 {
		return SharingWithdrawal{}, ErrInvalidWithdrawalAmount
	}
	if accumulatedOmset < MinimumSharingOmset {
		return SharingWithdrawal{}, ErrSharingThresholdNotMet
	}
	if amount > SharingBalance(accumulatedOmset) {
		return SharingWithdrawal{}, ErrPayoutExceedsBalance
	}

	omsetUsed := amount * omsetPerSharingRupiah
	return SharingWithdrawal{
		OmsetDelta:     -omsetUsed,
		RemainingOmset: accumulatedOmset - omsetUsed,
	}, nil
}
