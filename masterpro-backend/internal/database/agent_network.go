package database

import (
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
)

// LockAgentNetwork serializes network changes with writes that rely on an agent's current placement or status.
// Acquire it before row locks. Read-only previews use a database snapshot instead.
func LockAgentNetwork(tx *gorm.DB, exclusive bool) error {
	if exclusive {
		return tx.Exec("SELECT pg_advisory_xact_lock(hashtext('masterpro.leader_network'))").Error
	}
	return tx.Exec("SELECT pg_advisory_xact_lock_shared(hashtext('masterpro.leader_network'))").Error
}

// GuardAgentActivation protects ordinary user edits, which may carry an active status read before an exit.
func GuardAgentActivation(tx *gorm.DB, user *models.User) error {
	if user.Role != models.RoleAgent {
		return nil
	}
	if err := LockAgentNetwork(tx, false); err != nil {
		return err
	}
	if user.Status != models.UserActive {
		return nil
	}
	var exited bool
	if err := tx.Raw("SELECT EXISTS (SELECT 1 FROM agents WHERE user_id = ? AND status = 'exited')", user.ID).
		Scan(&exited).Error; err != nil {
		return err
	}
	if exited {
		return apperror.Conflict(apperror.CodeAgentExited, "Akun agen yang sudah keluar tidak dapat diaktifkan kembali")
	}
	return nil
}
