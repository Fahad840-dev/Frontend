import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as Clipboard from "expo-clipboard";
import { sendEmailVerification } from "firebase/auth";
import { auth } from "@/lib/firebase";
import * as Location from "expo-location";
import type { LocationSubscription } from "expo-location";
import {
  API_BASE_URL,
  DEFAULT_SERVICE_REQUESTS,
  EMERGENCY_TYPES,
  INITIAL_VEHICLES,
  ISSUE_CATEGORIES,
  VEHICLE_ASSETS,
  formatIssueStatus,
  mapApiVehicle,
} from "@/lib/api";
import type {
  ApiVehicle,
  EVVehicle,
  EmergencyRequest,
  EmergencyType,
  ImageKey,
  IssueCategory,
  ServiceIssue,
} from "@/lib/api";
import {
  BoltIcon,
  CarIcon,
  ChevronDownIcon,
  PinIcon,
  ScanIcon,
} from "@/components/Icons";
import {
  BatterySohRing,
  CoilSparkline,
  LivePulseDot,
  ThermalSparkline,
} from "@/components/TelemetryWidgets";

export interface MobileDashboardUser {
  id?: number | null;
  displayName: string;
  email: string;
  role?: string;
  roleLabel: string;
  phone?: string | null;
  emailVerified?: boolean;
}

interface DashboardScreenProps {
  user: MobileDashboardUser;
  getIdToken: () => Promise<string>;
  syncError?: string;
  onSignOut: () => void;
}

type NavTab =
  | "dashboard"
  | "bidding"
  | "map"
  | "battery"
  | "inspection"
  | "reminders";

type Lang = "en" | "ur";

const NAV_ITEMS: { id: NavTab; en: string; ur: string }[] = [
  { id: "dashboard", en: "Dashboard", ur: "ÚˆÛŒØ´ Ø¨ÙˆØ±Úˆ" },
  { id: "bidding", en: "Find Mechanic", ur: "Ù…Ú©ÛŒÙ†Ú© ØªÙ„Ø§Ø´ Ú©Ø±ÛŒÚº" },
  { id: "map", en: "Charging Map", ur: "Ú†Ø§Ø±Ø¬Ù†Ú¯ Ù…ÛŒÙ¾" },
  { id: "battery", en: "Battery SOH", ur: "Ø¨ÛŒÙ¹Ø±ÛŒ ÛÛŒÙ„ØªÚ¾" },
  { id: "inspection", en: "AI Inspection", ur: "Ø§Û’ Ø¢Ø¦ÛŒ Ù…Ø¹Ø§Ø¦Ù†Û" },
  { id: "reminders", en: "Reminders", ur: "ÛŒØ§Ø¯ Ø¯ÛØ§Ù†ÛŒØ§Úº" },
];

const COPY = {
  en: {
    badge: "LIVE SERVICE BIDDING Â· LAHORE",
    readySuffix: "is Ready for the Road",
    heroSub:
      "Set your service fare, track nearby certified mechanics in real time, and monitor battery health from one place.",
    postBid: "Post Service Bid",
    findChargers: "Find Nearby Chargers",
    toolsKicker: "SMART MOBILITY TOOLS",
    batteryTitle: "Battery SOH",
    batterySub: "(State of Health)",
    diagTitle: "Smart Diagnostics",
    thermalLabel: "Thermal Management",
    thermalStatus: "Optimal",
    coilLabel: "Coil Balance",
    coilStatus: "Balanced",
    telemetry: "Real-Time Telemetry",
    addEv: "Add New EV",
  },
  ur: {
    badge: "Ù„Ø§Ø¦ÛŒÙˆ Ø³Ø±ÙˆØ³ Ø¨ÚˆÙ†Ú¯ Â· Ù„Ø§ÛÙˆØ±",
    readySuffix: "Ø³ÙØ± Ú©Û’ Ù„ÛŒÛ’ ØªÛŒØ§Ø± ÛÛ’",
    heroSub:
      "Ø§Ù¾Ù†Ø§ Ø³Ø±ÙˆØ³ Ø¨Ø¬Ù¹ Ù…Ù‚Ø±Ø± Ú©Ø±ÛŒÚºØŒ Ù‚Ø±ÛŒØ¨ÛŒ Ù…Ø³ØªÙ†Ø¯ Ù…Ú©ÛŒÙ†Ú©Ø³ Ú©Ùˆ Ù„Ø§Ø¦ÛŒÙˆ Ù¹Ø±ÛŒÚ© Ú©Ø±ÛŒÚºØŒ Ø§ÙˆØ± Ø¨ÛŒÙ¹Ø±ÛŒ Ú©ÛŒ ØµØ­Øª Ø§ÛŒÚ© Ø¬Ú¯Û Ø³Û’ Ù…Ø§Ù†ÛŒÙ¹Ø± Ú©Ø±ÛŒÚºÛ”",
    postBid: "Ø³Ø±ÙˆØ³ Ø¨Úˆ Ù¾ÙˆØ³Ù¹ Ú©Ø±ÛŒÚº",
    findChargers: "Ù‚Ø±ÛŒØ¨ÛŒ Ú†Ø§Ø±Ø¬Ø±Ø² ØªÙ„Ø§Ø´ Ú©Ø±ÛŒÚº",
    toolsKicker: "Ø§Ø³Ù…Ø§Ø±Ù¹ Ù…ÙˆØ¨Ù„Ù¹ÛŒ Ù¹ÙˆÙ„Ø²",
    batteryTitle: "Ø¨ÛŒÙ¹Ø±ÛŒ SOH",
    batterySub: "(ØµØ­Øª Ú©ÛŒ Ø­Ø§Ù„Øª)",
    diagTitle: "Ø§Ø³Ù…Ø§Ø±Ù¹ ØªØ´Ø®ÛŒØµ",
    thermalLabel: "ØªÚ¾Ø±Ù…Ù„ Ù…ÛŒÙ†Ø¬Ù…Ù†Ù¹",
    thermalStatus: "Ø¨ÛØªØ±ÛŒÙ†",
    coilLabel: "Ú©ÙˆØ§Ø¦Ù„ Ø¨ÛŒÙ„Ù†Ø³",
    coilStatus: "Ù…ØªÙˆØ§Ø²Ù†",
    telemetry: "Ø±ÛŒØ¦Ù„ Ù¹Ø§Ø¦Ù… Ù¹ÛŒÙ„ÛŒ Ù…ÛŒÙ¹Ø±ÛŒ",
    addEv: "Ù†Ø¦ÛŒ Ø§ÛŒ ÙˆÛŒ Ø´Ø§Ù…Ù„ Ú©Ø±ÛŒÚº",
  },
};

