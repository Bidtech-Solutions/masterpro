package property

import (
	"context"
	"errors"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"

	"github.com/bidtech-solutions/masterpro/backend/internal/audit"
	"github.com/bidtech-solutions/masterpro/backend/internal/http/middleware"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/commission"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/revalidate"
)

// Siklus listing v1.2 (PRD §7.2, §7.8, §7.11, §7.12): publikasi, penayangan, status properti,
// skema komisi per properti, dan visibilitas field.

const (
	defaultProvinceID int16 = 21   // Kepulauan Riau
	defaultCityID     int32 = 2171 // Kota Batam
	defaultTypeID     int16 = 1    // rumah

	codePropertyLocked    = "PROPERTY_LOCKED"
	codeAlreadyPublished  = "ALREADY_PUBLISHED"
	codeNotPublished      = "NOT_PUBLISHED"
	codeUnknownPrivacyKey = "unknown_field"
)

// DefaultPrivateFields adalah daftar field privat bawaan sistem (PRD §7.11).
var DefaultPrivateFields = []string{"latitude", "longitude", "agent_commission_note", "booking_fee_text", "kpr_banks", "payment_scheme"}

// privacyKeys adalah semua field informasi yang boleh ditoggle publik/privat. Judul, harga, deskripsi,
// tipe, kota, dan kontak pemilik tidak termasuk (selalu publik, kecuali kontak pemilik yang selalu privat).
var privacyKeys = []string{
	"address", "district", "latitude", "longitude", "land_area", "building_area", "bedrooms", "bathrooms",
	"maid_bedrooms", "floors", "floor_level", "total_rooms", "carports", "garages", "electricity_va",
	"water_source", "certificate", "furnishing", "facing", "year_built", "video_url", "facilities",
	"developer_name", "project_name", "product_name", "unit_type", "unit_variant", "leasehold_until",
	"carport_text", "booking_fee_text", "down_payment_text", "promo_text", "promo_period",
	"installment_estimate", "kpr_banks", "payment_scheme", "handover_estimate", "units_available",
	"building_spec", "cluster_facilities", "agent_commission_note",
}

// PrivacyKeys mengembalikan salinan daftar kunci field yang dapat diatur.
func PrivacyKeys() []string { return slices.Clone(privacyKeys) }

// --- DTO ---

// DraftRequest payload POST /properties/draft; semua field opsional (PRD §7.2).
type DraftRequest struct {
	ListingType    *models.ListingType `json:"listing_type" binding:"omitempty,oneof=sale rent"`
	MarketType     *models.MarketType  `json:"market_type" binding:"omitempty,oneof=primary secondary"`
	PropertyTypeID *int16              `json:"property_type_id" binding:"omitempty,min=1"`
}

// VisibilityRequest payload PATCH /properties/:id/visibility.
type VisibilityRequest struct {
	Visibility models.Visibility `json:"visibility" binding:"required,oneof=public hidden"`
}

// AvailabilityRequest payload PATCH /properties/:id/availability.
type AvailabilityRequest struct {
	Availability models.Availability `json:"availability" binding:"required,oneof=open sold rented inactive"`
	Confirm      bool                `json:"confirm"`
}

// CommissionSchemeRequest payload PATCH /properties/:id/commission-scheme (basis point, 300 = 3%).
type CommissionSchemeRequest struct {
	GrossBps       int64 `json:"gross_bps" binding:"required,min=1,max=10000"`
	ListingSideBps int64 `json:"listing_side_bps" binding:"min=0,max=10000"`
	AgentBps       int64 `json:"agent_bps" binding:"min=0,max=10000"`
}

// FieldPrivacyRequest payload PATCH /properties/:id/field-privacy.
type FieldPrivacyRequest struct {
	PrivateFields []string `json:"private_fields" binding:"required"`
}

// CommissionScheme skema komisi properti (basis point).
type CommissionScheme struct {
	GrossBps       int64 `json:"gross_bps"`
	ListingSideBps int64 `json:"listing_side_bps"`
	AgentBps       int64 `json:"agent_bps"`
}

