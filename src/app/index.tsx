import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import type { Href } from "expo-router";
import { onAuthStateChanged, signOut } from "firebase/auth";
import type { User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { API_BASE_URL, formatRole } from "@/lib/api";
import type { PendingSignupProfile, ServerProfile } from "@/lib/api";
import { getRoleHome, getRoleMeta } from "@/lib/roles";
import { clearSessionProfile, setSessionProfile } from "@/lib/session";
import { colors, radius } from "@/lib/theme";
import { EXPECTED_CLIENT, EXPECTED_PLATFORM } from "@/lib/variant";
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
  const pendingSignupRef = useRef<PendingSignupProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ServerProfile | null>(null);
  const [syncError, setSyncError] = useState("");

  const syncProfileWithServer = useCallback(
    async (firebaseUser: User, pending?: PendingSignupProfile | null) => {
      setSyncError("");
      const body: Record<string, unknown> = { client: EXPECTED_CLIENT };
      if (pending) {
        body.full_name = pending.full_name;
        body.phone = pending.phone;
        body.role = pending.role;
      } else if (firebaseUser.displayName) {
        body.full_name = firebaseUser.displayName;
      }

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const idToken = await firebaseUser.getIdToken();
          const response = await fetch(`${API_BASE_URL}/auth/sync`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${idToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
          });

          if (response.status >= 500 && attempt === 0) {
            await new Promise((r) => setTimeout(r, 600));
            continue;
          }

          if (!response.ok) {
            const errorBody = await response.json().catch(() => null);
            setSyncError(
              errorBody?.detail ||
                `Unable to load your profile right now (${response.status}).`
            );
            return;
          }

          const data: ServerProfile = await response.json();
          setSessionProfile(data);
          setProfile(data);
          setSyncError("");
          return;
        } catch {
          if (attempt === 0) {
            await new Promise((r) => setTimeout(r, 600));
            continue;
          }
          setSyncError(
            "Cannot reach the server right now. Check your connection and try again."
          );
        }
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!active) return;
      setUser(currentUser);
      setInitializing(false);

      if (currentUser) {
        const pending = pendingSignupRef.current;
        pendingSignupRef.current = null;
        setProfile(null);
        setSyncError("");
        void syncProfileWithServer(currentUser, pending);
      } else {
        clearSessionProfile();
        setProfile(null);
        setSyncError("");
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [syncProfileWithServer]);

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      clearSessionProfile();
      setProfile(null);
      setSyncError("");
    } catch {
      setSyncError("Could not sign out. Please try again.");
    }
  };

  if (initializing) {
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
            onPress={() => void syncProfileWithServer(user, null)}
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

  if (!meta) {
    return (
      <PlatformGate
        kind="unsupported"
        roleLabel={profile.role}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  if (meta.platform !== EXPECTED_PLATFORM) {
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

  if (meta.platform === "staff") {
    return <StaffHomeRedirect role={profile.role} />;
  }

  const displayName =
    profile.full_name ||
    user.displayName ||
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
        emailVerified: user.emailVerified,
      }}
      getIdToken={() => user.getIdToken()}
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
