import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { onAuthStateChanged, signOut } from "firebase/auth";
import type { User } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { API_BASE_URL, formatRole } from "@/lib/api";
import { clearSessionProfile, setSessionProfile } from "@/lib/session";
import type { PendingSignupProfile, ServerProfile } from "@/lib/api";
import AuthScreen from "@/components/AuthScreen";
import DashboardScreen from "@/components/DashboardScreen";

export default function IndexScreen() {
  const pendingSignupRef = useRef<PendingSignupProfile | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ServerProfile | null>(null);
  const [syncError, setSyncError] = useState("");

  const syncProfileWithServer = useCallback(
    async (firebaseUser: User, pending?: PendingSignupProfile | null) => {
      setSyncError("");
      const body = pending
        ? {
            full_name: pending.full_name,
            phone: pending.phone,
            role: pending.role,
          }
        : firebaseUser.displayName
          ? { full_name: firebaseUser.displayName }
          : {};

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
            if (response.status === 403 || response.status === 409) {
              const errorBody = await response.json().catch(() => null);
              setSyncError(
                errorBody?.detail || "Unable to load your profile right now."
              );
            }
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
    } catch {
      setSyncError("Could not sign out. Please try again.");
    }
  };

  if (initializing) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#00c389" />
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

  const displayName =
    profile?.full_name ||
    user.displayName ||
    user.email?.split("@")[0] ||
    "EVCare User";

  return (
    <DashboardScreen
      user={{
        id: profile?.id ?? null,
        displayName,
        email: profile?.email || user.email || "",
        role: profile?.role || "ev_owner",
        roleLabel: formatRole(profile?.role || "ev_owner"),
        phone: profile?.phone,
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
    backgroundColor: "#f3faf7",
  },
});