// DeveloperInfo data primary developer (PRD §7.11). Pointer/array kosong = tidak diisi.
type DeveloperInfo struct {
	DeveloperName       *string  `json:"developer_name"`
	ProjectName         *string  `json:"project_name"`
	ProductName         *string  `json:"product_name"`
	UnitType            *string  `json:"unit_type"`
	UnitVariant         *string  `json:"unit_variant"`
	LeaseholdUntil      *string  `json:"leasehold_until"`
	CarportText         *string  `json:"carport_text"`
	BookingFeeText      *string  `json:"booking_fee_text"`
	DownPaymentText     *string  `json:"down_payment_text"`
	PromoText           *string  `json:"promo_text"`
	PromoPeriod         *string  `json:"promo_period"`
	InstallmentEstimate *string  `json:"installment_estimate"`
	KprBanks            []string `json:"kpr_banks"`
	PaymentScheme       *string  `json:"payment_scheme"`
	HandoverEstimate    *string  `json:"handover_estimate"`
	UnitsAvailable      *string  `json:"units_available"`
	BuildingSpec        *string  `json:"building_spec"`
	ClusterFacilities   []string `json:"cluster_facilities"`
	AgentCommissionNote *string  `json:"agent_commission_note"`
}

// DeveloperRequest field developer pada create/update. String kosong menghapus nilai.
type DeveloperRequest struct {
	DeveloperName       *string   `json:"developer_name" binding:"omitempty,max=120"`
	ProjectName         *string   `json:"project_name" binding:"omitempty,max=120"`
	ProductName         *string   `json:"product_name" binding:"omitempty,max=120"`
	UnitType            *string   `json:"unit_type" binding:"omitempty,max=80"`
	UnitVariant         *string   `json:"unit_variant" binding:"omitempty,max=80"`
	LeaseholdUntil      *string   `json:"leasehold_until" binding:"omitempty,max=60"`
	CarportText         *string   `json:"carport_text" binding:"omitempty,max=80"`
	BookingFeeText      *string   `json:"booking_fee_text" binding:"omitempty,max=120"`
	DownPaymentText     *string   `json:"down_payment_text" binding:"omitempty,max=120"`
	PromoText           *string   `json:"promo_text" binding:"omitempty,max=255"`
	PromoPeriod         *string   `json:"promo_period" binding:"omitempty,max=120"`
	InstallmentEstimate *string   `json:"installment_estimate" binding:"omitempty,max=160"`
	KprBanks            *[]string `json:"kpr_banks" binding:"omitempty,max=20,dive,max=60"`
	PaymentScheme       *string   `json:"payment_scheme" binding:"omitempty,max=255"`
	HandoverEstimate    *string   `json:"handover_estimate" binding:"omitempty,max=120"`
	UnitsAvailable      *string   `json:"units_available" binding:"omitempty,max=80"`
	BuildingSpec        *string   `json:"building_spec" binding:"omitempty,max=4000"`
	ClusterFacilities   *[]string `json:"cluster_facilities" binding:"omitempty,max=40,dive,max=60"`
	AgentCommissionNote *string   `json:"agent_commission_note" binding:"omitempty,max=120"`
}

// --- Pemetaan developer ---

func nonEmpty(v *string) *string {
	if v == nil {
		return nil
	}
	t := strings.TrimSpace(*v)
	if t == "" {
		return nil
	}
	return &t
}

// cleanUniqueList seperti cleanList, ditambah membuang duplikat tanpa membedakan huruf besar/kecil.
func cleanUniqueList(items []string) []string {
	seen := make(map[string]bool, len(items))
	out := make([]string, 0, len(items))
	for _, it := range cleanList(items) {
		key := strings.ToLower(it)
		if !seen[key] {
			seen[key] = true
			out = append(out, it)
		}
	}
	return out
}

