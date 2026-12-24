import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import type { Href } from "expo-router";
import { getAuthErrorMessage, resetPassword } from "@/lib/auth";
import { colors, radius } from "@/lib/theme";

const MIN_PASSWORD_LENGTH = 12;

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string; error?: string }>();
  const [token, setToken] = useState<string | null>(null);
  const [invalidReason, setInvalidReason] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [notice, setNotice] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (Platform.OS !== "web") {
      setInvalidReason(
        "Open the password reset link from your email in a web browser."
      );
      return;
    }
    if (params.error) {
      setInvalidReason(
        "This reset link is invalid or has expired. Please request a new one."
      );
      return;
    }
    const value = Array.isArray(params.token) ? params.token[0] : params.token;
    if (!value) {
      setInvalidReason(
        "This reset link is missing or has expired. Please request a new one."
      );
      return;
    }
    setToken(value);
  }, [params.error, params.token]);

  const goToSignIn = () => {
    router.replace("/" as Href);
  };

  const handleSubmit = async () => {
    setNotice(null);
    if (!token) {
      setNotice({
        type: "error",
        text: "This reset link is invalid or has expired. Please request a new one.",
      });
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setNotice({
        type: "error",
        text: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      });
      return;
    }
    if (password !== confirm) {
      setNotice({ type: "error", text: "Passwords do not match." });
      return;
    }
    setBusy(true);
    try {
      await resetPassword(token, password);
      setPassword("");
      setConfirm("");
      setDone(true);
      setNotice({
        type: "success",
        text: "Your password has been updated. You can now sign in with your new password.",
      });
    } catch (error) {
      setNotice({
        type: "error",
        text: getAuthErrorMessage(error, "Could not reset your password."),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <Text style={styles.title}>Reset password</Text>
          {invalidReason ? (
            <>
              <Text style={styles.message}>{invalidReason}</Text>
              <Pressable style={styles.button} onPress={goToSignIn}>
                <Text style={styles.buttonText}>Back to sign in</Text>
              </Pressable>
            </>
          ) : done ? (
            <>
              <Text style={styles.successText}>{notice?.text}</Text>
              <Pressable style={styles.button} onPress={goToSignIn}>
                <Text style={styles.buttonText}>Back to sign in</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={styles.message}>
                Choose a new password for your EV Care account.
              </Text>
              {notice?.type === "error" ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{notice.text}</Text>
                </View>
              ) : null}
              <Text style={styles.label}>New password</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                placeholderTextColor={colors.placeholder}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                editable={!busy}
              />
              <Text style={styles.label}>Confirm new password</Text>
              <TextInput
                style={styles.input}
                value={confirm}
                onChangeText={setConfirm}
                placeholder="Re-enter your new password"
                placeholderTextColor={colors.placeholder}
                secureTextEntry
                autoCapitalize="none"
                autoComplete="new-password"
                editable={!busy}
                onSubmitEditing={() => void handleSubmit()}
              />
              <Pressable
                style={[styles.button, busy ? styles.buttonDisabled : null]}
                onPress={() => void handleSubmit()}
                disabled={busy}
              >
                {busy ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.buttonText}>Update password</Text>
                )}
              </Pressable>
              <Pressable
                style={styles.linkButton}
                onPress={goToSignIn}
                disabled={busy}
              >
                <Text style={styles.linkText}>Back to sign in</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.appBg,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    gap: 10,
    padding: 28,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 4,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.muted,
    textAlign: "center",
  },
  successText: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.success,
    textAlign: "center",
  },
  errorBox: {
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  errorText: {
    fontSize: 13,
    lineHeight: 18,
    color: colors.danger,
  },
  label: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  input: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    fontSize: 15,
    color: colors.text,
  },
  button: {
    marginTop: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
  },
  linkButton: {
    alignItems: "center",
    paddingVertical: 8,
  },
  linkText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.link,
  },
});