export default function DashboardScreen({
  user,
  getIdToken,
  syncError,
  onSignOut,
}: DashboardScreenProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState("");
  const [lang, setLang] = useState<Lang>("en");

  const [savedVehicles, setSavedVehicles] = useState<EVVehicle[]>([]);
  const [vehicleCategory, setVehicleCategory] = useState<"car" | "scooter">(
    "car"
  );
  const [newEvCategory, setNewEvCategory] = useState<"car" | "scooter">("car");
  const [selectedId, setSelectedId] = useState<string>(INITIAL_VEHICLES[0].id);
  const [issues, setIssues] = useState<ServiceIssue[]>([]);
  const [sosRequests, setSosRequests] = useState<EmergencyRequest[]>([]);
  const [garageLoaded, setGarageLoaded] = useState(false);
  const [garageLoading, setGarageLoading] = useState(true);
  const [garageError, setGarageError] = useState("");
  const [garageRefreshKey, setGarageRefreshKey] = useState(0);

  // Modals
  const [pickerOpen, setPickerOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [addEvOpen, setAddEvOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);

  // Add EV form
  const [newEvName, setNewEvName] = useState("");
  const [newEvStyle, setNewEvStyle] = useState<ImageKey>("byd-atto-3");
  const [newEvYear, setNewEvYear] = useState("2025");
  const [newEvPlate, setNewEvPlate] = useState("");
  const [newEvRange, setNewEvRange] = useState("410");
  const [newEvSoh, setNewEvSoh] = useState("96");
  const [newEvLocation, setNewEvLocation] = useState("Lahore");
  const [evBusy, setEvBusy] = useState(false);
  const [evError, setEvError] = useState("");

  // Issue form
  const [requestTab, setRequestTab] = useState<"new" | "list">("new");
  const [selectedRequest, setSelectedRequest] = useState<ServiceIssue | null>(
    null
  );
  const [issueVehicleId, setIssueVehicleId] = useState<string>("");
  const [issueTitle, setIssueTitle] = useState("");
  const [issueCategory, setIssueCategory] = useState<IssueCategory>("general");
  const [issueOffer, setIssueOffer] = useState("5000");
  const [issueLocation, setIssueLocation] = useState("");
  const [issueDesc, setIssueDesc] = useState("");
  const [issueBusy, setIssueBusy] = useState(false);
  const [issueNotice, setIssueNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Emergency SOS + GPS
  const [sosType, setSosType] = useState<EmergencyType>("breakdown");
  const [sosPhone, setSosPhone] = useState(user.phone || "");
  const [sosNotes, setSosNotes] = useState("");
  const [sosBusy, setSosBusy] = useState(false);
  const [sosNotice, setSosNotice] = useState<{
    type: "success" | "error" | "warning";
    text: string;
  } | null>(null);
  const [gpsStatus, setGpsStatus] = useState(
    "Capture your GPS location or start live sharing."
  );
  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lng: number;
    accuracy: number | null;
  } | null>(null);
  const [liveSharing, setLiveSharing] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const watchSubRef = useRef<LocationSubscription | null>(null);
  const activeSosIdRef = useRef<number | null>(null);
  const getIdTokenRef = useRef(getIdToken);

  useEffect(() => {
    getIdTokenRef.current = getIdToken;
  }, [getIdToken]);

  const hasSavedVehicles = savedVehicles.length > 0;
  const vehicles = hasSavedVehicles ? savedVehicles : INITIAL_VEHICLES;
  const filteredVehicles = vehicles.filter((v) =>
    vehicleCategory === "scooter"
      ? v.vehicleType === "scooter"
      : v.vehicleType !== "scooter"
  );
  const activeList = filteredVehicles.length > 0 ? filteredVehicles : vehicles;
  const displayedRequests =
    issues.length > 0 ? issues : DEFAULT_SERVICE_REQUESTS;
  const selectedEv =
    activeList.find((v) => v.id === selectedId) ?? activeList[0];

  const switchVehicleCategory = (nextCat: "car" | "scooter") => {
    setVehicleCategory(nextCat);
    const matches = vehicles.filter((v) =>
      nextCat === "scooter"
        ? v.vehicleType === "scooter"
        : v.vehicleType !== "scooter"
    );
    const fallbackMatches = INITIAL_VEHICLES.filter((v) =>
      nextCat === "scooter"
        ? v.vehicleType === "scooter"
        : v.vehicleType !== "scooter"
    );
    const target = matches[0] ?? fallbackMatches[0];
    if (target) {
      setSelectedId(target.id);
      setIssueVehicleId(target.serverId ? String(target.serverId) : "");
      if (!issueLocation.trim()) {
        setIssueLocation(target.location);
      }
    }
  };
  const latestOpenIssue =
    issues.find((i) => i.status === "open" || i.status === "bidding") ?? null;
  const activeSos =
    sosRequests.find(
      (r) => r.status === "active" || r.status === "dispatched"
    ) ?? null;
  const t = COPY[lang];

  useEffect(() => {
    activeSosIdRef.current = activeSos?.id ?? null;
  }, [activeSos?.id]);

  useEffect(() => {
    return () => {
      watchSubRef.current?.remove();
    };
  }, []);

  const authFetch = useCallback(async (path: string, init?: RequestInit) => {
    const token = await getIdTokenRef.current();
    return fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...init?.headers,
      },
    });
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setGarageLoading(true);
      setGarageError("");
      try {
        const [vRes, iRes, eRes] = await Promise.all([
          authFetch("/vehicles"),
          authFetch("/issues"),
          authFetch("/emergency"),
        ]);
        if (!active) return;
        if (!vRes.ok || !iRes.ok) {
          const failed = !vRes.ok ? vRes : iRes;
          const body = await failed.json().catch(() => null);
          setGarageError(
            body?.detail || "Could not load your saved garage data from the server."
          );
          return;
        }
        const vData: ApiVehicle[] = await vRes.json();
        const iData: ServiceIssue[] = await iRes.json();
        const eData: EmergencyRequest[] = eRes.ok ? await eRes.json() : [];
        const mapped = vData.map(mapApiVehicle);
        setSavedVehicles(mapped);
        setIssues(iData);
        setSosRequests(eData);
        if (mapped.length > 0) {
          setSelectedId(mapped[0].id);
          setIssueVehicleId(String(mapped[0].serverId));
          setIssueLocation(mapped[0].location);
        }
      } catch {
        if (active) {
          setGarageError(
            "Cannot reach the server. Showing demo preview data until the connection is restored."
          );
        }
      } finally {
        if (active) {
          setGarageLoaded(true);
          setGarageLoading(false);
        }
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [authFetch, garageRefreshKey]);

  const firstName = user.displayName.split(/\s+/)[0] || "User";
  const initials = user.displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const handleAddVehicle = async () => {
    setEvError("");
    const trimmed = newEvName.trim();
    if (trimmed.length < 2) {
      setEvError("Enter a valid vehicle model name.");
      return;
    }

    setEvBusy(true);
    try {
      const response = await authFetch("/vehicles", {
        method: "POST",
        body: JSON.stringify({
          model_name: trimmed,
          year: Number(newEvYear) >= 2010 ? Number(newEvYear) : null,
          plate_number: newEvPlate.trim() || null,
          battery_soh: Math.min(100, Math.max(1, Number(newEvSoh) || 96)),
          range_km: Math.max(1, Number(newEvRange) || 410),
          location: newEvLocation.trim() || "Lahore",
          image_key: newEvStyle,
          color_hex: VEHICLE_ASSETS[newEvStyle].color,
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setEvError(body?.detail || "Could not save vehicle.");
        return;
      }
      const created: ApiVehicle = await response.json();
      const mapped = mapApiVehicle(created);
      setSavedVehicles((prev) => [...prev, mapped]);
      setSelectedId(mapped.id);
      setIssueVehicleId(String(created.id));
      setIssueLocation(created.location);
      setNewEvName("");
      setNewEvPlate("");
      setAddEvOpen(false);
    } catch {
      setEvError("Unable to connect right now. Please try again in a moment.");
    } finally {
      setEvBusy(false);
    }
  };

  const handleDeleteVehicle = async (ev: EVVehicle) => {
    if (!ev.serverId) return;
    try {
      const response = await authFetch(`/vehicles/${ev.serverId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setGarageError(body?.detail || "Could not delete vehicle.");
        return;
      }
      setSavedVehicles((prev) => {
        const next = prev.filter((item) => item.serverId !== ev.serverId);
        if (selectedId === ev.id) {
          setSelectedId(next[0]?.id ?? INITIAL_VEHICLES[0].id);
        }
        return next;
      });
      if (issueVehicleId === String(ev.serverId)) setIssueVehicleId("");
    } catch {
      setGarageError("Could not delete vehicle. Please try again.");
    }
  };

  const handleCreateIssue = async () => {
    setIssueNotice(null);
    if (issueTitle.trim().length < 3) {
      setIssueNotice({ type: "error", text: "Enter a short issue title." });
      return;
    }
    if (issueDesc.trim().length < 5) {
      setIssueNotice({
        type: "error",
        text: "Describe the issue (at least 5 characters).",
      });
      return;
    }

    const activeCategory =
      ISSUE_CATEGORIES.find((c) => c.value === issueCategory) ??
      ISSUE_CATEGORIES[0];
    const parsedOffer = Number(issueOffer);
    if (
      !issueOffer.trim() ||
      !Number.isFinite(parsedOffer) ||
      parsedOffer < activeCategory.minBudget
    ) {
      setIssueNotice({
        type: "error",
        text: `Minimum budget for ${activeCategory.label} is PKR ${activeCategory.minBudget.toLocaleString()}.`,
      });
      return;
    }

    setIssueBusy(true);
    try {
      const response = await authFetch("/issues", {
        method: "POST",
        body: JSON.stringify({
          vehicle_id: issueVehicleId ? Number(issueVehicleId) : null,
          title: issueTitle.trim(),
          category: issueCategory,
          description: issueDesc.trim(),
          offer_pkr: Math.round(parsedOffer),
          location: issueLocation.trim() || selectedEv.location,
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setIssueNotice({
          type: "error",
          text: body?.detail || "Could not submit service request.",
        });
        return;
      }
      const created: ServiceIssue = await response.json();
      setIssues((prev) => [created, ...prev]);
      setIssueTitle("");
      setIssueDesc("");
      setIssueNotice({
        type: "success",
        text: "Service request submitted!",
      });
      setRequestTab("list");
    } catch {
      setIssueNotice({
        type: "error",
        text: "Unable to connect right now. Please try again in a moment.",
      });
    } finally {
      setIssueBusy(false);
    }
  };

  const handleIssueStatus = async (
    issueId: number,
    status: "open" | "resolved" | "cancelled"
  ) => {
    try {
      const response = await authFetch(`/issues/${issueId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setIssueNotice({ type: "error", text: body?.detail || "Could not update status." });
        return;
      }
      const updated: ServiceIssue = await response.json();
      setIssues((prev) => prev.map((i) => (i.id === issueId ? updated : i)));
    } catch {
      setIssueNotice({ type: "error", text: "Could not update status." });
    }
  };

  const handleDeleteIssue = async (issueId: number) => {
    try {
      const response = await authFetch(`/issues/${issueId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setIssueNotice({ type: "error", text: body?.detail || "Could not delete request." });
        return;
      }
      setIssues((prev) => prev.filter((i) => i.id !== issueId));
    } catch {
      setIssueNotice({ type: "error", text: "Could not delete request." });
    }
  };

  const syncLiveCoords = async (
    requestId: number,
    lat: number,
    lng: number,
    accuracy: number | null
  ) => {
    try {
      const response = await authFetch(`/emergency/${requestId}/location`, {
        method: "PATCH",
        body: JSON.stringify({
          latitude: lat,
          longitude: lng,
          accuracy_meters: accuracy,
        }),
      });
      if (!response.ok) return;
      const updated: EmergencyRequest = await response.json();
      setSosRequests((prev) =>
        prev.map((r) => (r.id === requestId ? updated : r))
      );
    } catch {
      // Ignore transient network errors during live watch updates.
    }
  };

  const captureGps = async () => {
    setGpsStatus("Requesting location permission...");
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      setGpsStatus("Location permission denied. Enable GPS to share location.");
      return;
    }
    setGpsStatus("Fetching GPS coordinates...");
    try {
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const lat = Number(pos.coords.latitude.toFixed(6));
      const lng = Number(pos.coords.longitude.toFixed(6));
      const accuracy =
        typeof pos.coords.accuracy === "number"
          ? Number(pos.coords.accuracy.toFixed(1))
          : null;
      setGpsCoords({ lat, lng, accuracy });
      setGpsStatus("GPS coordinates captured.");
      if (activeSosIdRef.current !== null) {
        void syncLiveCoords(activeSosIdRef.current, lat, lng, accuracy);
      }
    } catch {
      setGpsStatus("Could not fetch GPS position. Try again outdoors.");
    }
  };

  const stopLiveSharing = () => {
    watchSubRef.current?.remove();
    watchSubRef.current = null;
    setLiveSharing(false);
    setGpsStatus("Live GPS sharing paused.");
  };

  const toggleLiveSharing = async () => {
    if (liveSharing) {
      stopLiveSharing();
      return;
    }
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      setGpsStatus("Location permission denied.");
      return;
    }
    setLiveSharing(true);
    setGpsStatus("Live GPS tracking active...");
    watchSubRef.current = await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 5000,
        distanceInterval: 5,
      },
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const accuracy =
          typeof pos.coords.accuracy === "number"
            ? Number(pos.coords.accuracy.toFixed(1))
            : null;
        setGpsCoords({ lat, lng, accuracy });
        setGpsStatus(
          activeSosIdRef.current
            ? "Live GPS sharing active â€” synced with server."
            : "Live GPS tracking active."
        );
        if (activeSosIdRef.current !== null) {
          void syncLiveCoords(activeSosIdRef.current, lat, lng, accuracy);
        }
      }
    );
  };

  const handleSendSos = async () => {
    setSosNotice(null);
    if (!gpsCoords) {
      setSosNotice({
        type: "warning",
        text: "Capture your GPS location first before sending SOS.",
      });
      return;
    }
    setSosBusy(true);
    try {
      const response = await authFetch("/emergency", {
        method: "POST",
        body: JSON.stringify({
          vehicle_id: selectedEv.serverId ?? null,
          emergency_type: sosType,
          notes: sosNotes.trim() || null,
          latitude: gpsCoords.lat,
          longitude: gpsCoords.lng,
          accuracy_meters: gpsCoords.accuracy,
          contact_phone: sosPhone.trim() || null,
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setSosNotice({
          type: "error",
          text: body?.detail || "Could not submit SOS request.",
        });
        return;
      }
      const created: EmergencyRequest = await response.json();
      setSosRequests((prev) => [created, ...prev]);
      setSosNotes("");
      setSosNotice({
        type: "success",
        text: "SOS request saved with live GPS coordinates!",
      });
    } catch {
      setSosNotice({
        type: "error",
        text: "Unable to connect right now. Please try again in a moment.",
      });
    } finally {
      setSosBusy(false);
    }
  };

  const handleSosStatus = async (
    requestId: number,
    status: "active" | "resolved" | "cancelled"
  ) => {
    try {
      const response = await authFetch(`/emergency/${requestId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setSosNotice({ type: "error", text: body?.detail || "Could not update SOS status." });
        return;
      }
      const updated: EmergencyRequest = await response.json();
      setSosRequests((prev) =>
        prev.map((r) => (r.id === requestId ? updated : r))
      );
      if (
        (status === "resolved" || status === "cancelled") &&
        activeSosIdRef.current === requestId
      ) {
        stopLiveSharing();
      }
    } catch {
      setSosNotice({ type: "error", text: "Could not update SOS status." });
    }
  };

  const handleDeleteSos = async (requestId: number) => {
    try {
      const response = await authFetch(`/emergency/${requestId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setSosNotice({ type: "error", text: body?.detail || "Could not delete SOS request." });
        return;
      }
      setSosRequests((prev) => prev.filter((r) => r.id !== requestId));
    } catch {
      setSosNotice({ type: "error", text: "Could not delete SOS request." });
    }
  };

  const copyLink = async (key: string, url: string) => {
    await Clipboard.setStringAsync(url);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
  };

  const renderSubView = () => {
    if (activeTab === "bidding") {
      return (
        <View style={styles.subCard}>
          <Pressable onPress={() => setActiveTab("dashboard")}>
            <Text style={styles.smallBtnText}>â† Back to Dashboard</Text>
          </Pressable>
          <Text style={styles.subTitle}>Service Requests</Text>

          <View style={{ flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#e5ecea" }}>
            <Pressable
              onPress={() => setRequestTab("new")}
              style={{
                flex: 1,
                paddingVertical: 12,
                alignItems: "center",
                borderBottomWidth: requestTab === "new" ? 3 : 0,
                borderBottomColor: "#00b876",
              }}
            >
              <Text
                style={{
                  fontWeight: requestTab === "new" ? "800" : "600",
                  color: requestTab === "new" ? "#0b1730" : "#475569",
                }}
              >
                New Request
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setRequestTab("list")}
              style={{
                flex: 1,
                paddingVertical: 12,
                alignItems: "center",
                borderBottomWidth: requestTab === "list" ? 3 : 0,
                borderBottomColor: "#00b876",
              }}
            >
              <Text
                style={{
                  fontWeight: requestTab === "list" ? "800" : "600",
                  color: requestTab === "list" ? "#0b1730" : "#475569",
                }}
              >
                My Requests ({displayedRequests.length})
              </Text>
            </Pressable>
          </View>

          {requestTab === "new" ? (
            <View style={{ gap: 10, paddingTop: 6 }}>
              <Text style={styles.inputLabel}>Vehicle</Text>
              <Pressable
                style={[
                  styles.textInput,
                  {
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  },
                ]}
                onPress={() => setPickerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Select vehicle"
              >
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <View
                    style={[
                      styles.evDot,
                      { backgroundColor: selectedEv.color },
                    ]}
                  />
                  <Text
                    style={{
                      fontSize: 13.5,
                      fontWeight: "600",
                      color: "#0f172a",
                    }}
                  >
                    {selectedEv.name}
                    {selectedEv.plateNumber
                      ? ` Â· ${selectedEv.plateNumber}`
                      : ""}
                  </Text>
                </View>
                <ChevronDownIcon />
              </Pressable>

              <Text style={styles.inputLabel}>Issue Title</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Brakes making noise"
                placeholderTextColor="#9aa7b0"
                value={issueTitle}
                onChangeText={setIssueTitle}
              />

              <Text style={styles.inputLabel}>Category</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {ISSUE_CATEGORIES.map((cat) => (
                  <Pressable
                    key={cat.value}
                    style={[
                      styles.selectChip,
                      issueCategory === cat.value && styles.selectChipActive,
                    ]}
                    onPress={() => {
                      setIssueCategory(cat.value);
                      setIssueOffer(String(cat.defaultBudget));
                    }}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        issueCategory === cat.value &&
                          styles.selectChipTextActive,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <View style={styles.twoCol}>
                <View style={styles.flex}>
                  <Text style={styles.inputLabel}>
                    Budget (PKR) Â· Min.{" "}
                    {(
                      ISSUE_CATEGORIES.find((c) => c.value === issueCategory)
                        ?.minBudget ?? 1000
                    ).toLocaleString()}
                  </Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="Enter amount"
                    placeholderTextColor="#9aa7b0"
                    keyboardType="numeric"
                    value={issueOffer}
                    onChangeText={setIssueOffer}
                  />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.inputLabel}>City / Area</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="e.g. Model Town, Lahore"
                    placeholderTextColor="#9aa7b0"
                    value={issueLocation}
                    onChangeText={setIssueLocation}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Issue Description</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Describe the problem..."
                placeholderTextColor="#9aa7b0"
                value={issueDesc}
                onChangeText={setIssueDesc}
                multiline
                textAlignVertical="top"
              />

              {issueNotice && (
                <View
                  style={
                    issueNotice.type === "success"
                      ? styles.okBox
                      : styles.errBox
                  }
                >
                  <Text
                    style={
                      issueNotice.type === "success"
                        ? styles.okText
                        : styles.errText
                    }
                  >
                    {issueNotice.text}
                  </Text>
                </View>
              )}

              <Pressable
                style={[styles.ctaPrimary, issueBusy && styles.disabled]}
                onPress={() => void handleCreateIssue()}
                disabled={issueBusy}
              >
                {issueBusy ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.ctaPrimaryText}>
                    Submit Service Request
                  </Text>
                )}
              </Pressable>
            </View>
          ) : (
            <View style={{ gap: 10, paddingTop: 4 }}>
              {issues.length === 0 && garageLoaded ? (
                <Text style={styles.previewHint}>
                  Showing sample requests. Your real requests will appear here after you post one.
                </Text>
              ) : null}
              {displayedRequests.map((issue) => (
                <View key={issue.id} style={styles.listCard}>
                  <View style={styles.listTop}>
                    <Text style={styles.listTitle}>{issue.title}</Text>
                    <View style={styles.statusPill}>
                      <Text style={styles.statusPillText}>
                        {formatIssueStatus(issue.status)}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.listMeta}>
                    {issue.vehicle_name || selectedEv.name} Â· {issue.location}
                  </Text>
                  <Text style={styles.listDesc}>
                    Budget PKR {(issue.offer_pkr ?? 0).toLocaleString()}
                  </Text>
                  <Pressable
                    style={[
                      styles.smallBtn,
                      { alignSelf: "flex-start", borderColor: "#28b67a" },
                    ]}
                    onPress={() => setSelectedRequest(issue)}
                  >
                    <Text style={[styles.smallBtnText, { color: "#0f7a4d" }]}>
                      View Details
                    </Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

          <Modal
            visible={selectedRequest !== null}
            transparent
            animationType="fade"
            onRequestClose={() => setSelectedRequest(null)}
          >
            <View style={styles.modalBackdrop}>
              <View style={styles.modalCard}>
                {selectedRequest && (
                  <>
                    <View style={styles.listTop}>
                      <Text style={styles.modalTitle}>
                        {selectedRequest.title}
                      </Text>
                      <View style={styles.statusPill}>
                        <Text style={styles.statusPillText}>
                          {formatIssueStatus(selectedRequest.status)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.listMeta}>
                      {selectedRequest.vehicle_name || selectedEv.name} Â·{" "}
                      {selectedRequest.location}
                    </Text>
                    <Text style={styles.listDesc}>
                      Budget PKR{" "}
                      {(selectedRequest.offer_pkr ?? 0).toLocaleString()}
                    </Text>
                    <Text style={styles.listDesc}>
                      {selectedRequest.description}
                    </Text>
                    {selectedRequest.id > 0 && (
                      <View style={styles.actionRow}>
                        {selectedRequest.status === "open" ? (
                          <>
                            <Pressable
                              style={styles.smallBtn}
                              onPress={() => {
                                void handleIssueStatus(
                                  selectedRequest.id,
                                  "resolved"
                                );
                                setSelectedRequest(null);
                              }}
                            >
                              <Text style={styles.smallBtnText}>
                                Mark Completed
                              </Text>
                            </Pressable>
                            <Pressable
                              style={styles.smallBtn}
                              onPress={() => {
                                void handleIssueStatus(
                                  selectedRequest.id,
                                  "cancelled"
                                );
                                setSelectedRequest(null);
                              }}
                            >
                              <Text style={styles.smallBtnText}>Cancel</Text>
                            </Pressable>
                          </>
                        ) : (
                          <Pressable
                            style={styles.smallBtn}
                            onPress={() => {
                              void handleIssueStatus(
                                selectedRequest.id,
                                "open"
                              );
                              setSelectedRequest(null);
                            }}
                          >
                            <Text style={styles.smallBtnText}>Reopen</Text>
                          </Pressable>
                        )}
                        <Pressable
                          style={[styles.smallBtn, styles.smallBtnDanger]}
                          onPress={() => {
                            void handleDeleteIssue(selectedRequest.id);
                            setSelectedRequest(null);
                          }}
                        >
                          <Text style={styles.smallBtnDangerText}>Delete</Text>
                        </Pressable>
                      </View>
                    )}
                    <Pressable
                      style={styles.ctaPrimary}
                      onPress={() => setSelectedRequest(null)}
                    >
                      <Text style={styles.ctaPrimaryText}>Close</Text>
                    </Pressable>
                  </>
                )}
              </View>
            </View>
          </Modal>
        </View>
      );
    }

    if (activeTab === "map") {
      return (
        <View style={styles.subCard}>
          <Text style={styles.kickerBadge}>CHARGING NETWORK</Text>
          <Text style={styles.subTitle}>Live GPS &amp; Charging Map</Text>
          <Text style={styles.subDesc}>
            Nearby fast chargers around {selectedEv.location}
          </Text>
          <View style={styles.listCard}>
            <Text style={styles.listTitle}>Model Town EV Hub (DC 60 kW)</Text>
            <Text style={styles.listDesc}>1.2 km Â· 2 of 3 CCS2 stalls free.</Text>
          </View>
          <View style={styles.listCard}>
            <Text style={styles.listTitle}>Gulberg Fast Charge (DC 120 kW)</Text>
            <Text style={styles.listDesc}>4.1 km Â· Open 24/7.</Text>
          </View>
          <View style={styles.listCard}>
            <Text style={styles.listTitle}>Packages Mall Station (AC 22 kW)</Text>
            <Text style={styles.listDesc}>5.6 km Â· Parking level B1.</Text>
          </View>
        </View>
      );
    }

    if (activeTab === "battery") {
      return (
        <View style={styles.subCard}>
          <Text style={styles.kickerBadge}>DIAGNOSTICS</Text>
          <Text style={styles.subTitle}>
            {selectedEv.name} Â· Battery SOH ({selectedEv.soh}%)
          </Text>
          <Text style={styles.subDesc}>
            {selectedEv.healthLabel} Â· {selectedEv.rangeKm} km estimated range
          </Text>
          <View style={styles.listCard}>
            <View style={styles.diagRow}>
              <ThermalSparkline />
              <View>
                <Text style={styles.diagLabel}>{t.thermalLabel}</Text>
                <Text style={styles.diagThermal}>{t.thermalStatus}</Text>
              </View>
            </View>
          </View>
          <View style={styles.listCard}>
            <View style={styles.diagRow}>
              <CoilSparkline />
              <View>
                <Text style={styles.diagLabel}>{t.coilLabel}</Text>
                <Text style={styles.diagCoil}>{t.coilStatus}</Text>
              </View>
            </View>
          </View>
        </View>
      );
    }

    if (activeTab === "inspection") {
      return (
        <View style={styles.subCard}>
          <Text style={styles.kickerBadge}>AI VISION</Text>
          <Text style={styles.subTitle}>AI Visual Fault Inspection</Text>
          <Text style={styles.subDesc}>
            Camera upload and AI fault screening will connect to your FastAPI
            AI service next.
          </Text>
        </View>
      );
    }

    return (
      <View style={styles.subCard}>
        <Text style={styles.kickerBadge}>SCHEDULE</Text>
        <Text style={styles.subTitle}>Service Reminders</Text>
        <Text style={styles.subDesc}>
          Upcoming maintenance for {selectedEv.name}
        </Text>
        <View style={styles.listCard}>
          <Text style={styles.listTitle}>Tire Rotation</Text>
          <Text style={styles.listDesc}>Every 10,000 km Â· Due in 1,800 km.</Text>
        </View>
        <View style={styles.listCard}>
          <Text style={styles.listTitle}>Battery Coolant Check</Text>
          <Text style={styles.listDesc}>Scheduled inspection in 3 months.</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Top Navbar */}
      <View style={styles.navbar}>
        <Pressable
          style={styles.navBrand}
          onPress={() => setActiveTab("dashboard")}
        >
          <BoltIcon size={22} />
          <Text style={styles.navBrandName}>EVCare</Text>
        </Pressable>

        <View style={styles.navRight}>
          <View style={styles.langToggle}>
            <Pressable
              style={[styles.langBtn, lang === "en" && styles.langBtnActive]}
              onPress={() => setLang("en")}
            >
              <Text
                style={[
                  styles.langText,
                  lang === "en" && styles.langTextActive,
                ]}
              >
                EN
              </Text>
            </Pressable>
            <Pressable
              style={[styles.langBtn, lang === "ur" && styles.langBtnActive]}
              onPress={() => setLang("ur")}
            >
              <Text
                style={[
                  styles.langText,
                  lang === "ur" && styles.langTextActive,
                ]}
              >
                Ø§Ø±Ø¯Ùˆ
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={[styles.sosBtn, activeSos && styles.sosBtnActive]}
            onPress={() => {
              setSosOpen(true);
              setSosNotice(null);
            }}
          >
            <Text
              style={[styles.sosBtnText, activeSos && styles.sosBtnTextActive]}
            >
              {activeSos ? "SOS!" : "SOS"}
            </Text>
          </Pressable>

          <Pressable
            style={styles.avatarBtn}
            onPress={() => setUserMenuOpen(true)}
          >
            <Text style={styles.avatarText}>{initials || "EV"}</Text>
          </Pressable>
        </View>
      </View>

      {/* Scrollable Tabs */}
      <View style={styles.tabBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabBar}
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <Pressable
                key={item.id}
                style={[styles.tabItem, active && styles.tabItemActive]}
                onPress={() => setActiveTab(item.id)}
              >
                {active && <View style={styles.tabDot} />}
                <Text
                  style={[styles.tabText, active && styles.tabTextActive]}
                >
                  {lang === "ur" ? item.ur : item.en}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {syncError ? (
          <View style={styles.warnBox}>
            <Text style={styles.warnText}>{syncError}</Text>
          </View>
        ) : null}

        {user.emailVerified === false ? (
          <View style={styles.warnBox}>
            <Text style={styles.warnText}>
              {verifyNotice ||
                "Please verify your email address. Check your inbox for the verification link."}
            </Text>
            <Pressable
              style={styles.smallBtn}
              disabled={verifyBusy}
              onPress={async () => {
                if (!auth.currentUser) return;
                setVerifyBusy(true);
                try {
                  await sendEmailVerification(auth.currentUser);
                  setVerifyNotice("Verification email sent. Please check your inbox.");
                } catch {
                  setVerifyNotice("Could not send verification email. Please try again later.");
                } finally {
                  setVerifyBusy(false);
                }
              }}
            >
              <Text style={styles.smallBtnText}>
                {verifyBusy ? "Sending..." : "Resend verification email"}
              </Text>
            </Pressable>
          </View>
        ) : null}

        {garageLoading ? (
          <View style={styles.loadBox}>
            <ActivityIndicator size="small" color="#00c389" />
            <Text style={styles.loadText}>Loading your saved garage...</Text>
          </View>
        ) : null}

        {garageError ? (
          <View style={styles.garageErrorBox}>
            <Text style={styles.garageErrorText}>{garageError}</Text>
            <Pressable
              style={styles.smallBtn}
              onPress={() => setGarageRefreshKey((key) => key + 1)}
            >
              <Text style={styles.smallBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.quickLinks}>
          {(user.role === "mechanic" || user.role === "service_center") ? (
            <Pressable
              style={styles.quickLinkBtn}
              onPress={() => router.push("/mechanic-requests")}
            >
              <Text style={styles.quickLinkText}>Mechanic Requests</Text>
            </Pressable>
          ) : user.role === "partner" ? (
            <>
              <Pressable
                style={styles.quickLinkBtn}
                onPress={() => router.push("/partner-dashboard")}
              >
                <Text style={styles.quickLinkText}>Partner Dashboard</Text>
              </Pressable>
              <Pressable
                style={styles.quickLinkBtn}
                onPress={() => router.push("/partner-garage")}
              >
                <Text style={styles.quickLinkText}>Register Garage</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                style={styles.quickLinkBtn}
                onPress={() => router.push("/request-mechanic")}
              >
                <Text style={styles.quickLinkText}>Request Mechanic</Text>
              </Pressable>
              <Pressable
                style={styles.quickLinkBtn}
                onPress={() => router.push("/tracking")}
              >
                <Text style={styles.quickLinkText}>Track Requests</Text>
              </Pressable>
              <Pressable
                style={styles.quickLinkBtn}
                onPress={() => router.push("/partner-matching")}
              >
                <Text style={styles.quickLinkText}>Find Partners</Text>
              </Pressable>
            </>
          )}
        </View>

        {activeTab === "dashboard" ? (
          <>
            {/* Hero Section */}
            <View style={styles.heroBadge}>
              <BoltIcon size={12} />
              <Text style={styles.heroBadgeText}>{t.badge}</Text>
            </View>

            <Text style={styles.heroTitle}>
              {lang === "ur"
                ? `Ø¢Ù¾ Ú©ÛŒ ${selectedEv.name} ${t.readySuffix}`
                : `Your ${selectedEv.name} is Ready for the Road`}
            </Text>

            <Text style={styles.heroSub}>{t.heroSub}</Text>

            <View style={styles.ctaRow}>
              <Pressable
                style={styles.ctaPrimary}
                onPress={() => setActiveTab("bidding")}
              >
                <CarIcon size={16} color="#ffffff" />
                <Text style={styles.ctaPrimaryText}>{t.postBid}</Text>
              </Pressable>

              <Pressable
                style={styles.ctaOutline}
                onPress={() => setActiveTab("map")}
              >
                <PinIcon size={16} color="#1e293b" />
                <Text style={styles.ctaOutlineText}>{t.findChargers}</Text>
              </Pressable>
            </View>

            {/* Active Offer / Request Banner */}
            <View style={styles.offerBar}>
              <View style={styles.flex}>
                {latestOpenIssue ? (
                  <>
                    <Text style={styles.offerTitle}>
                      Active Request: {latestOpenIssue.title}
                    </Text>
                    <Text style={styles.offerSub}>
                      {latestOpenIssue.offer_pkr !== null
                        ? `PKR ${latestOpenIssue.offer_pkr.toLocaleString()} Â· `
                        : ""}
                      {latestOpenIssue.location} Â·{" "}
                      {latestOpenIssue.status.toUpperCase()}
                    </Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.offerTitle}>
                      No active service request yet
                    </Text>
                    <Text style={styles.offerSub}>
                      Submit an issue to find certified EV mechanics nearby.
                    </Text>
                  </>
                )}
              </View>
              <Pressable
                style={styles.offerBtn}
                onPress={() => setActiveTab("bidding")}
              >
                <Text style={styles.offerBtnText}>
                  {latestOpenIssue ? "View â†’" : "Post â†’"}
                </Text>
              </Pressable>
            </View>

            {/* EV Selector Row */}
            <View style={styles.selectorRow}>
              <View style={styles.langToggle}>
                <Pressable
                  style={[
                    styles.langBtn,
                    vehicleCategory === "car" && {
                      backgroundColor: "#00c389",
                    },
                  ]}
                  onPress={() => switchVehicleCategory("car")}
                >
                  <Text
                    style={[
                      styles.langText,
                      vehicleCategory === "car" && { color: "#ffffff" },
                    ]}
                  >
                    EV Car
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.langBtn,
                    vehicleCategory === "scooter" && {
                      backgroundColor: "#00c389",
                    },
                  ]}
                  onPress={() => switchVehicleCategory("scooter")}
                >
                  <Text
                    style={[
                      styles.langText,
                      vehicleCategory === "scooter" && { color: "#ffffff" },
                    ]}
                  >
                    EV Scooter
                  </Text>
                </Pressable>
              </View>

              <Pressable
                style={styles.evTrigger}
                onPress={() => setPickerOpen(true)}
              >
                <View
                  style={[styles.evDot, { backgroundColor: selectedEv.color }]}
                />
                <Text style={styles.evTriggerText}>{selectedEv.name}</Text>
                <ChevronDownIcon />
              </Pressable>

              <View style={styles.locPill}>
                <Text style={styles.locText}>{selectedEv.location}</Text>
              </View>

              {!hasSavedVehicles && garageLoaded && (
                <View style={styles.previewTag}>
                  <Text style={styles.previewTagText}>Preview Garage</Text>
                </View>
              )}
            </View>

            {/* Battery SOH Animated Floating Card */}
            <View style={styles.sohCard}>
              <BatterySohRing soh={selectedEv.soh} />
              <View style={styles.flex}>
                <View style={styles.sohTitleRow}>
                  <Text style={styles.sohTitle}>{t.batteryTitle}</Text>
                  <View style={styles.livePill}>
                    <LivePulseDot />
                    <Text style={styles.liveText}>LIVE</Text>
                  </View>
                </View>
                <Text style={styles.sohSub}>{t.batterySub}</Text>
                <View style={styles.rangePill}>
                  <Text style={styles.rangeText}>
                    {selectedEv.healthLabel} Â· {selectedEv.rangeKm} km range
                  </Text>
                </View>
              </View>
            </View>

            {/* 2D Raster Vehicle Graphic */}
            <View style={styles.carStage}>
              <Image
                source={VEHICLE_ASSETS[selectedEv.imageKey].source}
                style={styles.carImg}
                resizeMode="contain"
              />
            </View>

            {/* Smart Diagnostics Animated Card */}
            <View style={styles.diagCard}>
              <Text style={styles.diagTitle}>{t.diagTitle}</Text>
              <View style={styles.diagRow}>
                <ThermalSparkline />
                <View>
                  <Text style={styles.diagLabel}>{t.thermalLabel}</Text>
                  <Text style={styles.diagThermal}>{t.thermalStatus}</Text>
                </View>
              </View>
              <View style={styles.diagDivider} />
              <View style={styles.diagRow}>
                <CoilSparkline />
                <View>
                  <Text style={styles.diagLabel}>{t.coilLabel}</Text>
                  <Text style={styles.diagCoil}>{t.coilStatus}</Text>
                </View>
              </View>
              <View style={styles.diagFooter}>
                <LivePulseDot />
                <Text style={styles.diagFooterText}>{t.telemetry}</Text>
              </View>
            </View>

            {/* Smart Mobility Tools */}
            <Text style={styles.sectionKicker}>{t.toolsKicker}</Text>

            <View style={styles.toolCard}>
              <View style={styles.toolIconBox}>
                <CarIcon size={20} color="#00c389" />
              </View>
              <Text style={styles.toolTitle}>Find Mechanic</Text>
              <Text style={styles.toolDesc}>
                Propose your own repair budget in PKR and compare live
                counter-offers from nearby EV mechanics.
              </Text>
              <Pressable onPress={() => setActiveTab("bidding")}>
                <Text style={styles.toolLink}>Open Bidding â†’</Text>
              </Pressable>
            </View>

            <View style={styles.toolCard}>
              <View style={styles.toolIconBox}>
                <ScanIcon size={20} color="#00c389" />
              </View>
              <Text style={styles.toolTitle}>AI Visual Fault Inspection</Text>
              <Text style={styles.toolDesc}>
                Upload a photo of brakes, tires, or under-hood wiring for
                instant AI diagnostics.
              </Text>
              <Pressable onPress={() => setActiveTab("inspection")}>
                <Text style={styles.toolLink}>Scan Photo â†’</Text>
              </Pressable>
            </View>

            <View style={styles.toolCard}>
              <View style={styles.toolIconBox}>
                <PinIcon size={20} color="#00c389" />
              </View>
              <Text style={styles.toolTitle}>Live GPS &amp; Charging Map</Text>
              <Text style={styles.toolDesc}>
                Track your assigned mobile mechanic ETA and reserve fast
                chargers across Pakistan.
              </Text>
              <Pressable onPress={() => setActiveTab("map")}>
                <Text style={styles.toolLink}>Open Map â†’</Text>
              </Pressable>
            </View>
          </>
        ) : (
          renderSubView()
        )}
      </ScrollView>

      {/* EV Picker Modal */}
      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPickerOpen(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {vehicleCategory === "scooter"
                ? "Select EV Scooter"
                : "Select EV Car"}
            </Text>
            <View style={[styles.langToggle, { alignSelf: "flex-start" }]}>
              <Pressable
                style={[
                  styles.langBtn,
                  vehicleCategory === "car" && { backgroundColor: "#00c389" },
                ]}
                onPress={() => switchVehicleCategory("car")}
              >
                <Text
                  style={[
                    styles.langText,
                    vehicleCategory === "car" && { color: "#ffffff" },
                  ]}
                >
                  EV Car
                </Text>
              </Pressable>
              <Pressable
                style={[
                  styles.langBtn,
                  vehicleCategory === "scooter" && {
                    backgroundColor: "#00c389",
                  },
                ]}
                onPress={() => switchVehicleCategory("scooter")}
              >
                <Text
                  style={[
                    styles.langText,
                    vehicleCategory === "scooter" && { color: "#ffffff" },
                  ]}
                >
                  EV Scooter
                </Text>
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 340 }}>
              {activeList.map((ev) => (
                <View
                  key={ev.id}
                  style={[styles.pickerRow, { marginBottom: 6 }]}
                >
                  <Pressable
                    style={[
                      styles.pickerItem,
                      ev.id === selectedEv.id && styles.pickerItemActive,
                    ]}
                    onPress={() => {
                      setSelectedId(ev.id);
                      setIssueVehicleId(ev.serverId ? String(ev.serverId) : "");
                      if (!issueLocation.trim()) {
                        setIssueLocation(ev.location);
                      }
                      setPickerOpen(false);
                    }}
                  >
                    <View
                      style={[styles.evDot, { backgroundColor: ev.color }]}
                    />
                    <Text style={styles.pickerText}>{ev.name}</Text>
                    {ev.id === selectedEv.id && (
                      <Text style={styles.checkEmerald}>âœ“</Text>
                    )}
                  </Pressable>
                  {ev.serverId && (
                    <Pressable
                      style={styles.delBtn}
                      onPress={() => void handleDeleteVehicle(ev)}
                    >
                      <Text style={styles.delBtnText}>Ã—</Text>
                    </Pressable>
                  )}
                </View>
              ))}
            </ScrollView>
            <Pressable
              style={[styles.ctaPrimary, { marginTop: 8 }]}
              onPress={() => {
                setPickerOpen(false);
                setEvError("");
                setAddEvOpen(true);
              }}
            >
              <Text style={styles.ctaPrimaryText}>+ {t.addEv}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* User Profile / Sign Out Modal */}
      <Modal
        visible={userMenuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setUserMenuOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setUserMenuOpen(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{user.displayName}</Text>
            <Text style={styles.subDesc}>{user.email}</Text>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText}>{user.roleLabel}</Text>
            </View>
            {user.phone ? (
              <Text style={[styles.subDesc, { marginTop: 6 }]}>
                {user.phone}
              </Text>
            ) : null}
            <Pressable
              style={[styles.signOutBtn, { marginTop: 14 }]}
              onPress={() => {
                setUserMenuOpen(false);
                onSignOut();
              }}
            >
              <Text style={styles.signOutText}>Sign Out</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* Add EV Modal */}
      <Modal
        visible={addEvOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setAddEvOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScrollCenter}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Add EV to Your Garage</Text>

              <View style={[styles.langToggle, { alignSelf: "flex-start" }]}>
                <Pressable
                  style={[
                    styles.langBtn,
                    newEvCategory === "car" && { backgroundColor: "#00c389" },
                  ]}
                  onPress={() => {
                    setNewEvCategory("car");
                    setNewEvStyle("byd-atto-3");
                    setNewEvRange("410");
                  }}
                >
                  <Text
                    style={[
                      styles.langText,
                      newEvCategory === "car" && { color: "#ffffff" },
                    ]}
                  >
                    EV Car
                  </Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.langBtn,
                    newEvCategory === "scooter" && {
                      backgroundColor: "#00c389",
                    },
                  ]}
                  onPress={() => {
                    setNewEvCategory("scooter");
                    setNewEvStyle("crown");
                    setNewEvRange("100");
                  }}
                >
                  <Text
                    style={[
                      styles.langText,
                      newEvCategory === "scooter" && { color: "#ffffff" },
                    ]}
                  >
                    EV Scooter
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.inputLabel}>Vehicle Model</Text>
              <TextInput
                style={styles.textInput}
                placeholder={
                  newEvCategory === "scooter"
                    ? "e.g., Crown, Crown Pro, EEV S1"
                    : "e.g., BYD Atto 3"
                }
                placeholderTextColor="#9aa7b0"
                value={newEvName}
                onChangeText={setNewEvName}
              />

              <Text style={styles.inputLabel}>Vehicle Graphic Style</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {(Object.keys(VEHICLE_ASSETS) as ImageKey[])
                  .filter((key) => VEHICLE_ASSETS[key].type === newEvCategory)
                  .map((key) => (
                    <Pressable
                      key={key}
                      style={[
                        styles.selectChip,
                        newEvStyle === key && styles.selectChipActive,
                      ]}
                      onPress={() => setNewEvStyle(key)}
                    >
                      <Text
                        style={[
                          styles.selectChipText,
                          newEvStyle === key && styles.selectChipTextActive,
                        ]}
                      >
                        {VEHICLE_ASSETS[key].label}
                      </Text>
                    </Pressable>
                  ))}
              </ScrollView>

              <View style={styles.twoCol}>
                <View style={styles.flex}>
                  <Text style={styles.inputLabel}>Year</Text>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    value={newEvYear}
                    onChangeText={setNewEvYear}
                  />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.inputLabel}>Plate (Optional)</Text>
                  <TextInput
                    style={styles.textInput}
                    placeholder="LEA-25-123"
                    placeholderTextColor="#9aa7b0"
                    value={newEvPlate}
                    onChangeText={setNewEvPlate}
                  />
                </View>
              </View>

              <View style={styles.twoCol}>
                <View style={styles.flex}>
                  <Text style={styles.inputLabel}>Range (km)</Text>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    value={newEvRange}
                    onChangeText={setNewEvRange}
                  />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.inputLabel}>Battery SOH (%)</Text>
                  <TextInput
                    style={styles.textInput}
                    keyboardType="numeric"
                    value={newEvSoh}
                    onChangeText={setNewEvSoh}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>City / Area</Text>
              <TextInput
                style={styles.textInput}
                value={newEvLocation}
                onChangeText={setNewEvLocation}
              />

              {evError ? (
                <View style={styles.errBox}>
                  <Text style={styles.errText}>{evError}</Text>
                </View>
              ) : null}

              <View style={styles.twoCol}>
                <Pressable
                  style={[styles.ctaOutline, styles.flex]}
                  onPress={() => setAddEvOpen(false)}
                >
                  <Text style={styles.ctaOutlineText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.ctaPrimary,
                    styles.flex,
                    evBusy && styles.disabled,
                  ]}
                  onPress={() => void handleAddVehicle()}
                  disabled={evBusy}
                >
                  {evBusy ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.ctaPrimaryText}>Save EV</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Emergency SOS & Live GPS Modal */}
      <Modal
        visible={sosOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setSosOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <ScrollView contentContainerStyle={styles.modalScrollCenter}>
            <View style={styles.modalCard}>
              <Text style={[styles.modalTitle, { color: "#b91c1c" }]}>
                Emergency Assistance &amp; Live GPS
              </Text>
              <Text style={styles.subDesc}>
                Vehicle: {selectedEv.name} ({selectedEv.location}). {gpsStatus}
              </Text>

              <View style={styles.helplineRow}>
                <View style={styles.helplineChip}>
                  <Text style={styles.helplineText}>Rescue: 1122</Text>
                </View>
                <View style={styles.helplineChip}>
                  <Text style={styles.helplineText}>Motorway: 130</Text>
                </View>
                <View style={styles.helplineChip}>
                  <Text style={styles.helplineText}>Police: 15</Text>
                </View>
              </View>

              {gpsCoords && (
                <View style={styles.okBox}>
                  <Text style={styles.okText}>
                    GPS: {gpsCoords.lat}, {gpsCoords.lng}
                    {gpsCoords.accuracy !== null
                      ? ` (Â±${gpsCoords.accuracy} m)`
                      : ""}
                  </Text>
                  <View style={styles.actionRow}>
                    <Pressable
                      style={styles.smallBtn}
                      onPress={() =>
                        void copyLink(
                          "curr",
                          `https://www.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}`
                        )
                      }
                    >
                      <Text style={styles.smallBtnText}>
                        {copiedKey === "curr" ? "Copied!" : "Copy Link"}
                      </Text>
                    </Pressable>
                    <Pressable
                      style={styles.smallBtn}
                      onPress={() =>
                        void Linking.openURL(
                          `https://www.google.com/maps?q=${gpsCoords.lat},${gpsCoords.lng}`
                        )
                      }
                    >
                      <Text style={styles.smallBtnText}>Open Map</Text>
                    </Pressable>
                  </View>
                </View>
              )}

              <View style={styles.twoCol}>
                <Pressable
                  style={[styles.ctaOutline, styles.flex]}
                  onPress={() => void captureGps()}
                >
                  <Text style={styles.ctaOutlineText}>Capture GPS</Text>
                </Pressable>
                <Pressable
                  style={[
                    liveSharing ? styles.signOutBtn : styles.ctaPrimary,
                    styles.flex,
                  ]}
                  onPress={() => void toggleLiveSharing()}
                >
                  <Text
                    style={
                      liveSharing ? styles.signOutText : styles.ctaPrimaryText
                    }
                  >
                    {liveSharing ? "Stop Live" : "Live Share"}
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.inputLabel}>Emergency Type</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                {EMERGENCY_TYPES.map((et) => (
                  <Pressable
                    key={et.value}
                    style={[
                      styles.selectChip,
                      sosType === et.value && styles.selectChipActive,
                    ]}
                    onPress={() => setSosType(et.value)}
                  >
                    <Text
                      style={[
                        styles.selectChipText,
                        sosType === et.value && styles.selectChipTextActive,
                      ]}
                    >
                      {et.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.inputLabel}>Contact Number</Text>
              <TextInput
                style={styles.textInput}
                placeholder="+92 3XX XXXXXXX"
                placeholderTextColor="#9aa7b0"
                keyboardType="phone-pad"
                value={sosPhone}
                onChangeText={setSosPhone}
              />

              <Text style={styles.inputLabel}>Details (Optional)</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Landmark, battery level, or safety note..."
                placeholderTextColor="#9aa7b0"
                value={sosNotes}
                onChangeText={setSosNotes}
                multiline
              />

              {sosNotice && (
                <View
                  style={
                    sosNotice.type === "success"
                      ? styles.okBox
                      : sosNotice.type === "warning"
                        ? styles.warnBox
                        : styles.errBox
                  }
                >
                  <Text
                    style={
                      sosNotice.type === "success"
                        ? styles.okText
                        : sosNotice.type === "warning"
                          ? styles.warnText
                          : styles.errText
                    }
                  >
                    {sosNotice.text}
                  </Text>
                </View>
              )}

              <View style={styles.twoCol}>
                <Pressable
                  style={[styles.ctaOutline, styles.flex]}
                  onPress={() => setSosOpen(false)}
                >
                  <Text style={styles.ctaOutlineText}>Close</Text>
                </Pressable>
                <Pressable
                  style={[
                    styles.sosSubmitBtn,
                    styles.flex,
                    sosBusy && styles.disabled,
                  ]}
                  onPress={() => void handleSendSos()}
                  disabled={sosBusy}
                >
                  {sosBusy ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.ctaPrimaryText}>Send SOS</Text>
                  )}
                </Pressable>
              </View>

              {sosRequests.length > 0 && (
                <View style={{ marginTop: 8 }}>
                  <Text style={styles.panelTitle}>
                    Your Emergency Requests ({sosRequests.length})
                  </Text>
                  {sosRequests.map((req) => (
                    <View key={req.id} style={styles.listCard}>
                      <View style={styles.listTop}>
                        <Text style={styles.listTitle}>
                          {EMERGENCY_TYPES.find(
                            (x) => x.value === req.emergency_type
                          )?.label || req.emergency_type}
                        </Text>
                        <View style={styles.statusPill}>
                          <Text style={styles.statusPillText}>
                            {req.status.toUpperCase()}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.listMeta}>
                        {req.latitude}, {req.longitude}
                        {req.accuracy_meters !== null
                          ? ` (Â±${req.accuracy_meters} m)`
                          : ""}
                      </Text>
                      <View style={styles.actionRow}>
                        <Pressable
                          style={styles.smallBtn}
                          onPress={() =>
                            void copyLink(`req-${req.id}`, req.maps_url)
                          }
                        >
                          <Text style={styles.smallBtnText}>
                            {copiedKey === `req-${req.id}`
                              ? "Copied!"
                              : "Copy GPS"}
                          </Text>
                        </Pressable>
                        <Pressable
                          style={styles.smallBtn}
                          onPress={() => void Linking.openURL(req.maps_url)}
                        >
                          <Text style={styles.smallBtnText}>Open Map</Text>
                        </Pressable>
                        {(req.status === "active" ||
                          req.status === "dispatched") && (
                          <Pressable
                            style={styles.smallBtn}
                            onPress={() =>
                              void handleSosStatus(req.id, "resolved")
                            }
                          >
                            <Text style={styles.smallBtnText}>Resolve</Text>
                          </Pressable>
                        )}
                        <Pressable
                          style={[styles.smallBtn, styles.smallBtnDanger]}
                          onPress={() => void handleDeleteSos(req.id)}
                        >
                          <Text style={styles.smallBtnDangerText}>Delete</Text>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </ScrollView>
        </View>
      </Modal>

      <Text style={styles.hiddenHint}>{firstName}</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#f6fbf9" },
  flex: { flex: 1 },
  hiddenHint: { display: "none" },
  navbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e6efec",
  },
  navBrand: { flexDirection: "row", alignItems: "center", gap: 6 },
  navBrandName: { fontSize: 19, fontWeight: "800", color: "#0f172a" },
  navRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  langToggle: {
    flexDirection: "row",
    backgroundColor: "#f1f6f4",
    borderRadius: 999,
    padding: 2,
    borderWidth: 1,
    borderColor: "#dbe6e2",
  },
  langBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  langBtnActive: { backgroundColor: "#ffffff" },
  langText: { fontSize: 11, fontWeight: "700", color: "#5b6b73" },
  langTextActive: { color: "#0f172a" },
  sosBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#fff1f2",
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  sosBtnActive: { backgroundColor: "#dc2626", borderColor: "#b91c1c" },
  sosBtnText: { fontSize: 11, fontWeight: "800", color: "#dc2626" },
  sosBtnTextActive: { color: "#ffffff" },
  avatarBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: "#00c389",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#ffffff", fontSize: 12, fontWeight: "800" },
  tabBarWrap: {
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e6efec",
  },
  tabBar: { paddingHorizontal: 12, paddingVertical: 8, gap: 6 },
  tabItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  tabItemActive: { backgroundColor: "#e8faf3" },
  tabDot: { width: 6, height: 6, borderRadius: 999, backgroundColor: "#00c389" },
  tabText: { fontSize: 12.5, fontWeight: "600", color: "#5b6b73" },
  tabTextActive: { color: "#065f46", fontWeight: "700" },
  content: { padding: 16, paddingBottom: 38, gap: 14 },
  previewHint: { fontSize: 12, color: "#64748b", fontStyle: "italic" },
  quickLinks: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  loadBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#effaf6",
    borderWidth: 1,
    borderColor: "#c9efe2",
    borderRadius: 9,
    padding: 10,
  },
  loadText: { fontSize: 12.5, color: "#065f46", fontWeight: "600" },
  garageErrorBox: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 9,
    padding: 10,
    gap: 8,
    alignItems: "flex-start",
  },
  garageErrorText: { fontSize: 12.5, color: "#b91c1c" },
  quickLinkBtn: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d5e2de",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  quickLinkText: { fontSize: 12.5, fontWeight: "700", color: "#065f46" },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: "#ddf7ee",
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroBadgeText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.7,
    color: "#047857",
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: "800",
    lineHeight: 34,
    letterSpacing: -0.6,
    color: "#0f172a",
  },
  heroSub: { fontSize: 14, lineHeight: 21, color: "#55656d" },
  ctaRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  ctaPrimary: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 44,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: "#00c389",
  },
  ctaPrimaryText: { color: "#ffffff", fontSize: 13.5, fontWeight: "700" },
  ctaOutline: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    height: 44,
    paddingHorizontal: 15,
    borderRadius: 10,
    backgroundColor: "#ffffff",
    borderWidth: 1.5,
    borderColor: "#cbd9d4",
  },
  ctaOutlineText: { color: "#1e293b", fontSize: 13.5, fontWeight: "600" },
  offerBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 13,
    borderRadius: 12,
    backgroundColor: "#e8f8f2",
    borderWidth: 1,
    borderColor: "#c6eee0",
  },
  offerTitle: { fontSize: 13, fontWeight: "700", color: "#0f172a" },
  offerSub: { fontSize: 11.5, color: "#3f5550", marginTop: 2 },
  offerBtn: {
    backgroundColor: "#00c389",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  offerBtnText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  selectorRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  evTrigger: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 9,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#d5e2de",
  },
  evDot: { width: 10, height: 10, borderRadius: 999 },
  evTriggerText: { fontSize: 13, fontWeight: "700", color: "#0f172a" },
  locPill: {
    backgroundColor: "#eef4f2",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  locText: { fontSize: 11.5, fontWeight: "600", color: "#5b6b73" },
  previewTag: {
    backgroundColor: "#fffbeb",
    borderWidth: 1,
    borderColor: "#fde68a",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  previewTagText: { fontSize: 10.5, fontWeight: "700", color: "#92400e" },
  sohCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2ece9",
    padding: 14,
  },
  sohTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  sohTitle: { fontSize: 14, fontWeight: "800", color: "#0f172a" },
  livePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#e6fbf3",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  liveText: { fontSize: 9.5, fontWeight: "800", color: "#047857" },
  sohSub: { fontSize: 11.5, color: "#5b6b73", marginTop: 2 },
  rangePill: {
    alignSelf: "flex-start",
    backgroundColor: "#d8f6ea",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 5,
  },
  rangeText: { fontSize: 10.5, fontWeight: "700", color: "#047857" },
  carStage: { alignItems: "center", justifyContent: "center", paddingVertical: 4 },
  carImg: { width: "100%", height: 185 },
  diagCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e2ece9",
    padding: 15,
    gap: 10,
  },
  diagTitle: { fontSize: 14, fontWeight: "800", color: "#0f172a" },
  diagRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  diagDivider: { height: 1, backgroundColor: "#f0f5f3" },
  diagLabel: { fontSize: 11.5, color: "#64748b", fontWeight: "500" },
  diagThermal: { fontSize: 13.5, fontWeight: "800", color: "#059669" },
  diagCoil: { fontSize: 13.5, fontWeight: "800", color: "#0284c7" },
  diagFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f0f5f3",
  },
  diagFooterText: { fontSize: 11.5, fontWeight: "600", color: "#64748b" },
  sectionKicker: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#64748b",
  },
  toolCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e6efec",
    padding: 18,
    gap: 8,
  },
  toolIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#ebfbf5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  toolTitle: { fontSize: 16, fontWeight: "800", color: "#0f172a" },
  toolDesc: { fontSize: 13, lineHeight: 19, color: "#5b6b73" },
  toolLink: { fontSize: 13.5, fontWeight: "700", color: "#059669", marginTop: 4 },
  subCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e6efec",
    padding: 18,
    gap: 10,
  },
  kickerBadge: {
    alignSelf: "flex-start",
    backgroundColor: "#ddf7ee",
    color: "#047857",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: "hidden",
  },
  subTitle: { fontSize: 21, fontWeight: "800", color: "#0f172a" },
  subDesc: { fontSize: 13, lineHeight: 19, color: "#5b6b73" },
  panel: {
    backgroundColor: "#f8fbfa",
    borderWidth: 1,
    borderColor: "#e5eeeb",
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  panelTitle: { fontSize: 15, fontWeight: "800", color: "#0f172a" },
  inputLabel: { fontSize: 12, fontWeight: "600", color: "#334155" },
  textInput: {
    height: 42,
    borderWidth: 1,
    borderColor: "#dfe8e5",
    borderRadius: 9,
    paddingHorizontal: 12,
    backgroundColor: "#ffffff",
    color: "#0f172a",
    fontSize: 13.5,
  },
  textArea: { height: 82, paddingVertical: 10 },
  twoCol: { flexDirection: "row", gap: 10 },
  chipRow: { gap: 8, paddingVertical: 2 },
  selectChip: {
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#d5e2de",
    backgroundColor: "#ffffff",
  },
  selectChipActive: { backgroundColor: "#00c389", borderColor: "#00c389" },
  selectChipText: { fontSize: 12, fontWeight: "600", color: "#334155" },
  selectChipTextActive: { color: "#ffffff" },
  listCard: {
    backgroundColor: "#f8fbfa",
    borderWidth: 1,
    borderColor: "#e2ece9",
    borderRadius: 12,
    padding: 13,
    gap: 6,
    marginTop: 6,
  },
  listTop: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  listTitle: { flex: 1, fontSize: 14, fontWeight: "700", color: "#0f172a" },
  listMeta: { fontSize: 11.5, color: "#64748b" },
  listDesc: { fontSize: 12.5, lineHeight: 18, color: "#475569" },
  statusPill: {
    backgroundColor: "#ddf7ee",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPillText: { fontSize: 9.5, fontWeight: "800", color: "#047857" },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: 4 },
  smallBtn: {
    borderWidth: 1,
    borderColor: "#d5e2de",
    backgroundColor: "#ffffff",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 7,
  },
  smallBtnText: { fontSize: 11.5, fontWeight: "600", color: "#334155" },
  smallBtnDanger: { borderColor: "#fecaca", backgroundColor: "#fff5f5" },
  smallBtnDangerText: { fontSize: 11.5, fontWeight: "600", color: "#b91c1c" },
  warnBox: {
    backgroundColor: "#fffbeb",
    borderWidth: 1,
    borderColor: "#fde68a",
    borderRadius: 9,
    padding: 10,
  },
  warnText: { fontSize: 12.5, color: "#92400e" },
  okBox: {
    backgroundColor: "#ecfdf5",
    borderWidth: 1,
    borderColor: "#a7f3d0",
    borderRadius: 9,
    padding: 10,
    gap: 6,
  },
  okText: { fontSize: 12.5, color: "#065f46" },
  errBox: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 9,
    padding: 10,
  },
  errText: { fontSize: 12.5, color: "#b91c1c" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.45)",
    justifyContent: "center",
    padding: 16,
  },
  modalScrollCenter: { flexGrow: 1, justifyContent: "center" },
  modalCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 18,
    gap: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#0f172a" },
  pickerRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  pickerItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#e6efec",
  },
  pickerItemActive: { backgroundColor: "#e9faf3", borderColor: "#00c389" },
  pickerText: { flex: 1, fontSize: 14, fontWeight: "600", color: "#0f172a" },
  checkEmerald: { fontSize: 15, fontWeight: "800", color: "#047857" },
  delBtn: {
    width: 34,
    height: 38,
    borderRadius: 8,
    backgroundColor: "#fff5f5",
    borderWidth: 1,
    borderColor: "#fecaca",
    alignItems: "center",
    justifyContent: "center",
  },
  delBtnText: { fontSize: 18, fontWeight: "700", color: "#b91c1c" },
  rolePill: {
    alignSelf: "flex-start",
    backgroundColor: "#dff7ee",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginTop: 4,
  },
  rolePillText: { fontSize: 11.5, fontWeight: "700", color: "#047857" },
  signOutBtn: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#fecaca",
    backgroundColor: "#fff5f5",
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: { fontSize: 14, fontWeight: "700", color: "#b91c1c" },
  sosSubmitBtn: {
    height: 44,
    borderRadius: 10,
    backgroundColor: "#dc2626",
    alignItems: "center",
    justifyContent: "center",
  },
  helplineRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  helplineChip: {
    backgroundColor: "#fff1f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  helplineText: { fontSize: 11, fontWeight: "700", color: "#9f1239" },
  disabled: { opacity: 0.65 },
});





