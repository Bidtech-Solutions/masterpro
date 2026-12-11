package commission

import (
	"strconv"

	"github.com/gin-gonic/gin"

	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/apperror"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/response"
)

// RegisterPublicRoutes mendaftarkan simulator komisi publik (B9, API.md §7.10).
func RegisterPublicRoutes(public *gin.RouterGroup) {
	public.GET("/commission/simulate", simulate)
}

func simulate(c *gin.Context) {
	input, err := parseSimulation(c.Query)
	if err != nil {
		response.Error(c, err)
		return
	}
	data, err := Simulate(input)
	if err != nil {
		response.Error(c, apperror.Internal(err))
		return
	}
	response.OK(c, data)
}

func parseSimulation(query func(string) string) (SimulationInput, error) {
	price, err := parseSimulationPrice(query("price"))
	if err != nil {
		return SimulationInput{}, err
	}
	listing, err := parseSimulationSide(query, "listing")
	if err != nil {
		return SimulationInput{}, err
	}
	closing, err := parseSimulationSide(query, "closing")
	if err != nil {
		return SimulationInput{}, err
	}
	return SimulationInput{Price: price, Listing: listing, Closing: closing}, nil
}

func parseSimulationPrice(raw string) (int64, error) {
	if raw == "" || len(raw) > 13 {
		return 0, invalidSimulation("price", "Harga harus berupa bilangan bulat antara 1 dan 1.000.000.000.000")
	}
	for _, char := range raw {
		if char < '0' || char > '9' {
			return 0, invalidSimulation("price", "Harga harus berupa bilangan bulat antara 1 dan 1.000.000.000.000")
		}
	}
	price, err := strconv.ParseInt(raw, 10, 64)
	if err != nil || price < MinSimulationPrice || price > MaxSimulationPrice {
		return 0, invalidSimulation("price", "Harga harus berupa bilangan bulat antara 1 dan 1.000.000.000.000")
	}
	return price, nil
}

func parseSimulationSide(query func(string) string, name string) (SimulationSide, error) {
	side := SimulationSide{WorkedBy: AgentBeneficiary, HasLeader: true}
	switch query(name + "_by") {
	case "", "agent":
	case "company":
		side.WorkedBy = CompanyBeneficiary
	default:
		return SimulationSide{}, invalidSimulation(name+"_by", "Pilih agent atau company")
	}
	switch query(name + "_has_leader") {
	case "", "true":
	case "false":
		side.HasLeader = false
	default:
		return SimulationSide{}, invalidSimulation(name+"_has_leader", "Pilih true atau false")
	}
	return side, nil
}

func invalidSimulation(field, message string) error {
	return apperror.Validation(apperror.FieldError{Field: field, Code: "invalid", Message: message})
}