// customFacilitiesList mengembalikan fasilitas tambahan sebagai slice non-nil untuk respons JSON.
func customFacilitiesList(p *models.Property) []string {
	if p.CustomFacilities == nil {
		return []string{}
	}
	return slices.Clone([]string(p.CustomFacilities))
}

func cleanList(items []string) []string {
	out := make([]string, 0, len(items))
	for _, it := range items {
		if t := strings.TrimSpace(it); t != "" {
			out = append(out, t)
		}
	}
	return out
}

// applyDeveloper menyalin field developer yang dikirim ke properti dan mengembalikan nama kolom Go yang berubah.
func applyDeveloper(p *models.Property, r DeveloperRequest) []string {
	var fields []string
	set := func(dst **string, src *string, name string) {
		if src != nil {
			*dst = nonEmpty(src)
			fields = append(fields, name)
		}
	}
	set(&p.DeveloperName, r.DeveloperName, "DeveloperName")
	set(&p.ProjectName, r.ProjectName, "ProjectName")
	set(&p.ProductName, r.ProductName, "ProductName")
	set(&p.UnitType, r.UnitType, "UnitType")
	set(&p.UnitVariant, r.UnitVariant, "UnitVariant")
	set(&p.LeaseholdUntil, r.LeaseholdUntil, "LeaseholdUntil")
	set(&p.CarportText, r.CarportText, "CarportText")
	set(&p.BookingFeeText, r.BookingFeeText, "BookingFeeText")
	set(&p.DownPaymentText, r.DownPaymentText, "DownPaymentText")
	set(&p.PromoText, r.PromoText, "PromoText")
	set(&p.PromoPeriod, r.PromoPeriod, "PromoPeriod")
	set(&p.InstallmentEstimate, r.InstallmentEstimate, "InstallmentEstimate")
	set(&p.PaymentScheme, r.PaymentScheme, "PaymentScheme")
	set(&p.HandoverEstimate, r.HandoverEstimate, "HandoverEstimate")
	set(&p.UnitsAvailable, r.UnitsAvailable, "UnitsAvailable")
	set(&p.BuildingSpec, r.BuildingSpec, "BuildingSpec")
	set(&p.AgentCommissionNote, r.AgentCommissionNote, "AgentCommissionNote")
	if r.KprBanks != nil {
		p.KprBanks = models.StringList(cleanList(*r.KprBanks))
		fields = append(fields, "KprBanks")
	}
	if r.ClusterFacilities != nil {
		p.ClusterFacilities = models.StringList(cleanList(*r.ClusterFacilities))
		fields = append(fields, "ClusterFacilities")
	}
	return fields
}

func developerInfo(p *models.Property) *DeveloperInfo {
	d := &DeveloperInfo{
		DeveloperName: p.DeveloperName, ProjectName: p.ProjectName, ProductName: p.ProductName,
		UnitType: p.UnitType, UnitVariant: p.UnitVariant, LeaseholdUntil: p.LeaseholdUntil,
		CarportText: p.CarportText, BookingFeeText: p.BookingFeeText, DownPaymentText: p.DownPaymentText,
		PromoText: p.PromoText, PromoPeriod: p.PromoPeriod, InstallmentEstimate: p.InstallmentEstimate,
		KprBanks: slices.Clone([]string(p.KprBanks)), PaymentScheme: p.PaymentScheme,
		HandoverEstimate: p.HandoverEstimate, UnitsAvailable: p.UnitsAvailable, BuildingSpec: p.BuildingSpec,
		ClusterFacilities: slices.Clone([]string(p.ClusterFacilities)), AgentCommissionNote: p.AgentCommissionNote,
	}
	if d.KprBanks == nil {
		d.KprBanks = []string{}
	}
	if d.ClusterFacilities == nil {
		d.ClusterFacilities = []string{}
	}
	return d
}

