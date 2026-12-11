package payout

import (
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/response"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/validation"
)

func RegisterRoutes(dash, admin *gin.RouterGroup, service *Service) {
	admin.POST("/payouts", func(c *gin.Context) {
		var input CreateRequest
		if err := c.ShouldBindJSON(&input); err != nil {
			response.Error(c, validation.FromBindError(err))
			return
		}
		result, err := service.Create(c.Request.Context(), middleware.CurrentPrincipal(c).UserID, c.GetHeader("Idempotency-Key"), input)
		if err != nil {
			response.Error(c, err)
			return
		}
		response.Created(c, result)
	})
	dash.GET("/payouts", func(c *gin.Context) {
		p := pagination.Parse(c, pagination.DashboardDefault, pagination.DashboardMax)
		results, meta, err := service.List(c.Request.Context(), middleware.CurrentPrincipal(c),
			c.Query("agent_id"), c.Query("kind"), c.Query("from"), c.Query("to"), p)
		if err != nil {
			response.Error(c, err)
			return
		}
		response.Paginated(c, results, meta)
	})
	dash.GET("/payouts/:id", func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			response.Error(c, apperror.NotFound("Pembayaran"))
			return
		}
		result, err := service.Detail(c.Request.Context(), middleware.CurrentPrincipal(c), id)
		if err != nil {
			response.Error(c, err)
			return
		}
		response.OK(c, result)
	})
}
