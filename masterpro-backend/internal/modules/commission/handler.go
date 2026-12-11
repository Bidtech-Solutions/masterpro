package commission

import (
	"github.com/gin-gonic/gin"

	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/pagination"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/response"
)

type handler struct{ svc *Service }

func (h handler) summary(c *gin.Context) {
	data, err := h.svc.Summary(c.Request.Context(), middleware.CurrentPrincipal(c), c.Query("agent_id"))
	if err != nil {
		response.Error(c, err)
		return
	}
	response.OK(c, data)
}

func (h handler) entries(c *gin.Context) {
	p := pagination.Parse(c, pagination.DashboardDefault, pagination.DashboardMax)
	data, meta, err := h.svc.Entries(c.Request.Context(), middleware.CurrentPrincipal(c), c.Query("agent_id"),
		c.Query("kind"), c.Query("status"), c.Query("from"), c.Query("to"), p)
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Paginated(c, data, meta)
}
