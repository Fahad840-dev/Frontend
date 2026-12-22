import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import type { ServerProfile } from "@/lib/api";
import { auth } from "@/lib/firebase";

let cachedProfile: ServerProfile | null = null;

export const setSessionProfile = (profile: ServerProfile | null) => {
  cachedProfile = profile;
};

export const clearSessionProfile = () => {
  cachedProfile = null;
};

export async function fetchSessionProfile(
  force = false
): Promise<ServerProfile> {
  if (!force && cachedProfile) {
    return cachedProfile;
  }
  if (!auth.currentUser) {
    throw new Error("Please sign in to continue.");
  }
  const profile = await apiRequest<ServerProfile>("/auth/sync", {
    method: "POST",
    body: JSON.stringify({}),
  });
  cachedProfile = profile;
  return profile;
}

export function useSessionProfile() {
  const [profile, setProfile] = useState<ServerProfile | null>(cachedProfile);
  const [loading, setLoading] = useState(!cachedProfile);
  const [error, setError] = useState("");

  const load = useCallback(async (force = false) => {
    setLoading(true);
    setError("");
    try {
      const next = await fetchSessionProfile(force);
      setProfile(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!cachedProfile) {
      void load();
    }
  }, [load]);

  return {
    profile,
    loading,
    error,
    reload: () => load(true),
  };
}
