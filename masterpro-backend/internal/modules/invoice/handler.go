package invoice

import (
	"mime"
	"net/http"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/response"
)

func RegisterRoutes(dash *gin.RouterGroup, service *Service) {
	dash.GET("/payouts/:id/invoice.pdf", func(c *gin.Context) {
		id, err := uuid.Parse(c.Param("id"))
		if err != nil {
			response.Error(c, apperror.NotFound("Pembayaran"))
			return
		}
		data, filename, err := service.PDF(c.Request.Context(), middleware.CurrentPrincipal(c), id)
		if err != nil {
			response.Error(c, err)
			return
		}
		c.Header("Content-Disposition", mime.FormatMediaType("attachment", map[string]string{"filename": filename}))
		c.Data(http.StatusOK, "application/pdf", data)
	})
}
