import { useSyncExternalStore } from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE_URL } from "@/lib/apiUrl";
import type {
  NeonWebAuth,
  NeonWebError,
  NeonWebUser,
} from "@/lib/neonWeb";

export interface AuthUser {
  uid: string;
  email: string;
  name: string | null;
  emailVerified: boolean;
}

interface AuthState {
  ready: boolean;
  user: AuthUser | null;
}

interface NativeSession {
  token: string;
  expires_at: string;
  user: {
    uid: string;
    email: string | null;
    name: string | null;
    email_verified: boolean;
  };
}

export class AuthError extends Error {
  code: string;

  constructor(message: string, code = "auth_error") {
    super(message);
    this.name = "AuthError";
    this.code = code;
  }
}

const APP_TOKEN_KEY = "evcare.auth.appToken";
const AUTH_USER_KEY = "evcare.auth.user";
const ANDROID_REDIRECT = "evcare://auth/native";

const WEB_ORIGIN = (
  process.env.EXPO_PUBLIC_AUTH_WEB_ORIGIN?.trim() ||
  (typeof window !== "undefined" ? window.location?.origin : "") || "http://localhost:8081"
).replace(/\/+$/, "");

const CODE_MAP: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "invalid_credentials",
  INVALID_PASSWORD: "invalid_credentials",
  USER_NOT_FOUND: "invalid_credentials",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "invalid_credentials",
  USER_ALREADY_EXISTS: "email_exists",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "email_exists",
  PASSWORD_TOO_SHORT: "weak_password",
  PASSWORD_TOO_LONG: "weak_password",
  INVALID_EMAIL: "invalid_email",
  VALIDATION_ERROR: "invalid_email",
  INVALID_ORIGIN: "origin_error",
  INVALID_CALLBACKURL: "origin_error",
  TOO_MANY_REQUESTS: "too_many_requests",
};

const normalizeCode = (code?: string): string => {
  if (!code) {
    return "auth_error";
  }
  return CODE_MAP[code.toUpperCase()] ?? code.toLowerCase();
};

const statusToCode = (status: number, message: string): string => {
  if (status === 401) {
    return "invalid_credentials";
  }
  if (status === 409) {
    return "email_exists";
  }
  if (status === 403) {
    return "user_disabled";
  }
  if (status === 429) {
    return "too_many_requests";
  }
  if (status >= 500) {
    return "service_unavailable";
  }
  if (message.toLowerCase().includes("password too short")) {
    return "weak_password";
  }
  if (message.toLowerCase().includes("invalid email")) {
    return "invalid_email";
  }
  return "auth_error";
};

const friendlyMessage = (
  code: string,
  message: string,
  fallback: string
): string => {
  switch (code) {
    case "invalid_credentials":
      return "Invalid email or password. If you haven't registered yet, please register first.";
    case "email_exists":
      return "An account with this email already exists. Try signing in instead.";
    case "weak_password":
      return "Password is too weak. Please use at least 12 characters.";
    case "invalid_email":
      return "Please enter a valid email address.";
    case "network_error":
      return "Network error. Check your internet connection and try again.";
    case "user_disabled":
      return "This account has been disabled. Please contact support.";
    case "too_many_requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "service_unavailable":
      return "Authentication service is temporarily unavailable. Please try again shortly.";
    case "origin_error":
      return "This sign-in method is not available from this site yet. Please contact support.";
    case "cancelled":
      return "Google sign-in was cancelled.";
    default:
      return message || fallback;
  }
};

