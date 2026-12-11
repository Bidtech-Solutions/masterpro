package sale

import (
	"github.com/gin-gonic/gin"
	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/response"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/validation"
)

type Handler struct{ svc Service }

func (h *Handler) Preview(c *gin.Context) {
	id, ok := listingID(c)
	if !ok {
		return
	}
	var input PreviewRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, validation.FromBindError(err))
		return
	}
	result, err := h.svc.Preview(c.Request.Context(), id, input)
	if err != nil {
		response.Error(c, err)
		return
	}
	response.OK(c, result)
}

func (h *Handler) Confirm(c *gin.Context) {
	id, ok := listingID(c)
	if !ok {
		return
	}
	var input ConfirmRequest
	if err := c.ShouldBindJSON(&input); err != nil {
		response.Error(c, validation.FromBindError(err))
		return
	}
	result, err := h.svc.Confirm(c.Request.Context(), id, middleware.CurrentPrincipal(c).UserID, input)
	if err != nil {
		response.Error(c, err)
		return
	}
	response.Created(c, result)
}

func (h *Handler) Get(c *gin.Context) {
	id, ok := listingID(c)
	if !ok {
		return
	}
	result, err := h.svc.Get(c.Request.Context(), id)
	if err != nil {
		response.Error(c, err)
		return
	}
	response.OK(c, result)
}

func listingID(c *gin.Context) (uuid.UUID, bool) {
	id, err := uuid.Parse(c.Param("id"))
	if err != nil {
		response.Error(c, apperror.NotFound("Listing"))
	}
	return id, err == nil
}