func (d *DeveloperInfo) empty() bool {
	return d.DeveloperName == nil && d.ProjectName == nil && d.ProductName == nil && d.UnitType == nil &&
		d.UnitVariant == nil && d.LeaseholdUntil == nil && d.CarportText == nil && d.BookingFeeText == nil &&
		d.DownPaymentText == nil && d.PromoText == nil && d.PromoPeriod == nil && d.InstallmentEstimate == nil &&
		len(d.KprBanks) == 0 && d.PaymentScheme == nil && d.HandoverEstimate == nil && d.UnitsAvailable == nil &&
		d.BuildingSpec == nil && len(d.ClusterFacilities) == 0 && d.AgentCommissionNote == nil
}

// --- Penyaringan field publik/privat (PRD §7.11) ---

func privateSet(fields []string) map[string]bool {
	set := make(map[string]bool, len(fields))
	for _, f := range fields {
		set[f] = true
	}
	return set
}

// applyPrivacy menghapus field privat dari DTO publik. Dipakai HANYA pada jalur /public/*.
func applyPrivacy(d *Detail, fields []string) {
	private := privateSet(fields)
	if private["address"] {
		d.Address = nil
	}
	if private["district"] {
		d.Location.District = nil
	}
	if private["latitude"] {
		d.Latitude = nil
	}
	if private["longitude"] {
		d.Longitude = nil
	}
	if private["land_area"] {
		d.LandArea = nil
	}
	if private["building_area"] {
		d.BuildingArea = nil
	}
	if private["bedrooms"] {
		d.Bedrooms = nil
	}
	if private["bathrooms"] {
		d.Bathrooms = nil
	}
	if private["maid_bedrooms"] {
		d.MaidBedrooms = nil
	}
	if private["floors"] {
		d.Floors = nil
	}
	if private["floor_level"] {
		d.FloorLevel = nil
	}
	if private["total_rooms"] {
		d.TotalRooms = nil
	}
	if private["carports"] {
		d.Carports = nil
	}
	if private["garages"] {
		d.Garages = nil
	}
	if private["electricity_va"] {
		d.ElectricityVA = nil
	}
	if private["water_source"] {
		d.WaterSource = nil
	}
	if private["certificate"] {
		d.Certificate = nil
	}
	if private["furnishing"] {
		d.Furnishing = nil
	}
	if private["facing"] {
		d.Facing = nil
	}
	if private["year_built"] {
		d.YearBuilt = nil
	}
	if private["video_url"] {
		d.VideoURL = nil
	}
	if private["facilities"] {
		d.Facilities = []DetailFacility{}
		d.CustomFacilities = []string{}
	}
	if d.Developer != nil {
		dev := d.Developer
		hide := func(key string, dst **string) {
			if private[key] {
				*dst = nil
			}
		}
		hide("developer_name", &dev.DeveloperName)
		hide("project_name", &dev.ProjectName)
		hide("product_name", &dev.ProductName)
		hide("unit_type", &dev.UnitType)
		hide("unit_variant", &dev.UnitVariant)
		hide("leasehold_until", &dev.LeaseholdUntil)
		hide("carport_text", &dev.CarportText)
		hide("booking_fee_text", &dev.BookingFeeText)
		hide("down_payment_text", &dev.DownPaymentText)
		hide("promo_text", &dev.PromoText)
		hide("promo_period", &dev.PromoPeriod)
		hide("installment_estimate", &dev.InstallmentEstimate)
		hide("payment_scheme", &dev.PaymentScheme)
		hide("handover_estimate", &dev.HandoverEstimate)
		hide("units_available", &dev.UnitsAvailable)
		hide("building_spec", &dev.BuildingSpec)
		hide("agent_commission_note", &dev.AgentCommissionNote)
		if private["kpr_banks"] {
			dev.KprBanks = []string{}
		}
		if private["cluster_facilities"] {
			dev.ClusterFacilities = []string{}
		}
		if dev.empty() {
			d.Developer = nil
		}
	}
}

