import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  loadAppointments,
  updateAppointmentStatus,
} from "../lib/appointments";
import type { ScheduledAppointment } from "../lib/appointments";
import "./MechanicPortal.css";

interface MechanicPortalUser {
  displayName: string;
  email: string;
  photoURL?: string | null;
}

interface MechanicPortalProps {
  initialScreen?: Screen;
  user?: MechanicPortalUser;
  onRegistrationComplete?: () => void;
  onBackToOwnerAuth: () => void;
  onLogout?: () => void;
}

type Lang = "en" | "ur";

type PortalRole =
  | "independent"
  | "workshop_owner"
  | "workshop_manager"
  | "workshop_mechanic"
  | "master_mechanic"
  | "roadside_partner";

type Screen =
  | "login"
  | "register"
  | "reset"
  | "reset_preview"
  | "google_demo"
  | "wiz_mode"
  | "wiz_phone"
  | "wiz_otp"
  | "wiz_cnic"
  | "wiz_photo"
  | "wiz_learning"
  | "wiz_cert"
  | "wiz_ustad"
  | "wiz_workshop"
  | "wiz_vehicle"
  | "wiz_experience"
  | "wiz_city"
  | "wiz_tools"
  | "wiz_review"
  | "wiz_confirm"
  | "wiz_master"
  | "wiz_trial_result"
  | "wiz_reassess"
  | "wiz_admin_review"
  | "wiz_probation"
  | "wiz_verified"
  | "dashboard"
  | "roles"
  | "requests"
  | "appointments"
  | "current_job"
  | "earnings"
  | "dispatch"
  | "team"
  | "escalations"
  | "trials";

type JobStage =
  | "none"
  | "accepted"
  | "on_the_way"
  | "on_site"
  | "awaiting_approval"
  | "workshop_requested"
  | "completed"
  | "declined";

const ROLE_LABELS: Record<PortalRole, string> = {
  independent: "Independent mechanic",
  workshop_owner: "Workshop owner",
  workshop_manager: "Workshop manager",
  workshop_mechanic: "Workshop mechanic",
  master_mechanic: "Master mechanic",
  roadside_partner: "Roadside partner",
};

const WIZARD_STEPS = [
  "Phone verification",
  "Identity",
  "Training",
  "Skills & service area",
  "Application review",
  "In-person trial",
  "Approval",
];

const STORAGE_KEY = "evcare_mechanic_demo_v1";

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="4" width="18" height="17" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function BoltIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 2L4 14h7l-1 8 10-12h-7l1-8z" />
    </svg>
  );
}

function SpeakerIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 5L6 9H2v6h4l5 4V5z" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c1.5-4 14.5-4 16 0" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

function WrenchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.3 2.3-2-2 2.3-2.3z" />
    </svg>
  );
}

function CapIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 10L12 5 2 10l10 5 10-5z" />
      <path d="M6 12v5c3 2 9 2 12 0v-5" />
    </svg>
  );
}

function BriefcaseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

function WalletIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M16 12h.01" />
    </svg>
  );
}

function HelpIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 2-3 4" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 14" />
    </svg>
  );
}

function BatteryBoltIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="18" height="10" rx="2" />
      <line x1="22" y1="11" x2="22" y2="13" />
      <path d="M11 9.5l-2 2.5h2l-1 2.5 2-2.5h-2l1-2.5z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function DemoMap({ showRoute }: { showRoute: boolean }) {
  return (
    <div className="mp-map-wrap" aria-label="Demo location map">
      <svg className="mp-map-svg" viewBox="0 0 400 176" preserveAspectRatio="xMidYMid slice">
        {/* Base blocks */}
        <rect width="400" height="176" fill="#f0f0f0" />
        {/* Soft green parks */}
        <polygon points="0,36 72,22 86,68 0,88" fill="#d5ead8" />
        <polygon points="300,132 392,102 400,176 286,176" fill="#d5ead8" />
        {/* River */}
        <path
          d="M350,0 C318,44 336,72 308,118 C294,142 292,162 284,176"
          fill="none"
          stroke="#b8dfff"
          strokeWidth="16"
          strokeLinecap="round"
        />
        {/* Minor grid roads */}
        <g stroke="#ffffff" strokeWidth="5">
          <line x1="0" y1="54" x2="400" y2="26" />
          <line x1="0" y1="126" x2="400" y2="96" />
          <line x1="58" y1="0" x2="96" y2="176" />
          <line x1="168" y1="0" x2="210" y2="176" />
          <line x1="258" y1="0" x2="300" y2="176" />
          <line x1="0" y1="158" x2="400" y2="132" />
        </g>
        {/* Major roads */}
        <g stroke="#d3dbe3" strokeWidth="9" strokeLinecap="round">
          <line x1="108" y1="0" x2="146" y2="176" />
          <line x1="0" y1="98" x2="400" y2="62" />
          <line x1="0" y1="142" x2="275" y2="106" />
        </g>
        <path
          d="M275,106 L396,10"
          fill="none"
          stroke="#d3dbe3"
          strokeWidth="8"
          strokeLinecap="round"
        />

        {/* Route line when request is found */}
        {showRoute && (
          <>
            <path
              d="M150,114 L216,114 L268,68"
              fill="none"
              stroke="#007fff"
              strokeWidth="4.5"
              strokeDasharray="8 6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle
              cx="274"
              cy="62"
              r="24"
              fill="rgba(0, 127, 255, 0.18)"
              stroke="#007fff"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <g transform="translate(264, 48)">
              <path
                d="M10 0C5.6 0 2 3.6 2 8c0 5.6 8 13.2 8 13.2S18 13.6 18 8c0-4.4-3.6-8-8-8z"
                fill="#1e1e1e"
              />
              <circle cx="10" cy="8" r="3" fill="#ffffff" />
            </g>
          </>
        )}

        {/* User marker ("You") */}
        <g transform={showRoute ? "translate(142, 114)" : "translate(200, 100)"}>
          <circle r="22" fill="rgba(0, 123, 255, 0.22)" />
          <circle r="10" fill="#ffffff" />
          <circle r="7" fill="#007fff" />
          <rect x="-20" y="-42" width="40" height="20" rx="10" fill="#1e1e1e" />
          <text
            x="0"
            y="-28"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="10.5"
            fontWeight="700"
            fontFamily="Inter, Segoe UI, sans-serif"
          >
            You
          </text>
        </g>
      </svg>
      <span className="mp-map-badge">Demo map &amp; requests</span>
    </div>
  );
}

function ListenPill({ text, active, onSpeak }: { text: string; active: boolean; onSpeak: (t: string) => void }) {
  return (
    <button
      type="button"
      className={`mp-listen-pill ${active ? "speaking" : ""}`}
      onClick={() => onSpeak(text)}
    >
      <SpeakerIcon />
      <span>{active ? "Stop" : "Listen"}</span>
    </button>
  );
}

