import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { apiRequest, type ServerProfile, type PendingSignupProfile } from "@/lib/api";
import { getAuthUser, subscribeAuth, useAuth } from "@/lib/auth";
import { EXPECTED_CLIENT } from "@/lib/variant";

let owner: ReturnType<typeof getAuthUser> = null;
let cached: ServerProfile | null = null;
let pending: Promise<ServerProfile> | undefined;
let generation = 0;
const listeners = new Set<() => void>();
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
function snapshot() { return owner === getAuthUser() ? cached : null; }
export function useCachedProfile() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
export function setSessionProfile(profile: ServerProfile | null) {
  generation++;
  pending = undefined;
  owner = getAuthUser();
  cached = profile;
  listeners.forEach(fn => fn());
}
export const clearSessionProfile = () => setSessionProfile(null);
subscribeAuth(() => { if (owner !== getAuthUser()) clearSessionProfile(); });

export function fetchSessionProfile(force = false, signup?: PendingSignupProfile | null) {
  const user = getAuthUser();
  if (!user) return Promise.reject(Error("Please sign in to continue."));
  if (!force && !signup && snapshot()) return Promise.resolve(cached!);
  if (!signup && pending) return pending;
  const version = ++generation;
  const client = signup ? (signup.role === "ev_owner" ? "owner_app" : "staff_web") : EXPECTED_CLIENT;
  pending = apiRequest<ServerProfile>("/auth/sync", {
    method: "POST", body: JSON.stringify({ ...(signup || {}), client }),
  }).then(profile => {
    if (version !== generation || user !== getAuthUser()) throw Error("Session changed.");
    setSessionProfile(profile);
    return profile;
  }).finally(() => { if (version === generation) pending = undefined; });
  return pending;
}

export function useSessionProfile() {
  const { ready, user } = useAuth();
  const profile = useCachedProfile();
  const [failure, setFailure] = useState<{user: typeof user; message: string} | null>(null);
  const load = useCallback(async (force = false) => {
    setFailure(null);
    if (!user) return;
    try { await fetchSessionProfile(force); }
    catch (err) {
      if (user === getAuthUser()) setFailure({user, message: err instanceof Error ? err.message : "Could not load profile."});
    }
  }, [user]);
  useEffect(() => { if (ready && !profile) void load(); }, [ready, profile, load]);
  const error = failure?.user === user ? failure?.message || "" : "";
  return { profile, error, loading: !ready || (!!user && !profile && !error), reload: () => load(true) };
}

if (typeof window !== "undefined") {
  let checkedAt = 0;
  function reconcile(force = false) {
    if (!getAuthUser() || !snapshot() || (!force && Date.now() - checkedAt < 30000)) return;
    checkedAt = Date.now();
    void fetchSessionProfile(true).catch(() => {});
  }
  window.addEventListener("focus", () => reconcile());
  window.addEventListener("storage", e => {
    if (e.key === "ev-role-change") reconcile(true);
  });
}
