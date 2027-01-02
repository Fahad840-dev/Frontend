import Constants from "expo-constants";
import { Platform } from "react-native";

const DEFAULT_API_PORT = 8000;

const getExpoDevHost = (): string | null => {
  const constants = Constants as unknown as {
    expoConfig?: { hostUri?: string };
    expoGoConfig?: { debuggerHost?: string };
    manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } };
  };

  const hostUri =
    constants.expoConfig?.hostUri ||
    constants.expoGoConfig?.debuggerHost ||
    constants.manifest2?.extra?.expoGo?.debuggerHost;

  if (!hostUri) {
    return null;
  }

  const host = hostUri.split("/")[0].split(":")[0];
  return host || null;
};

const isLoopbackHost = (host: string | null | undefined) =>
  !host || host === "localhost" || host === "127.0.0.1";

const isLoopbackUrl = (url: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(?::\d+)?(?:\/|$)/i.test(url);

export const resolveApiBaseUrl = (): string => {
  const configured = process.env.EXPO_PUBLIC_API_URL
    ?.trim()
    .replace(/\/+$/, "");
  const expoHost = getExpoDevHost();

  if (configured) {
    if (Platform.OS !== "web" && isLoopbackUrl(configured)) {
      if (!isLoopbackHost(expoHost)) {
        return `http://${expoHost}:${DEFAULT_API_PORT}`;
      }
      if (Platform.OS === "android") {
        return `http://10.0.2.2:${DEFAULT_API_PORT}`;
      }
    }
    return configured;
  }

  if (Platform.OS === "web" && typeof window !== "undefined") {
    const { hostname, protocol } = window.location;
    if (!isLoopbackHost(hostname)) {
      return protocol === "https:" ? window.location.origin + "/api" : `http://${hostname}:${DEFAULT_API_PORT}`;
    }
  }

  if (!isLoopbackHost(expoHost)) {
    return `http://${expoHost}:${DEFAULT_API_PORT}`;
  }

  if (Platform.OS === "android") {
    return `http://10.0.2.2:${DEFAULT_API_PORT}`;
  }

  return `http://localhost:${DEFAULT_API_PORT}`;
};

export const API_BASE_URL = resolveApiBaseUrl();

