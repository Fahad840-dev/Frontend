import type { RoleKey } from "@/lib/roles";

interface NavItem {
  href: string;
  label: string;
}

const overview={href:"/workspace",label:"Overview"};
const work=[
  {href:"/jobs",label:"Active jobs"},
  {href:"/history",label:"Job history"},
  {href:"/statements",label:"Invoices"},
];
const rates={href:"/pricing",label:"Coverage & rates"};

export const NAV_BY_ROLE: Record<RoleKey, NavItem[]> = {
  ev_owner: [],
  mechanic: [overview,{href:"/mechanic-requests",label:"Service requests"},...work,rates],
  partner: [overview,{href:"/partner-dashboard",label:"Booking requests"},...work,
    {href:"/partner-garage",label:"Garage profile"},rates],
  roadside_partner: [overview,{href:"/roadside",label:"Dispatch"},...work,rates],
  station_operator: [overview,{href:"/station",label:"My stations"},{href:"/station-map",label:"Network map"}],
  admin: [overview,{href:"/accounts",label:"Accounts"},{href:"/applications",label:"Applications"},
    {href:"/rules",label:"Maintenance rules"}],
};

const providers = ["mechanic", "partner", "roadside_partner"];
const access: Record<string, readonly string[]> = {
  "/workspace": [...providers, "station_operator", "admin"],
  "/jobs": providers, "/history": providers, "/statements": providers, "/pricing": providers,
  "/mechanic-requests": ["mechanic"], "/roadside": ["roadside_partner"],
  "/partner-dashboard": ["partner"], "/partner-garage": ["partner"],
  "/station": ["station_operator"], "/station-map": ["station_operator"],
  "/accounts": ["admin"], "/applications": ["admin"], "/rules": ["admin"],
};

export function canOpenStaffPage(role: string, path: string) {
  return access[path.replace(/\/+$/, "")]?.includes(role === "service_center" ? "mechanic" : role) ?? false;
}
