package commission

import "github.com/gin-gonic/gin"

func RegisterRoutes(dashboard *gin.RouterGroup, svc *Service) {
	h := handler{svc: svc}
	dashboard.GET("/commissions/summary", h.summary)
	dashboard.GET("/commissions/entries", h.entries)
}