// applyCardPrivacy menyaring field spesifikasi pada kartu publik.
func applyCardPrivacy(c *Card, fields []string) {
	private := privateSet(fields)
	if private["district"] {
		c.Location.District = nil
	}
	if private["land_area"] {
		c.LandArea = nil
	}
	if private["building_area"] {
		c.BuildingArea = nil
	}
	if private["bedrooms"] {
		c.Bedrooms = nil
	}
	if private["bathrooms"] {
		c.Bathrooms = nil
	}
	if private["total_rooms"] {
		c.TotalRooms = nil
	}
}

// validatePrivacyKeys memastikan semua kunci dikenal dan menghapus duplikat.
func validatePrivacyKeys(keys []string) ([]string, error) {
	seen := make(map[string]bool, len(keys))
	out := make([]string, 0, len(keys))
	for _, k := range keys {
		k = strings.TrimSpace(k)
		if !slices.Contains(privacyKeys, k) {
			return nil, apperror.Validation(apperror.FieldError{
				Field: "private_fields", Code: codeUnknownPrivacyKey, Message: "Field tidak dikenal: " + k,
			})
		}
		if !seen[k] {
			seen[k] = true
			out = append(out, k)
		}
	}
	return out, nil
}

// --- Audit ---

var snakeBoundary = regexp.MustCompile(`([a-z0-9])([A-Z])|([A-Z])([A-Z][a-z])`)

func snakeName(name string) string {
	return strings.ToLower(snakeBoundary.ReplaceAllString(name, "${1}${3}_${2}${4}"))
}

func snakeNames(fields []string) []string {
	out := make([]string, len(fields))
	for i, f := range fields {
		out[i] = snakeName(f)
	}
	return out
}

func propertyAudit(principal middleware.Principal, id uuid.UUID, action string, changes map[string]any) audit.Entry {
	uid := principal.UserID
	return audit.Entry{ActorID: &uid, Action: action, EntityType: "property", EntityID: &id, Changes: changes}
}

// --- Layanan siklus listing ---

// loadForChange memuat listing yang boleh diubah principal (agen hanya miliknya).
func (s *service) agentScope(ctx context.Context, principal middleware.Principal) (*uuid.UUID, error) {
	if principal.Role != models.RoleAgent {
		return nil, nil
	}
	aid, err := s.repo.GetAgentIDByUserID(ctx, principal.UserID)
	if err != nil {
		return nil, apperror.Internal(err)
	}
	if aid == nil {
		return nil, apperror.NotFound("Listing tidak ditemukan")
	}
	return aid, nil
}

func (s *service) mutate(ctx context.Context, principal middleware.Principal, id uuid.UUID, fn func(p *models.Property) (*Change, error)) error {
	agentID, err := s.agentScope(ctx, principal)
	if err != nil {
		return err
	}
	err = s.repo.Mutate(ctx, id, agentID, principal.UserID, fn)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return apperror.NotFound("Listing tidak ditemukan")
		}
		if appErr, ok := apperror.As(err); ok {
			return appErr
		}
		return apperror.Internal(err)
	}
	return nil
}

func (s *service) afterChange(slug string) {
	if s.reval != nil {
		s.reval.Trigger(revalidate.TagPropertiesList, revalidate.PropertyTag(slug))
	}
}

func isLocked(p *models.Property) bool {
	return p.Availability == models.AvailabilitySold || p.Availability == models.AvailabilityInactive
}

func lockedError() error {
	return apperror.Conflict(codePropertyLocked, "Listing terkunci karena Terjual atau Nonaktif. Buka kembali listing untuk mengubahnya")
}

