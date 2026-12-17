package property

import "github.com/gin-gonic/gin"

// RegisterPublicRoutes mendaftarkan endpoint listing publik di bawah grup /public.
func RegisterPublicRoutes(public *gin.RouterGroup, h *Handler) {
	public.GET("/properties", h.ListPublic)
	public.GET("/properties/:slug", h.GetPublic)
	public.GET("/properties/:slug/similar", h.ListSimilar)
	public.POST("/properties/:slug/events", h.TrackEvent)
}

// RegisterDashboardRoutes mendaftarkan endpoint CRUD properti dashboard (API.md §12).
func RegisterDashboardRoutes(dash *gin.RouterGroup, admin *gin.RouterGroup, h *Handler) {
	dash.GET("/properties", h.ListDashboard)
	dash.POST("/properties", h.Create)
	dash.GET("/properties/:id", h.GetDetail)
	dash.PATCH("/properties/:id", h.Update)
	dash.POST("/properties/draft", h.CreateDraft)
	dash.POST("/properties/:id/publish", h.Publish)
	dash.PATCH("/properties/:id/visibility", h.SetVisibility)
	dash.PATCH("/properties/:id/availability", h.SetAvailability)
	dash.GET("/commission/defaults", h.DefaultCommissionScheme)
	dash.POST("/properties/:id/images", h.UploadImages)
	dash.PATCH("/properties/:id/images", h.ReorderImages)
	dash.DELETE("/properties/:id/images/:image_id", h.DeleteImage)

	// Admin-only endpoints
	if admin != nil {
		admin.DELETE("/properties/:id", h.Delete)
		admin.GET("/properties/:id/commission-scheme", h.GetCommissionScheme)
		admin.PATCH("/properties/:id/commission-scheme", h.UpdateCommissionScheme)
		admin.PATCH("/properties/:id/field-privacy", h.UpdateFieldPrivacy)
	}
}
