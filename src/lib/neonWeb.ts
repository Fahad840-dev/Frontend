import { createInternalNeonAuth } from "@neon/auth";
import { BetterAuthReactAdapter } from "@neon/auth/react";

export interface NeonWebUser {
  id: string;
  email?: string | null;
  name?: string | null;
  emailVerified?: boolean;
}

export interface NeonWebError {
  code?: string;
  message?: string;
  status?: number;
}

export interface NeonWebSessionResult {
  data?: {
    user?: NeonWebUser | null;
    session?: { user?: NeonWebUser | null } | null;
  } | null;
  error?: NeonWebError | null;
}

export interface NeonWebClient {
  emailOtp: {
    sendVerificationOtp(input: {email: string; type: "email-verification"}): Promise<{error?: NeonWebError | null}>;
    verifyEmail(input: {email: string; otp: string}): Promise<{error?: NeonWebError | null}>;
  };
  getSession: () => Promise<NeonWebSessionResult>;
  signIn: {
    email: (input: {
      email: string;
      password: string;
    }) => Promise<NeonWebSessionResult>;
    social: (input: {
      provider: "google";
      callbackURL: string;
      errorCallbackURL?: string;
    }) => Promise<NeonWebSessionResult>;
  };
  signUp: {
    email: (input: {
      email: string;
      password: string;
      name: string;
    }) => Promise<NeonWebSessionResult>;
  };
  signOut: () => Promise<NeonWebSessionResult>;
}

export interface NeonWebAuth {
  adapter: NeonWebClient;
  getJWTToken: () => Promise<string | null>;
}

let instance: NeonWebAuth | null = null;

export function getNeonWebAuth(): NeonWebAuth {
  if (!instance) {
    const url = process.env.EXPO_PUBLIC_NEON_AUTH_URL?.trim();
    if (!url) {
      throw new Error("EXPO_PUBLIC_NEON_AUTH_URL is not configured.");
    }
    instance = createInternalNeonAuth(url, {
      adapter: BetterAuthReactAdapter(),
    }) as unknown as NeonWebAuth;
  }
  return instance;
}