export const getAuthErrorMessage = (
  error: unknown,
  fallback: string
): string => {
  if (error instanceof AuthError) {
    return friendlyMessage(error.code, error.message, fallback);
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
};

const toAuthError = (error: NeonWebError, fallback: string): AuthError => {
  const code = normalizeCode(error.code);
  const message =
    error.message || fallback;
  return new AuthError(message, code);
};

const mapWebUser = (user: NeonWebUser): AuthUser => ({
  uid: String(user.id),
  email: String(user.email ?? "").trim().toLowerCase(),
  name:
    typeof user.name === "string" && user.name.trim()
      ? user.name.trim()
      : null,
  emailVerified: Boolean(user.emailVerified),
});

const mapNativeUser = (user: NativeSession["user"]): AuthUser => ({
  uid: String(user.uid),
  email: String(user.email ?? "").trim().toLowerCase(),
  name:
    typeof user.name === "string" && user.name.trim()
      ? user.name.trim()
      : null,
  emailVerified: Boolean(user.email_verified),
});

let state: AuthState = { ready: false, user: null };
const listeners = new Set<() => void>();

const setState = (next: AuthState) => {
  if (state.ready && next.ready && state.user?.uid === next.user?.uid && state.user?.emailVerified === next.user?.emailVerified && state.user?.email === next.user?.email) return;
  state = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = () => state;

export const subscribeAuth = subscribe;

export function useAuth() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function getAuthUser(): AuthUser | null {
  return state.user;
}

let nativeToken: string | null = null;

const persistNativeSession = async (
  token: string,
  user: AuthUser
): Promise<void> => {
  nativeToken = token;
  await AsyncStorage.multiSet([
    [APP_TOKEN_KEY, token],
    [AUTH_USER_KEY, JSON.stringify(user)],
  ]);
};

const clearNativeSession = async (): Promise<void> => {
  nativeToken = null;
  await AsyncStorage.multiRemove([APP_TOKEN_KEY, AUTH_USER_KEY]);
};

const loadWebAuth = (): NeonWebAuth => {
  const module = require("@/lib/neonWeb") as typeof import("@/lib/neonWeb");
  return module.getNeonWebAuth();
};

const refreshWebSession = async (): Promise<AuthUser | null> => {
  const { adapter } = loadWebAuth();
  const result = await adapter.getSession();
  if (result?.error) {
    throw toAuthError(result.error, "Could not load your session.");
  }
  const webUser =
    result?.data?.user ?? result?.data?.session?.user ?? null;
  return webUser ? mapWebUser(webUser) : null;
};

const requestJson = async <T,>(
  path: string,
  init: RequestInit,
  fallback: string
): Promise<T> => {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...(init.headers as Record<string, string> | undefined),
      },
    });
  } catch {
    throw new AuthError(
      "Network error. Check your internet connection and try again.",
      "network_error"
    );
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const detail =
      payload && typeof payload === "object" && "detail" in payload
        ? (payload as { detail?: unknown }).detail
        : null;
    const message =
      typeof detail === "string" && detail.trim() ? detail : fallback;
    throw new AuthError(message, statusToCode(response.status, message));
  }
  return payload as T;
};

const requestNativePasswordSession = (
  mode: "sign-in" | "sign-up",
  email: string,
  password: string,
  name?: string
): Promise<NativeSession> =>
  requestJson<NativeSession>(
    "/auth/native/password",
    {
      method: "POST",
      body: JSON.stringify({
        mode,
        email,
        password,
        ...(mode === "sign-up" && name ? { name } : {}),
      }),
    },
    mode === "sign-up" ? "Registration failed." : "Sign in failed."
  );

export async function completeNativeHandoff(code: string): Promise<void> {
  if (!code.trim()) {
    throw new AuthError("Sign-in code is missing.", "handoff_failed");
  }
  const session = await requestJson<NativeSession>(
    "/auth/native/handoff/exchange",
    {
      method: "POST",
      body: JSON.stringify({ code: code.trim() }),
    },
    "This sign-in link has expired. Please try again."
  );
  const user = mapNativeUser(session.user);
  await persistNativeSession(session.token, user);
  setState({ ready: true, user });
}

export async function requestVerificationCode(email: string): Promise<void> {
  const result = await loadWebAuth().adapter.emailOtp.sendVerificationOtp({
    email: email.trim().toLowerCase(), type: "email-verification",
  });
  if (result.error) throw toAuthError(result.error, "Unable to request a verification code.");
}

