import Constants from "expo-constants";
import { Platform } from "react-native";
import type { ImageSourcePropType } from "react-native";
import { getAuthToken } from "@/lib/auth";
import { getRoleMeta } from "@/lib/roles";
import type { RoleKey } from "@/lib/roles";

const DEFAULT_API_PORT = 8000;

const getExpoDevHost = (): string | null => {
  const constants = Constants as unknown as {
    expoConfig?: { hostUri?: string };
    expoGoConfig?: { debuggerHost?: string };
    manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } };
  };

  const hostUri =
    constants.expoConfig?.hostUri ||
    constants.expoGoConfig?.debuggerHost ||
    constants.manifest2?.extra?.expoGo?.debuggerHost;

  if (!hostUri) {
    return null;
  }

  const host = hostUri.split("/")[0].split(":")[0];
  return host || null;
};

const isLoopbackHost = (host: string | null | undefined) =>
  !host || host === "localhost" || host === "127.0.0.1";

const isLoopbackUrl = (url: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?(?:\/|$)/i.test(url);

export const resolveApiBaseUrl = (): string => {
  const configured = process.env.EXPO_PUBLIC_API_URL
    ?.trim()
    .replace(/\/+$/, "");
  const expoHost = getExpoDevHost();

  if (configured) {
    if (Platform.OS !== "web" && isLoopbackUrl(configured)) {
      if (!isLoopbackHost(expoHost)) {
        return `http://${expoHost}:${DEFAULT_API_PORT}`;
      }
      if (Platform.OS === "android") {
        return `http://10.0.2.2:${DEFAULT_API_PORT}`;
      }
    }
    return configured;
  }

  if (Platform.OS === "web" && typeof window !== "undefined") {
    const { hostname, protocol } = window.location;
    if (!isLoopbackHost(hostname)) {
      return `${protocol}//${hostname}:${DEFAULT_API_PORT}`;
    }
  }

  if (!isLoopbackHost(expoHost)) {
    return `http://${expoHost}:${DEFAULT_API_PORT}`;
  }

  if (Platform.OS === "android") {
    return `http://10.0.2.2:${DEFAULT_API_PORT}`;
  }

  return `http://localhost:${DEFAULT_API_PORT}`;
};

export const API_BASE_URL = resolveApiBaseUrl();

export interface AndroidReleaseBuild {
  id: string;
  status: string;
  status_label: string;
  version: string | null;
  version_code: number | null;
  commit: string | null;
  commit_message: string | null;
  created_at: string | null;
  completed_at: string | null;
  expires_at: string | null;
  download_url: string | null;
  download_source: "github" | "expo" | null;
  build_url: string | null;
  error_message: string | null;
}

export interface AndroidReleaseInfo {
  app: {
    name: string;
    package: string;
    platform: "android";
    project_id: string;
  };
  state: "ready" | "building" | "no_release" | "unavailable";
  message: string | null;
  latest_build: AndroidReleaseBuild | null;
  release: AndroidReleaseBuild | null;
  update_in_progress: boolean;
  checked_at: string;
}

export async function fetchAndroidRelease(): Promise<AndroidReleaseInfo> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/app/android/latest`, {
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(
      `Cannot reach the server at ${API_BASE_URL}. Check your connection and API URL.`,
      0
    );
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(
      readErrorDetail(data, `Request failed (${response.status})`),
      response.status
    );
  }
  return data as AndroidReleaseInfo;
}

export type UserRole = RoleKey;

export type ImageKey =
  | "byd-atto-3"
  | "mg-zs-ev"
  | "deepal-s07"
  | "byd-seal"
  | "crown"
  | "crown-pro"
  | "eev-s1"
  | "eev-s2"
  | "eev-genz";

export type IssueCategory =
  | "battery"
  | "brakes"
  | "tires"
  | "charging"
  | "wiring"
  | "cooling"
  | "software"
  | "general";

export type EmergencyType =
  | "breakdown"
  | "dead_battery"
  | "flat_tire"
  | "accident"
  | "charging_fault"
  | "other";

export interface ServerProfile {
  id: number;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole | string;
  preferred_language?: "en" | "ur";
}

export interface PendingSignupProfile {
  full_name: string;
  phone?: string;
  role: UserRole;
}

export interface ApiVehicle {
  id: number;
  model_name: string;
  year: number | null;
  plate_number: string | null;
  battery_soh: number;
  range_km: number;
  location: string;
  image_key: ImageKey;
  color_hex: string;
  photo_data?: string | null;
  health_label: string;
}

export interface EVVehicle {
  id: string;
  serverId?: number;
  name: string;
  color: string;
  soh: number;
  rangeKm: number;
  location: string;
  healthLabel: string;
  imageKey: ImageKey;
  photoData?: string | null;
  vehicleType?: "car" | "scooter";
  plateNumber?: string | null;
  year?: number | null;
}

export interface ServiceIssue {
  id: number;
  vehicle_id: number | null;
  vehicle_name: string | null;
  title: string;
  category: IssueCategory;
  description: string;
  offer_pkr: number | null;
  location: string;
  status: "open" | "bidding" | "assigned" | "resolved" | "cancelled";
  created_at: string;
}

export interface EmergencyRequest {
  id: number;
  vehicle_id: number | null;
  vehicle_name: string | null;
  emergency_type: EmergencyType;
  notes: string | null;
  latitude: number;
  longitude: number;
  accuracy_meters: number | null;
  maps_url: string;
  contact_phone: string | null;
  status: "active" | "dispatched" | "resolved" | "cancelled";
  created_at: string;
  updated_at: string;
}

export const VEHICLE_ASSETS: Record<
  ImageKey,
  {
    label: string;
    source: ImageSourcePropType;
    color: string;
    type: "car" | "scooter";
  }
> = {
  "byd-atto-3": {
    label: "BYD Atto 3 (White SUV)",
    source: require("@/assets/vehicles/byd-atto-3.png"),
    color: "#ef4444",
    type: "car",
  },
  "mg-zs-ev": {
    label: "MG ZS EV (Crossover)",
    source: require("@/assets/vehicles/mg-zs-ev.png"),
    color: "#2563eb",
    type: "car",
  },
  "deepal-s07": {
    label: "Deepal S07 (Mint SUV)",
    source: require("@/assets/vehicles/deepal-s07.png"),
    color: "#00c389",
    type: "car",
  },
  "byd-seal": {
    label: "BYD Seal (Dark Sedan)",
    source: require("@/assets/vehicles/byd-seal.png"),
    color: "#334155",
    type: "car",
  },
  crown: {
    label: "Crown (EV Scooter)",
    source: require("@/assets/vehicles/crown.png"),
    color: "#00c389",
    type: "scooter",
  },
  "crown-pro": {
    label: "Crown Pro (EV Scooter)",
    source: require("@/assets/vehicles/crown-pro.png"),
    color: "#334155",
    type: "scooter",
  },
  "eev-s1": {
    label: "EEV S1 (EV Scooter)",
    source: require("@/assets/vehicles/eev-s1.png"),
    color: "#0284c7",
    type: "scooter",
  },
  "eev-s2": {
    label: "EEV S2 (EV Scooter)",
    source: require("@/assets/vehicles/eev-s2.png"),
    color: "#dc2626",
    type: "scooter",
  },
  "eev-genz": {
    label: "EEV Gen-Z (EV Scooter)",
    source: require("@/assets/vehicles/eev-genz.png"),
    color: "#0f766e",
    type: "scooter",
  },
};

export const INITIAL_VEHICLES: EVVehicle[] = [
  {
    id: "byd-atto-3",
    name: "BYD Atto 3",
    color: "#ef4444",
    soh: 96,
    rangeKm: 410,
    location: "Model Town, Lahore",
    healthLabel: "EXCELLENT",
    imageKey: "byd-atto-3",
    vehicleType: "car",
  },
  {
    id: "mg-zs-ev",
    name: "MG ZS EV",
    color: "#2563eb",
    soh: 92,
    rangeKm: 320,
    location: "Gulberg III, Lahore",
    healthLabel: "VERY GOOD",
    imageKey: "mg-zs-ev",
    vehicleType: "car",
  },
  {
    id: "changan-deepal-s07",
    name: "Changan Deepal S07",
    color: "#f97316",
    soh: 95,
    rangeKm: 485,
    location: "DHA Phase 6, Lahore",
    healthLabel: "EXCELLENT",
    imageKey: "deepal-s07",
    vehicleType: "car",
  },
  {
    id: "byd-seal",
    name: "BYD Seal",
    color: "#334155",
    soh: 98,
    rangeKm: 520,
    location: "Johar Town, Lahore",
    healthLabel: "EXCELLENT",
    imageKey: "byd-seal",
    vehicleType: "car",
  },
  {
    id: "crown",
    name: "Crown",
    color: "#00c389",
    soh: 95,
    rangeKm: 95,
    location: "Model Town, Lahore",
    healthLabel: "EXCELLENT",
    imageKey: "crown",
    vehicleType: "scooter",
  },
  {
    id: "crown-pro",
    name: "Crown Pro",
    color: "#334155",
    soh: 97,
    rangeKm: 130,
    location: "Gulberg, Lahore",
    healthLabel: "EXCELLENT",
    imageKey: "crown-pro",
    vehicleType: "scooter",
  },
  {
    id: "eev-s1",
    name: "EEV S1",
    color: "#0284c7",
    soh: 93,
    rangeKm: 100,
    location: "Johar Town, Lahore",
    healthLabel: "EXCELLENT",
    imageKey: "eev-s1",
    vehicleType: "scooter",
  },
  {
    id: "eev-s2",
    name: "EEV S2",
    color: "#dc2626",
    soh: 96,
    rangeKm: 140,
    location: "DHA Phase 5, Lahore",
    healthLabel: "EXCELLENT",
    imageKey: "eev-s2",
    vehicleType: "scooter",
  },
  {
    id: "eev-genz",
    name: "EEV Gen-Z",
    color: "#0f766e",
    soh: 98,
    rangeKm: 115,
    location: "Faisal Town, Lahore",
    healthLabel: "EXCELLENT",
    imageKey: "eev-genz",
    vehicleType: "scooter",
  },
];

export const ISSUE_CATEGORIES: {
  value: IssueCategory;
  label: string;
  minBudget: number;
  defaultBudget: number;
}[] = [
  { value: "general", label: "General Service", minBudget: 2500, defaultBudget: 5000 },
  { value: "brakes", label: "Brakes & Suspension", minBudget: 1500, defaultBudget: 3000 },
  { value: "battery", label: "Battery / SOH", minBudget: 1500, defaultBudget: 2500 },
  { value: "tires", label: "Tires & Alignment", minBudget: 1000, defaultBudget: 2000 },
  { value: "charging", label: "Charging Port / OBC", minBudget: 2500, defaultBudget: 4500 },
  { value: "wiring", label: "Wiring / Sensors", minBudget: 2000, defaultBudget: 3500 },
  { value: "cooling", label: "Thermal / Cooling", minBudget: 2000, defaultBudget: 4000 },
  { value: "software", label: "Software / Diagnostics", minBudget: 1500, defaultBudget: 2500 },
];

export const DEFAULT_SERVICE_REQUESTS: ServiceIssue[] = [
  {
    id: -1,
    vehicle_id: null,
    vehicle_name: "BYD Atto 3",
    title: "Brake inspection",
    category: "brakes",
    description:
      "Front and rear regenerative brake pad inspection, rotor check, and fluid level check.",
    offer_pkr: 3000,
    location: "Model Town, Lahore",
    status: "open",
    created_at: "",
  },
  {
    id: -2,
    vehicle_id: null,
    vehicle_name: "Yadea G5",
    title: "Battery health check",
    category: "battery",
    description:
      "Full cell voltage balance scan, SOH diagnostic report, and charging port inspection.",
    offer_pkr: 2500,
    location: "Gulberg, Lahore",
    status: "assigned",
    created_at: "",
  },
  {
    id: -3,
    vehicle_id: null,
    vehicle_name: "BYD Atto 3",
    title: "General service",
    category: "general",
    description:
      "Routine EV maintenance checkup including tires, cabin air filter, coolant, and diagnostics.",
    offer_pkr: 5000,
    location: "Johar Town, Lahore",
    status: "resolved",
    created_at: "",
  },
];

export const formatIssueStatus = (status: ServiceIssue["status"]) => {
  switch (status) {
    case "open":
    case "bidding":
      return "Pending";
    case "assigned":
      return "In Progress";
    case "resolved":
      return "Completed";
    case "cancelled":
      return "Cancelled";
  }
};

export const EMERGENCY_TYPES: { value: EmergencyType; label: string }[] = [
  { value: "breakdown", label: "Roadside Breakdown" },
  { value: "dead_battery", label: "Dead Battery / Out of Charge" },
  { value: "flat_tire", label: "Flat Tire" },
  { value: "charging_fault", label: "Charging Fault" },
  { value: "accident", label: "Accident / Collision" },
  { value: "other", label: "Other Emergency" },
];

export const mapApiVehicle = (v: ApiVehicle): EVVehicle => ({
  id: `db-${v.id}`,
  serverId: v.id,
  name: v.model_name,
  color: v.color_hex,
  soh: v.battery_soh,
  rangeKm: v.range_km,
  location: v.location,
  healthLabel: v.health_label,
  imageKey: VEHICLE_ASSETS[v.image_key] ? v.image_key : "byd-atto-3",
  photoData: v.photo_data ?? null,
  vehicleType: VEHICLE_ASSETS[v.image_key]?.type || "car",
  plateNumber: v.plate_number,
  year: v.year,
});

export const formatRole = (role: string) =>
  getRoleMeta(role)?.label ?? "Unsupported Role";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const readErrorDetail = (data: unknown, fallback: string): string => {
  if (typeof data === "string" && data.trim()) {
    return data;
  }
  if (data && typeof data === "object" && "detail" in data) {
    const detail = (data as { detail?: unknown }).detail;
    if (typeof detail === "string" && detail.trim()) {
      return detail;
    }
    if (Array.isArray(detail)) {
      const messages = detail
        .map((item) =>
          item && typeof item === "object" && "msg" in item
            ? String((item as { msg?: unknown }).msg ?? "")
            : ""
        )
        .filter(Boolean);
      if (messages.length > 0) {
        return messages.join("; ");
      }
    }
  }
  return fallback;
};

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = await getAuthToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      `Cannot reach the server at ${API_BASE_URL}. Check your connection and API URL.`,
      0
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      readErrorDetail(data, `Request failed (${response.status})`),
      response.status
    );
  }

  return data as T;
}
