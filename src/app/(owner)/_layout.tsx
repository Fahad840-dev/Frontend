import { ActivityIndicator, StyleSheet, View } from "react-native";
import { Redirect, Stack } from "expo-router";
import { getRoleMeta } from "@/lib/roles";
import { useSessionProfile } from "@/lib/session";
import { colors } from "@/lib/theme";

export default function OwnerLayout() {
  const { profile, loading } = useSessionProfile();

  if (loading && !profile) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!profile || getRoleMeta(profile.role)?.platform !== "owner") {
    return <Redirect href="/" />;
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.appBg,
  },
});