export async function confirmVerificationCode(email: string, otp: string): Promise<void> {
  const result = await loadWebAuth().adapter.emailOtp.verifyEmail({
    email: email.trim().toLowerCase(), otp: otp.trim(),
  });
  if (result.error) throw toAuthError(result.error, "Check the code or request a new one.");
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<void> {
  if (Platform.OS === "web") {
    const { adapter } = loadWebAuth();
    const result = await adapter.signIn.email({
      email: email.trim().toLowerCase(),
      password,
    });
    if (result?.error) {
      throw toAuthError(result.error, "Sign in failed.");
    }
    const user = await refreshWebSession();
    if (!user) throw new AuthError("No sign-in session was saved. Allow cookies for this site and try again.", "missing_session");
    setState({ ready: true, user });
    return;
  }
  const session = await requestNativePasswordSession(
    "sign-in",
    email.trim().toLowerCase(),
    password
  );
  const user = mapNativeUser(session.user);
  await persistNativeSession(session.token, user);
  setState({ ready: true, user });
}

export async function signUpWithEmail(
  email: string,
  password: string,
  name: string
): Promise<void> {
  if (Platform.OS === "web") {
    const { adapter } = loadWebAuth();
    const result = await adapter.signUp.email({
      email: email.trim().toLowerCase(),
      password,
      name: name.trim(),
    });
    if (result?.error) {
      throw toAuthError(result.error, "Registration failed.");
    }
    const user = await refreshWebSession();
    if (!user) throw new AuthError("Check your email to verify your account, then sign in to complete registration.", "email_not_verified");
    setState({ ready: true, user });
    return;
  }
  const session = await requestNativePasswordSession(
    "sign-up",
    email.trim().toLowerCase(),
    password,
    name.trim()
  );
  const user = mapNativeUser(session.user);
  await persistNativeSession(session.token, user);
  setState({ ready: true, user });
}

export async function signInWithGoogle(): Promise<void> {
  if (Platform.OS === "web") {
    const { adapter } = loadWebAuth();
    const callbackURL = new URL("/", window.location.origin);
    const next = new URLSearchParams(window.location.search).get("next");
    if (next && /^\/(?![\/\\])/.test(next)) callbackURL.searchParams.set("next",next);
    const result = await adapter.signIn.social({
      provider: "google",
      callbackURL: callbackURL.href,
      errorCallbackURL: `${window.location.origin}/?auth_error=google`,
    });
    if (result?.error) {
      throw toAuthError(result.error, "Google sign-in failed.");
    }
    return;
  }

  const webBrowser = require("expo-web-browser") as typeof import("expo-web-browser");
  const result = await webBrowser.openAuthSessionAsync(
    `${WEB_ORIGIN}/auth/native?auto=1`,
    ANDROID_REDIRECT
  );
  if (result.type === "cancel" || result.type === "dismiss") {
    throw new AuthError("Google sign-in was cancelled.", "cancelled");
  }
  if (result.type !== "success" || !result.url) {
    throw new AuthError(
      "Google sign-in did not complete. Please try again.",
      "google_failed"
    );
  }
  const code = extractQueryParam(result.url, "code");
  if (!code) {
    const upstreamError = extractQueryParam(result.url, "error");
    throw new AuthError(
      upstreamError
        ? `Google sign-in failed: ${upstreamError}`
        : "Google sign-in did not return a sign-in code.",
      "google_failed"
    );
  }
  await completeNativeHandoff(code);
}

const extractQueryParam = (url: string, key: string): string | null => {
  const queryStart = url.indexOf("?");
  if (queryStart === -1) {
    return null;
  }
  const query = url.slice(queryStart + 1).split("#")[0];
  for (const pair of query.split("&")) {
    const [rawKey, rawValue = ""] = pair.split("=");
    if (decodeURIComponent(rawKey) === key) {
      return decodeURIComponent(rawValue.replace(/\+/g, " "));
    }
  }
  return null;
};

export async function requestPasswordReset(email: string): Promise<void> {
  await requestJson<{ status: boolean }>(
    "/auth/password/forgot",
    {
      method: "POST",
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    },
    "Could not send password reset email."
  );
}

export async function resetPassword(
  token: string,
  newPassword: string
): Promise<void> {
  await requestJson<{ status: boolean }>(
    "/auth/password/reset",
    {
      method: "POST",
      body: JSON.stringify({ token, new_password: newPassword }),
    },
    "Could not reset your password. The link may have expired."
  );
}

let tokenRequest: Promise<string | null> | undefined;
subscribeAuth(() => { tokenRequest = undefined; });
export async function getAuthToken(): Promise<string | null> {
  if (Platform.OS === "web") {
    try {
      const { getJWTToken } = loadWebAuth();
      if (!tokenRequest) {
        const request = getJWTToken().finally(() => {
          if (tokenRequest === request) tokenRequest = undefined;
        });
        tokenRequest = request;
      }
      return (await tokenRequest) || null;
    } catch {
      return null;
    }
  }
  return nativeToken;
}

export async function signOut(): Promise<void> {
  if (Platform.OS === "web") {
    try {
      const { adapter } = loadWebAuth();
      await adapter.signOut();
    } finally {
      setState({ ready: true, user: null });
    }
    return;
  }
  const token = nativeToken;
  await clearNativeSession();
  setState({ ready: true, user: null });
  if (token) {
    try {
      await fetch(`${API_BASE_URL}/auth/native/sign-out`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // The local session is cleared even if the network sign-out fails.
    }
  }
}

const initNative = async (): Promise<void> => {
  try {
    const token = await AsyncStorage.getItem(APP_TOKEN_KEY);
    const userJson = await AsyncStorage.getItem(AUTH_USER_KEY);
    if (token && userJson) {
      const parsed = JSON.parse(userJson) as AuthUser;
      if (parsed && typeof parsed.uid === "string") {
        nativeToken = token;
        setState({ ready: true, user: parsed });
        return;
      }
    }
  } catch {
    nativeToken = null;
  }
  setState({ ready: true, user: null });
};

let initPromise: Promise<void> | null = null;

export const initAuth = (): Promise<void> => {
  if (!initPromise) {
    if (Platform.OS === "web") {
      initPromise = refreshWebSession()
        .then((user) => setState({ ready: true, user }))
        .catch(() => setState({ ready: true, user: null }));

      if (typeof window !== "undefined") {
        window.addEventListener("focus", () => {
          const previous = state;
          void refreshWebSession()
            .then((user) => {
              if (state === previous) setState({ ready: true, user });
            })
            .catch(() => undefined);
        });
      }
    } else {
      initPromise = initNative();
    }
  }
  return initPromise;
};

void initAuth();
