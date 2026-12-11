package sale

import "github.com/gin-gonic/gin"

func RegisterRoutes(admin *gin.RouterGroup, svc Service) {
	h := &Handler{svc: svc}
	admin.POST("/properties/:id/sale/preview", h.Preview)
	admin.POST("/properties/:id/sale", h.Confirm)
	admin.GET("/properties/:id/sale", h.Get)
}