func (s *service) CreateDraft(ctx context.Context, principal middleware.Principal, req DraftRequest) (*PropertyDashboardDetail, error) {
	listingType, market, typeID := models.ListingSale, models.MarketSecondary, defaultTypeID
	if req.ListingType != nil {
		listingType = *req.ListingType
	}
	if req.MarketType != nil {
		market = *req.MarketType
	}
	if req.PropertyTypeID != nil {
		typeID = *req.PropertyTypeID
	}
	var targetAgent *uuid.UUID
	if principal.Role == models.RoleAgent {
		aid, err := s.repo.GetAgentIDByUserID(ctx, principal.UserID)
		if err != nil {
			return nil, apperror.Internal(err)
		}
		if aid == nil {
			return nil, apperror.Forbidden()
		}
		targetAgent = aid
	}
	pt, err := s.repo.GetPropertyType(ctx, typeID)
	if err != nil {
		return nil, apperror.Validation(apperror.FieldError{Field: "property_type_id", Code: "not_found", Message: "Tipe properti tidak ditemukan"})
	}
	if (listingType == models.ListingSale && !pt.AllowSale) || (listingType == models.ListingRent && !pt.AllowRent) {
		return nil, apperror.New(http.StatusUnprocessableEntity, "TYPE_NOT_ALLOWED_FOR_LISTING", "Tipe properti ini tidak mengizinkan jenis listing tersebut")
	}
	prop := models.Property{
		ID: uuid.New(), ListingAgentID: targetAgent, CreatedBy: principal.UserID,
		ListingType: listingType, MarketType: market, PropertyTypeID: typeID,
		ProvinceID: defaultProvinceID, CityID: defaultCityID,
		CreatedAt: time.Now().UTC(), UpdatedAt: time.Now().UTC(),
	}
	if listingType == models.ListingRent {
		period := models.RentMonthly
		prop.RentPeriod = &period
	}
	s.applyCreateDefaults(&prop)
	if err := s.repo.Create(ctx, &prop, nil); err != nil {
		if appErr, ok := apperror.As(err); ok {
			return nil, appErr
		}
		return nil, apperror.Internal(err)
	}
	s.repo.RecordAudit(ctx, propertyAudit(principal, prop.ID, "property.created", map[string]any{"draft": true}))
	return s.GetDetail(ctx, principal, prop.ID)
}

// applyCreateDefaults mengisi nilai bawaan siklus v1.2 pada listing baru.
func (s *service) applyCreateDefaults(p *models.Property) {
	p.Visibility = models.VisibilityHidden
	p.Availability = models.AvailabilityOpen
	p.CommissionGrossBps = int32(commission.DefaultScheme.GrossBps)             //nolint:gosec // konstanta bps ≤ 10000
	p.CommissionListingSideBps = int32(commission.DefaultScheme.ListingSideBps) //nolint:gosec // konstanta bps ≤ 10000
	p.CommissionAgentBps = int32(commission.DefaultScheme.AgentBps)             //nolint:gosec // konstanta bps ≤ 10000
	if p.PrivateFields == nil {
		p.PrivateFields = models.StringList(slices.Clone(DefaultPrivateFields))
	}
	if p.KprBanks == nil {
		p.KprBanks = models.StringList{}
	}
	if p.ClusterFacilities == nil {
		p.ClusterFacilities = models.StringList{}
	}
	if p.CustomFacilities == nil {
		p.CustomFacilities = models.StringList{}
	}
}

func (s *service) Publish(ctx context.Context, principal middleware.Principal, id uuid.UUID) (*PropertyDashboardDetail, error) {
	var slug string
	err := s.mutate(ctx, principal, id, func(p *models.Property) (*Change, error) {
		slug = p.Slug
		if p.PublishedAt != nil {
			return nil, apperror.Conflict(codeAlreadyPublished, "Listing sudah dipublikasikan")
		}
		if errs := s.validatePublishRequirements(p); len(errs) > 0 {
			return nil, apperror.New(http.StatusUnprocessableEntity, apperror.CodePublishRequirementsNotMet, "Listing belum memenuhi syarat untuk ditayangkan").WithDetails(errs...)
		}
		now := time.Now().UTC()
		return &Change{
			Updates: map[string]any{"published_at": now, "visibility": models.VisibilityPublic},
			Action:  "property.published",
			Changes: map[string]any{"visibility": map[string]any{"from": p.Visibility, "to": models.VisibilityPublic}},
		}, nil
	})
	if err != nil {
		return nil, err
	}
	s.afterChange(slug)
	return s.GetDetail(ctx, principal, id)
}

