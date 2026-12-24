package agent

import (
	"github.com/gin-gonic/gin"
)

// RegisterRoutes mendaftarkan seluruh route keagenan.
// authed: endpoint yang dapat diakses oleh semua pengguna terautentikasi (admin & agen).
// admin: endpoint yang dibatasi khusus peran Admin.
func RegisterRoutes(authed, admin *gin.RouterGroup, h *Handler) {
	authed.GET("/agents/options", h.ListOptions)

	admin.GET("/agents", h.List)
	admin.GET("/agents/:id", h.GetByID)
	admin.POST("/agents", h.Create)
	admin.PATCH("/agents/:id", h.Update)
	admin.POST("/agents/:id/photo", h.UploadPhoto)
	admin.POST("/agents/:id/exit/preview", h.PreviewExit)
	admin.POST("/agents/:id/exit", h.Exit)
}

// RegisterPublicRoutes mendaftarkan direktori agen publik di bawah grup /public (docs/API.md §7.11).
func RegisterPublicRoutes(public *gin.RouterGroup, h *Handler) {
	public.GET("/agents", h.ListPublic)
	public.GET("/agents/:slug", h.GetPublic)
}