export default function MechanicPortal({
  initialScreen = "dashboard",
  user,
  onRegistrationComplete,
  onBackToOwnerAuth,
  onLogout,
}: MechanicPortalProps) {
  const [lang, setLang] = useState<Lang>("en");
  const [screen, setScreen] = useState<Screen>(initialScreen);
  const [helpOpen, setHelpOpen] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");

  // Auth reset state
  const [identifier, setIdentifier] = useState("");
  const [formErr, setFormErr] = useState("");

  // Wizard state (7 steps)
  const [regMode, setRegMode] = useState<"self" | "aloud" | "helper">("self");
  const [phone, setPhone] = useState("+92 300 0000000");
  const [otp, setOtp] = useState("");
  const [learning, setLearning] = useState<"Institute" | "With an ustad" | "Self-taught">("Institute");
  const [hasCert, setHasCert] = useState<"Yes" | "No">("Yes");
  const [hasUstad, setHasUstad] = useState<"Yes" | "No">("Yes");
  const [hasWorkshop, setHasWorkshop] = useState<"Yes" | "No">("Yes");
  const [vehicle, setVehicle] = useState("Electric bike or scooter");
  const [experience, setExperience] = useState("1–3 years");
  const [city, setCity] = useState("Lahore");
  const [tools, setTools] = useState("Hand tools and diagnostics");

  // Portal & role state
  const [role, setRole] = useState<PortalRole>("independent");
  const [appointments, setAppointments] = useState<ScheduledAppointment[]>(() =>
    loadAppointments()
  );

  useEffect(() => {
    const refresh = () => setAppointments(loadAppointments());
    window.addEventListener("focus", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const handleAppointmentDecision = (
    id: string,
    decision: "accepted" | "declined"
  ) => {
    setAppointments(updateAppointmentStatus(id, decision));
  };
  const [online, setOnline] = useState(false);
  const [locState, setLocState] = useState<
    "off" | "locating" | "searching" | "found" | "declined_searching"
  >("off");
  const [locationLabel, setLocationLabel] = useState("Street 18 · Lahore");
  const [jobStage, setJobStage] = useState<JobStage>("none");
  const [dispatched, setDispatched] = useState(false);
  const [trialState, setTrialState] = useState<"pending" | "approved" | "reassess">("pending");

  // Auto-advance demo location search -> nearby request EV-1048
  useEffect(() => {
    if (locState === "searching" || locState === "declined_searching") {
      const timer = window.setTimeout(
        () => {
          setJobStage("none");
          setLocState("found");
        },
        locState === "searching" ? 2000 : 2800
      );
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [locState]);

  const startLiveLocation = () => {
    setLocState("locating");
    if (!("geolocation" in navigator)) {
      window.setTimeout(() => {
        setLocationLabel(`Street 18 · ${city}`);
        setOnline(true);
        setLocState("searching");
      }, 900);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(3);
        const lng = pos.coords.longitude.toFixed(3);
        setLocationLabel(`${lat}, ${lng} · ${city}`);
        setOnline(true);
        setLocState("searching");
      },
      () => {
        setLocationLabel(`Street 18 · ${city}`);
        setOnline(true);
        setLocState("searching");
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const startSampleLocation = () => {
    setLocState("locating");
    window.setTimeout(() => {
      setLocationLabel(`Street 18 · ${city}`);
      setOnline(true);
      setLocState("searching");
    }, 900);
  };

  const goOffline = () => {
    setOnline(false);
    setLocState("off");
  };

  const cancelLocating = () => {
    setOnline(false);
    setLocState("off");
  };

  useEffect(() => {
    return () => {
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSpeak = (text: string) => {
    if (!("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === "ur" ? "ur-PK" : "en-US";
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  };

  const go = (next: Screen) => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    setFormErr("");
    setSavedNotice("");
    if (next === "login") {
      if (onLogout) {
        onLogout();
      } else {
        onBackToOwnerAuth();
      }
      return;
    }
    setScreen(next);
  };

  const saveChoicesLocally = () => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ regMode, phone, learning, hasCert, hasUstad, hasWorkshop, vehicle, experience, city, tools })
      );
      setSavedNotice("Choices saved on this device.");
    } catch {
      setSavedNotice("Could not save on this device.");
    }
  };

  const fillSampleAuth = () => {
    setIdentifier("ali@example.test");
    setFormErr("");
  };

  const handleVerifyOtp = (e: FormEvent) => {
    e.preventDefault();
    if (otp.trim() !== "123456") {
      setFormErr("Enter demo code 123456 (or tap Use code 123456).");
      return;
    }
    go("wiz_cnic");
  };

  const isAuthScreen =
    screen === "reset" ||
    screen === "reset_preview" ||
    screen === "google_demo";

  const showBottomBar =
    screen === "dashboard" ||
    screen === "roles" ||
    screen === "requests" ||
    screen === "appointments" ||
    screen === "current_job" ||
    screen === "earnings" ||
    screen === "dispatch" ||
    screen === "team" ||
    screen === "escalations" ||
    screen === "trials";

  const stepIndex = (() => {
    switch (screen) {
      case "wiz_mode":
        return 1;
      case "wiz_cnic":
      case "wiz_photo":
        return 2;
      case "wiz_learning":
      case "wiz_cert":
      case "wiz_ustad":
      case "wiz_workshop":
        return 3;
      case "wiz_vehicle":
      case "wiz_experience":
      case "wiz_city":
      case "wiz_tools":
        return 4;
      case "wiz_review":
      case "wiz_confirm":
        return 5;
      case "wiz_master":
      case "wiz_trial_result":
      case "wiz_reassess":
        return 6;
      case "wiz_admin_review":
      case "wiz_probation":
      case "wiz_verified":
        return 7;
      default:
        return 0;
    }
  })();

  const isRoadside = role === "roadside_partner";
  const isManagerView = role === "workshop_owner" || role === "workshop_manager";
  const jobService = isRoadside ? "Vehicle recovery" : "Battery fault";
  const totalEstimate = jobStage === "workshop_requested" ? 2000 : 1200;

  const currentJobSubtitle = (() => {
    switch (jobStage) {
      case "accepted":
        return "Accepted";
      case "on_the_way":
        return "On the way";
      case "on_site":
        return "On site";
      case "awaiting_approval":
        return "Awaiting customer approval";
      case "workshop_requested":
        return "Workshop requested";
      case "completed":
        return "Completed";
      case "declined":
        return "Declined";
      default:
        return "No current job";
    }
  })();

  const renderWizard = (
    subTitle: string,
    body: React.ReactNode,
    onBack: () => void,
    ctaLabel: string,
    onNext: () => void,
    extraBelow?: React.ReactNode,
    speakText?: string
  ) => (
    <section className="mp-wizard" aria-label="Mechanic registration">
      <aside className="mp-wizard-side">
        <h2 className="mp-wizard-side-title">Mechanic registration</h2>
        <ol className="mp-step-list">
          {WIZARD_STEPS.map((label, idx) => {
            const num = idx + 1;
            const cls = num < stepIndex ? "done" : num === stepIndex ? "active" : "";
            return (
              <li key={label} className={`mp-step-item ${cls}`}>
                <span className="mp-step-circle">
                  {num < stepIndex ? <CheckIcon /> : num}
                </span>
                <span>{label}</span>
              </li>
            );
          })}
        </ol>
      </aside>

      <div className="mp-wizard-body">
        <div className="mp-card-top">
          <ListenPill text={speakText || subTitle} active={speaking} onSpeak={handleSpeak} />
          <button type="button" className="mp-btn-text" onClick={() => go("login")}>
            Exit
          </button>
        </div>

        <div className="mp-progress-meta">
          <span>{WIZARD_STEPS[stepIndex - 1]}</span>
          <span>{stepIndex} / 7</span>
        </div>
        <div className="mp-progress-track">
          <div className="mp-progress-fill" style={{ width: `${(stepIndex / 7) * 100}%` }} />
        </div>

        {regMode === "helper" && stepIndex === 3 && (
          <div className="mp-helper-banner">
            Helper mode · Read the options to the applicant and let them confirm.
          </div>
        )}

        <h2 className="mp-card-title" style={{ marginBottom: 8 }}>
          {subTitle}
        </h2>

        {body}

        {extraBelow}

        <div className="mp-wizard-footer">
          <button type="button" className="mp-btn-text" onClick={onBack}>
            Back
          </button>
          <button type="button" className="mp-btn-primary compact" onClick={onNext}>
            {ctaLabel}
          </button>
        </div>

        {stepIndex >= 2 && (
          <>
            <button type="button" className="mp-link center" onClick={saveChoicesLocally}>
              Save choices on this device
            </button>
            {savedNotice && <p className="mp-saved-note">{savedNotice}</p>}
          </>
        )}

        <p className="mp-demo-footer">Demo only · Use sample details</p>
      </div>
    </section>
  );

  const renderRadioList = <T extends string>(
    options: readonly {
      value: NoInfer<T>;
      title: string;
      sub?: string;
      icon?: React.ReactNode;
    }[],
    selected: T,
    onSelect: (val: T) => void
  ) => (
    <div className="mp-options" role="radiogroup">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={selected === opt.value}
          className={`mp-option ${selected === opt.value ? "selected" : ""}`}
          onClick={() => onSelect(opt.value)}
        >
          {opt.icon && <span className="mp-option-icon">{opt.icon}</span>}
          <span className="mp-option-copy">
            <span className="mp-option-title">{opt.title}</span>
            {opt.sub && <span className="mp-option-sub">{opt.sub}</span>}
          </span>
          <span className="mp-radio-dot" aria-hidden="true" />
        </button>
      ))}
    </div>
  );

  return (
    <div className="mp-root">
      <header className="mp-header">
        <div className="mp-header-inner">
          <button type="button" className="mp-brand" onClick={() => go(isAuthScreen ? "login" : "dashboard")}>
            <span className="mp-brand-icon" aria-hidden="true">
              <BoltIcon />
            </span>
            <span className="mp-brand-text">EV-Care</span>
          </button>

          <div className="mp-header-actions">
            <button
              type="button"
              className="mp-lang-pill"
              onClick={() => setLang((prev) => (prev === "en" ? "ur" : "en"))}
            >
              {lang === "en" ? "اردو" : "EN"}
            </button>
            <button type="button" className="mp-help-link" onClick={() => setHelpOpen(true)}>
              Help
            </button>
            <button
              type="button"
              className="mp-logout-pill"
              onClick={() => go("login")}
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className={`mp-main ${showBottomBar ? "has-bottom-bar" : ""}`}>
        <h1 className="mp-page-title">
          {lang === "ur" ? "مکینک پورٹل" : "Mechanic Portal"}
        </h1>

        {/* ========== RESET & GOOGLE DEMO SCREENS (old login/register cards removed) ========== */}
        {screen === "reset" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">Reset password</h2>
              <ListenPill
                text="Enter your email or Pakistani mobile number to preview password reset."
                active={speaking}
                onSpeak={handleSpeak}
              />
            </div>
            <p className="mp-card-sub">Enter your email or Pakistani mobile number.</p>
            <div className="mp-field">
              <label className="mp-label" htmlFor="mp-reset-id">Email or mobile number</label>
              <div className="mp-input-wrap">
                <span className="mp-input-icon"><UserIcon /></span>
                <input
                  id="mp-reset-id"
                  className="mp-input has-icon"
                  placeholder="Email or 03XX XXXXXXX"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </div>
            </div>
            <button type="button" className="mp-btn-primary" onClick={() => go("reset_preview")}>
              Preview reset
            </button>
            <button type="button" className="mp-link center" onClick={() => go("login")}>
              Back to sign in
            </button>
            <p className="mp-demo-footer">
              Demo only ·{" "}
              <button type="button" onClick={fillSampleAuth}>Fill sample details</button>
            </p>
          </section>
        )}

        {screen === "reset_preview" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">Password reset preview</h2>
              <ListenPill
                text="A registered account would receive reset instructions. No message was sent."
                active={speaking}
                onSpeak={handleSpeak}
              />
            </div>
            <p className="mp-card-sub">
              A registered account would receive reset instructions. No message was sent.
            </p>
            <button type="button" className="mp-btn-primary" onClick={() => go("login")}>
              Back to login
            </button>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {screen === "google_demo" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">Google sign-in demo</h2>
              <ListenPill
                text="This sample EV-Care profile has a name, CNIC and photo on file."
                active={speaking}
                onSpeak={handleSpeak}
              />
            </div>
            <p className="mp-card-sub">
              This sample EV-Care profile has a name, CNIC and photo on file. Complete training and
              verification to unlock jobs.
            </p>
            <div className="mp-kv-list">
              <div className="mp-kv-row">
                <span className="mp-kv-key">Ali Khan</span>
                <span className="mp-kv-val">ali@example.test</span>
              </div>
            </div>
            <button type="button" className="mp-btn-primary" onClick={() => go("wiz_mode")}>
              Continue as Ali
            </button>
            <button type="button" className="mp-link center" onClick={() => go("login")}>
              Cancel
            </button>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {/* ========== PHONE & OTP SINGLE CARDS (p9–p10) ========== */}
        {screen === "wiz_phone" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">Register your number</h2>
              <ListenPill
                text="Use the sample Pakistani number to try phone verification."
                active={speaking}
                onSpeak={handleSpeak}
              />
            </div>
            <p className="mp-card-sub">Use the sample Pakistani number to try phone verification.</p>
            <div className="mp-field">
              <label className="mp-label" htmlFor="mp-phone">Mobile number</label>
              <input
                id="mp-phone"
                className="mp-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <button type="button" className="mp-btn-primary" onClick={() => go("wiz_otp")}>
              Get demo code
            </button>
            <button type="button" className="mp-link center" onClick={() => go("wiz_mode")}>
              Back
            </button>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {screen === "wiz_otp" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">Verify your number</h2>
              <ListenPill
                text="Enter 123456 or use the button below. No SMS is sent."
                active={speaking}
                onSpeak={handleSpeak}
              />
            </div>
            <p className="mp-card-sub">Enter 123456 or use the button below. No SMS is sent.</p>
            <form onSubmit={handleVerifyOtp} noValidate>
              <div className="mp-field">
                <input
                  className="mp-input otp"
                  maxLength={6}
                  placeholder="——————"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                />
              </div>
              <button
                type="button"
                className="mp-link center"
                style={{ marginTop: 0, marginBottom: 14 }}
                onClick={() => {
                  setOtp("123456");
                  setFormErr("");
                }}
              >
                Use code 123456
              </button>
              {formErr && <p className="mp-error">{formErr}</p>}
              <button type="submit" className="mp-btn-primary">Verify</button>
            </form>
            <button type="button" className="mp-link center" onClick={() => go("wiz_phone")}>
              Change number
            </button>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {/* ========== 7-STEP WIZARD (p8, p11–p30) ========== */}
        {screen === "wiz_mode" &&
          renderWizard(
            "How would you like to register?",
            renderRadioList(
              [
                { value: "self", title: "On my own", icon: <UserIcon /> },
                { value: "aloud", title: "Read each step aloud", icon: <SpeakerIcon /> },
                { value: "helper", title: "Assisted by a helper", icon: <HelpIcon /> },
              ],
              regMode,
              setRegMode
            ),
            () => go("register"),
            "Continue",
            () => go("wiz_phone")
          )}

        {screen === "wiz_cnic" &&
          renderWizard(
            "Confirm your identity",
            <>
              <p className="mp-card-sub">Check this fictional CNIC record.</p>
              <div className="mp-preview-box">
                <span className="mp-preview-avatar"><UserIcon /></span>
                <div>
                  <strong style={{ display: "block", fontSize: "1rem" }}>
                    {user?.displayName || "Ali Khan"}
                  </strong>
                  <span style={{ color: "#5f5f5f", fontSize: "0.86rem" }}>
                    {user?.email || "35202-*******-*"}
                  </span>
                </div>
              </div>
            </>,
            () => go("wiz_otp"),
            "Confirm sample",
            () => go("wiz_photo")
          )}

        {screen === "wiz_photo" &&
          renderWizard(
            "Profile photo",
            <>
              <p className="mp-card-sub">Use the sample profile. Your camera stays off.</p>
              <div className="mp-preview-box centered">
                <span className="mp-preview-avatar lg"><UserIcon /></span>
              </div>
            </>,
            () => go("wiz_cnic"),
            "Use sample",
            () => go("wiz_learning")
          )}

        {screen === "wiz_learning" &&
          renderWizard(
            "How did you learn?",
            <>
              {renderRadioList(
                [
                  { value: "Institute", title: "At an institute", icon: <CapIcon /> },
                  { value: "With an ustad", title: "With an ustad", icon: <WrenchIcon /> },
                  { value: "Self-taught", title: "Self-taught", icon: <UserIcon /> },
                ],
                learning,
                setLearning
              )}
              <p className="mp-note">No diploma, reference or shop is required.</p>
            </>,
            () => go("wiz_photo"),
            "Continue",
            () => go("wiz_cert")
          )}

        {screen === "wiz_cert" &&
          renderWizard(
            "Do you have a training certificate?",
            renderRadioList(
              [
                { value: "Yes", title: "Yes", sub: "Add sample training certificate" },
                { value: "No", title: "I don't have a certificate" },
              ],
              hasCert,
              setHasCert
            ),
            () => go("wiz_learning"),
            "Continue",
            () => go("wiz_ustad")
          )}

        {screen === "wiz_ustad" &&
          renderWizard(
            "Do you have an ustad reference?",
            renderRadioList(
              [
                { value: "Yes", title: "Yes", sub: "Add sample ustad reference" },
                { value: "No", title: "I don't have a reference" },
              ],
              hasUstad,
              setHasUstad
            ),
            () => go("wiz_cert"),
            "Continue",
            () => go("wiz_workshop")
          )}

        {screen === "wiz_workshop" &&
          renderWizard(
            "Do you have a workshop?",
            renderRadioList(
              [
                { value: "Yes", title: "Yes", sub: "Use sample shop details and photo" },
                { value: "No", title: "I don't have a workshop" },
              ],
              hasWorkshop,
              setHasWorkshop
            ),
            () => go("wiz_ustad"),
            "Continue",
            () => go("wiz_vehicle")
          )}

        {screen === "wiz_vehicle" &&
          renderWizard(
            "Choose your speciality",
            renderRadioList(
              [
                { value: "Electric bike or scooter", title: "Electric bike or scooter" },
                { value: "Electric rickshaw", title: "Electric rickshaw" },
                { value: "Electric car", title: "Electric car" },
              ],
              vehicle,
              setVehicle
            ),
            () => go("wiz_workshop"),
            "Continue",
            () => go("wiz_experience")
          )}

        {screen === "wiz_experience" &&
          renderWizard(
            "How much experience do you have?",
            renderRadioList(
              [
                { value: "Under 1 year", title: "Under 1 year" },
                { value: "1–3 years", title: "1–3 years" },
                { value: "4–7 years", title: "4–7 years" },
                { value: "8 years or more", title: "8 years or more" },
              ],
              experience,
              setExperience
            ),
            () => go("wiz_vehicle"),
            "Continue",
            () => go("wiz_city")
          )}

        {screen === "wiz_city" &&
          renderWizard(
            "Choose your service area",
            renderRadioList(
              [
                { value: "Lahore", title: "Lahore", icon: <PinIcon /> },
                { value: "Karachi", title: "Karachi", icon: <PinIcon /> },
                { value: "Islamabad", title: "Islamabad", icon: <PinIcon /> },
                { value: "Other city", title: "Other city", icon: <PinIcon /> },
              ],
              city,
              setCity
            ),
            () => go("wiz_experience"),
            "Continue",
            () => go("wiz_tools")
          )}

        {screen === "wiz_tools" &&
          renderWizard(
            "Which tools do you have?",
            renderRadioList(
              [
                { value: "Hand tools", title: "Hand tools" },
                { value: "Hand tools and diagnostics", title: "Hand tools and diagnostic tools" },
                { value: "No personal tools", title: "No personal tools" },
              ],
              tools,
              setTools
            ),
            () => go("wiz_city"),
            "Continue",
            () => go("wiz_review")
          )}

        {(screen === "wiz_review" || screen === "wiz_confirm") &&
          renderWizard(
            screen === "wiz_review" ? "Check your application" : "Submit this demo application?",
            <div className="mp-kv-list">
              <div className="mp-kv-row"><span className="mp-kv-key">Name</span><span className="mp-kv-val">{user?.displayName || "Ali Khan"}</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">Training</span><span className="mp-kv-val">{learning}</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">Vehicle</span><span className="mp-kv-val">{vehicle}</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">City</span><span className="mp-kv-val">{city}</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">Evidence</span><span className="mp-kv-val">{hasCert === "Yes" || hasUstad === "Yes" ? "Sample" : "None"}</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">Workshop</span><span className="mp-kv-val">{hasWorkshop === "Yes" ? "Sample" : "None"}</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">Experience</span><span className="mp-kv-val">{experience}</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">Tools</span><span className="mp-kv-val">{tools}</span></div>
            </div>,
            () => go(screen === "wiz_review" ? "wiz_tools" : "wiz_review"),
            screen === "wiz_review" ? "Submit for review" : "Confirm submission",
            () => go(screen === "wiz_review" ? "wiz_confirm" : "wiz_master"),
            screen === "wiz_review" ? (
              <button type="button" className="mp-link" style={{ textAlign: "left" }} onClick={() => go("wiz_learning")}>
                Edit training and skills
              </button>
            ) : undefined
          )}

        {screen === "wiz_master" &&
          renderWizard(
            "Master mechanic assigned",
            <>
              <p className="mp-card-sub">
                Your master mechanic will check your skills and safety practices in person. This
                appointment is a demo.
              </p>
              <div className="mp-kv-list">
                <div className="mp-kv-row"><span className="mp-kv-key">Verified master mechanic</span><span className="mp-kv-val">Imran Ali</span></div>
                <div className="mp-kv-row"><span className="mp-kv-key">Service area</span><span className="mp-kv-val">{city}</span></div>
                <div className="mp-kv-row"><span className="mp-kv-key">Trial time</span><span className="mp-kv-val">Tuesday · 10 AM</span></div>
              </div>
            </>,
            () => go("wiz_confirm"),
            "View sample result",
            () => go("wiz_trial_result")
          )}

        {screen === "wiz_trial_result" &&
          renderWizard(
            "In-person trial result",
            <>
              <p className="mp-card-sub">Sample report from your master mechanic.</p>
              <div className="mp-kv-list">
                <div className="mp-kv-row"><span className="mp-kv-key">Practical skills</span><span className="mp-kv-val">Passed</span></div>
                <div className="mp-kv-row"><span className="mp-kv-key">Safety check</span><span className="mp-kv-val">Passed</span></div>
              </div>
            </>,
            () => go("wiz_master"),
            "View admin review",
            () => go("wiz_admin_review"),
            <button type="button" className="mp-link" style={{ textAlign: "left" }} onClick={() => go("wiz_reassess")}>
              Preview reassessment
            </button>
          )}

        {screen === "wiz_reassess" &&
          renderWizard(
            "Reassessment needed",
            <p className="mp-card-sub">Safety check incomplete. Jobs stay locked until approval.</p>,
            () => go("wiz_trial_result"),
            "Request another trial",
            () => go("wiz_master")
          )}

        {screen === "wiz_admin_review" &&
          renderWizard(
            "Admin review complete",
            <>
              <p className="mp-card-sub">Sample decision. Approved for supervised work.</p>
              <div className="mp-preview-box centered">
                <span className="mp-check-badge"><CheckIcon /></span>
              </div>
            </>,
            () => go("wiz_trial_result"),
            "Next demo stage",
            () => go("wiz_probation")
          )}

        {screen === "wiz_probation" &&
          renderWizard(
            "Probation period",
            <>
              <p className="mp-card-sub">Sample supervised work completed successfully.</p>
              <div className="mp-preview-box centered">
                <span className="mp-check-badge"><CheckIcon /></span>
              </div>
            </>,
            () => go("wiz_admin_review"),
            "Next demo stage",
            () => go("wiz_verified")
          )}

        {screen === "wiz_verified" &&
          renderWizard(
            "Verified mechanic",
            <>
              <p className="mp-card-sub">You can now preview the mechanic dashboard.</p>
              <div className="mp-preview-box centered">
                <span className="mp-check-badge"><CheckIcon /></span>
              </div>
            </>,
            () => go("wiz_probation"),
            "Open dashboard",
            () => {
              onRegistrationComplete?.();
              go("dashboard");
            }
          )}

        {/* ========== ROLE SWITCHER (p32) ========== */}
        {screen === "roles" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">Preview other roles</h2>
              <ListenPill
                text="Demo profiles only. A mechanic cannot grant their own workshop permissions."
                active={speaking}
                onSpeak={handleSpeak}
              />
            </div>
            <p className="mp-card-sub">
              Demo profiles only. A mechanic cannot grant their own workshop permissions.
            </p>
            {renderRadioList(
              (Object.keys(ROLE_LABELS) as PortalRole[]).map((key) => ({
                value: key,
                title: ROLE_LABELS[key],
              })),
              role,
              (val) => {
                setRole(val);
                setJobStage("none");
                setOnline(false);
                setLocState("off");
                setDispatched(false);
                setTrialState("pending");
              }
            )}
            <button
              type="button"
              className="mp-btn-primary"
              style={{ marginTop: 18 }}
              onClick={() => go("dashboard")}
            >
              Back to dashboard
            </button>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {/* ========== ROLE DASHBOARDS (p31, p33–p103 + Live Request Map Flow) ========== */}
        {screen === "dashboard" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <ListenPill
                text={
                  locState === "off"
                    ? `${ROLE_LABELS[role]}. Location off. Go online to get nearby requests automatically.`
                    : locState === "locating"
                      ? "Finding your location."
                      : locState === "found"
                        ? `Nearby request EV-1048. PKR 1,200. ${jobService}.`
                        : `${ROLE_LABELS[role]}. Looking for nearby requests.`
                }
                active={speaking}
                onSpeak={handleSpeak}
              />
            </div>
            <h2 className="mp-card-title" style={{ marginBottom: 14 }}>
              {ROLE_LABELS[role]}
            </h2>

            {isManagerView ? (
              <>
                <p className="mp-card-sub">
                  {user?.displayName || "Ali Khan"}
                  {user?.email ? ` · ${user.email}` : ""} · {city}
                </p>
                <div className="mp-nav-list">
                  <button type="button" className="mp-nav-row" onClick={() => go("dispatch")}>
                    <span className="mp-nav-row-icon"><BriefcaseIcon /></span>
                    <span className="mp-nav-row-copy">
                      <span className="mp-nav-row-title">Dispatch jobs</span>
                    </span>
                    <span className="mp-chevron">›</span>
                  </button>
                  <button type="button" className="mp-nav-row" onClick={() => go("team")}>
                    <span className="mp-nav-row-icon"><UserIcon /></span>
                    <span className="mp-nav-row-copy">
                      <span className="mp-nav-row-title">Workshop team</span>
                    </span>
                    <span className="mp-chevron">›</span>
                  </button>
                  <button type="button" className="mp-nav-row" onClick={() => go("escalations")}>
                    <span className="mp-nav-row-icon"><WrenchIcon /></span>
                    <span className="mp-nav-row-copy">
                      <span className="mp-nav-row-title">Escalations</span>
                    </span>
                    <span className="mp-chevron">›</span>
                  </button>
                  {role === "workshop_owner" && (
                    <button type="button" className="mp-nav-row" onClick={() => go("earnings")}>
                      <span className="mp-nav-row-icon"><WalletIcon /></span>
                      <span className="mp-nav-row-copy">
                        <span className="mp-nav-row-title">Earnings</span>
                      </span>
                      <span className="mp-chevron">›</span>
                    </button>
                  )}
                </div>
                <button type="button" className="mp-link center" style={{ marginBottom: 14 }} onClick={() => go("roles")}>
                  Preview other roles
                </button>
              </>
            ) : (
              <>
                {/* Location & Auto-Request Card (exact 6-screen flow) */}
                <div className="mp-loc-card">
                  <div className="mp-loc-top">
                    <span className="mp-loc-pin" aria-hidden="true">
                      <PinIcon />
                    </span>
                    <div className="mp-loc-meta">
                      <span className="mp-loc-kicker">Your location</span>
                      <strong className="mp-loc-value">
                        {locState === "off" || locState === "locating"
                          ? "Location off"
                          : locationLabel}
                      </strong>
                    </div>
                    {locState === "locating" && (
                      <button type="button" className="mp-link" onClick={cancelLocating}>
                        Cancel
                      </button>
                    )}
                    {(locState === "searching" ||
                      locState === "found" ||
                      locState === "declined_searching") && (
                        <button type="button" className="mp-link" onClick={goOffline}>
                          Go offline
                        </button>
                      )}
                  </div>

                  {locState === "off" && (
                    <div className="mp-loc-body">
                      <p className="mp-loc-copy">
                        Go online to get nearby requests automatically.
                        <br />
                        GPS stays on this device.
                      </p>
                      <button
                        type="button"
                        className="mp-btn-primary"
                        onClick={startLiveLocation}
                      >
                        Use my location &amp; go online
                      </button>
                      <button
                        type="button"
                        className="mp-link center"
                        onClick={startSampleLocation}
                      >
                        Try a sample location
                      </button>
                    </div>
                  )}

                  {locState === "locating" && (
                    <div className="mp-loc-body">
                      <p className="mp-loc-finding">
                        <span className="mp-spinner" aria-hidden="true" />
                        Finding your location...
                      </p>
                    </div>
                  )}

                  {(locState === "searching" || locState === "declined_searching") && (
                    <>
                      <DemoMap showRoute={false} />
                      <div className="mp-loc-searching">
                        <ClockIcon />
                        <span>
                          {locState === "declined_searching"
                            ? "Declined. Looking for nearby requests..."
                            : "Looking for nearby requests..."}
                        </span>
                      </div>
                    </>
                  )}

                  {locState === "found" && (
                    <>
                      <DemoMap showRoute />
                      <div className="mp-req-panel">
                        <span className="mp-req-kicker">Nearby request · EV-1048</span>
                        <div className="mp-req-price-row">
                          <strong className="mp-req-price">PKR 1,200</strong>
                          <span className="mp-req-dist">1.8 km · 6 min</span>
                        </div>
                        <div className="mp-req-vehicle">
                          <span className="mp-req-vicon" aria-hidden="true">
                            <BatteryBoltIcon />
                          </span>
                          <div>
                            <strong className="mp-req-vtitle">Ahmed · Electric bike</strong>
                            <span className="mp-req-vsub">{jobService}</span>
                          </div>
                        </div>
                        <div className="mp-req-actions">
                          <button
                            type="button"
                            className="mp-btn-decline"
                            onClick={() => {
                              setJobStage("declined");
                              setLocState("declined_searching");
                            }}
                          >
                            Decline
                          </button>
                          <button
                            type="button"
                            className="mp-btn-primary"
                            onClick={() => {
                              setJobStage("accepted");
                              setLocState("searching");
                              go("current_job");
                            }}
                          >
                            Accept
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>

                {locState === "off" && (
                  <>
                    <div className="mp-nav-list">
                      <button type="button" className="mp-nav-row" onClick={() => go("current_job")}>
                        <span className="mp-nav-row-icon"><WrenchIcon /></span>
                        <span className="mp-nav-row-copy">
                          <span className="mp-nav-row-title">Current job</span>
                          <span className="mp-nav-row-sub">{currentJobSubtitle}</span>
                        </span>
                        <span className="mp-chevron">›</span>
                      </button>
                      <button type="button" className="mp-nav-row" onClick={() => go("earnings")}>
                        <span className="mp-nav-row-icon"><WalletIcon /></span>
                        <span className="mp-nav-row-copy">
                          <span className="mp-nav-row-title">Earnings</span>
                        </span>
                        <span className="mp-chevron">›</span>
                      </button>
                      {role === "master_mechanic" && (
                        <button type="button" className="mp-nav-row" onClick={() => go("trials")}>
                          <span className="mp-nav-row-icon"><CapIcon /></span>
                          <span className="mp-nav-row-copy">
                            <span className="mp-nav-row-title">In-person trials</span>
                          </span>
                          <span className="mp-chevron">›</span>
                        </button>
                      )}
                    </div>

                    <button type="button" className="mp-link center" style={{ marginBottom: 14 }} onClick={() => go("roles")}>
                      Preview other roles
                    </button>
                  </>
                )}
              </>
            )}

            <div className="mp-footer-divider">
              <button
                type="button"
                className="mp-btn-primary compact"
                onClick={() => go("login")}
              >
                Log out
              </button>
            </div>

            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {/* ========== SCHEDULED APPOINTMENT REQUESTS ========== */}
        {screen === "appointments" && (
          <section className="mp-card mp-appt-wrap" dir={lang === "ur" ? "rtl" : "ltr"}>
            <div className="mp-card-top">
              <ListenPill
                text="Appointment request. Check your schedule before accepting."
                active={speaking}
                onSpeak={handleSpeak}
              />
            </div>
            <h2 className="mp-appt-title">
              {lang === "ur" ? "اپوائنٹمنٹ کی درخواست" : "Appointment request"}
            </h2>
            <p className="mp-appt-sub">
              {lang === "ur"
                ? "قبول کرنے سے پہلے اپنا شیڈول چیک کریں۔"
                : "Check your schedule before accepting."}
            </p>

            {appointments.map((appt) => (
              <div key={appt.id} className="mp-appt-item">
                <div className="mp-appt-box">
                  <div className="mp-appt-head">
                    <span className="mp-appt-cal" aria-hidden="true">
                      <CalendarIcon />
                    </span>
                    <div>
                      <strong className="mp-appt-date">{appt.dateLabel}</strong>
                      <span className="mp-appt-time">{appt.timeLabel}</span>
                    </div>
                    {appt.status !== "pending" && (
                      <span className={`mp-appt-status ${appt.status}`}>
                        {appt.status === "accepted"
                          ? lang === "ur"
                            ? "قبول شدہ"
                            : "Accepted"
                          : lang === "ur"
                          ? "مسترد"
                          : "Declined"}
                      </span>
                    )}
                  </div>
                  <div className="mp-appt-kv">
                    <span>{lang === "ur" ? "گاڑی" : "Vehicle"}</span>
                    <strong>{appt.vehicle}</strong>
                  </div>
                  <div className="mp-appt-kv">
                    <span>{lang === "ur" ? "سروس" : "Service"}</span>
                    <strong>{appt.service}</strong>
                  </div>
                  <div className="mp-appt-kv">
                    <span>{lang === "ur" ? "علاقہ" : "Area"}</span>
                    <strong>{appt.area}</strong>
                  </div>
                </div>

                {appt.status === "pending" ? (
                  <>
                    <div className="mp-appt-info">
                      <span aria-hidden="true">ⓘ</span>
                      <span>
                        {lang === "ur"
                          ? "صرف اسی وقت قبول کریں جب آپ اس وقت پہنچ سکیں۔"
                          : "Accept only if you can arrive at this time."}
                      </span>
                    </div>
                    <div className="mp-appt-actions">
                      <button
                        type="button"
                        className="mp-btn-decline"
                        onClick={() => handleAppointmentDecision(appt.id, "declined")}
                      >
                        {lang === "ur" ? "مسترد کریں" : "Decline"}
                      </button>
                      <button
                        type="button"
                        className="mp-btn-primary"
                        onClick={() => handleAppointmentDecision(appt.id, "accepted")}
                      >
                        {lang === "ur" ? "قبول کریں" : "Accept"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="mp-appt-done-row">
                    <span>
                      {appt.status === "accepted"
                        ? lang === "ur"
                          ? "یہ اپوائنٹمنٹ آپ کے شیڈول میں شامل ہو گئی ہے۔"
                          : "Added to your schedule. EV owner has been notified."
                        : lang === "ur"
                        ? "آپ نے یہ وقت مسترد کر دیا ہے۔"
                        : "You declined this time slot."}
                    </span>
                    <button
                      type="button"
                      className="mp-link"
                      onClick={() => {
                        setAppointments(updateAppointmentStatus(appt.id, "pending"));
                      }}
                    >
                      {lang === "ur" ? "دوبارہ کھولیں" : "Undo"}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        {/* ========== FIELD ROLE SUBVIEWS ========== */}
        {screen === "requests" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <ListenPill text="Incoming service requests." active={speaking} onSpeak={handleSpeak} />
            </div>
            <h2 className="mp-card-title" style={{ marginBottom: 14 }}>
              {role === "workshop_mechanic" ? "Assigned jobs" : ROLE_LABELS[role]}
            </h2>

            <div className="mp-loc-card">
              <div className="mp-loc-top">
                <span className="mp-loc-pin" aria-hidden="true">
                  <PinIcon />
                </span>
                <div className="mp-loc-meta">
                  <span className="mp-loc-kicker">Your location</span>
                  <strong className="mp-loc-value">
                    {online ? locationLabel : "Location off"}
                  </strong>
                </div>
                {online && (
                  <button type="button" className="mp-link" onClick={goOffline}>
                    Go offline
                  </button>
                )}
              </div>

              {!online ? (
                <div className="mp-loc-body">
                  <p className="mp-loc-copy">
                    Go online to get nearby requests automatically.
                    <br />
                    GPS stays on this device.
                  </p>
                  <button type="button" className="mp-btn-primary" onClick={startLiveLocation}>
                    Use my location &amp; go online
                  </button>
                  <button type="button" className="mp-link center" onClick={startSampleLocation}>
                    Try a sample location
                  </button>
                </div>
              ) : (
                <>
                  <DemoMap showRoute={jobStage === "none"} />
                  {jobStage === "none" ? (
                    <div className="mp-req-panel">
                      <span className="mp-req-kicker">Nearby request · EV-1048</span>
                      <div className="mp-req-price-row">
                        <strong className="mp-req-price">PKR 1,200</strong>
                        <span className="mp-req-dist">1.8 km · 6 min</span>
                      </div>
                      <div className="mp-req-vehicle">
                        <span className="mp-req-vicon" aria-hidden="true">
                          <BatteryBoltIcon />
                        </span>
                        <div>
                          <strong className="mp-req-vtitle">Ahmed · Electric bike</strong>
                          <span className="mp-req-vsub">{jobService}</span>
                        </div>
                      </div>
                      <div className="mp-req-actions">
                        <button
                          type="button"
                          className="mp-btn-decline"
                          onClick={() => {
                            setJobStage("declined");
                            setLocState("declined_searching");
                            go("dashboard");
                          }}
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          className="mp-btn-primary"
                          onClick={() => {
                            setJobStage("accepted");
                            go("current_job");
                          }}
                        >
                          Accept
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mp-loc-searching">
                      <ClockIcon />
                      <span>Looking for nearby requests...</span>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="mp-footer-divider">
              <button
                type="button"
                className="mp-btn-primary compact"
                onClick={() => go("dashboard")}
              >
                Back to dashboard
              </button>
            </div>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {screen === "current_job" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <ListenPill text={`Current job status: ${currentJobSubtitle}.`} active={speaking} onSpeak={handleSpeak} />
            </div>
            <h2 className="mp-card-title" style={{ marginBottom: 14 }}>
              {ROLE_LABELS[role]}
            </h2>

            {jobStage === "none" || jobStage === "declined" ? (
              <div className="mp-kv-list plain">
                <div className="mp-kv-row"><span className="mp-kv-key">Status</span><span className="mp-kv-val">{currentJobSubtitle}</span></div>
              </div>
            ) : (
              <>
                <div className="mp-kv-list plain">
                  <div className="mp-kv-row"><span className="mp-kv-key">Status</span><span className="mp-kv-val">{currentJobSubtitle}</span></div>
                  <div className="mp-kv-row"><span className="mp-kv-key">Request</span><span className="mp-kv-val">EV-1048</span></div>
                  <div className="mp-kv-row"><span className="mp-kv-key">Vehicle</span><span className="mp-kv-val">Electric bike</span></div>
                  <div className="mp-kv-row"><span className="mp-kv-key">Area</span><span className="mp-kv-val">{city}</span></div>
                  <div className="mp-kv-row"><span className="mp-kv-key">Service</span><span className="mp-kv-val">{jobService}</span></div>
                  <div className="mp-kv-row"><span className="mp-kv-key">Location</span><span className="mp-kv-val">Main market · Gate 2</span></div>
                  <div className="mp-kv-row">
                    <span className="mp-kv-key">{jobStage === "completed" ? "Invoice" : "Estimate"}</span>
                    <span className="mp-kv-val">PKR {totalEstimate}</span>
                  </div>
                </div>

                {jobStage === "accepted" && (
                  <button type="button" className="mp-btn-primary" onClick={() => setJobStage("on_the_way")}>
                    Start trip
                  </button>
                )}

                {jobStage === "on_the_way" && (
                  <button type="button" className="mp-btn-primary" onClick={() => setJobStage("on_site")}>
                    Confirm arrival
                  </button>
                )}

                {jobStage === "on_site" && (
                  <>
                    {!isRoadside && (
                      <>
                        <p className="mp-note">
                          If the repair needs a workshop, share the diagnosis and request approval
                          for PKR 800 extra.
                        </p>
                        <button
                          type="button"
                          className="mp-link"
                          style={{ marginBottom: 14, display: "inline-block" }}
                          onClick={() => setJobStage("awaiting_approval")}
                        >
                          Request workshop
                        </button>
                      </>
                    )}
                    <button type="button" className="mp-btn-primary" onClick={() => setJobStage("completed")}>
                      Complete job
                    </button>
                  </>
                )}

                {jobStage === "awaiting_approval" && (
                  <>
                    <p className="mp-note">Proposed total PKR 2,000. Preview the customer response.</p>
                    <div className="mp-action-pair">
                      <button type="button" className="mp-btn-text" onClick={() => setJobStage("on_site")}>
                        Demo decline
                      </button>
                      <button
                        type="button"
                        className="mp-btn-primary compact"
                        onClick={() => setJobStage("workshop_requested")}
                      >
                        Demo approval
                      </button>
                    </div>
                  </>
                )}

                {jobStage === "workshop_requested" && (
                  <>
                    <p className="mp-note">
                      Workshop specialist assigned to the same booking. No second visit fee.
                    </p>
                    <button type="button" className="mp-btn-primary" onClick={() => setJobStage("completed")}>
                      Complete job
                    </button>
                  </>
                )}
              </>
            )}

            <div className="mp-footer-divider">
              <button
                type="button"
                className="mp-btn-primary compact"
                onClick={() => go("dashboard")}
              >
                Back to dashboard
              </button>
            </div>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {screen === "earnings" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">Earnings</h2>
              <ListenPill text={`Today's earnings: PKR ${totalEstimate}.`} active={speaking} onSpeak={handleSpeak} />
            </div>
            <div className="mp-kv-list">
              <div className="mp-kv-row"><span className="mp-kv-key">Today</span><span className="mp-kv-val">PKR {jobStage === "completed" ? totalEstimate : 1200}</span></div>
              {role !== "workshop_owner" && (
                <div className="mp-kv-row"><span className="mp-kv-key">EV-1048</span><span className="mp-kv-val">PKR {jobStage === "completed" ? totalEstimate : 1200}</span></div>
              )}
            </div>
            <button type="button" className="mp-link center" onClick={() => go("dashboard")}>
              Back to dashboard
            </button>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {/* ========== WORKSHOP OWNER / MANAGER SUBVIEWS ========== */}
        {screen === "dispatch" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">Dispatch jobs</h2>
              <ListenPill text="Assign EV-1048 to a mechanic on your team." active={speaking} onSpeak={handleSpeak} />
            </div>
            <div className="mp-kv-list">
              <div className="mp-kv-row"><span className="mp-kv-key">Request</span><span className="mp-kv-val">EV-1048</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">Vehicle</span><span className="mp-kv-val">Electric bike</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">Area</span><span className="mp-kv-val">Lahore</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">Service</span><span className="mp-kv-val">Battery fault</span></div>
            </div>
            {dispatched ? (
              <p className="mp-helper-banner">Assigned to Ali Khan</p>
            ) : (
              <button type="button" className="mp-btn-primary" onClick={() => setDispatched(true)}>
                Assign to Ali
              </button>
            )}
            <button type="button" className="mp-link center" onClick={() => go("dashboard")}>
              Back to dashboard
            </button>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {screen === "team" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">Workshop team</h2>
              <ListenPill text="Workshop team status." active={speaking} onSpeak={handleSpeak} />
            </div>
            <div className="mp-kv-list">
              <div className="mp-kv-row">
                <span className="mp-kv-key">Ali Khan</span>
                <span className="mp-kv-val">{dispatched ? "Assigned" : "Available"}</span>
              </div>
              <div className="mp-kv-row">
                <span className="mp-kv-key">Imran Ali</span>
                <span className="mp-kv-val">Master mechanic</span>
              </div>
            </div>
            <button type="button" className="mp-link center" onClick={() => go("dashboard")}>
              Back to dashboard
            </button>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {screen === "escalations" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">Escalations</h2>
              <ListenPill text="Workshop escalations." active={speaking} onSpeak={handleSpeak} />
            </div>
            {jobStage === "workshop_requested" || dispatched ? (
              <div className="mp-kv-list">
                <div className="mp-kv-row"><span className="mp-kv-key">EV-1048</span><span className="mp-kv-val">Workshop specialist assigned</span></div>
              </div>
            ) : (
              <p className="mp-card-sub">No approved escalations.</p>
            )}
            <button type="button" className="mp-link center" onClick={() => go("dashboard")}>
              Back to dashboard
            </button>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}

        {/* ========== MASTER MECHANIC TRIALS (p89–p91) ========== */}
        {screen === "trials" && (
          <section className="mp-card">
            <div className="mp-card-top">
              <h2 className="mp-card-title">In-person trials</h2>
              <ListenPill text="Review applicant EV-302 practical skills and safety trial." active={speaking} onSpeak={handleSpeak} />
            </div>
            <div className="mp-kv-list">
              <div className="mp-kv-row"><span className="mp-kv-key">Applicant</span><span className="mp-kv-val">EV-302</span></div>
              <div className="mp-kv-row"><span className="mp-kv-key">Trial</span><span className="mp-kv-val">Practical skills and safety</span></div>
            </div>
            {trialState === "pending" ? (
              <div className="mp-action-pair">
                <button type="button" className="mp-btn-text" onClick={() => setTrialState("reassess")}>
                  Reassess
                </button>
                <button type="button" className="mp-btn-primary compact" onClick={() => setTrialState("approved")}>
                  Recommend approval
                </button>
              </div>
            ) : (
              <p className="mp-note">
                {trialState === "approved" ? "Sent for admin review" : "Reassessment requested"}
              </p>
            )}
            <button type="button" className="mp-link center" onClick={() => go("dashboard")}>
              Back to dashboard
            </button>
            <p className="mp-demo-footer">Demo only · Use sample details</p>
          </section>
        )}
      </main>

      {/* ========== BOTTOM PANEL ACTION BAR ========== */}
      {showBottomBar && (
        <nav className="mp-bottom-bar" aria-label="Mechanic panel navigation">
          <div className="mp-bottom-bar-inner">
            <button
              type="button"
              className={`mp-bottom-btn ${screen === "dashboard" ? "active" : ""}`}
              onClick={() => go("dashboard")}
            >
              <BoltIcon />
              <span>Home</span>
            </button>

            {isManagerView ? (
              <>
                <button
                  type="button"
                  className={`mp-bottom-btn ${screen === "dispatch" ? "active" : ""}`}
                  onClick={() => go("dispatch")}
                >
                  <BriefcaseIcon />
                  <span>Dispatch</span>
                </button>
                <button
                  type="button"
                  className={`mp-bottom-btn ${screen === "team" ? "active" : ""}`}
                  onClick={() => go("team")}
                >
                  <UserIcon />
                  <span>Team</span>
                </button>
                <button
                  type="button"
                  className={`mp-bottom-btn ${screen === "escalations" ? "active" : ""}`}
                  onClick={() => go("escalations")}
                >
                  <WrenchIcon />
                  <span>Escalations</span>
                </button>
                {role === "workshop_owner" && (
                  <button
                    type="button"
                    className={`mp-bottom-btn ${screen === "earnings" ? "active" : ""}`}
                    onClick={() => go("earnings")}
                  >
                    <WalletIcon />
                    <span>Earnings</span>
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={`mp-bottom-btn ${screen === "requests" ? "active" : ""}`}
                  onClick={() => go("requests")}
                >
                  <BriefcaseIcon />
                  <span>{role === "workshop_mechanic" ? "Jobs" : "Requests"}</span>
                </button>
                <button
                  type="button"
                  className={`mp-bottom-btn ${screen === "appointments" ? "active" : ""}`}
                  onClick={() => {
                    setAppointments(loadAppointments());
                    go("appointments");
                  }}
                >
                  <CalendarIcon />
                  <span>Appts</span>
                </button>
                <button
                  type="button"
                  className={`mp-bottom-btn ${screen === "current_job" ? "active" : ""}`}
                  onClick={() => go("current_job")}
                >
                  <WrenchIcon />
                  <span>Current</span>
                </button>
                <button
                  type="button"
                  className={`mp-bottom-btn ${screen === "earnings" ? "active" : ""}`}
                  onClick={() => go("earnings")}
                >
                  <WalletIcon />
                  <span>Earnings</span>
                </button>
                {role === "master_mechanic" && (
                  <button
                    type="button"
                    className={`mp-bottom-btn ${screen === "trials" ? "active" : ""}`}
                    onClick={() => go("trials")}
                  >
                    <CapIcon />
                    <span>Trials</span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              className={`mp-bottom-btn ${screen === "roles" ? "active" : ""}`}
              onClick={() => go("roles")}
            >
              <UserIcon />
              <span>Roles</span>
            </button>
          </div>
        </nav>
      )}

      {/* ========== HELP MODAL (p7) ========== */}
      {helpOpen && (
        <div
          className="mp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="mp-help-title"
          onClick={() => setHelpOpen(false)}
        >
          <div className="mp-modal" onClick={(e) => e.stopPropagation()}>
            <h3 id="mp-help-title">Registration help</h3>
            <p>
              Tap Fill sample details, then Sign in. To register, use the demo phone code 123456.
              For step by step support choose Register, then Assisted. Never share a real OTP. No
              person is contacted in this demo.
            </p>
            <button type="button" className="mp-btn-primary" onClick={() => setHelpOpen(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
