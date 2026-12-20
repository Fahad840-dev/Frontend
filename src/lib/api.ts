import { Platform } from "react-native";
import type { ImageSourcePropType } from "react-native";

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === "android"
    ? "http://10.0.2.2:8000"
    : "http://localhost:8000");

export type UserRole = "ev_owner" | "mechanic";

export type ImageKey = "byd-atto-3" | "mg-zs-ev" | "deepal-s07" | "byd-seal";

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
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole | string;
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
  { label: string; source: ImageSourcePropType; color: string }
> = {
  "byd-atto-3": {
    label: "BYD Atto 3 (White SUV)",
    source: require("@/assets/vehicles/byd-atto-3.png"),
    color: "#ef4444",
  },
  "mg-zs-ev": {
    label: "MG ZS EV (Crossover)",
    source: require("@/assets/vehicles/mg-zs-ev.png"),
    color: "#2563eb",
  },
  "deepal-s07": {
    label: "Deepal S07 (Mint SUV)",
    source: require("@/assets/vehicles/deepal-s07.png"),
    color: "#00c389",
  },
  "byd-seal": {
    label: "BYD Seal (Dark Sedan)",
    source: require("@/assets/vehicles/byd-seal.png"),
    color: "#334155",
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
  },
];

export const ISSUE_CATEGORIES: { value: IssueCategory; label: string }[] = [
  { value: "battery", label: "Battery / SOH" },
  { value: "brakes", label: "Brakes & Suspension" },
  { value: "tires", label: "Tires & Alignment" },
  { value: "charging", label: "Charging Port / OBC" },
  { value: "wiring", label: "Wiring / Sensors" },
  { value: "cooling", label: "Thermal / Cooling" },
  { value: "software", label: "Software / Diagnostics" },
  { value: "general", label: "General Service" },
];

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
  plateNumber: v.plate_number,
  year: v.year,
});

export const formatRole = (role: string) =>
  role === "mechanic" || role === "service_center"
    ? "Service Center / Mechanic"
    : "EV Owner";
