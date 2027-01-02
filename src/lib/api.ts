import {API_BASE_URL} from "@/lib/apiUrl";
export {API_BASE_URL,resolveApiBaseUrl} from "@/lib/apiUrl";
import type { ImageSourcePropType } from "react-native";
import { getAuthToken, getAuthUser, subscribeAuth } from "@/lib/auth";
import { getRoleMeta } from "@/lib/roles";
import type { RoleKey } from "@/lib/roles";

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
  requested_staff_role?: string;
  staff_declined_at?: string;
  is_verified?: boolean;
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
  vehicle_type: "car" | "scooter";
  year: number | null;
  plate_number: string | null;
  battery_soh: number | null;
  range_km: number | null;
  location: string;
  image_key: ImageKey;
  color_hex: string;
  photo_data?: string | null;
  health_label: string | null;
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
  soh: v.battery_soh ?? 0,
  rangeKm: v.range_km ?? 0,
  location: v.location,
  healthLabel: v.health_label ?? "Not added",
  imageKey: VEHICLE_ASSETS[v.image_key] ? v.image_key : "byd-atto-3",
  photoData: v.photo_data ?? null,
  vehicleType: v.vehicle_type,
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

// Concurrent widgets often request the same authenticated resource.
const reads = new Map<string, Promise<unknown>>();
export function invalidateReads() { reads.clear(); }
subscribeAuth(invalidateReads);

export function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (Object.keys(options).length || !getAuthUser()) {
    if (options.method && options.method !== "GET") {
      invalidateReads();
      return sendRequest<T>(path, options).finally(invalidateReads);
    }
    return sendRequest<T>(path, options);
  }
  const existing = reads.get(path);
  if (existing) return existing as Promise<T>;
  const request = sendRequest<T>(path, options).finally(() => {
    if (reads.get(path) === request) reads.delete(path);
  });
  reads.set(path, request);
  return request;
}

async function sendRequest<T>(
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
  const timeout = typeof AbortSignal !== "undefined" && AbortSignal.timeout
    ? AbortSignal.timeout(30000) : undefined;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: options.signal ?? timeout,
      headers,
    });
  } catch {
    if (timeout?.aborted) throw new ApiError("The server took too long. Refresh to check the result before retrying.", 0);
    throw new ApiError(
      `Cannot reach the server at ${API_BASE_URL}. Check your connection and API URL.`,
      0
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => {
    if (response.ok) throw new ApiError("The API returned an unreadable response. Refresh and try again.", 502);
    return null;
  });

  if (!response.ok) {
    throw new ApiError(
      readErrorDetail(data, `Request failed (${response.status})`),
      response.status
    );
  }

  return data as T;
}
