export type AppVariant = "owner" | "staff";

export const APP_VARIANT: AppVariant =
  process.env.EXPO_PUBLIC_APP_VARIANT?.trim().toLowerCase() === "staff"
    ? "staff"
    : "owner";

export const IS_OWNER_APP = APP_VARIANT === "owner";
export const IS_STAFF_PORTAL = APP_VARIANT === "staff";

export const EXPECTED_PLATFORM: AppVariant = APP_VARIANT;
export const EXPECTED_CLIENT = IS_OWNER_APP ? "owner_app" : "staff_web";

export const APK_DOWNLOAD_URL =
  process.env.EXPO_PUBLIC_APK_DOWNLOAD_URL?.trim() || "";
export const STAFF_PORTAL_URL = "https://evcare-web.vercel.app";
