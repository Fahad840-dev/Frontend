import { StyleSheet, Text, View } from "react-native";
import { colors, radius } from "@/lib/theme";

export type StatusTone = "neutral" | "info" | "success" | "warning" | "danger";

interface StatusPillProps {
  label: string;
  tone?: StatusTone;
}

const TONES: Record<StatusTone, { bg: string; border: string; text: string }> = {
  neutral: { bg: "#f1f5f9", border: "#e2e8f0", text: colors.textSecondary },
  info: { bg: "#eff6ff", border: "#bfdbfe", text: "#1d4ed8" },
  success: { bg: colors.successBg, border: colors.successBorder, text: colors.success },
  warning: { bg: colors.warningBg, border: colors.warningBorder, text: colors.warning },
  danger: { bg: colors.dangerBg, border: colors.dangerBorder, text: colors.danger },
};

export default function StatusPill({ label, tone = "neutral" }: StatusPillProps) {
  const palette = TONES[tone];
  return (
    <View
      style={[
        styles.pill,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.text, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  text: {
    fontSize: 12,
    fontWeight: "700",
  },
});
