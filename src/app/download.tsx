import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { BoltIcon } from "@/components/Icons";
import { fetchAndroidRelease } from "@/lib/api";
import type { AndroidReleaseInfo } from "@/lib/api";
import { colors, radius } from "@/lib/theme";

const REFRESH_INTERVAL_MS = 20000;

const formatDateTime = (value: string | null | undefined): string => {
  if (!value) {
    return "-";
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const shortId = (value: string | null | undefined): string =>
  value ? value.slice(0, 8) : "-";

export default function DownloadScreen() {
  const router = useRouter();
  const [info, setInfo] = useState<AndroidReleaseInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    try {
      const next = await fetchAndroidRelease();
      setInfo(next);
      setError("");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not load the latest app release."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const timer = setInterval(() => {
      void load(true);
    }, REFRESH_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const release = info?.release ?? null;
  const latestBuild = info?.latest_build ?? null;
  const activeBuild =
    latestBuild && latestBuild.id !== release?.id ? latestBuild : null;
  const state = info?.state ?? (error ? "unavailable" : "no_release");
  const updateInProgress =
    state === "building" || Boolean(info?.update_in_progress);
  const downloadUrl = release?.download_url ?? null;

  const openDownload = () => {
    if (downloadUrl) {
      void Linking.openURL(downloadUrl);
    }
  };

  const openBuild = () => {
    if (latestBuild?.build_url) {
      void Linking.openURL(latestBuild.build_url);
    }
  };

  const stateBadge =
    state === "ready"
      ? { label: "LATEST RELEASE READY", bg: colors.successBg, border: colors.successBorder, text: colors.success }
      : state === "building"
        ? { label: "NEW BUILD IN PROGRESS", bg: colors.warningBg, border: colors.warningBorder, text: colors.warning }
        : state === "unavailable"
          ? { label: "STATUS UNAVAILABLE", bg: colors.dangerBg, border: colors.dangerBorder, text: colors.danger }
          : { label: "NO RELEASE PUBLISHED YET", bg: colors.primarySoft, border: colors.successBorder, text: colors.primaryDark };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.shell}>
          <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <View style={styles.logoWrap}>
                <BoltIcon size={20} color={colors.primary} />
              </View>
              <View>
                <Text style={styles.brand}>EV Care</Text>
                <Text style={styles.brandSub}>Android App Downloads</Text>
              </View>
            </View>
            <Pressable
              style={styles.portalLink}
              onPress={() => router.replace("/")}
              accessibilityRole="button"
            >
              <Text style={styles.portalLinkText}>Open Portal</Text>
            </Pressable>
          </View>

          <View style={styles.hero}>
            <Text style={styles.eyebrow}>ANDROID APP - EV OWNERS</Text>
            <Text style={styles.title}>Download EV Care for Android</Text>
            <Text style={styles.subtitle}>
              Install the latest release directly on your Android phone. New
              production updates are published automatically and appear here as
              soon as the build finishes.
            </Text>
          </View>

          <View style={styles.statusCard}>
            <View style={styles.statusHeader}>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: stateBadge.bg, borderColor: stateBadge.border },
                ]}
              >
                {updateInProgress ? (
                  <ActivityIndicator size="small" color={stateBadge.text} />
                ) : (
                  <View
                    style={[styles.badgeDot, { backgroundColor: stateBadge.text }]}
                  />
                )}
                <Text style={[styles.badgeText, { color: stateBadge.text }]}>
                  {stateBadge.label}
                </Text>
              </View>
              <Pressable
                style={styles.refreshBtn}
                onPress={() => void load(true)}
                disabled={refreshing}
                accessibilityRole="button"
              >
                <Text style={styles.refreshBtnText}>
                  {refreshing ? "Refreshing..." : "Refresh"}
                </Text>
              </Pressable>
            </View>

            {loading && !info ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.mutedText}>Checking the latest release...</Text>
              </View>
            ) : null}

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorTitle}>Could not reach the release service</Text>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {state === "building" ? (
              <Text style={styles.statusText}>
                A new production build is in progress. The release card below
                still points to the last completed version until the new APK is
                ready.
              </Text>
            ) : state === "no_release" ? (
              <Text style={styles.statusText}>
                No production Android build has finished yet. This page refreshes
                every 20 seconds and will show the download automatically once it
                is available.
              </Text>
            ) : state === "ready" ? (
              <Text style={styles.statusText}>
                The latest production release is ready to download. Status
                refreshes every 20 seconds
                {info?.checked_at
                  ? ` - last checked ${formatDateTime(info.checked_at)}.`
                  : "."}
              </Text>
            ) : null}
          </View>

          <View style={styles.releaseCard}>
            <View style={styles.cardHeadingRow}>
              <View>
                <Text style={styles.cardEyebrow}>LATEST RELEASE</Text>
                <Text style={styles.cardTitle}>
                  {release
                    ? `EV Care v${release.version ?? "1.0.0"} - Build ${release.version_code ?? "?"}`
                    : "Release not available yet"}
                </Text>
              </View>
              {release?.status ? (
                <Text style={styles.statusPill}>
                  {release.status_label || release.status}
                </Text>
              ) : null}
            </View>

            {release ? (
              <View style={styles.metaGrid}>
                <View style={styles.metaItem}>
                  <Text style={styles.metaLabel}>Version code</Text>
                  <Text style={styles.metaValue}>{release.version_code ?? "-"}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Text style={styles.metaLabel}>Published</Text>
                  <Text style={styles.metaValue}>
                    {formatDateTime(release.completed_at)}
                  </Text>
                </View>
                <View style={styles.metaItem}>
                  <Text style={styles.metaLabel}>Build ID</Text>
                  <Text style={styles.metaValue}>{shortId(release.id)}</Text>
                </View>
                <View style={styles.metaItem}>
                  <Text style={styles.metaLabel}>Commit</Text>
                  <Text style={styles.metaValue}>
                    {release.commit ? release.commit.slice(0, 7) : "-"}
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={styles.mutedText}>
                Download becomes available when the first production build
                completes.
              </Text>
            )}

            <Pressable
              style={[
                styles.primaryBtn,
                !downloadUrl ? styles.primaryBtnDisabled : null,
              ]}
              onPress={openDownload}
              disabled={!downloadUrl}
              accessibilityRole="button"
            >
              <Text style={styles.primaryBtnText}>
                {downloadUrl ? "Download APK" : "APK Not Ready"}
              </Text>
            </Pressable>
            {downloadUrl ? (
              <Text style={styles.downloadNote}>
                {release?.download_source === "github"
                  ? "Permanent link hosted on GitHub Releases."
                  : "Hosted by Expo (available for roughly 14 days). Download and keep the APK you need."}
              </Text>
            ) : null}
            {release?.build_url ? (
              <Pressable
                style={styles.secondaryBtn}
                onPress={() => void Linking.openURL(release.build_url as string)}
                accessibilityRole="button"
              >
                <Text style={styles.secondaryBtnText}>View Build Details on Expo</Text>
              </Pressable>
            ) : null}
          </View>

          {activeBuild ? (
            <View style={styles.card}>
              <View style={styles.cardHeadingRow}>
                <View>
                  <Text style={styles.cardEyebrow}>LATEST BUILD ACTIVITY</Text>
                  <Text style={styles.cardTitle}>
                    {activeBuild.version
                      ? `v${activeBuild.version} - Build ${activeBuild.version_code ?? "?"}`
                      : `Build ${activeBuild.version_code ?? shortId(activeBuild.id)}`}
                  </Text>
                </View>
                <Text style={styles.statusPill}>
                  {activeBuild.status_label || activeBuild.status}
                </Text>
              </View>
              <Text style={styles.mutedText}>
                Started {formatDateTime(activeBuild.created_at)}
                {activeBuild.completed_at
                  ? ` - finished ${formatDateTime(activeBuild.completed_at)}`
                  : ""}
              </Text>
              {activeBuild.error_message ? (
                <Text style={styles.errorInline}>{activeBuild.error_message}</Text>
              ) : null}
              {updateInProgress ? (
                <View style={styles.progressRow}>
                  <ActivityIndicator size="small" color={colors.warning} />
                  <Text style={styles.progressText}>
                    Building the APK. Leave this page open; it updates automatically.
                  </Text>
                </View>
              ) : null}
              {activeBuild.build_url ? (
                <Pressable
                  style={styles.secondaryBtn}
                  onPress={openBuild}
                  accessibilityRole="button"
                >
                  <Text style={styles.secondaryBtnText}>Open Build on Expo</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardEyebrow}>HOW TO INSTALL</Text>
            <Text style={styles.cardTitle}>Install or update on your phone</Text>
            <View style={styles.stepRow}>
              <Text style={styles.stepNo}>1</Text>
              <Text style={styles.stepText}>
                Tap <Text style={styles.bold}>Download APK</Text> on your Android
                phone. The APK downloads to your Files/Downloads folder.
              </Text>
            </View>
            <View style={styles.stepRow}>
              <Text style={styles.stepNo}>2</Text>
              <Text style={styles.stepText}>
                Open the downloaded file and allow installs from your browser or
                file manager if Android asks.
              </Text>
            </View>
            <View style={styles.stepRow}>
              <Text style={styles.stepNo}>3</Text>
              <Text style={styles.stepText}>
                Install and open EV Care. Sign in with your EV owner account.
              </Text>
            </View>
            <View style={styles.stepRow}>
              <Text style={styles.stepNo}>4</Text>
              <Text style={styles.stepText}>
                To update later, download the newer APK here and install it over
                the existing app - your account data stays in the cloud.
              </Text>
            </View>
          </View>

          <View style={styles.infoBox}>
            <Text style={styles.infoTitle}>Automatic updates</Text>
            <Text style={styles.infoText}>
              Every push to the production branch builds a fresh APK. This page
              reads the live build status from the EV Care API and refreshes
              automatically. Inside the app, owners also see an update banner
              when a newer build is available.
            </Text>
          </View>

          <Text style={styles.footer}>
            Android only. EV Care staff should sign in through the EV Care web
            portal.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.appBg,
  },
  page: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingVertical: 24,
    alignItems: "center",
  },
  shell: {
    width: "100%",
    maxWidth: 560,
    gap: 16,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: {
    fontSize: 16,
    fontWeight: "800",
    color: colors.text,
  },
  brandSub: {
    fontSize: 12,
    color: colors.muted,
  },
  portalLink: {
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: colors.surface,
  },
  portalLinkText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.primaryDark,
  },
  hero: {
    gap: 8,
  },
  eyebrow: {
    fontSize: 11.5,
    fontWeight: "800",
    letterSpacing: 1,
    color: colors.primaryDark,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.text,
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.muted,
  },
  statusCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 12,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  refreshBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  refreshBtnText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: colors.link,
  },
  statusText: {
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  mutedText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.muted,
  },
  errorBox: {
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.md,
    padding: 12,
    gap: 4,
  },
  errorTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.danger,
  },
  errorText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.danger,
  },
  errorInline: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.danger,
  },
  releaseCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 14,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 18,
    gap: 12,
  },
  cardHeadingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
    flexWrap: "wrap",
  },
  cardEyebrow: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.9,
    color: colors.subtle,
    marginBottom: 4,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: colors.text,
  },
  statusPill: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primaryDark,
    backgroundColor: colors.primaryTint,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
    overflow: "hidden",
  },
  metaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  metaItem: {
    minWidth: 110,
    flexGrow: 1,
    backgroundColor: colors.primaryTint,
    borderRadius: radius.md,
    padding: 10,
    gap: 3,
  },
  metaLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    color: colors.subtle,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  primaryBtn: {
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnDisabled: {
    backgroundColor: colors.subtle,
  },
  primaryBtnText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
  downloadNote: {
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.subtle,
  },
  secondaryBtn: {
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surface,
  },
  secondaryBtnText: {
    fontSize: 13.5,
    fontWeight: "700",
    color: colors.textSecondary,
  },
  progressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  progressText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.warning,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  stepNo: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: "800",
    textAlign: "center",
    lineHeight: 24,
    overflow: "hidden",
  },
  stepText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.textSecondary,
  },
  bold: {
    fontWeight: "700",
    color: colors.text,
  },
  infoBox: {
    backgroundColor: colors.primaryTint,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 6,
  },
  infoTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: colors.primaryDark,
  },
  infoText: {
    fontSize: 12.5,
    lineHeight: 19,
    color: colors.muted,
  },
  footer: {
    textAlign: "center",
    fontSize: 12,
    lineHeight: 18,
    color: colors.subtle,
    marginTop: 4,
  },
});
