package models

import (
	"database/sql/driver"
	"encoding/json"
	"fmt"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// PropertyType tabel property_types.
type PropertyType struct {
	ID        int16  `gorm:"primaryKey"`
	Slug      string `gorm:"size:30"`
	NameID    string `gorm:"column:name_id;size:50"`
	NameEN    string `gorm:"column:name_en;size:50"`
	AllowSale bool
	AllowRent bool
	SortOrder int16
}

// Facility tabel facilities.
type Facility struct {
	ID        int16  `gorm:"primaryKey"`
	Slug      string `gorm:"size:40"`
	NameID    string `gorm:"column:name_id;size:60"`
	NameEN    string `gorm:"column:name_en;size:60"`
	Icon      string `gorm:"size:40"`
	SortOrder int16
}

// Province tabel provinces.
type Province struct {
	ID   int16  `gorm:"primaryKey"`
	Code string `gorm:"size:2"`
	Name string `gorm:"size:80"`
	Slug string `gorm:"size:80"`
}

// City tabel cities.
type City struct {
	ID         int32 `gorm:"primaryKey"`
	ProvinceID int16
	Code       string `gorm:"size:5"`
	Name       string `gorm:"size:100"`
	Slug       string `gorm:"size:100"`
	Kind       string `gorm:"size:10"`

	Province *Province `gorm:"foreignKey:ProvinceID"`
}

// StringList daftar string yang disimpan sebagai JSONB (private_fields, kpr_banks, cluster_facilities).
type StringList []string

// Value menyimpan daftar sebagai JSON array (selalu array, bukan null).
func (l StringList) Value() (driver.Value, error) {
	if l == nil {
		return "[]", nil
	}
	b, err := json.Marshal([]string(l))
	if err != nil {
		return nil, err
	}
	return string(b), nil
}

// Scan membaca JSONB array.
func (l *StringList) Scan(src any) error {
	var raw []byte
	switch v := src.(type) {
	case nil:
		*l = StringList{}
		return nil
	case []byte:
		raw = v
	case string:
		raw = []byte(v)
	default:
		return fmt.Errorf("StringList: tipe sumber %T tidak didukung", src)
	}
	out := []string{}
	if err := json.Unmarshal(raw, &out); err != nil {
		return err
	}
	*l = out
	return nil
}

// Property tabel properties. Field opsional bertipe pointer agar NULL tersimpan apa adanya.
type Property struct {
	ID                     uuid.UUID  `gorm:"type:uuid;primaryKey"`
	Code                   string     `gorm:"size:12"`
	Slug                   string     `gorm:"size:100"`
	ListingAgentID         *uuid.UUID `gorm:"type:uuid"`
	OriginalListingAgentID *uuid.UUID `gorm:"type:uuid"`
	TakenOverAt            *time.Time
	OwnerName              *string    `gorm:"size:120"`
	OwnerPhone             *string    `gorm:"size:20"`
	CreatedBy              uuid.UUID  `gorm:"type:uuid"`
	UpdatedBy              *uuid.UUID `gorm:"type:uuid"`

	ListingType    ListingType    `gorm:"type:listing_type"`
	MarketType     MarketType     `gorm:"type:market_type"`
	PropertyTypeID int16          `gorm:"column:property_type_id"`
	Status         PropertyStatus `gorm:"type:property_status;<-:false"` // turunan trigger, read-only
	Visibility     Visibility     `gorm:"type:property_visibility;default:hidden"`
	Availability   Availability   `gorm:"type:property_availability;default:open"`

	Title             string `gorm:"size:160"`
	Description       string
	Price             int64
	RentPeriod        *RentPeriod `gorm:"type:rent_period"`
	IsPriceNegotiable bool

	ProvinceID int16
	CityID     int32
	District   *string  `gorm:"size:100"`
	Address    *string  `gorm:"size:255"`
	Latitude   *float64 `gorm:"type:numeric(9,6)"`
	Longitude  *float64 `gorm:"type:numeric(9,6)"`

	LandArea      *float64 `gorm:"type:numeric(10,2)"`
	BuildingArea  *float64 `gorm:"type:numeric(10,2)"`
	Bedrooms      *int16
	Bathrooms     *int16
	MaidBedrooms  *int16
	Floors        *int16
	FloorLevel    *int16
	TotalRooms    *int16
	Carports      *int16
	Garages       *int16
	ElectricityVA *int32       `gorm:"column:electricity_va"`
	WaterSource   *string      `gorm:"size:40"`
	Certificate   *Certificate `gorm:"type:certificate_type"`
	Furnishing    *Furnishing  `gorm:"type:furnishing_type"`
	Facing        *Facing      `gorm:"type:facing_direction"`
	YearBuilt     *int16
	VideoURL      *string `gorm:"size:255"`
	// CustomFacilities fasilitas tambahan khusus listing ini, di luar daftar tetap `facilities`.
	CustomFacilities StringList `gorm:"type:jsonb"`

	PrivateFields StringList `gorm:"type:jsonb"`

	CommissionGrossBps       int32 `gorm:"default:300"`
	CommissionListingSideBps int32 `gorm:"default:2500"`
	CommissionAgentBps       int32 `gorm:"default:8000"`

	// Data primary developer (PRD §7.11).
	DeveloperName       *string    `gorm:"size:120"`
	ProjectName         *string    `gorm:"size:120"`
	ProductName         *string    `gorm:"size:120"`
	UnitType            *string    `gorm:"size:80"`
	UnitVariant         *string    `gorm:"size:80"`
	LeaseholdUntil      *string    `gorm:"size:60"`
	CarportText         *string    `gorm:"size:80"`
	BookingFeeText      *string    `gorm:"size:120"`
	DownPaymentText     *string    `gorm:"size:120"`
	PromoText           *string    `gorm:"size:255"`
	PromoPeriod         *string    `gorm:"size:120"`
	InstallmentEstimate *string    `gorm:"size:160"`
	KprBanks            StringList `gorm:"type:jsonb"`
	PaymentScheme       *string    `gorm:"size:255"`
	HandoverEstimate    *string    `gorm:"size:120"`
	UnitsAvailable      *string    `gorm:"size:80"`
	BuildingSpec        *string
	ClusterFacilities   StringList `gorm:"type:jsonb"`
	AgentCommissionNote *string    `gorm:"size:120"`

	ViewCount          int32
	WhatsappClickCount int32
	IsFeatured         bool

	PublishedAt *time.Time
	ClosedAt    *time.Time
	CreatedAt   time.Time
	UpdatedAt   time.Time
	DeletedAt   gorm.DeletedAt

	// search_vector adalah kolom GENERATED; jangan dipetakan agar GORM tidak menulisnya.

	Agent         *Agent          `gorm:"foreignKey:ListingAgentID"`
	OriginalAgent *Agent          `gorm:"foreignKey:OriginalListingAgentID"`
	PropertyType  *PropertyType   `gorm:"foreignKey:PropertyTypeID"`
	Province      *Province       `gorm:"foreignKey:ProvinceID"`
	City          *City           `gorm:"foreignKey:CityID"`
	Images        []PropertyImage `gorm:"foreignKey:PropertyID"`
	Facilities    []Facility      `gorm:"many2many:property_facilities;joinForeignKey:PropertyID;joinReferences:FacilityID"`
}

// PropertyImage tabel property_images.
type PropertyImage struct {
	ID         uuid.UUID `gorm:"type:uuid;primaryKey"`
	PropertyID uuid.UUID `gorm:"type:uuid"`
	ObjectKey  string    `gorm:"size:255"`
	Width      int32
	Height     int32
	SizeBytes  int32
	SortOrder  int16
	IsCover    bool
	// Watermarked: sudah melalui pipeline foto (PRP-19); false = foto lama yang belum diproses.
	Watermarked bool
	CreatedAt   time.Time
}
