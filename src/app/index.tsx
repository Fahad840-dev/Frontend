import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter, Redirect, useLocalSearchParams } from "expo-router";
import type { Href } from "expo-router";
import { formatRole } from "@/lib/api";
import type { PendingSignupProfile, ServerProfile } from "@/lib/api";
import {
  getAuthUser,
  getAuthToken,
  signOut,
  useAuth,
} from "@/lib/auth";
import type { AuthUser } from "@/lib/auth";
import { SELF_SIGNUP_STAFF_ROLES, getRoleHome, getRoleMeta } from "@/lib/roles";
import { clearSessionProfile, fetchSessionProfile, useCachedProfile } from "@/lib/session";
import { colors, radius } from "@/lib/theme";
import { EXPECTED_CLIENT, EXPECTED_PLATFORM, IS_WEB } from "@/lib/variant";
import { canOpenStaffPage } from "@/components/staffLinks";
import AccountGate from "@/components/AccountGate";
import AuthScreen from "@/components/AuthScreen";
import DashboardScreen from "@/components/DashboardScreen";
import PlatformGate from "@/components/PlatformGate";

function StaffHomeRedirect({ role }: { role: string }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(getRoleHome(role) as Href);
  }, [router, role]);

  return (
    <View style={styles.loading}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}

export default function IndexScreen() {
  const {next}=useLocalSearchParams<{next?:string}>();
  const pendingSignupRef = useRef<PendingSignupProfile | null>(null);
  const { ready, user } = useAuth();
  const profile = useCachedProfile();
  const [syncError, setSyncError] = useState("");

  const syncProfileWithServer = useCallback(
    async (authUser: AuthUser, pending?: PendingSignupProfile | null) => {
      setSyncError("");
      try {
        await fetchSessionProfile(true, pending);
        if (getAuthUser() === authUser) {
          pendingSignupRef.current = null;
          if (IS_WEB) { try { sessionStorage.removeItem("ev-signup"); } catch {} }
        }
      } catch (err) {
        if (getAuthUser() === authUser) setSyncError(err instanceof Error ? err.message : "Could not load your profile.");
      }
    },
    []
  );

  useEffect(() => {
    if (ready) {
      if (user) {
        let pending = pendingSignupRef.current;
        if (IS_WEB) {
          try {
            const saved = JSON.parse(sessionStorage.getItem("ev-signup") || "null");
            if (saved) pending = saved.email === user.email && saved.until > Date.now() ? saved.profile : null;
          } catch {}
        }

        if (!profile) void syncProfileWithServer(user, pending);
      } else {
        clearSessionProfile();
        setSyncError("");
      }
    }
  }, [ready, user, profile, syncProfileWithServer]);

  const handleSignOut = async () => {
    try {
      pendingSignupRef.current = null;
      await signOut();
      clearSessionProfile();
      setSyncError("");
    } catch {
      setSyncError("Could not sign out. Please try again.");
    }
  };

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        onPendingSignup={(pending) => {
          pendingSignupRef.current = pending;
        }}
      />
    );
  }

  if (IS_WEB && ((!profile && syncError) || profile?.role === "pending" || profile?.is_verified===false)) {
    return <AccountGate profile={profile} error={syncError}
      retry={role => void syncProfileWithServer(user,role && profile ? {
        full_name:profile.full_name, role,
      } : pendingSignupRef.current)}
      onSignOut={() => void handleSignOut()}
    />;
  }

  if (!profile) {
    if (!syncError) {
      return (
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      );
    }

    return (
      <View style={styles.gatePage}>
        <View style={styles.errorCard}>
          <Text style={styles.errorTitle}>Could not load your profile</Text>
          <Text style={styles.errorText}>{syncError}</Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => void syncProfileWithServer(user, pendingSignupRef.current)}
          >
            <Text style={styles.primaryBtnText}>Retry</Text>
          </Pressable>
          <Pressable
            style={styles.secondaryBtn}
            onPress={() => void handleSignOut()}
          >
            <Text style={styles.secondaryBtnText}>Sign out</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const meta = getRoleMeta(profile.role);

  if (profile.role === "pending") {
    return <View style={styles.gatePage}><View style={styles.errorCard}>
      <Text style={styles.errorTitle}>{profile.staff_declined_at ? "Application declined" : profile.requested_staff_role ? "Awaiting staff approval" : "Choose your account type"}</Text>
      {profile.staff_declined_at ? <Text>Contact the administrator for review. Online reapplication is closed.</Text> :
        profile.requested_staff_role ? <>
          <Text>{formatRole(profile.requested_staff_role)} · {profile.is_verified ? "An administrator must approve your application before you can work." : "Verify your email and sign in again before administrator review."}</Text>
          <Pressable onPress={() => void syncProfileWithServer(user)}><Text>Check status</Text></Pressable>
        </> : (["ev_owner", ...SELF_SIGNUP_STAFF_ROLES] as PendingSignupProfile["role"][]).map(role =>
          <Pressable key={role} style={styles.secondaryBtn} onPress={() => void syncProfileWithServer(user,{role,full_name:profile.full_name})}><Text>{formatRole(role)}</Text></Pressable>)}
      {!!syncError && <Text>{syncError}</Text>}
      <Pressable style={styles.secondaryBtn} onPress={() => void handleSignOut()}><Text>Sign out</Text></Pressable>
    </View></View>;
  }

  if (!meta) {
    return (
      <PlatformGate
        kind="unsupported"
        roleLabel={profile.role}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  if (!IS_WEB && meta.platform !== EXPECTED_PLATFORM) {
    const kind =
      meta.platform === "owner" ? "owner-on-web" : "staff-on-app";
    return (
      <PlatformGate
        kind={kind}
        roleLabel={meta.label}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  if (IS_WEB && typeof next === "string") {
    const path = next.split("?")[0];
    const ownerRoutes = ["/garage","/stations","/maintenance","/invoices","/tracking","/request-mechanic","/partner-matching"];
    if ((meta.platform === "owner" && ownerRoutes.includes(path)) || canOpenStaffPage(profile.role,path)) {
      return <Redirect href={next as Href}/>;
    }
  }
  if (meta.platform === "staff") {
    return <StaffHomeRedirect role={profile.role} />;
  }

  const displayName =
    profile.full_name ||
    user.name ||
    user.email?.split("@")[0] ||
    "EVCare User";

  return (
    <DashboardScreen
      user={{
        id: profile.id ?? null,
        displayName,
        email: profile.email || user.email || "",
        role: profile.role || "ev_owner",
        roleLabel: formatRole(profile.role || "ev_owner"),
        phone: profile.phone,
      }}
      getIdToken={async () => (await getAuthToken()) ?? ""}
      syncError={syncError}
      onSignOut={() => void handleSignOut()}
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.appBg,
  },
  gatePage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: colors.appBg,
  },
  errorCard: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 24,
    gap: 12,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
  },
  errorText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.muted,
  },
  primaryBtn: {
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#ffffff",
    fontSize: 14.5,
    fontWeight: "700",
  },
  secondaryBtn: {
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
  },
});
