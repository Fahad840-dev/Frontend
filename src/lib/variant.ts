export type AppVariant = "owner" | "staff";

export const APP_VARIANT: AppVariant =
  process.env.EXPO_PUBLIC_APP_VARIANT?.trim().toLowerCase() === "staff"
    ? "staff"
    : "owner";

export const IS_OWNER_APP = APP_VARIANT === "owner";
export const IS_STAFF_PORTAL = APP_VARIANT === "staff";

export const EXPECTED_PLATFORM: AppVariant = APP_VARIANT;
export const EXPECTED_CLIENT = IS_OWNER_APP ? "owner_app" : "staff_web";

export const STAFF_PORTAL_URL = "https://evcare-web.vercel.app";
export const DOWNLOAD_PAGE_PATH = "/download";

export const getDownloadPageUrl = (): string => {
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${DOWNLOAD_PAGE_PATH}`;
  }
  return `${STAFF_PORTAL_URL}${DOWNLOAD_PAGE_PATH}`;
};
