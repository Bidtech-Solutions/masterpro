package leader

import (
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/response"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/validation"
)

func RegisterRoutes(dashboard, admin *gin.RouterGroup, svc *Service) {
	dashboard.GET("/network/me", func(c *gin.Context) {
		network, err := svc.Network(c.Request.Context(), middleware.CurrentPrincipal(c), uuid.Nil)
		if err != nil {
			response.Error(c, err)
			return
		}
		response.OK(c, network)
	})

	admin.GET("/agents/:id/network", func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil || id == uuid.Nil {
			response.Error(c, apperror.NotFound("Agen"))
			return
		}
		network, err := svc.Network(c.Request.Context(), middleware.CurrentPrincipal(c), id)
		if err != nil {
			response.Error(c, err)
			return
		}
		response.OK(c, network)
	})

	admin.PATCH("/agents/:id/leader", func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			response.Error(c, apperror.NotFound("Agen"))
			return
		}
		var req CorrectionRequest
		if err := c.ShouldBindJSON(&req); err != nil {
			response.Error(c, validation.FromBindError(err))
			return
		}

		updated, err := svc.Correct(c.Request.Context(), id, middleware.CurrentPrincipal(c).UserID, req)
		if err != nil {
			response.Error(c, err)
			return
		}
		response.OK(c, updated)
	})

	admin.GET("/agents/:id/leader-logs", func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			response.Error(c, apperror.NotFound("Agen"))
			return
		}

		history, err := svc.History(c.Request.Context(), id)
		if err != nil {
			response.Error(c, err)
			return
		}
		response.OK(c, history)
	})
}
