import { Platform } from "react-native";

export type AppVariant = "owner" | "staff";

export const APP_VARIANT: AppVariant = "owner";
export const IS_WEB = Platform.OS === "web";
export const IS_OWNER_APP = true;
export const IS_STAFF_PORTAL = false;
export const EXPECTED_PLATFORM: AppVariant = "owner";
export const EXPECTED_CLIENT = IS_WEB ? "web" : "owner_app";

export const STAFF_PORTAL_URL = (process.env.EXPO_PUBLIC_AUTH_WEB_ORIGIN?.trim() ||
  (typeof window !== "undefined" ? window.location?.origin : "") || "http://localhost:8081").replace(/\/+$/, "");
export const DOWNLOAD_PAGE_PATH = "/download";

export const getDownloadPageUrl = (): string => {
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${DOWNLOAD_PAGE_PATH}`;
  }
  return `${STAFF_PORTAL_URL}${DOWNLOAD_PAGE_PATH}`;
};
