export type AppointmentStatus = "pending" | "accepted" | "declined";

export interface ScheduledAppointment {
  id: string;
  dateLabel: string;
  timeLabel: string;
  vehicle: string;
  service: string;
  area: string;
  mechanicName: string;
  status: AppointmentStatus;
  createdAt: string;
}

const STORAGE_KEY = "evcare_scheduled_appointments";

export const DEFAULT_APPOINTMENT: ScheduledAppointment = {
  id: "APT-1048",
  dateLabel: "Mon, 4 Jan 2027",
  timeLabel: "10:00 AM PKT",
  vehicle: "Electric bike",
  service: "Battery diagnostics",
  area: "Johar Town, Lahore",
  mechanicName: "Ali Khan",
  status: "pending",
  createdAt: new Date().toISOString(),
};

export function loadAppointments(): ScheduledAppointment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [DEFAULT_APPOINTMENT];
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed as ScheduledAppointment[];
    }
    return [DEFAULT_APPOINTMENT];
  } catch {
    return [DEFAULT_APPOINTMENT];
  }
}

export function saveAppointment(
  appt: Omit<ScheduledAppointment, "id" | "status" | "createdAt">
): ScheduledAppointment {
  const existing = loadAppointments().filter((a) => a.id !== "APT-1048");
  const next: ScheduledAppointment = {
    ...appt,
    id: `APT-${Math.floor(1000 + Math.random() * 9000)}`,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([next, ...existing]));
  } catch {
    // Ignore storage quota errors in restricted browsers.
  }
  return next;
}

export function updateAppointmentStatus(
  id: string,
  status: AppointmentStatus
): ScheduledAppointment[] {
  const current = loadAppointments();
  const updated = current.map((item) =>
    item.id === id ? { ...item, status } : item
  );
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore storage errors.
  }
  return updated;
}
