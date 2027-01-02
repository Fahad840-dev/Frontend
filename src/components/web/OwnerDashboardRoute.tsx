import DashboardScreen from "../DashboardScreen.web";
import { useSessionProfile } from "@/lib/session";

export function OwnerDashboardRoute() {
  const { profile } = useSessionProfile();
  if (!profile) return null;
  return <DashboardScreen user={{ displayName: profile.full_name || profile.email || "EV owner" }} />;
}
