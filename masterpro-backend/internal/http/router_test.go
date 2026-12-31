package http

import (
	"encoding/json"
	"mime"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
	"testing"
	"time"

	"github.com/google/uuid"

	"github.com/bidtech-solutions/masterpro/backend/internal/config"
	"github.com/bidtech-solutions/masterpro/backend/internal/models"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/leader"
	"github.com/bidtech-solutions/masterpro/backend/internal/modules/property"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/security"
	"github.com/bidtech-solutions/masterpro/backend/internal/pkg/validation"
	"github.com/bidtech-solutions/masterpro/backend/internal/storage"
	"github.com/bidtech-solutions/masterpro/backend/internal/testutil"
)

// TestAPIIntegration menguji migrasi, endpoint referensi, dan alur auth end-to-end terhadap Postgres.
func TestAPIIntegration(t *testing.T) {
	db := testutil.FreshDB(t)
	if err := validation.Setup(); err != nil {
		t.Fatal(err)
	}

	var provinces, cities int64
	db.Table("provinces").Count(&provinces)
	db.Table("cities").Count(&cities)
	if provinces != 38 || cities != 514 {
		t.Fatalf("data wilayah: %d provinsi, %d kota", provinces, cities)
	}

	hash, _ := security.HashPassword("Rahasia123")
	now := time.Now().UTC()
	admin := models.User{ID: uuid.Must(uuid.NewV7()), Name: "Admin", Email: "admin@masterpro.co.id", PasswordHash: hash,
		Role: models.RoleAdmin, Status: models.UserActive, PasswordChangedAt: now, CreatedAt: now, UpdatedAt: now}
	if err := db.Create(&admin).Error; err != nil {
		t.Fatal(err)
	}

	store, _ := storage.New(storage.Config{Endpoint: "127.0.0.1:1", AccessKey: "x", SecretKey: "x", Bucket: "b", PublicURL: storage.PublicPath})
	tokens, _ := security.NewTokenIssuer(strings.Repeat("s", 32), 15*time.Minute)
	cfg := config.Config{Env: "development", RefreshTTL: 168 * time.Hour}
	r, err := NewRouter(Deps{Config: cfg, DB: db, Storage: store, Tokens: tokens, Version: "test"})
	if err != nil {
		t.Fatal(err)
	}

	do := func(method, path, body string, cookies []*http.Cookie, csrf bool, headers ...http.Header) *httptest.ResponseRecorder {
		req := httptest.NewRequest(method, path, strings.NewReader(body))
		if body != "" {
			req.Header.Set("Content-Type", "application/json")
		}
		if csrf {
			req.Header.Set("X-Requested-With", "XMLHttpRequest")
		}
		for _, header := range headers {
			for key, values := range header {
				for _, value := range values {
					req.Header.Add(key, value)
				}
			}
		}
		for _, c := range cookies {
			req.AddCookie(c)
		}
		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)
		return w
	}
	expect := func(w *httptest.ResponseRecorder, status int, contains string) {
		t.Helper()
		if w.Code != status || !strings.Contains(w.Body.String(), contains) {
			t.Fatalf("ingin %d berisi %q, dapat %d: %s", status, contains, w.Code, w.Body.String())
		}
	}

	t.Run("referensi publik", func(t *testing.T) {
		expect(do("GET", "/api/v1/public/locations/cities?q=batam", "", nil, false), 200, `"slug":"kota-batam"`)
		expect(do("GET", "/api/v1/public/locations/cities?q=batam", "", nil, false), 200, `"province":{"id":21,"slug":"kepulauan-riau"`)
		w := do("GET", "/api/v1/public/property-types?listing_type=rent", "", nil, false)
		var body struct{ Data []map[string]any }
		_ = json.Unmarshal(w.Body.Bytes(), &body)
		if w.Code != 200 || len(body.Data) != 6 {
			t.Fatalf("tipe sewa harus 6 (rumah, apartemen, ruko, soho, gudang, villa): %d %s", w.Code, w.Body.String())
		}
		expect(do("GET", "/api/v1/public/property-types?listing_type=x", "", nil, false), 422, "VALIDATION_ERROR")
		expect(do("GET", "/api/v1/tidak-ada", "", nil, false), 404, "NOT_FOUND")
	})

	t.Run("B9 simulator komisi publik", func(t *testing.T) {
		base := "/api/v1/public/commission/simulate"
		example := do("GET", base+"?price=1000000000", "", nil, false)
		expect(example, 200, `"gross_commission":30000000`)
		expect(example, 200, `"rates":{"gross_bps":300,"listing_side_bps":2500,"agent_bps":8000,"gross_percent":3,"listing_side_percent":25,"closing_side_percent":75,"agent_percent":80,"company_percent":71,"referral_percent":25,"sharing_percent":4}`)
		expect(example, 200, `{"side":"closing","amount":22500000,"worked_by":"agent","agent":18000000,"company_net":3195000,"company_side":0,"referral":1125000,"sharing":180000}`)
		expect(example, 200, `"totals":{"agent":24000000,"company":4260000,"referral":1500000,"sharing":240000}`)
		if !strings.Contains(example.Header().Get("Cache-Control"), "public") {
			t.Fatalf("simulator publik harus dapat di-cache: %q", example.Header().Get("Cache-Control"))
		}
		expect(do("GET", base+"?price=1000000000&listing_by=company&closing_has_leader=false", "", nil, false), 200,
			`"totals":{"agent":18000000,"company":12000000,"referral":0,"sharing":0}`)
		expect(do("GET", base, "", nil, false), 422, `"field":"price"`)
		expect(do("GET", base+"?price=1000000000001", "", nil, false), 422, `"field":"price"`)
		expect(do("GET", base+"?price=1&closing_by=admin", "", nil, false), 422, `"field":"closing_by"`)
	})

	t.Run("katalog publik", func(t *testing.T) {
		agentUser := models.User{ID: uuid.Must(uuid.NewV7()), Name: "Budi", Email: "budi@x.id", PasswordHash: hash,
			Role: models.RoleAgent, Status: models.UserActive, PasswordChangedAt: now, CreatedAt: now, UpdatedAt: now}
		agent := models.Agent{ID: uuid.Must(uuid.NewV7()), UserID: agentUser.ID, AgentCode: "AG-9000", WhatsappNumber: "6281234567890", CreatedAt: now, UpdatedAt: now}
		if err := db.Create(&agentUser).Error; err != nil {
			t.Fatal(err)
		}
		if err := db.Create(&agent).Error; err != nil {
			t.Fatal(err)
		}
		mk := func(code, title string, status models.PropertyStatus, price int64) {
			area := 120.0
			published, visibility := &now, models.VisibilityPublic
			if status == models.StatusDraft {
				published, visibility = nil, models.VisibilityHidden
			}
			p := models.Property{ID: uuid.Must(uuid.NewV7()), Code: code, Slug: code, ListingAgentID: &agent.ID, CreatedBy: agentUser.ID,
				ListingType: models.ListingSale, MarketType: models.MarketSecondary, PropertyTypeID: 1,
				Visibility: visibility, Availability: models.AvailabilityOpen,
				Title: title, Description: "Deskripsi", Price: price, ProvinceID: 21, CityID: 2171, LandArea: &area,
				PublishedAt: published, CreatedAt: now, UpdatedAt: now}
			if err := db.Omit("Agent", "PropertyType", "Province", "City", "Images", "Facilities").Create(&p).Error; err != nil {
				t.Fatal(err)
			}
		}
		mk("MP-090001", "Rumah Minimalis Batam Centre", models.StatusActive, 1_450_000_000)
		mk("MP-090002", "Rumah Draf", models.StatusDraft, 900_000_000)

		w := do("GET", "/api/v1/public/properties?listing_type=sale&city=kota-batam", "", nil, false)
		expect(w, 200, `"total":1`)
		expect(w, 200, `"images":[]`)
		expect(w, 200, `"agent":{"agent_code":"AG-9000","name":"Budi","photo_url":null,"whatsapp_number":"6281234567890"}`)

		// Kartu publik: maks. 5 foto (cover dulu) + foto profil agen (API.md §4.3, PRD WEB-H-07).
		var activeID string
		if err := db.Raw("SELECT id::text FROM properties WHERE code = ?", "MP-090001").Scan(&activeID).Error; err != nil {
			t.Fatal(err)
		}
		for i := 0; i < 6; i++ {
			if err := db.Exec(`INSERT INTO property_images (id, property_id, object_key, width, height, size_bytes, sort_order, is_cover)
				VALUES (?, ?, ?, 800, 600, 1000, ?, ?)`, uuid.Must(uuid.NewV7()), activeID,
				"properties/kartu-uji/foto-"+string(rune('0'+i))+".webp", i, i == 3).Error; err != nil {
				t.Fatal(err)
			}
		}
		if err := db.Model(&models.User{}).Where("id = ?", agentUser.ID).Update("avatar_key", "avatars/budi-uji.webp").Error; err != nil {
			t.Fatal(err)
		}
		var withImages struct {
			Data []struct {
				ImageCount int64 `json:"image_count"`
				Images     []struct {
					URL string `json:"url"`
				} `json:"images"`
				Agent struct {
					PhotoURL *string `json:"photo_url"`
				} `json:"agent"`
			} `json:"data"`
		}
		cardsResp := do("GET", "/api/v1/public/properties?q=minimalis", "", nil, false)
		expect(cardsResp, 200, `"total":1`)
		if err := json.Unmarshal(cardsResp.Body.Bytes(), &withImages); err != nil {
			t.Fatal(err)
		}
		card := withImages.Data[0]
		if card.ImageCount != 6 || len(card.Images) != 5 || !strings.HasSuffix(card.Images[0].URL, "foto-3.webp") {
			t.Fatalf("kartu harus memuat 5 dari 6 foto dengan cover dulu: count=%d images=%+v", card.ImageCount, card.Images)
		}
		if card.Agent.PhotoURL == nil || !strings.HasSuffix(*card.Agent.PhotoURL, "avatars/budi-uji.webp") {
			t.Fatalf("kartu harus memuat foto profil agen: %v", card.Agent.PhotoURL)
		}
		// Backfill watermark (PRP-19): foto lama terdaftar, diganti tepat sekali.
		backfill := property.NewPhotoBackfillRepository(db)
		old, err := backfill.ListUnwatermarked(t.Context())
		if err != nil || len(old) != 6 {
			t.Fatalf("foto tanpa watermark = %d, err %v", len(old), err)
		}
		next := old[0]
		next.ObjectKey, next.Width = "properties/kartu-uji/baru.webp", 2400
		for i, want := range []bool{true, false} {
			if ok, err := backfill.ReplaceObject(t.Context(), old[0].ObjectKey, next); err != nil || ok != want {
				t.Fatalf("ganti objek ke-%d = %v (want %v), err %v", i+1, ok, want, err)
			}
		}
		if old, err = backfill.ListUnwatermarked(t.Context()); err != nil || len(old) != 5 {
			t.Fatalf("sisa foto tanpa watermark = %d, err %v", len(old), err)
		}
		// Bersihkan agar subtest berikutnya melihat data awal.
		if err := db.Exec("DELETE FROM property_images WHERE object_key LIKE 'properties/kartu-uji/%'").Error; err != nil {
			t.Fatal(err)
		}
		if err := db.Model(&models.User{}).Where("id = ?", agentUser.ID).Update("avatar_key", nil).Error; err != nil {
			t.Fatal(err)
		}
		if !strings.Contains(w.Header().Get("Cache-Control"), "public") {
			t.Fatal("endpoint publik harus Cache-Control public")
		}
		expect(do("GET", "/api/v1/public/properties?q=minimalis", "", nil, false), 200, `"total":1`)
		expect(do("GET", "/api/v1/public/properties?listing_type=rent", "", nil, false), 200, `"total":0`)
		expect(do("GET", "/api/v1/public/properties?min_price=2000000000&max_price=1000", "", nil, false), 422, "min_price")
		expect(do("GET", "/api/v1/public/locations/cities?has_listings=true", "", nil, false), 200, `"active_listing_count":1`)
	})

	t.Run("alur auth", func(t *testing.T) {
		expect(do("POST", "/api/v1/auth/login", `{"email":"admin@masterpro.co.id","password":"salah123"}`, nil, false), 401, "INVALID_CREDENTIALS")
		expect(do("POST", "/api/v1/auth/login", `{"email":"bukan-email"}`, nil, false), 422, `"field":"email"`)

		w := do("POST", "/api/v1/auth/login", `{"email":"ADMIN@masterpro.co.id","password":"Rahasia123"}`, nil, false)
		expect(w, 200, `"role":"admin"`)
		cookies := w.Result().Cookies()
		if len(cookies) != 2 {
			t.Fatalf("harus set 2 cookie, dapat %d", len(cookies))
		}
		for _, c := range cookies {
			if !c.HttpOnly || c.SameSite != http.SameSiteLaxMode {
				t.Fatalf("atribut cookie %s salah", c.Name)
			}
		}

		expect(do("GET", "/api/v1/auth/me", "", nil, false), 401, "UNAUTHENTICATED")
		expect(do("GET", "/api/v1/auth/me", "", cookies, false), 200, `"email":"admin@masterpro.co.id"`)
		// Tombol akun header website (API.md §8.5): identitas ringkas saja, tanpa email.
		if w := do("GET", "/api/v1/auth/session", "", cookies, false); w.Code != 200 ||
			!strings.Contains(w.Body.String(), `"role":"admin"`) || strings.Contains(w.Body.String(), "email") {
			t.Fatalf("session saat login = %d %s", w.Code, w.Body.String())
		}
		expect(do("GET", "/api/v1/auth/session", "", nil, false), 200, `{"user":null,"can_refresh":false}`)
		for _, c := range cookies {
			if c.Name == "mp_refresh" {
				expect(do("GET", "/api/v1/auth/session", "", []*http.Cookie{c}, false), 200, `{"user":null,"can_refresh":true}`)
			}
		}
		expect(do("POST", "/api/v1/auth/login", `{"email":"budi@x.id","password":"Rahasia123"}`, cookies, false), 409, "ALREADY_AUTHENTICATED")
		expect(do("POST", "/api/v1/auth/refresh", "", cookies, false), 403, "CSRF_HEADER_MISSING")

		w = do("POST", "/api/v1/auth/refresh", "", cookies, true)
		expect(w, 200, "access_expires_at")
		fresh := w.Result().Cookies()

		expect(do("POST", "/api/v1/auth/logout", "", fresh, true), 204, "")
		expect(do("GET", "/api/v1/auth/me", "", fresh, false), 401, "UNAUTHENTICATED")
		expect(do("GET", "/api/v1/auth/session", "", fresh, false), 401, "UNAUTHENTICATED")
	})

	t.Run("pendaftaran agen dengan sponsor sampai login", func(t *testing.T) {
		var sponsor models.Agent
		if err := db.Where("agent_code = ?", "AG-9000").Take(&sponsor).Error; err != nil {
			t.Fatal(err)
		}
		adminLogin := do("POST", "/api/v1/auth/login", `{"email":"admin@masterpro.co.id","password":"Rahasia123"}`, nil, false)
		expect(adminLogin, 200, `"role":"admin"`)
		adminCookies := adminLogin.Result().Cookies()
		expect(do("GET", "/api/v1/agents/options", "", adminCookies, false), 200, `"agent_code":"AG-9000"`)

		newAgentJSON := `{"name":"Rina Sari","email":"rina@example.com","password":"TesKhusus42!",` +
			`"whatsapp_number":"6281234567891","join_method":"sponsoring","leader_id":"` + sponsor.ID.String() + `"`
		expect(do("POST", "/api/v1/agents", newAgentJSON+`}`, adminCookies, true), 422, "CONFIRMATION_REQUIRED")
		if err := db.Model(&models.User{}).Where("id = ?", sponsor.UserID).Update("status", models.UserInactive).Error; err != nil {
			t.Fatal(err)
		}
		confirmedJSON := newAgentJSON + `,"confirm":true}`
		expect(do("POST", "/api/v1/agents", confirmedJSON, adminCookies, true), 422, "LEADER_INVALID")
		if err := db.Model(&models.User{}).Where("id = ?", sponsor.UserID).Update("status", models.UserActive).Error; err != nil {
			t.Fatal(err)
		}
		created := do("POST", "/api/v1/agents", confirmedJSON, adminCookies, true)
		expect(created, 201, `"name":"Budi"`)
		var result struct{ Data models.Agent }
		if err := json.Unmarshal(created.Body.Bytes(), &result); err != nil {
			t.Fatal(err)
		}
		var history int64
		if err := db.Table("leader_change_logs").Where(
			"agent_id = ? AND from_leader_id IS NULL AND to_leader_id = ? AND changed_by = ? AND join_method = ?",
			result.Data.ID, sponsor.ID, admin.ID, models.JoinSponsoring,
		).Count(&history).Error; err != nil || history != 1 {
			t.Fatalf("expected one leader assignment with admin actor, count=%d err=%v", history, err)
		}
		expect(do("GET", "/api/v1/agents/"+sponsor.ID.String(), "", adminCookies, false), 200, `"member_count":1`)

		agentLogin := do("POST", "/api/v1/auth/login", `{"email":"rina@example.com","password":"TesKhusus42!"}`, nil, false)
		expect(agentLogin, 200, `"role":"agent"`)
		agentCookies := agentLogin.Result().Cookies()
		expect(do("GET", "/api/v1/auth/me", "", agentCookies, false), 200, `"email":"rina@example.com"`)
		expect(do("GET", "/api/v1/agents/"+sponsor.ID.String(), "", agentCookies, false), 403, `"code":"FORBIDDEN"`)
	})

	t.Run("listing agen lain dan privasi kontak pemilik", func(t *testing.T) {
		var active, draft models.Property
		for code, listing := range map[string]*models.Property{"MP-090001": &active, "MP-090002": &draft} {
			if err := db.Where("code = ?", code).Take(listing).Error; err != nil {
				t.Fatal(err)
			}
		}
		contact := `{"owner_name":"Pemilik Uji","owner_phone":"6287654321098"}`
		if err := db.Model(&active).Updates(map[string]any{
			"owner_name": "Pemilik Uji", "owner_phone": "6287654321098",
		}).Error; err != nil {
			t.Fatal(err)
		}

		viewer := do("POST", "/api/v1/auth/login", `{"email":"rina@example.com","password":"TesKhusus42!"}`, nil, false)
		expect(viewer, 200, `"role":"agent"`)
		viewerCookies := viewer.Result().Cookies()
		owner := do("POST", "/api/v1/auth/login", `{"email":"budi@x.id","password":"Rahasia123"}`, nil, false)
		expect(owner, 200, `"role":"agent"`)
		ownerCookies := owner.Result().Cookies()

		base := "/api/v1/properties"
		activePath := base + "/" + active.ID.String()
		draftPath := base + "/" + draft.ID.String()
		expect(do("GET", base, "", viewerCookies, false), 200, `"total":0`)
		expect(do("GET", base+"?scope=others&city=kota-batam&per_page=1", "", viewerCookies, false), 200, `"code":"MP-090001"`)
		expect(do("GET", base+"?scope=others&status=draft", "", viewerCookies, false), 200, `"total":0`)
		expect(do("GET", base+"?scope=others", "", ownerCookies, false), 200, `"total":0`)
		visible := do("GET", activePath, "", viewerCookies, false)
		expect(visible, 200, `"owner_name":"Pemilik Uji"`)
		expect(visible, 200, `"owner_phone":"6287654321098"`)
		expect(visible, 200, `"agent_code":"AG-9000"`)
		if visible.Header().Get("Cache-Control") != "no-store" {
			t.Fatal("respons kontak pemilik harus no-store")
		}

		expect(do("GET", draftPath, "", viewerCookies, false), 404, "NOT_FOUND")
		expect(do("PATCH", activePath, contact, viewerCookies, true), 404, "NOT_FOUND")
		expect(do("PATCH", activePath+"/availability", `{"availability":"inactive","confirm":true}`, viewerCookies, true), 404, "NOT_FOUND")
		id := uuid.New().String()
		reorder := `{"order":["` + id + `"],"cover_image_id":"` + id + `"}`
		expect(do("PATCH", activePath+"/images", reorder, viewerCookies, true), 404, "NOT_FOUND")
		expect(do("DELETE", activePath+"/images/"+id, "", viewerCookies, true), 404, "NOT_FOUND")
		expect(do("GET", activePath, "", nil, false), 401, "UNAUTHENTICATED")

		expect(do("PATCH", activePath, contact, ownerCookies, true), 200, `"owner_phone":"6287654321098"`)
		expect(do("PATCH", draftPath, contact, ownerCookies, true), 200, `"owner_phone":"6287654321098"`)
		expect(do("PATCH", draftPath, `{"owner_phone":"123"}`, ownerCookies, true), 422, `"field":"owner_phone"`)
		cleared := do("PATCH", draftPath, `{"owner_phone":null}`, ownerCookies, true)
		expect(cleared, 200, `"owner_phone":null`)
		expect(cleared, 200, `"owner_name":"Pemilik Uji"`)

		adminLogin := do("POST", "/api/v1/auth/login", `{"email":"admin@masterpro.co.id","password":"Rahasia123"}`, nil, false)
		expect(adminLogin, 200, `"role":"admin"`)
		adminCookies := adminLogin.Result().Cookies()
		expect(do("PATCH", draftPath, `{"agent_id":null}`, adminCookies, true), 200, `"agent":null`)
		expect(do("PATCH", draftPath, `{"agent_id":"`+active.ListingAgentID.String()+`"}`, adminCookies, true), 200, `"agent_code":"AG-9000"`)
		companyCreate := do("POST", base,
			`{"listing_type":"sale","market_type":"secondary","property_type_id":1,"title":"Listing Perusahaan Uji","price":120000000,"province_id":21,"city_id":2171,"owner_name":"Pemilik Perusahaan Uji","owner_phone":"6281234321987"}`,
			adminCookies, true)
		expect(companyCreate, 201, `"agent":null`)
		var company struct{ Data struct{ ID, Slug string } }
		if err := json.Unmarshal(companyCreate.Body.Bytes(), &company); err != nil {
			t.Fatal(err)
		}
		t.Cleanup(func() {
			if err := db.Model(&models.Property{}).Where("id = ?", company.Data.ID).
				Update("listing_agent_id", active.ListingAgentID).Error; err != nil {
				t.Error(err)
			}
		})
		expect(do("GET", base+"?agent_id=company", "", adminCookies, false), 200, `"total":1`)
		export := do("GET", base+"/export?agent_id=company", "", adminCookies, false)
		if export.Code != http.StatusOK || !strings.HasPrefix(export.Header().Get("Content-Type"), "application/vnd.openxmlformats") {
			t.Fatalf("ekspor listing perusahaan gagal: %d %s", export.Code, export.Header().Get("Content-Type"))
		}
		if err := db.Model(&models.Property{}).Where("id = ?", company.Data.ID).Updates(map[string]any{"published_at": now, "visibility": models.VisibilityPublic}).Error; err != nil {
			t.Fatal(err)
		}
		expect(do("GET", base+"?scope=others", "", viewerCookies, false), 200, `"total":1`)
		expect(do("GET", base+"/"+company.Data.ID, "", viewerCookies, false), 404, "NOT_FOUND")

		for _, path := range []string{
			"/api/v1/public/properties",
			"/api/v1/public/properties/" + active.Slug,
			"/api/v1/public/properties/" + active.Slug + "/similar",
			"/api/v1/public/properties/" + company.Data.Slug,
		} {
			w := do("GET", path, "", nil, false)
			expect(w, 200, `"success":true`)
			for _, private := range []string{"owner_phone", "owner_name", "Pemilik Uji", "6287654321098", "6281234321987"} {
				if strings.Contains(w.Body.String(), private) {
					t.Fatalf("kontak pemilik muncul pada %s", path)
				}
			}
		}
		expect(do("GET", "/api/v1/public/properties/"+company.Data.Slug, "", nil, false), 200, `"name":"MasterPro"`)

		// Direktori agen (PRD WEB-AG-01) dan filter agen katalog (WEB-AG-02).
		dirResp := do("GET", "/api/v1/public/agents", "", nil, false)
		expect(dirResp, 200, `"success":true`)
		for _, private := range []string{"email", "agent_code", "leader", "@"} {
			if strings.Contains(dirResp.Body.String(), private) {
				t.Fatalf("direktori agen publik memuat %q: %s", private, dirResp.Body.String())
			}
		}
		var dir struct {
			Data struct {
				CompanyListingCounts struct{ Total, Sale, Rent int64 } `json:"company_listing_counts"`
				Agents               []struct {
					ID            string                            `json:"id"`
					ListingCounts struct{ Total, Sale, Rent int64 } `json:"listing_counts"`
				} `json:"agents"`
			}
		}
		if err := json.Unmarshal(dirResp.Body.Bytes(), &dir); err != nil {
			t.Fatal(err)
		}
		var activeAgents int64
		if err := db.Table("agents a").Joins("JOIN users u ON u.id = a.user_id").
			Where("a.status = 'active' AND u.status = 'active'").Count(&activeAgents).Error; err != nil {
			t.Fatal(err)
		}
		if int64(len(dir.Data.Agents)) != activeAgents {
			t.Fatalf("direktori berisi %d agen, agen aktif %d", len(dir.Data.Agents), activeAgents)
		}
		catalogTotal := func(agent string) int64 {
			t.Helper()
			w := do("GET", "/api/v1/public/properties?agent="+agent, "", nil, false)
			expect(w, 200, `"success":true`)
			var res struct{ Meta struct{ Total int64 } }
			if err := json.Unmarshal(w.Body.Bytes(), &res); err != nil {
				t.Fatal(err)
			}
			return res.Meta.Total
		}
		if dir.Data.CompanyListingCounts.Total < 1 || catalogTotal("company") != dir.Data.CompanyListingCounts.Total {
			t.Fatalf("jumlah listing perusahaan tidak sama dengan katalog: %d", dir.Data.CompanyListingCounts.Total)
		}
		foundOwner := false
		for i, a := range dir.Data.Agents {
			if i > 0 && a.ListingCounts.Total > dir.Data.Agents[i-1].ListingCounts.Total {
				t.Fatal("direktori harus urut jumlah listing tayang terbanyak")
			}
			for query, want := range map[string]int64{
				a.ID: a.ListingCounts.Total, a.ID + "&listing_type=sale": a.ListingCounts.Sale, a.ID + "&listing_type=rent": a.ListingCounts.Rent,
			} {
				if got := catalogTotal(query); got != want {
					t.Fatalf("agen %s: direktori %d, katalog %d", query, want, got)
				}
			}
			if a.ID == active.ListingAgentID.String() {
				foundOwner = a.ListingCounts.Total >= 1
			}
		}
		if !foundOwner {
			t.Fatal("agen pemilik listing tayang harus muncul dengan jumlah listing ≥ 1")
		}
		expect(do("GET", "/api/v1/public/properties?agent="+uuid.NewString(), "", nil, false), 200, `"total":0`)
		expect(do("GET", "/api/v1/public/properties?agent=AG-9000", "", nil, false), 422, `"field":"agent"`)

		// Profil agen /agen/{slug} (PRD WEB-AG-02, API.md §7.12).
		var ownerSlug string
		if err := db.Table("agents").Where("id = ?", active.ListingAgentID).Pluck("slug", &ownerSlug).Error; err != nil || ownerSlug == "" {
			t.Fatalf("agen harus punya slug dari trigger: %q %v", ownerSlug, err)
		}
		profile := do("GET", "/api/v1/public/agents/"+ownerSlug, "", nil, false)
		expect(profile, 200, `"kind":"agent"`)
		var prof struct {
			Data struct {
				ID            string                            `json:"id"`
				ListingCounts struct{ Total, Sale, Rent int64 } `json:"listing_counts"`
			}
		}
		if err := json.Unmarshal(profile.Body.Bytes(), &prof); err != nil {
			t.Fatal(err)
		}
		c := prof.Data.ListingCounts
		if prof.Data.ID != active.ListingAgentID.String() || c.Total < 1 || c.Total != c.Sale+c.Rent || c.Total != catalogTotal(prof.Data.ID) {
			t.Fatalf("profil agen tidak konsisten dengan katalog: %+v", prof.Data)
		}
		for _, private := range []string{"email", "agent_code", "@"} {
			if strings.Contains(profile.Body.String(), private) {
				t.Fatalf("profil agen publik memuat %q", private)
			}
		}
		companyProfile := do("GET", "/api/v1/public/agents/masterpro", "", nil, false)
		expect(companyProfile, 200, `"kind":"company"`)
		expect(companyProfile, 200, `"total":`+strconv.FormatInt(dir.Data.CompanyListingCounts.Total, 10))
		expect(do("GET", "/api/v1/public/agents/tidak-ada-agen", "", nil, false), 404, "NOT_FOUND")

		// Aturan slug (migrasi 000008): normalisasi nama, slug cadangan, dan nama kembar.
		var slugBase, reserved, duplicate string
		if err := db.Raw("SELECT agent_slug_base('  Siti  Rahma!! '), agent_unique_slug('masterpro', gen_random_uuid()), agent_unique_slug(?, gen_random_uuid())", ownerSlug).
			Row().Scan(&slugBase, &reserved, &duplicate); err != nil {
			t.Fatal(err)
		}
		if slugBase != "siti-rahma" || reserved != "masterpro-2" || duplicate != ownerSlug+"-2" {
			t.Fatalf("aturan slug salah: %q %q %q", slugBase, reserved, duplicate)
		}
	})

	t.Run("koreksi leader dan penguncian setelah penjualan", func(t *testing.T) {
		var budi, rina models.Agent
		if err := db.Where("agent_code = ?", "AG-9000").Take(&budi).Error; err != nil {
			t.Fatal(err)
		}
		if err := db.Select("agents.*").Joins("JOIN users ON users.id = agents.user_id").Where("users.email = ?", "rina@example.com").Take(&rina).Error; err != nil {
			t.Fatal(err)
		}
		adminLogin := do("POST", "/api/v1/auth/login", `{"email":"admin@masterpro.co.id","password":"Rahasia123"}`, nil, false)
		expect(adminLogin, 200, `"role":"admin"`)
		adminCookies := adminLogin.Result().Cookies()
		budiPath := "/api/v1/agents/" + budi.ID.String()
		rinaPath := "/api/v1/agents/" + rina.ID.String()
		company := `{"join_method":"generasi_pertama","leader_id":null,"reason":"Koreksi penempatan ke perusahaan","confirm":true}`
		toRina := `{"join_method":"sponsoring","leader_id":"` + rina.ID.String() + `","reason":"Sponsor sudah diverifikasi","confirm":true}`
		toBudi := `{"join_method":"distribusi","leader_id":"` + budi.ID.String() + `","reason":"Penempatan admin","confirm":true}`

		expect(do("PATCH", rinaPath+"/leader", `{"join_method":"generasi_pertama","reason":"Koreksi"}`, adminCookies, true), 422, "CONFIRMATION_REQUIRED")
		expect(do("PATCH", budiPath+"/leader", toRina, adminCookies, true), 422, "LEADER_INVALID")
		expect(do("PATCH", rinaPath+"/leader", company, adminCookies, true), 200, `"leader":null`)
		expect(do("PATCH", rinaPath+"/leader", company, adminCookies, true), 200, `"leader":null`)

		response := do("GET", rinaPath+"/leader-logs", "", adminCookies, false)
		expect(response, 200, `"reason":"Koreksi penempatan ke perusahaan"`)
		var history struct{ Data []leader.HistoryEntry }
		if err := json.Unmarshal(response.Body.Bytes(), &history); err != nil {
			t.Fatal(err)
		}
		if len(history.Data) != 2 || history.Data[0].FromLeader == nil || history.Data[0].FromLeader.ID != budi.ID ||
			history.Data[0].ToLeader != nil || history.Data[0].ChangedBy == nil || history.Data[0].ChangedBy.ID != admin.ID {
			t.Fatalf("diharapkan satu riwayat koreksi terbaru dengan leader lama dan admin: %+v", history.Data)
		}
		var auditCount int64
		if err := db.Model(&models.AuditLog{}).Where("entity_id = ? AND action = ?", rina.ID, "leader.corrected").Count(&auditCount).Error; err != nil || auditCount != 1 {
			t.Fatalf("diharapkan satu audit koreksi, count=%d err=%v", auditCount, err)
		}

		if err := db.Model(&models.Property{}).Where("code = ?", "MP-090001").Updates(map[string]any{"availability": models.AvailabilitySold, "visibility": models.VisibilityHidden}).Error; err != nil {
			t.Fatal(err)
		}
		expect(do("PATCH", budiPath+"/leader", toRina, adminCookies, true), 200, `"name":"Rina Sari"`)

		agentLogin := do("POST", "/api/v1/auth/login", `{"email":"rina@example.com","password":"TesKhusus42!"}`, nil, false)
		expect(agentLogin, 200, `"role":"agent"`)
		agentCookies := agentLogin.Result().Cookies()
		expect(do("PATCH", rinaPath+"/leader", toBudi, agentCookies, true), 403, "FORBIDDEN")
		expect(do("GET", rinaPath+"/leader-logs", "", agentCookies, false), 403, "FORBIDDEN")

	})
	t.Run("penjualan, snapshot komisi, dan kunci status", func(t *testing.T) {
		// Skenario ini memakai jendela limiter login yang terpisah dari tes autentikasi.
		router, err := NewRouter(Deps{Config: cfg, DB: db, Storage: store, Tokens: tokens, Version: "test"})
		if err != nil {
			t.Fatal(err)
		}
		r = router
		var listingAgent, closingAgent models.Agent
		if err := db.Where("agent_code = ?", "AG-9000").Take(&listingAgent).Error; err != nil {
			t.Fatal(err)
		}
		if listingAgent.LeaderID == nil {
			t.Fatal("fixture B1 memerlukan leader listing dari tes koreksi")
		}
		if err := db.Where("id = ?", listingAgent.LeaderID).Take(&closingAgent).Error; err != nil {
			t.Fatal(err)
		}
		adminCookies := do("POST", "/api/v1/auth/login", `{"email":"admin@masterpro.co.id","password":"Rahasia123"}`, nil, false).Result().Cookies()
		viewerCookies := do("POST", "/api/v1/auth/login", `{"email":"rina@example.com","password":"TesKhusus42!"}`, nil, false).Result().Cookies()
		input := `{"agent_id":"` + listingAgent.ID.String() + `","listing_type":"sale","market_type":"secondary","property_type_id":1,"title":"Rumah Penjualan Uji","price":100000000,"province_id":21,"city_id":2171}`
		created := do("POST", "/api/v1/properties", input, adminCookies, true)
		expect(created, 201, `"status":"draft"`)
		var listing struct{ Data struct{ ID, Slug string } }
		if err := json.Unmarshal(created.Body.Bytes(), &listing); err != nil {
			t.Fatal(err)
		}
		id := listing.Data.ID
		path := "/api/v1/properties/" + id
		salePath := path + "/sale"
		previewBody := `{"closing_agent_id":"` + closingAgent.ID.String() + `","sold_at":"2026-01-02"}`
		expect(do("POST", salePath+"/preview", previewBody, adminCookies, true), 409, "INVALID_STATUS_TRANSITION")
		expect(do("POST", salePath+"/preview", previewBody, viewerCookies, true), 403, "FORBIDDEN")
		expect(do("GET", salePath, "", viewerCookies, false), 403, "FORBIDDEN")
		expect(do("POST", salePath+"/preview", `{"closing_agent_id":null,"sold_at":"9999-01-01"}`, adminCookies, true), 422, "VALIDATION_ERROR")

		if err := db.Model(&models.Property{}).Where("id = ?", id).Updates(map[string]any{"published_at": now, "visibility": models.VisibilityPublic}).Error; err != nil {
			t.Fatal(err)
		}
		// Listing uji baru dibuat hari ini, jadi penjualan 2 Jan 2026 jatuh sebelum listing ada.
		expect(do("POST", salePath+"/preview", `{"closing_agent_id":null,"sold_at":"2026-01-02"}`, adminCookies, true), 422, `"code":"before_listing"`)
		if err := db.Model(&models.Property{}).Where("id = ?", id).Update("created_at", time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)).Error; err != nil {
			t.Fatal(err)
		}
		expect(do("GET", "/api/v1/public/properties/"+listing.Data.Slug, "", nil, false), 200, `"success":true`)
		expect(do("PATCH", path+"/availability", `{"availability":"sold","confirm":true}`, adminCookies, true), 422, "SALE_STATUS_NOT_ALLOWED")
		expect(do("GET", salePath, "", adminCookies, false), 404, "NOT_FOUND")

		if err := db.Model(&models.User{}).Where("id = ?", closingAgent.UserID).Update("status", models.UserInactive).Error; err != nil {
			t.Fatal(err)
		}
		expect(do("POST", salePath+"/preview", previewBody, adminCookies, true), 422, "CLOSING_AGENT_NOT_ACTIVE")
		companyPreview := do("POST", salePath+"/preview", `{"closing_agent_id":null,"sold_at":"2026-01-02"}`, adminCookies, true)
		expect(companyPreview, 200, `"kind":"referral","beneficiary":{"type":"agent","agent_id":"`+closingAgent.ID.String()+`"}`)
		expect(companyPreview, 200, `"kind":"sharing","beneficiary":{"type":"agent","agent_id":"`+closingAgent.ID.String()+`"}`)
		if err := db.Model(&models.User{}).Where("id = ?", closingAgent.UserID).Update("status", models.UserActive).Error; err != nil {
			t.Fatal(err)
		}

		preview := do("POST", salePath+"/preview", previewBody, adminCookies, true)
		expect(preview, 200, `"gross_commission":3000000`)
		expect(preview, 200, `"kind":"sharing"`)
		var review struct {
			Data struct {
				PreviewKey string `json:"preview_key"`
			}
		}
		if err := json.Unmarshal(preview.Body.Bytes(), &review); err != nil || len(review.Data.PreviewKey) != 64 {
			t.Fatalf("pratinjau tidak berisi kunci: %v", err)
		}
		expect(do("GET", salePath, "", adminCookies, false), 404, "NOT_FOUND")

		body := func(price int64, key string, confirm bool) string {
			value, err := json.Marshal(map[string]any{
				"closing_agent_id": closingAgent.ID, "sold_at": "2026-01-02", "expected_price": price,
				"preview_key": key, "confirm": confirm,
			})
			if err != nil {
				t.Fatal(err)
			}
			return string(value)
		}
		expect(do("POST", salePath, body(100_000_000, review.Data.PreviewKey, false), adminCookies, true), 422, "CONFIRMATION_REQUIRED")
		expect(do("POST", salePath, body(200_000_000, review.Data.PreviewKey, true), adminCookies, true), 409, "PRICE_CHANGED")
		expect(do("POST", salePath, body(100_000_000, strings.Repeat("f", 64), true), adminCookies, true), 409, "SALE_PREVIEW_CHANGED")

		confirm := body(100_000_000, review.Data.PreviewKey, true)
		results := make(chan *httptest.ResponseRecorder, 2)
		for range 2 {
			go func() { results <- do("POST", salePath, confirm, adminCookies, true) }()
		}
		confirmed, duplicate := <-results, <-results
		if confirmed.Code != 201 {
			confirmed, duplicate = duplicate, confirmed
		}
		expect(confirmed, 201, `"sold_at":"2026-01-02"`)
		expect(confirmed, 201, `"gross_commission":3000000`)
		expect(duplicate, 409, "PROPERTY_ALREADY_SOLD")

		var persisted models.Sale
		if err := db.Where("property_id = ?", id).Take(&persisted).Error; err != nil {
			t.Fatal(err)
		}
		var amounts struct{ Entries, Omset, Audit int64 }
		if err := db.Raw(`SELECT
			(SELECT coalesce(sum(amount),0) FROM commission_entries WHERE sale_id = ?) AS entries,
			(SELECT coalesce(sum(omset_delta),0) FROM sharing_profit_ledger WHERE sale_id = ?) AS omset,
			(SELECT count(*) FROM audit_logs WHERE action = 'sale.confirmed' AND entity_id = ?) AS audit`,
			persisted.ID, persisted.ID, persisted.ID).Scan(&amounts).Error; err != nil {
			t.Fatal(err)
		}
		if amounts.Entries != 3_000_000 || amounts.Omset != 600_000 || amounts.Audit != 1 {
			t.Fatalf("ledger atau audit tidak sesuai: %+v", amounts)
		}
		var closed models.Property
		if err := db.Select("closed_at").Where("id = ?", id).Take(&closed).Error; err != nil {
			t.Fatal(err)
		}
		if want := time.Date(2026, 1, 2, 0, 0, 0, 0, time.UTC); closed.ClosedAt == nil || !closed.ClosedAt.Equal(want) {
			t.Fatalf("closed_at = %v, ingin %s (sama dengan sold_at)", closed.ClosedAt, want)
		}

		expect(do("GET", salePath, "", adminCookies, false), 200, `"price_snapshot":100000000`)
		expect(do("GET", path, "", adminCookies, false), 200, `"status":"sold"`)
		expect(do("GET", "/api/v1/properties?status=sold&q=Rumah+Penjualan+Uji", "", adminCookies, false), 200, `"sale":{"id":"`+persisted.ID.String()+`"`)
		expect(do("GET", "/api/v1/public/properties/"+listing.Data.Slug, "", nil, false), 404, "NOT_FOUND")
		expect(do("PATCH", path+"/availability", `{"availability":"open","confirm":true}`, adminCookies, true), 409, "PROPERTY_HAS_SALE")
		expect(do("PATCH", path+"/availability", `{"availability":"inactive","confirm":true}`, adminCookies, true), 409, "PROPERTY_HAS_SALE")
		expect(do("DELETE", path, "", adminCookies, true), 409, "PROPERTY_HAS_SALE")
		expect(do("GET", path, "", adminCookies, false), 200, `"status":"sold"`)

		t.Run("A8 filter leader, jumlah member, dan hak admin", func(t *testing.T) {
			base := "/api/v1/agents"
			rinaID := closingAgent.ID.String()
			budiID := listingAgent.ID.String()
			members := do("GET", base+"?leader_id="+rinaID+"&q=AG-9000", "", adminCookies, false)
			expect(members, 200, `"total":1`)
			expect(members, 200, `"id":"`+budiID+`"`)
			expect(members, 200, `"leader":{"id":"`+rinaID+`"`)
			company := do("GET", base+"?leader_id=company&sort=members&per_page=1", "", adminCookies, false)
			expect(company, 200, `"id":"`+rinaID+`"`)
			if strings.Contains(company.Body.String(), `"member_count":0`) {
				t.Fatalf("jumlah member leader kosong: %s", company.Body.String())
			}
			expect(do("GET", base+"?sort=listings&per_page=1", "", adminCookies, false), 200, `"id":"`+budiID+`"`)
			expect(do("GET", base+"?leader_id=none", "", adminCookies, false), 422, `"field":"leader_id"`)
			expect(do("GET", base, "", viewerCookies, false), 403, "FORBIDDEN")
			expect(do("GET", "/api/v1/properties/export", "", viewerCookies, false), 403, "FORBIDDEN")
		})

		t.Run("B3 saldo dan log komisi sesuai agen", func(t *testing.T) {
			base := "/api/v1/commissions"
			budiID := listingAgent.ID.String()
			rinaID := closingAgent.ID.String()
			expect(do("GET", base+"/summary", "", nil, false), 401, "UNAUTHENTICATED")
			expect(do("GET", base+"/summary", "", adminCookies, false), 422, `"field":"agent_id"`)
			expect(do("GET", base+"/summary?agent_id="+budiID, "", viewerCookies, false), 403, "FORBIDDEN")
			expect(do("GET", base+"/entries?agent_id="+budiID, "", viewerCookies, false), 403, "FORBIDDEN")
			expect(do("GET", base+"/summary?agent_id="+budiID, "", adminCookies, false), 200, `"listing":{"unpaid":600000,"paid":0}`)
			own := do("GET", base+"/summary", "", viewerCookies, false)
			expect(own, 200, `"closing":{"unpaid":1800000,"paid":0}`)
			expect(own, 200, `"referral":{"unpaid":37500,"paid":0}`)
			expect(own, 200, `"sharing":{"unpaid":6000,"paid":0}`)
			expect(own, 200, `"totals":{"unpaid":1843500,"paid":0}`)
			if own.Header().Get("Cache-Control") != "no-store" {
				t.Fatal("saldo komisi harus menggunakan no-store")
			}

			filter := "?kind=referral,sharing&status=unpaid&from=2026-01-02&to=2026-01-02&per_page=1&page=2"
			log := do("GET", base+"/entries"+filter, "", viewerCookies, false)
			expect(log, 200, `"total":2,"total_pages":2`)
			expect(log, 200, `"title":"Rumah Penjualan Uji"`)
			expect(log, 200, `"sold_at":"2026-01-02"`)
			expect(do("GET", base+"/entries?to=2026-01-01", "", viewerCookies, false), 200, `"data":[]`)
			expect(do("GET", base+"/entries?kind=company_net", "", viewerCookies, false), 422, `"field":"kind"`)
			expect(do("GET", base+"/entries?from=2026-01-03&to=2026-01-02", "", viewerCookies, false), 422, `"field":"to"`)
			expect(do("GET", base+"/entries", "", adminCookies, false), 200, `"total":4`)

			// Simulasi pencatatan pembayaran dan koreksi pada database tes.
			payoutID := uuid.New()
			if err := db.Create(&models.Payout{
				ID: payoutID, AgentID: closingAgent.ID, Kind: "sharing", Amount: 1_000,
				PaidAt: now, Method: "transfer", InvoiceNo: "FIXTURE/B3", CreatedBy: admin.ID,
			}).Error; err != nil {
				t.Fatal(err)
			}
			if err := db.Create(&models.SharingProfitEntry{
				ID: uuid.New(), LeaderID: closingAgent.ID, PayoutID: &payoutID, OmsetDelta: -100_000,
			}).Error; err != nil {
				t.Fatal(err)
			}
			if err := db.Model(&models.CommissionEntry{}).Where("sale_id = ? AND side = 'closing' AND kind = 'agent'", persisted.ID).
				Update("status", "paid").Error; err != nil {
				t.Fatal(err)
			}
			if err := db.Model(&models.CommissionEntry{}).Where("sale_id = ? AND kind = 'referral'", persisted.ID).
				Update("status", "forfeited").Error; err != nil {
				t.Fatal(err)
			}
			updated := do("GET", base+"/summary?agent_id="+rinaID, "", adminCookies, false)
			expect(updated, 200, `"closing":{"unpaid":0,"paid":1800000}`)
			expect(updated, 200, `"sharing":{"unpaid":5000,"paid":1000}`)
			expect(updated, 200, `"totals":{"unpaid":5000,"paid":1801000}`)
			expect(do("GET", base+"/entries?kind=sharing&status=unpaid", "", viewerCookies, false), 200, `"amount":6000,"status":"unpaid"`)
			expect(do("GET", base+"/entries?status=forfeited", "", viewerCookies, false), 200, `"kind":"referral"`)
		})

		t.Run("B4 member langsung, omset, dan ambang penarikan", func(t *testing.T) {
			self := "/api/v1/network/me"
			leaderPath := "/api/v1/agents/" + closingAgent.ID.String() + "/network"
			memberPath := "/api/v1/agents/" + listingAgent.ID.String() + "/network"
			expect(do("GET", self, "", nil, false), 401, "UNAUTHENTICATED")
			expect(do("GET", self, "", adminCookies, false), 403, "FORBIDDEN")
			expect(do("GET", memberPath, "", viewerCookies, false), 403, "FORBIDDEN")
			expect(do("GET", "/api/v1/agents/"+uuid.NewString()+"/network", "", adminCookies, false), 404, "NOT_FOUND")
			empty := do("GET", memberPath, "", adminCookies, false)
			expect(empty, 200, `"member_count":0`)
			expect(empty, 200, `"members":[]`)

			// Satu member tingkat kedua tetap hanya muncul di jaringan Budi.
			nextUser := models.User{
				ID: uuid.New(), Name: "Member Tingkat Dua", Email: "tingkat-dua@example.test",
				PasswordHash: hash, Role: models.RoleAgent, Status: models.UserActive, PasswordChangedAt: now,
			}
			if err := db.Create(&nextUser).Error; err != nil {
				t.Fatal(err)
			}
			nextMember := models.Agent{
				ID: uuid.New(), UserID: nextUser.ID, AgentCode: "AG-9900", WhatsappNumber: "6281234445555",
				LeaderID: &listingAgent.ID, JoinMethod: models.JoinSponsoring, Status: models.AgentActive,
			}
			if err := db.Create(&nextMember).Error; err != nil {
				t.Fatal(err)
			}
			expect(do("GET", memberPath, "", adminCookies, false), 200, `"name":"Member Tingkat Dua"`)
			own := do("GET", self+"?agent_id="+listingAgent.ID.String(), "", viewerCookies, false)
			expect(own, 200, `"accumulated_omset":500000,"sharing_balance":5000`)
			expect(own, 200, `"withdrawable":false,"remaining_to_threshold":99500000`)
			expect(own, 200, `"omset":600000`)
			if strings.Contains(own.Body.String(), nextMember.ID.String()) || own.Header().Get("Cache-Control") != "no-store" {
				t.Fatal("jaringan sendiri hanya berisi member langsung dan harus no-store")
			}
			asAdmin := do("GET", leaderPath, "", adminCookies, false)
			if asAdmin.Code != 200 || asAdmin.Body.String() != own.Body.String() {
				t.Fatalf("admin dan leader harus melihat ringkasan yang sama: %s", asAdmin.Body.String())
			}

			// Kedua sisi dari satu member masuk omset leader dan melampaui ambang.
			second := do("POST", "/api/v1/properties", `{"agent_id":"`+listingAgent.ID.String()+
				`","listing_type":"sale","market_type":"secondary","property_type_id":1,"title":"Rumah Ambang Sharing","price":4150000000,"province_id":21,"city_id":2171}`, adminCookies, true)
			expect(second, 201, `"status":"draft"`)
			var secondListing struct{ Data struct{ ID string } }
			if err := json.Unmarshal(second.Body.Bytes(), &secondListing); err != nil {
				t.Fatal(err)
			}
			secondID := secondListing.Data.ID
			if err := db.Model(&models.Property{}).Where("id = ?", secondID).Updates(map[string]any{
				"published_at": now, "visibility": models.VisibilityPublic, "created_at": time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC),
			}).Error; err != nil {
				t.Fatal(err)
			}
			secondSale := "/api/v1/properties/" + secondID + "/sale"
			input := `"closing_agent_id":"` + listingAgent.ID.String() + `","sold_at":"2026-01-02"`
			preview := do("POST", secondSale+"/preview", "{"+input+"}", adminCookies, true)
			expect(preview, 200, `"preview_key"`)
			var review struct {
				Data struct {
					Key string `json:"preview_key"`
				}
			}
			if err := json.Unmarshal(preview.Body.Bytes(), &review); err != nil {
				t.Fatal(err)
			}
			expect(do("POST", secondSale, "{"+input+`,"expected_price":4150000000,"confirm":true,"preview_key":"`+review.Data.Key+`"}`, adminCookies, true), 201, `"gross_commission":124500000`)
			eligible := do("GET", self, "", viewerCookies, false)
			expect(eligible, 200, `"accumulated_omset":100100000,"sharing_balance":1001000`)
			expect(eligible, 200, `"withdrawable":true,"remaining_to_threshold":0`)
			expect(eligible, 200, `"omset":100200000`)
		})

		t.Run("B5 pembayaran atomik, nomor bukti, dan pembatasan akses", func(t *testing.T) {
			base := "/api/v1/payouts"
			budiID, rinaID := listingAgent.ID.String(), closingAgent.ID.String()
			invoiceDate := time.Now().UTC().Add(7 * time.Hour).Format("20060102")
			checkPDF := func(result *httptest.ResponseRecorder, filename string) {
				t.Helper()
				if result.Code != http.StatusOK ||
					result.Header().Get("Content-Type") != "application/pdf" ||
					result.Header().Get("Cache-Control") != "no-store" ||
					!strings.HasPrefix(result.Body.String(), "%PDF-") {
					t.Fatalf("invalid invoice response: status %d, headers %v", result.Code, result.Header())
				}
				disposition, params, err := mime.ParseMediaType(result.Header().Get("Content-Disposition"))
				if err != nil || disposition != "attachment" || params["filename"] != filename {
					t.Fatalf("invalid invoice attachment: %q, %v", result.Header().Get("Content-Disposition"), err)
				}
			}
			var listingEntry models.CommissionEntry
			if err := db.Where("sale_id = ? AND side = 'listing' AND kind = 'agent'", persisted.ID).Take(&listingEntry).Error; err != nil {
				t.Fatal(err)
			}
			fields := `,"paid_at":"2026-01-02","method":"transfer","note":"tes"}`
			listing := `{"agent_id":"` + budiID + `","kind":"listing","entry_ids":["` + listingEntry.ID.String() + `"]` + fields
			expect(do("POST", base, listing, viewerCookies, true), 403, "FORBIDDEN")
			expect(do("POST", base, listing, adminCookies, false), 403, "CSRF_HEADER_MISSING")
			expect(do("POST", base, strings.Replace(listing, budiID, rinaID, 1), adminCookies, true), 409, "ENTRY_NOT_PAYABLE")
			expect(do("POST", base, strings.Replace(listing, `"kind":"listing"`, `"kind":"closing"`, 1), adminCookies, true), 409, "ENTRY_NOT_PAYABLE")

			key := uuid.NewString()
			headers := http.Header{"Idempotency-Key": []string{key}}
			posted := do("POST", base, listing, adminCookies, true, headers)
			expect(posted, 201, `"amount":600000`)
			expect(posted, 201, `"agent_code":"AG-9000"`)
			expect(posted, 201, `"paid_at":"2026-01-02"`)
			expect(posted, 201, time.Now().UTC().Add(7*time.Hour).Format("20060102")+"/001/0001/LISTING/MASTERPRO")
			expect(do("POST", base, listing, adminCookies, true, headers), 201, `"id":"`+key+`"`)
			expect(do("POST", base, strings.Replace(listing, `"note":"tes"`, `"note":"berbeda"`, 1), adminCookies, true, headers), 409, "IDEMPOTENCY_KEY_REUSED")
			expect(do("POST", base, listing, adminCookies, true), 409, "ENTRY_NOT_PAYABLE")
			expect(do("GET", base+"/"+key, "", viewerCookies, false), 404, "NOT_FOUND")
			expect(do("GET", base+"/"+key, "", adminCookies, false), 200, `"title":"Rumah Penjualan Uji"`)
			invoicePath := base + "/" + key + "/invoice.pdf"
			expect(do("GET", invoicePath, "", nil, false), 401, "UNAUTHENTICATED")
			expect(do("GET", invoicePath, "", viewerCookies, false), 404, "NOT_FOUND")
			expect(do("GET", base+"/invalid/invoice.pdf", "", adminCookies, false), 404, "NOT_FOUND")
			checkPDF(do("GET", invoicePath, "", adminCookies, false), invoiceDate+"-001-0001-LISTING-MASTERPRO.pdf")
			expect(do("GET", "/api/v1/commissions/summary?agent_id="+budiID, "", adminCookies, false), 200, `"listing":{"unpaid":24900000,"paid":600000}`)

			sharing := func(agentID string, amount string) string {
				return `{"agent_id":"` + agentID + `","kind":"sharing","amount":` + amount + fields
			}
			expect(do("POST", base, sharing(budiID, "1"), adminCookies, true), 422, "SHARING_THRESHOLD_NOT_MET")
			expect(do("POST", base, sharing(rinaID, "1001001"), adminCookies, true), 422, "PAYOUT_EXCEEDS_BALANCE")
			shareKey := uuid.NewString()
			shareHeaders := http.Header{"Idempotency-Key": []string{shareKey}}
			sharingResponses := make(chan *httptest.ResponseRecorder, 2)
			for range 2 {
				go func() {
					sharingResponses <- do("POST", base, sharing(rinaID, "100000"), adminCookies, true, shareHeaders)
				}()
			}
			for range 2 {
				expect(<-sharingResponses, 201, `"id":"`+shareKey+`"`)
			}
			record := do("GET", base+"/"+shareKey, "", viewerCookies, false)
			expect(record, 200, "0002/SHARING/MASTERPRO")
			expect(record, 200, `"items":[],"omset_reduction":10000000`)
			checkPDF(do("GET", base+"/"+shareKey+"/invoice.pdf", "", viewerCookies, false), invoiceDate+"-002-0002-SHARING-MASTERPRO.pdf")
			expect(do("GET", base+"?kind=sharing&from=2026-01-02&to=2026-01-02", "", viewerCookies, false), 200, `"total":1`)
			expect(do("GET", base+"?agent_id="+budiID, "", viewerCookies, false), 403, "FORBIDDEN")
			expect(do("GET", "/api/v1/network/me", "", viewerCookies, false), 200, `"accumulated_omset":90100000,"sharing_balance":901000`)
			expect(do("POST", base, sharing(rinaID, "1"), adminCookies, true), 422, "SHARING_THRESHOLD_NOT_MET")
		})

		placement := `{"join_method":"generasi_pertama","leader_id":null,"reason":"Koreksi penempatan ke perusahaan","confirm":true}`
		expect(do("PATCH", "/api/v1/agents/"+listingAgent.ID.String()+"/leader", placement, adminCookies, true), 409, "LEADER_CHANGE_NOT_ALLOWED")
		toListing := `{"join_method":"sponsoring","leader_id":"` + listingAgent.ID.String() + `","reason":"Koreksi sponsor agen","confirm":true}`
		expect(do("PATCH", "/api/v1/agents/"+closingAgent.ID.String()+"/leader", toListing, adminCookies, true), 409, "LEADER_CHANGE_NOT_ALLOWED")

		t.Run("B7 pratinjau agen keluar tanpa perubahan data", func(t *testing.T) {
			base := "/api/v1/agents/" + closingAgent.ID.String()
			path := base + "/exit/preview"
			expect(do("POST", path, `{}`, viewerCookies, true), 403, "FORBIDDEN")
			expect(do("POST", path, `{}`, adminCookies, false), 403, "CSRF_HEADER_MISSING")
			expect(do("POST", path, `{"exited_at":"2999-05-01"}`, adminCookies, true), 422, `"field":"exited_at"`)
			expect(do("POST", "/api/v1/agents/"+uuid.NewString()+"/exit/preview", `{}`, adminCookies, true), 404, "NOT_FOUND")

			beforeAgent := do("GET", base, "", adminCookies, false)
			beforeNetwork := do("GET", base+"/network", "", adminCookies, false)
			expect(do("POST", path, `{"exited_at":"2026-01-02"}`, adminCookies, true), 409, "EXIT_DATE_CONFLICT")
			preview := do("POST", path, `{"exited_at":"2026-01-03"}`, adminCookies, true)
			expect(preview, 200, `"exited_at":"2026-01-03"`)
			expect(preview, 200, `"forfeited":{"referral_unpaid":6225000,"sharing_balance":901000,"total":7126000}`)
			expect(preview, 200, `"member_count":1,"members":[{"agent_id":"`+listingAgent.ID.String()+`"`)
			expect(preview, 200, `"listings_taken_over":`)
			for _, record := range []struct {
				endpoint string
				before   *httptest.ResponseRecorder
			}{{base, beforeAgent}, {base + "/network", beforeNetwork}} {
				after := do("GET", record.endpoint, "", adminCookies, false)
				if after.Code != 200 || after.Body.String() != record.before.Body.String() {
					t.Fatalf("pratinjau mengubah respons %s: %s", record.endpoint, after.Body.String())
				}
			}
		})

		t.Run("B7 keluar permanen, cabut sesi, dan alihkan aset", func(t *testing.T) {
			base := "/api/v1/agents/" + closingAgent.ID.String()
			agentID := closingAgent.ID.String()
			userPath := "/api/v1/users/" + closingAgent.UserID.String()
			payoutPath := "/api/v1/payouts"
			expect(do("GET", "/api/v1/auth/me", "", viewerCookies, false), 200, `"role":"agent"`)

			readKey := func(result *httptest.ResponseRecorder) string {
				t.Helper()
				var payload struct {
					Data struct {
						Key string `json:"preview_key"`
					}
				}
				if err := json.Unmarshal(result.Body.Bytes(), &payload); err != nil || payload.Data.Key == "" {
					t.Fatalf("preview key missing: %v, %s", err, result.Body.String())
				}
				return payload.Data.Key
			}
			const date = "2026-01-03"
			previewBody := `{"exited_at":"` + date + `"}`
			initial := do("POST", base+"/exit/preview", previewBody, adminCookies, true)
			expect(initial, 200, `"preview_key":`)
			oldKey := readKey(initial)
			confirmed := func(key string) string {
				return `{"exited_at":"` + date + `","reason":"Kontrak berakhir","confirm":true,"preview_key":"` + key + `"}`
			}

			createListing := func(title string) (string, string) {
				t.Helper()
				created := do("POST", "/api/v1/properties", `{"agent_id":"`+agentID+
					`","listing_type":"sale","market_type":"secondary","property_type_id":1,"title":"`+title+
					`","price":200000000,"province_id":21,"city_id":2171}`, adminCookies, true)
				expect(created, 201, `"title":"`+title+`"`)
				var record struct{ Data struct{ ID, Slug string } }
				if err := json.Unmarshal(created.Body.Bytes(), &record); err != nil {
					t.Fatal(err)
				}
				if err := db.Model(&models.Property{}).Where("id = ?", record.Data.ID).Updates(map[string]any{
					"visibility": models.VisibilityPublic, "created_at": time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC),
					"published_at": now,
				}).Error; err != nil {
					t.Fatal(err)
				}
				return record.Data.ID, record.Data.Slug
			}
			activeID, activeSlug := createListing("Listing Uji Diambil Alih")
			soldID, _ := createListing("Listing Terjual Sebelum Keluar")
			saleBase := "/api/v1/properties/" + soldID + "/sale"
			const sold = `"closing_agent_id":null,"sold_at":"2026-01-02"`
			salePreview := do("POST", saleBase+"/preview", "{"+sold+"}", adminCookies, true)
			expect(salePreview, 200, `"preview_key":`)
			expect(do("POST", saleBase, "{"+sold+`,"expected_price":200000000,"confirm":true,"preview_key":"`+
				readKey(salePreview)+`"}`, adminCookies, true), 201, `"gross_commission":6000000`)

			expect(do("POST", base+"/exit", confirmed(oldKey), adminCookies, true), 409, "EXIT_PREVIEW_CHANGED")
			expect(do("POST", base+"/exit", previewBody, adminCookies, true), 422, "CONFIRMATION_REQUIRED")
			expect(do("POST", base+"/exit", confirmed(oldKey), viewerCookies, true), 403, "FORBIDDEN")
			preview := do("POST", base+"/exit/preview", previewBody, adminCookies, true)
			expect(preview, 200, `"listings_taken_over":2`)
			body := confirmed(readKey(preview))
			expect(do("POST", base+"/exit", strings.Replace(body, "Kontrak berakhir", " ", 1), adminCookies, true), 422, `"field":"reason"`)
			exits := make(chan *httptest.ResponseRecorder, 2)
			for range 2 {
				go func() { exits <- do("POST", base+"/exit", body, adminCookies, true) }()
			}
			exited, duplicate := <-exits, <-exits
			if exited.Code != http.StatusOK {
				exited, duplicate = duplicate, exited
			}
			expect(exited, 200, `"status":"exited"`)
			expect(exited, 200, `"status":"inactive"`)
			expect(exited, 200, `"exited_at":"2026-01-02T17:00:00Z"`)
			expect(duplicate, 409, "AGENT_EXITED")
			expect(do("PATCH", userPath+"/status", `{"status":"active"}`, adminCookies, true), 409, "AGENT_EXITED")
			expect(do("PATCH", base, `{"status":"active"}`, adminCookies, true), 409, "AGENT_EXITED")
			expect(do("GET", "/api/v1/auth/me", "", viewerCookies, false), 401, "UNAUTHENTICATED")
			expect(do("POST", "/api/v1/auth/refresh", "", viewerCookies, true), 401, "REFRESH_INVALID")
			expect(do("POST", "/api/v1/auth/login", `{"email":"rina@example.com","password":"TesKhusus42!"}`, nil, false), 403, "ACCOUNT_INACTIVE")
			var activeSessions int64
			if err := db.Model(&models.RefreshToken{}).Where("user_id = ? AND revoked_at IS NULL", closingAgent.UserID).
				Count(&activeSessions).Error; err != nil || activeSessions != 0 {
				t.Fatalf("expected all sessions revoked: %d, %v", activeSessions, err)
			}

			memberPath := "/api/v1/agents/" + listingAgent.ID.String()
			expect(do("GET", memberPath, "", adminCookies, false), 200, `"join_method":"generasi_pertama","leader":null`)
			expect(do("GET", memberPath+"/leader-logs", "", adminCookies, false), 200, `"reason":"Leader keluar"`)
			summary := do("GET", "/api/v1/commissions/summary?agent_id="+agentID, "", adminCookies, false)
			expect(summary, 200, `"referral":{"unpaid":0,"paid":0}`)
			expect(summary, 200, `"sharing":{"unpaid":0,"paid":101000}`)
			expect(do("GET", "/api/v1/commissions/entries?agent_id="+agentID+"&status=forfeited", "", adminCookies, false), 200, `"kind":"sharing"`)
			expect(do("POST", payoutPath, `{"agent_id":"`+agentID+`","kind":"sharing","amount":1,"paid_at":"2026-01-03","method":"transfer"}`,
				adminCookies, true), 409, "AGENT_EXITED")

			listing := do("GET", "/api/v1/properties/"+activeID, "", adminCookies, false)
			expect(listing, 200, `"agent":null`)
			expect(listing, 200, `"takeover":{"original_agent":{"id":"`+agentID+`"`)
			expect(do("GET", "/api/v1/properties?agent_id="+agentID+"&takeover=true", "", adminCookies, false), 200, `"total":2`)
			public := do("GET", "/api/v1/public/properties/"+activeSlug, "", nil, false)
			expect(public, 200, `"name":"MasterPro"`)
			if strings.Contains(public.Body.String(), "original_agent") {
				t.Fatal("metadata takeover muncul pada API publik")
			}
			expect(do("POST", "/api/v1/properties/"+activeID+"/sale/preview",
				`{"closing_agent_id":null,"sold_at":"2026-01-04"}`, adminCookies, true), 200, `"code":"LISTING_AGENT_EXITED"`)

			var earned models.CommissionEntry
			if err := db.Table("commission_entries AS ce").Select("ce.*").Joins("JOIN sales s ON s.id = ce.sale_id").
				Where("s.property_id = ? AND ce.agent_id = ? AND ce.side = 'listing' AND ce.kind = 'agent'", soldID, closingAgent.ID).
				Take(&earned).Error; err != nil {
				t.Fatal(err)
			}
			expect(do("POST", payoutPath, `{"agent_id":"`+agentID+`","kind":"listing","entry_ids":["`+earned.ID.String()+
				`"],"paid_at":"2026-01-03","method":"transfer"}`, adminCookies, true), 201, `"amount":1200000`)
			var auditCount int64
			if err := db.Model(&models.AuditLog{}).Where("entity_id = ? AND action = 'agent.exited' AND changes->>'reason' = ?", closingAgent.ID, "Kontrak berakhir").
				Count(&auditCount).Error; err != nil || auditCount != 1 {
				t.Fatalf("expected one exit audit record: %d, %v", auditCount, err)
			}
		})

		t.Run("B8 laporan komisi perusahaan", func(t *testing.T) {
			base := "/api/v1/reports/commissions"
			period := "?from=2026-01-01&to=2026-01-31"
			expect(do("GET", base, "", nil, false), 401, "UNAUTHENTICATED")
			// Sesi agen uji sudah dicabut di B7; pembatasan admin dijamin oleh grup rute admin.
			expect(do("GET", base, "", viewerCookies, false), 401, "UNAUTHENTICATED")
			expect(do("GET", base+"?from=2026-02-01&to=2026-01-31", "", adminCookies, false), 422, `"field":"to"`)
			expect(do("GET", base+"?agent_id=company", "", adminCookies, false), 422, `"field":"agent_id"`)
			expect(do("GET", base+"?agent_id="+uuid.NewString(), "", adminCookies, false), 404, "NOT_FOUND")
			expect(do("GET", base, "", adminCookies, false), 200, `"period":{"from":"`+time.Now().UTC().Add(7*time.Hour).Format("2006-01")+`-01"`)

			// Tiga penjualan 2 Jan 2026: Rp100 jt, Rp4,15 M, dan Rp200 jt (sisi closing perusahaan).
			all := do("GET", base+period, "", adminCookies, false)
			expect(all, 200, `"sales_count":3,"gross_commission":133500000`)
			expect(all, 200, `"company_net_revenue":18535500,"company_side_revenue":4500000,"company_revenue":23035500`)
			expect(all, 200, `"paid_out":{"agent":1800000,"referral":0,"sharing":100000}`)
			expect(all, 200, `"commission_payable":{"agent":99600000,"referral":0,"total":99600000}`)
			// Referral 37.500 + 6.225.000 hangus, ditambah saldo sharing Rina 901.000 saat keluar.
			expect(all, 200, `"sharing_balance_held":0,"forfeited_to_company":7163500`)
			if all.Header().Get("Cache-Control") != "no-store" {
				t.Fatal("laporan komisi harus no-store")
			}

			budi := do("GET", base+period+"&agent_id="+listingAgent.ID.String(), "", adminCookies, false)
			expect(budi, 200, `"sales_count":2,"gross_commission":125250000`)
			expect(budi, 200, `"company_net_revenue":17785500,"company_side_revenue":0`)
			expect(budi, 200, `"paid_out":{"agent":600000,"referral":0,"sharing":0}`)
			expect(budi, 200, `"forfeited_to_company":0`)

			rina := do("GET", base+period+"&agent_id="+closingAgent.ID.String(), "", adminCookies, false)
			expect(rina, 200, `"sales_count":2,"gross_commission":3750000`)
			expect(rina, 200, `"company_net_revenue":750000,"company_side_revenue":0`)
			expect(rina, 200, `"paid_out":{"agent":1200000,"referral":0,"sharing":100000}`)
			expect(rina, 200, `"commission_payable":{"agent":0,"referral":0,"total":0}`)
			expect(rina, 200, `"forfeited_to_company":7163500`)

			expect(do("GET", base+"?from=2026-02-01&to=2026-02-28", "", adminCookies, false), 200,
				`"sales_count":0,"gross_commission":0,"company_net_revenue":0`)
		})
	})
}
