// Package http merakit router Gin untuk seluruh API /api/v1 (docs/API.md §5).
package http

import (
	"context"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/config"
	"github.com/bidtech-solutions/masterpro/backend/internal/database"
	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/account"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/agent"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/auditlog"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/auth"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/commission"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/dashboard"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/invoice"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/leader"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/payout"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/property"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/reference"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/report"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/sale"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/user"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/response"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/security"
	"github.com/bidtech-solutions/masterpro/backend/internal/revalidate"
	"github.com/bidtech-solutions/masterpro/backend/internal/storage"
)

// Deps dependensi yang dibutuhkan router.
type Deps struct {
	Config  config.Config
	DB      *gorm.DB
	Storage *storage.Client
	Tokens  *security.TokenIssuer
	Version string
}

// privateNetworks: jaringan Docker/Traefik yang dipercaya untuk header X-Forwarded-For.
var privateNetworks = []string{"127.0.0.1/32", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "::1/128"}

// NewRouter membuat engine Gin lengkap dengan middleware dan seluruh route.
func NewRouter(d Deps) (*gin.Engine, error) {
	if d.Config.IsProduction() {
		gin.SetMode(gin.ReleaseMode)
	}
	r := gin.New()
	if err := r.SetTrustedProxies(privateNetworks); err != nil {
		return nil, err
	}
	if d.Config.TrustedPlatfm == "cloudflare" {
		r.TrustedPlatform = gin.PlatformCloudflare
	}
	r.HandleMethodNotAllowed = true
	r.Use(
		middleware.RequestID(),
		middleware.Logger(),
		middleware.Recovery(),
		middleware.CORS(d.Config.CORSOrigins),
		middleware.BodyLimit(middleware.MaxJSONBody, middleware.MaxMultipartBody),
	)
	r.NoRoute(func(c *gin.Context) { response.Error(c, apperror.NotFound("Endpoint")) })
	r.NoMethod(func(c *gin.Context) {
		response.Error(c, apperror.New(http.StatusMethodNotAllowed, apperror.CodeBadRequest, "Metode tidak didukung"))
	})

	v1 := r.Group("/api/v1", middleware.CSRF("/api/v1/public/", "/api/v1/auth/login"))
	v1.GET("/health", healthHandler(d))

	// --- Modul ---
	authRepo := auth.NewRepository(d.DB)
	authed := middleware.Auth(d.Tokens, authRepo)

	public := v1.Group("/public", middleware.PublicCache())
	reference.RegisterRoutes(public, reference.NewHandler(reference.NewService(reference.NewRepository(d.DB))))
	commission.RegisterPublicRoutes(public)

	reval := revalidate.New("http://mp-web:3000", d.Config.RevalidateSecret)
	siteURL := "http://localhost"
	if len(d.Config.CORSOrigins) > 0 {
		siteURL = d.Config.CORSOrigins[0]
	}

	propertyRepo := property.NewRepository(d.DB, storage.PublicPath)
	propertySvc := property.NewService(propertyRepo, d.Storage, reval, storage.PublicPath, siteURL)
	propertyHandler := property.NewHandler(propertySvc)

	property.RegisterPublicRoutes(public, propertyHandler)

	auth.RegisterRoutes(v1,
		auth.NewHandler(auth.NewService(authRepo, d.Tokens, d.Config.RefreshTTL), storage.PublicPath, d.Config.CookieSecure),
		authed,
	)

	dash := v1.Group("", authed, middleware.NoStore())
	admin := dash.Group("", middleware.RequireRole(models.RoleAdmin))

	dashboard.RegisterRoutes(dash, dashboard.NewHandler(dashboard.NewService(dashboard.NewRepository(d.DB, storage.PublicPath))))
	property.RegisterDashboardRoutes(dash, admin, propertyHandler)
	auditlog.RegisterRoutes(admin, auditlog.NewHandler(auditlog.NewRepository(d.DB)))
	sale.RegisterRoutes(admin, sale.NewService(sale.NewRepository(d.DB), reval))
	commission.RegisterRoutes(dash, commission.NewService(commission.NewRepository(d.DB)))
	payoutSvc := payout.NewService(payout.NewRepository(d.DB))
	payout.RegisterRoutes(dash, admin, payoutSvc)
	invoice.RegisterRoutes(dash, invoice.NewService(payoutSvc))

	agentRepo := agent.NewRepository(d.DB)
	agentSvc := agent.NewService(agentRepo, d.Storage, storage.PublicPath, reval)
	agentHandler := agent.NewHandler(agentSvc)
	agent.RegisterRoutes(dash, admin, agentHandler)
	agent.RegisterPublicRoutes(public, agentHandler)
	leader.RegisterRoutes(dash, admin, leader.NewService(leader.NewRepository(d.DB), agentSvc))

	accountRepo := account.NewRepository(d.DB)
	accountSvc := account.NewService(accountRepo, d.Storage, storage.PublicPath)
	accountHandler := account.NewHandler(accountSvc)
	account.RegisterRoutes(dash, accountHandler)

	userRepo := user.NewRepository(d.DB)
	userSvc := user.NewService(userRepo, storage.PublicPath)
	userHandler := user.NewHandler(userSvc)
	user.RegisterRoutes(admin, userHandler)

	reportRepo := report.NewRepository(d.DB)
	reportSvc := report.NewService(reportRepo, siteURL)
	reportHandler := report.NewHandler(reportSvc)
	report.RegisterRoutes(admin, reportHandler)

	return r, nil
}

type healthData struct {
	Status   string `json:"status"`
	Database string `json:"database"`
	Storage  string `json:"storage"`
	Version  string `json:"version"`
}

// healthHandler GET /api/v1/health (API.md §6).
func healthHandler(d Deps) gin.HandlerFunc {
	return func(c *gin.Context) {
		ctx, cancel := context.WithTimeout(c.Request.Context(), 2*time.Second)
		defer cancel()
		c.Header("Cache-Control", "no-store")
		if err := database.Ping(ctx, d.DB); err != nil {
			response.Error(c, apperror.Unavailable("Database tidak tersedia", err))
			return
		}
		if err := d.Storage.Ping(ctx); err != nil {
			response.Error(c, apperror.Unavailable("Storage tidak tersedia", err))
			return
		}
		response.OK(c, healthData{Status: "ok", Database: "ok", Storage: "ok", Version: d.Version})
	}
}
