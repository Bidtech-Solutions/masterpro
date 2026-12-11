/** Menu sidebar dashboard (DESIGN.md §6.8). */
export const dashboardNav = [
  { href: "/dashboard", label: "overview", roles: ["admin", "agent"] },
  { href: "/dashboard/properties", label: "properties", roles: ["admin", "agent"] },
  { href: "/dashboard/commissions", label: "commissions", roles: ["admin", "agent"] },
  { href: "/dashboard/network", label: "network", roles: ["admin", "agent"] },
  { href: "/dashboard/payouts", label: "payouts", roles: ["admin"] },
  { href: "/dashboard/invoices", label: "invoices", roles: ["admin", "agent"] },
  { href: "/dashboard/reports", label: "reports", roles: ["admin"] },
  { href: "/dashboard/agents", label: "agents", roles: ["admin"] },
  { href: "/dashboard/users", label: "users", roles: ["admin"] },
  { href: "/dashboard/account", label: "account", roles: ["admin", "agent"] },
] as const;

/** Tautan "Tipe Properti" di footer landing → katalog di website publik (sama dengan footer website). */
export const footerPropertyLinks = [
  { label: "footerHouseForSale", query: { listing: "sale", type: "rumah" } },
  { label: "footerApartmentForRent", query: { listing: "rent", type: "apartemen" } },
  { label: "footerShophouse", query: { type: "ruko" } },
  { label: "footerBoardingHouse", query: { type: "kos" } },
  { label: "footerLand", query: { type: "tanah" } },
  { label: "footerNewDevelopment", query: { market: "primary" } },
] as const;
