import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/lib/theme";
import {
  getDownloadPageUrl,
  IS_STAFF_PORTAL,
  STAFF_PORTAL_URL,
} from "@/lib/variant";

export type GateKind = "owner-on-web" | "staff-on-app" | "unsupported" | "pending-approval";

interface PlatformGateProps {
  kind: GateKind;
  onSignOut: () => void;
  roleLabel?: string | null;
}

export default function PlatformGate({
  kind,
  onSignOut,
  roleLabel,
}: PlatformGateProps) {
  const isOwnerOnWeb = kind === "owner-on-web";
  const isStaffOnApp = kind === "staff-on-app";
  const isPending = kind === "pending-approval";

  const title = isPending
    ? "Staff application awaiting approval"
    : isOwnerOnWeb
    ? "EV Owners use the EV Care Android app."
    : isStaffOnApp
      ? "This is a staff account."
      : "This account role is not supported.";

  const description = isPending
    ? "Your account is saved. An administrator must approve your staff role before you can access staff features."
    : isOwnerOnWeb
    ? "Download the EV Care Android app to manage your vehicle, book service, and track help live."
    : isStaffOnApp
      ? `Sign in at EV Care Portal to manage your work.\n${STAFF_PORTAL_URL}`
      : "Contact support if you believe this is a mistake.";

  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <Text style={styles.brand}>
          {IS_STAFF_PORTAL ? "EV Care Portal" : "EV Care"}
        </Text>
        <Text style={styles.title}>{title}</Text>
        {roleLabel ? (
          <Text style={styles.role}>Signed in as: {roleLabel}</Text>
        ) : null}
        <Text style={styles.description}>{description}</Text>

        {isOwnerOnWeb ? (
          <Pressable
            style={styles.primaryBtn}
            onPress={() => void Linking.openURL(getDownloadPageUrl())}
          >
            <Text style={styles.primaryBtnText}>Download Android App</Text>
          </Pressable>
        ) : null}

        {isStaffOnApp ? (
          <Pressable
            style={styles.primaryBtn}
            onPress={() => void Linking.openURL(STAFF_PORTAL_URL)}
          >
            <Text style={styles.primaryBtnText}>Open EV Care Portal</Text>
          </Pressable>
        ) : null}

        <Pressable
          style={styles.secondaryBtn}
          onPress={onSignOut}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryBtnText}>Sign out</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: colors.appBg,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 28,
    gap: 12,
    shadowColor: colors.text,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
  brand: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.primaryDark,
    letterSpacing: 0.4,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.text,
    lineHeight: 28,
  },
  role: {
    fontSize: 12.5,
    fontWeight: "600",
    color: colors.muted,
  },
  description: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.muted,
  },
  primaryBtn: {
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryBtnText: {
    color: "#ffffff",
    fontSize: 14.5,
    fontWeight: "700",
  },
  secondaryBtn: {
    height: 42,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: "600",
  },
});
