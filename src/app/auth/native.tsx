import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { API_BASE_URL } from "@/lib/api";
import { completeNativeHandoff, getAuthUser } from "@/lib/auth";
import { colors, radius } from "@/lib/theme";

const ANDROID_RETURN_LINK = "evcare://auth/native";

const loadNeonWebAuth = () => {
  const module = require("@/lib/neonWeb") as typeof import("@/lib/neonWeb");
  return module.getNeonWebAuth();
};

const readDetail = (payload: unknown): string | null => {
  if (!payload || typeof payload !== "object" || !("detail" in payload)) {
    return null;
  }
  const detail = (payload as { detail?: unknown }).detail;
  return typeof detail === "string" ? detail : null;
};

export default function NativeAuthBridgeScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ code?: string; auto?: string }>();
  const startedRef = useRef(false);
  const [status, setStatus] = useState<"working" | "idle" | "done" | "error">(
    "working"
  );
  const [message, setMessage] = useState("Checking your session...");
  const [deepLink, setDeepLink] = useState("");

  const completeWebHandoff = useCallback(async (): Promise<boolean> => {
    const { adapter, getJWTToken } = loadNeonWebAuth();
    const session = await adapter.getSession();
    if (session?.error) {
      throw new Error(
        session.error.message || "Could not load your session. Please try again."
      );
    }
    const webUser = session?.data?.user ?? session?.data?.session?.user ?? null;
    if (!webUser) {
      return false;
    }
    const jwt = await getJWTToken();
    if (!jwt) {
      throw new Error("Could not read your session token. Please sign in again.");
    }

    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}/auth/native/handoff`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${jwt}`,
          "Content-Type": "application/json",
        },
      });
    } catch {
      throw new Error(
        "Cannot reach the EV Care API. Check your connection and try again."
      );
    }
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(
        readDetail(payload) || "Could not create a sign-in code. Please try again."
      );
    }
    const code =
      payload && typeof payload === "object" && "code" in payload
        ? String((payload as { code?: unknown }).code ?? "")
        : "";
    if (!code) {
      throw new Error("The server did not return a sign-in code.");
    }

    const target = `${ANDROID_RETURN_LINK}?code=${encodeURIComponent(code)}`;
    setDeepLink(target);
    setStatus("done");
    setMessage("Signed in with Google. Returning to the EV Care app...");
    window.location.href = target;
    return true;
  }, []);

  const startGoogle = useCallback(async () => {
    setStatus("working");
    setMessage("Redirecting to Google...");
    try {
      const { adapter } = loadNeonWebAuth();
      const callbackURL = `${window.location.origin}/auth/native`;
      const result = await adapter.signIn.social({
        provider: "google",
        callbackURL,
        errorCallbackURL: callbackURL,
      });
      if (result?.error) {
        throw new Error(result.error.message || "Google sign-in failed.");
      }
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error ? error.message : "Google sign-in failed."
      );
    }
  }, []);

  useEffect(() => {
    if (Platform.OS === "web" || startedRef.current) {
      return;
    }
    startedRef.current = true;
    const rawCode = Array.isArray(params.code) ? params.code[0] : params.code;
    if (!rawCode) {
      if (getAuthUser()) {
        router.replace("/");
        return;
      }
      setStatus("error");
      setMessage(
        "No sign-in code was provided. Please return to the app and try Google sign-in again."
      );
      return;
    }
    void (async () => {
      try {
        setStatus("working");
        setMessage("Finishing sign-in...");
        await completeNativeHandoff(rawCode);
        setStatus("done");
        setMessage("Signed in. Opening EV Care...");
        router.replace("/");
      } catch (error) {
        if (getAuthUser()) {
          router.replace("/");
          return;
        }
        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "Could not finish sign-in. Please try again."
        );
      }
    })();
  }, [params.code, router]);

  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined" || startedRef.current) {
      return;
    }
    startedRef.current = true;
    void (async () => {
      const search = new URLSearchParams(window.location.search);
      const oauthError = search.get("error");
      if (oauthError) {
        setStatus("error");
        setMessage(`Google sign-in failed: ${oauthError}`);
        return;
      }
      try {
        setStatus("working");
        setMessage("Checking your session...");
        if (await completeWebHandoff()) {
          return;
        }
        if (search.get("auto") === "1") {
          await startGoogle();
          return;
        }
        setStatus("idle");
        setMessage("Continue with Google to sign in to the EV Care Android app.");
      } catch (error) {
        setStatus("error");
        setMessage(
          error instanceof Error
            ? error.message
            : "Google sign-in failed. Please try again."
        );
      }
    })();
  }, [completeWebHandoff, startGoogle]);

  if (Platform.OS !== "web") {
    return (
      <View style={styles.screen}>
        <View style={styles.card}>
          {status === "working" || status === "done" ? (
            <ActivityIndicator color={colors.primary} size="large" />
          ) : null}
          <Text style={styles.title}>EV Care sign-in</Text>
          <Text style={styles.message}>{message}</Text>
          {status === "error" ? (
            <Pressable
              style={styles.button}
              onPress={() => router.replace("/")}
            >
              <Text style={styles.buttonText}>Back to sign-in</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        {status === "working" || status === "done" ? (
          <ActivityIndicator color={colors.primary} size="large" />
        ) : null}
        <Text style={styles.title}>Sign in to the EV Care app</Text>
        <Text style={styles.message}>{message}</Text>
        {status === "idle" ? (
          <Pressable style={styles.button} onPress={() => void startGoogle()}>
            <Text style={styles.buttonText}>Continue with Google</Text>
          </Pressable>
        ) : null}
        {status === "done" ? (
          <Pressable
            style={[styles.button, styles.secondaryButton]}
            onPress={() => {
              if (deepLink && typeof window !== "undefined") {
                window.location.href = deepLink;
              }
            }}
          >
            <Text style={styles.secondaryButtonText}>Open EV Care app</Text>
          </Pressable>
        ) : null}
        {status === "error" ? (
          <Pressable style={styles.button} onPress={() => void startGoogle()}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.appBg,
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
    gap: 14,
    padding: 28,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    textAlign: "center",
  },
  button: {
    marginTop: 4,
    width: "100%",
    alignItems: "center",
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
  },
  secondaryButton: {
    backgroundColor: colors.primarySoft,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: "700",
    color: colors.primaryDark,
  },
});
