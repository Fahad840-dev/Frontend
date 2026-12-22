export type RoleKey =
  | "ev_owner"
  | "mechanic"
  | "partner"
  | "roadside_partner"
  | "station_operator"
  | "admin";

export type RolePlatform = "owner" | "staff";

export interface RoleMeta {
  key: RoleKey;
  label: string;
  platform: RolePlatform;
  selfSignup: boolean;
  home: string;
}

export const ROLE_META: Record<RoleKey, RoleMeta> = {
  ev_owner: {
    key: "ev_owner",
    label: "EV Owner",
    platform: "owner",
    selfSignup: true,
    home: "/",
  },
  mechanic: {
    key: "mechanic",
    label: "Mechanic",
    platform: "staff",
    selfSignup: true,
    home: "/mechanic-requests",
  },
  partner: {
    key: "partner",
    label: "Workshop / Garage Partner",
    platform: "staff",
    selfSignup: true,
    home: "/partner-dashboard",
  },
  roadside_partner: {
    key: "roadside_partner",
    label: "Roadside & Towing Partner",
    platform: "staff",
    selfSignup: true,
    home: "/roadside",
  },
  station_operator: {
    key: "station_operator",
    label: "Charging & Swapping Station Operator",
    platform: "staff",
    selfSignup: true,
    home: "/station",
  },
  admin: {
    key: "admin",
    label: "Platform Admin",
    platform: "staff",
    selfSignup: false,
    home: "/rules",
  },
};

export const SELF_SIGNUP_STAFF_ROLES: RoleKey[] = [
  "mechanic",
  "partner",
  "roadside_partner",
  "station_operator",
];

export const STAFF_ROLES: RoleKey[] = [
  ...SELF_SIGNUP_STAFF_ROLES,
  "admin",
];

const LEGACY_ROLE_MAP: Record<string, RoleKey> = {
  service_center: "mechanic",
};

export const normalizeLegacyRole = (role?: string | null): string =>
  role ? LEGACY_ROLE_MAP[role] ?? role : "";

export const getRoleMeta = (role?: string | null): RoleMeta | null => {
  const key = normalizeLegacyRole(role) as RoleKey;
  return ROLE_META[key] ?? null;
};

export const isStaffRole = (role?: string | null): boolean =>
  getRoleMeta(role)?.platform === "staff";

export const getRoleHome = (role?: string | null): string =>
  getRoleMeta(role)?.home ?? "/";