func (s *service) SetVisibility(ctx context.Context, principal middleware.Principal, id uuid.UUID, req VisibilityRequest) (*PropertyDashboardDetail, error) {
	var slug string
	err := s.mutate(ctx, principal, id, func(p *models.Property) (*Change, error) {
		slug = p.Slug
		if p.PublishedAt == nil {
			return nil, apperror.Conflict(codeNotPublished, "Listing masih draf; publikasikan lebih dulu")
		}
		if isLocked(p) {
			return nil, lockedError()
		}
		if p.Visibility == req.Visibility {
			return nil, nil
		}
		return &Change{
			Updates: map[string]any{"visibility": req.Visibility},
			Action:  "property.visibility_changed",
			Changes: map[string]any{"visibility": map[string]any{"from": p.Visibility, "to": req.Visibility}},
		}, nil
	})
	if err != nil {
		return nil, err
	}
	s.afterChange(slug)
	return s.GetDetail(ctx, principal, id)
}

func (s *service) SetAvailability(ctx context.Context, principal middleware.Principal, id uuid.UUID, req AvailabilityRequest) (*PropertyDashboardDetail, error) {
	if req.Availability == models.AvailabilitySold {
		return nil, apperror.New(http.StatusUnprocessableEntity, "SALE_STATUS_NOT_ALLOWED", "Gunakan Tandai terjual untuk mencatat penjualan")
	}
	if !req.Confirm {
		return nil, apperror.New(http.StatusUnprocessableEntity, apperror.CodeConfirmationRequired, "Konfirmasi perubahan status wajib")
	}
	var slug string
	err := s.mutate(ctx, principal, id, func(p *models.Property) (*Change, error) {
		slug = p.Slug
		if p.PublishedAt == nil {
			return nil, apperror.Conflict(codeNotPublished, "Listing masih draf; publikasikan lebih dulu")
		}
		if p.Availability == models.AvailabilitySold {
			return nil, apperror.Conflict("PROPERTY_HAS_SALE", "Status listing terkunci karena penjualan sudah tercatat")
		}
		from, to := p.Availability, req.Availability
		// Nonaktif bersifat final seperti Terjual (PRD §7.2, keputusan PM 24 Des 2026).
		if from == models.AvailabilityInactive {
			return nil, apperror.Conflict(apperror.CodeInvalidStatusTransition, "Properti nonaktif bersifat permanen dan tidak dapat dibuka kembali")
		}
		valid := false
		switch from {
		case models.AvailabilityOpen:
			valid = to == models.AvailabilityInactive || (to == models.AvailabilityRented && p.ListingType == models.ListingRent)
		case models.AvailabilityRented:
			valid = to == models.AvailabilityOpen
		}
		if to == models.AvailabilityRented && p.ListingType != models.ListingRent {
			return nil, apperror.New(http.StatusUnprocessableEntity, "INVALID_LISTING_TYPE_STATUS", "Status 'Tersewa' hanya berlaku untuk properti bertipe Sewa")
		}
		if !valid {
			return nil, apperror.Conflict(apperror.CodeInvalidStatusTransition, "Transisi status dari '"+string(from)+"' ke '"+string(to)+"' tidak diizinkan")
		}
		now := time.Now().UTC()
		updates := map[string]any{"availability": to}
		switch to {
		case models.AvailabilityInactive:
			updates["visibility"] = models.VisibilityHidden
			updates["closed_at"] = now
		case models.AvailabilityRented:
			updates["closed_at"] = now
		case models.AvailabilityOpen:
			updates["closed_at"] = nil
		}
		return &Change{
			Updates: updates,
			Action:  "property.availability_changed",
			Changes: map[string]any{"availability": map[string]any{"from": from, "to": to}},
		}, nil
	})
	if err != nil {
		return nil, err
	}
	s.afterChange(slug)
	return s.GetDetail(ctx, principal, id)
}

