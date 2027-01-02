import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect, Slot } from "expo-router";
import { IS_WEB } from "@/lib/variant";
import { usePathname } from "expo-router";
import StaffShell from "@/components/StaffShell";
import { canOpenStaffPage } from "@/components/staffLinks";
import { getRoleMeta } from "@/lib/roles";
import { useSessionProfile } from "@/lib/session";
import { SignInRedirect } from "@/components/SignInRedirect";
import { colors } from "@/lib/theme";

export default function StaffLayout() {
  const path = usePathname();
  const { profile, loading } = useSessionProfile();

  if (loading && !profile) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!profile) return <SignInRedirect/>;
  if (profile.is_verified===false) return <Redirect href="/"/>;
  if (!IS_WEB || !canOpenStaffPage(profile.role, path) || getRoleMeta(profile.role)?.platform !== "staff") {
    return <Redirect href="/" />;
  }

  return (
    <StaffShell key={profile.id + ":" + profile.role} profile={profile}>
      <Slot />
    </StaffShell>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.appBg,
  },
});
