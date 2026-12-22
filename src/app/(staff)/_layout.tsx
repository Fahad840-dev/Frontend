import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect, Slot } from "expo-router";
import StaffShell from "@/components/StaffShell";
import { getRoleMeta } from "@/lib/roles";
import { useSessionProfile } from "@/lib/session";
import { colors } from "@/lib/theme";

export default function StaffLayout() {
  const { profile, loading } = useSessionProfile();

  if (loading && !profile) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!profile || getRoleMeta(profile.role)?.platform !== "staff") {
    return <Redirect href="/" />;
  }

  return (
    <StaffShell profile={profile}>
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