func (s *service) GetCommissionScheme(ctx context.Context, principal middleware.Principal, id uuid.UUID) (*CommissionScheme, error) {
	if !principal.IsAdmin() {
		return nil, apperror.Forbidden()
	}
	p, err := s.repo.GetByID(ctx, id, nil)
	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, apperror.NotFound("Listing tidak ditemukan")
		}
		return nil, apperror.Internal(err)
	}
	return schemeOf(p), nil
}

func schemeOf(p *models.Property) *CommissionScheme {
	return &CommissionScheme{
		GrossBps: int64(p.CommissionGrossBps), ListingSideBps: int64(p.CommissionListingSideBps), AgentBps: int64(p.CommissionAgentBps),
	}
}

// DefaultCommissionScheme skema umum sistem (GET /commission/defaults).
func DefaultCommissionScheme() CommissionScheme {
	d := commission.DefaultScheme
	return CommissionScheme{GrossBps: d.GrossBps, ListingSideBps: d.ListingSideBps, AgentBps: d.AgentBps}
}

func (s *service) UpdateCommissionScheme(ctx context.Context, principal middleware.Principal, id uuid.UUID, req CommissionSchemeRequest) (*CommissionScheme, error) {
	if !principal.IsAdmin() {
		return nil, apperror.Forbidden()
	}
	next := commission.Scheme{GrossBps: req.GrossBps, ListingSideBps: req.ListingSideBps, AgentBps: req.AgentBps}
	if err := next.Validate(); err != nil {
		return nil, apperror.Validation(apperror.FieldError{Field: "gross_bps", Code: "invalid", Message: "Skema komisi di luar rentang"})
	}
	err := s.mutate(ctx, principal, id, func(p *models.Property) (*Change, error) {
		if isLocked(p) {
			return nil, lockedError()
		}
		before := schemeOf(p)
		if *before == (CommissionScheme{GrossBps: next.GrossBps, ListingSideBps: next.ListingSideBps, AgentBps: next.AgentBps}) {
			return nil, nil
		}
		return &Change{
			Updates: map[string]any{
				"commission_gross_bps": next.GrossBps, "commission_listing_side_bps": next.ListingSideBps, "commission_agent_bps": next.AgentBps,
			},
			Action: "property.commission_scheme_changed",
			Changes: map[string]any{
				"gross_bps":        map[string]any{"from": before.GrossBps, "to": next.GrossBps},
				"listing_side_bps": map[string]any{"from": before.ListingSideBps, "to": next.ListingSideBps},
				"agent_bps":        map[string]any{"from": before.AgentBps, "to": next.AgentBps},
			},
		}, nil
	})
	if err != nil {
		return nil, err
	}
	return s.GetCommissionScheme(ctx, principal, id)
}

func (s *service) UpdateFieldPrivacy(ctx context.Context, principal middleware.Principal, id uuid.UUID, req FieldPrivacyRequest) (*PropertyDashboardDetail, error) {
	if !principal.IsAdmin() {
		return nil, apperror.Forbidden()
	}
	keys, err := validatePrivacyKeys(req.PrivateFields)
	if err != nil {
		return nil, err
	}
	var slug string
	err = s.mutate(ctx, principal, id, func(p *models.Property) (*Change, error) {
		slug = p.Slug
		if isLocked(p) {
			return nil, lockedError()
		}
		return &Change{
			Updates: map[string]any{"private_fields": models.StringList(keys)},
			Action:  "property.field_privacy_changed",
			Changes: map[string]any{"private_fields": map[string]any{"from": []string(p.PrivateFields), "to": keys}},
		}, nil
	})
	if err != nil {
		return nil, err
	}
	s.afterChange(slug)
	return s.GetDetail(ctx, principal, id)
}
