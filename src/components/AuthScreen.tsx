import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { FirebaseError } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import type { PendingSignupProfile, UserRole } from "@/lib/api";
import { ROLE_META, SELF_SIGNUP_STAFF_ROLES } from "@/lib/roles";
import { APK_DOWNLOAD_URL, IS_STAFF_PORTAL } from "@/lib/variant";
import {
  BoltIcon,
  EyeIcon,
  LockIcon,
  MailIcon,
  PakistanFlag,
  PhoneIcon,
  UserIcon,
  GoogleIcon,
} from "@/components/Icons";

const MIN_PASSWORD_LENGTH = 12;

interface Notice {
  type: "error" | "success" | "warning";
  text: string;
  action?: "register";
}

interface AuthScreenProps {
  onPendingSignup: (profile: PendingSignupProfile | null) => void;
}

const isValidEmail = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const looksLikePhone = (value: string) =>
  /^[+\d][\d\s\-()]{6,}$/.test(value);

const mapFirebaseError = (error: unknown, fallback: string): string => {
  if (!(error instanceof FirebaseError)) {
    return error instanceof Error ? error.message : fallback;
  }

  switch (error.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password. If you haven't registered yet, please register first.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/email-already-in-use":
      return "An account with this email already exists. Try signing in instead.";
    case "auth/weak-password":
      return `Password is too weak. Please use at least ${MIN_PASSWORD_LENGTH} characters.`;
    case "auth/user-disabled":
      return "This account has been disabled. Please contact support.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a moment and try again.";
    case "auth/network-request-failed":
      return "Network error. Check your internet connection and try again.";
    case "auth/operation-not-allowed":
      return "This sign-in method isn't enabled yet in Firebase Console.";
    case "auth/invalid-api-key":
      return "Firebase API key is invalid. Check mobile/.env.local.";
    default:
      return `${fallback} (${error.code})`;
  }
};

export default function AuthScreen({ onPendingSignup }: AuthScreenProps) {
  const [authView, setAuthView] = useState<"signin" | "register">("signin");

  // Sign In state
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginNotice, setLoginNotice] = useState<Notice | null>(null);

  // Register state
  const [role, setRole] = useState<UserRole>(
    IS_STAFF_PORTAL ? "mechanic" : "ev_owner"
  );
  const [fullName, setFullName] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [registerBusy, setRegisterBusy] = useState(false);
  const [registerNotice, setRegisterNotice] = useState<Notice | null>(null);

  // Policy modal
  const [policyDoc, setPolicyDoc] = useState<"terms" | "privacy" | null>(null);

  const switchToRegister = () => {
    const typed = loginIdentifier.trim();
    if (isValidEmail(typed) && !registerEmail.trim()) {
      setRegisterEmail(typed);
    }
    setLoginNotice(null);
    setAuthView("register");
  };

  const switchToSignIn = () => {
    setRegisterNotice(null);
    setAuthView("signin");
  };

  const handleSignIn = async () => {
    setLoginNotice(null);
    const identifier = loginIdentifier.trim();

    if (!identifier) {
      setLoginNotice({ type: "error", text: "Please enter your email address." });
      return;
    }
    if (looksLikePhone(identifier) && !identifier.includes("@")) {
      setLoginNotice({
        type: "warning",
        text: "Pakistani mobile sign-in isn't enabled yet in Firebase. Please sign in with your email address.",
      });
      return;
    }
    if (!isValidEmail(identifier)) {
      setLoginNotice({
        type: "error",
        text: "Please enter a valid email address.",
      });
      return;
    }
    if (!loginPassword) {
      setLoginNotice({ type: "error", text: "Please enter your password." });
      return;
    }

    setLoginBusy(true);
    try {
      await signInWithEmailAndPassword(auth, identifier, loginPassword);
      setLoginPassword("");
    } catch (error) {
      const canOfferRegister =
        error instanceof FirebaseError &&
        (error.code === "auth/invalid-credential" ||
          error.code === "auth/user-not-found");
      setLoginNotice({
        type: "error",
        text: mapFirebaseError(error, "Sign in failed."),
        action: canOfferRegister ? "register" : undefined,
      });
    } finally {
      setLoginBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoginNotice(null);
    setLoginBusy(true);
    try {
      // Use Firebase Google auth provider
      const provider = new firebase.auth.GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (error) {
      setLoginNotice({
        type: "error",
        text: mapFirebaseError(error, "Google sign-in failed."),
      });
    } finally {
      setLoginBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    setLoginNotice(null);
    const identifier = loginIdentifier.trim();
    if (!identifier || !isValidEmail(identifier)) {
      setLoginNotice({
        type: "warning",
        text: "Enter your account email above first, then tap Forgot Password?.",
      });
      return;
    }

    setLoginBusy(true);
    try {
      await sendPasswordResetEmail(auth, identifier);
      setLoginNotice({
        type: "success",
        text: `Password reset link sent to ${identifier}. Check your inbox.`,
      });
    } catch (error) {
      setLoginNotice({
        type: "error",
        text: mapFirebaseError(error, "Could not send password reset email."),
      });
    } finally {
      setLoginBusy(false);
    }
  };

  const handleRegister = async () => {
    setRegisterNotice(null);
    const trimmedName = fullName.trim();
    const trimmedEmail = registerEmail.trim();
    const trimmedPhone = phone.trim();

    if (trimmedName.length < 2) {
      setRegisterNotice({
        type: "error",
        text: "Please enter your full name (at least 2 characters).",
      });
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      setRegisterNotice({
        type: "error",
        text: "Please enter a valid email address to register.",
      });
      return;
    }
    if (registerPassword.length < MIN_PASSWORD_LENGTH) {
      setRegisterNotice({
        type: "error",
        text: `Password must contain at least ${MIN_PASSWORD_LENGTH} characters.`,
      });
      return;
    }
    if (!acceptedTerms) {
      setRegisterNotice({
        type: "error",
        text: "Please agree to the Terms of Service and Privacy Policy.",
      });
      return;
    }

    setRegisterBusy(true);
    try {
      onPendingSignup({
        full_name: trimmedName,
        phone: trimmedPhone || undefined,
        role: IS_STAFF_PORTAL ? role : "ev_owner",
      });
      const credential = await createUserWithEmailAndPassword(
        auth,
        trimmedEmail,
        registerPassword
      );
      await updateProfile(credential.user, { displayName: trimmedName });
      try {
        await sendEmailVerification(credential.user);
      } catch {
        // The dashboard shows a resend option if the first email cannot be sent.
      }
      setRegisterPassword("");
    } catch (error) {
      onPendingSignup(null);
      setRegisterNotice({
        type: "error",
        text: mapFirebaseError(error, "Registration failed."),
      });
    } finally {
      setRegisterBusy(false);
    }
  };

  const renderNotice = (notice: Notice) => {
    const bg =
      notice.type === "error"
        ? "#fef2f2"
        : notice.type === "success"
          ? "#ecfdf5"
          : "#fffbeb";
    const border =
      notice.type === "error"
        ? "#fecaca"
        : notice.type === "success"
          ? "#a7f3d0"
          : "#fde68a";
    const color =
      notice.type === "error"
        ? "#b91c1c"
        : notice.type === "success"
          ? "#065f46"
          : "#92400e";

    return (
      <View
        style={[
          styles.alert,
          { backgroundColor: bg, borderColor: border },
        ]}
      >
        <Text style={[styles.alertText, { color }]}>{notice.text}</Text>
        {notice.action === "register" && (
          <Pressable
            onPress={switchToRegister}
            style={[styles.alertBtn, { borderColor: color }]}
          >
            <Text style={[styles.alertBtnText, { color }]}>
              Register first â†’
            </Text>
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Brand Header */}
          <View style={styles.brand}>
            <View style={styles.brandRow}>
              <BoltIcon size={28} />
              <Text style={styles.brandName}>
                {IS_STAFF_PORTAL ? "EV Care Portal" : "EVCare"}
              </Text>
            </View>
            <Text style={styles.brandTag}>
              {IS_STAFF_PORTAL
                ? "STAFF OPERATIONS PORTAL | PAKISTAN"
                : "EV CARE & SMART MOBILITY PLATFORM Â· PAKISTAN"}
            </Text>
          </View>

          {authView === "signin" ? (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>WELCOME BACK</Text>
                </View>
                <Text style={styles.title}>Sign In to Your Account</Text>
                <Text style={styles.subtitle}>
                  {IS_STAFF_PORTAL
                    ? "Sign in to manage service requests, estimates, and roadside dispatch"
                    : "Access your EV battery health, service history, and charging map"}
                </Text>
              </View>

              {IS_STAFF_PORTAL && (
                <View style={styles.portalCallout}>
                  <Text style={styles.portalCalloutText}>
                    Are you an EV owner? Use the EV Care Android app.
                  </Text>
                  {APK_DOWNLOAD_URL ? (
                    <Pressable
                      onPress={() => void Linking.openURL(APK_DOWNLOAD_URL)}
                    >
                      <Text style={styles.portalCalloutLink}>
                        Download Android App
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              )}

              <View style={styles.field}>
                <Text style={styles.label}>Email or Pakistani Mobile Number</Text>
                <View style={styles.inputWrap}>
                  <PhoneIcon />
                  <TextInput
                    style={styles.input}
                    placeholder="e.g., +92 300 1234567 or email@domain.com"
                    placeholderTextColor="#9aa7b0"
                    value={loginIdentifier}
                    onChangeText={setLoginIdentifier}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoComplete="username"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.inputWrap}>
                  <LockIcon />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your password"
                    placeholderTextColor="#9aa7b0"
                    value={loginPassword}
                    onChangeText={setLoginPassword}
                    secureTextEntry={!showLoginPassword}
                    autoComplete="current-password"
                  />
                  <Pressable
                    onPress={() => setShowLoginPassword((prev) => !prev)}
                    hitSlop={8}
                    accessibilityLabel={
                      showLoginPassword ? "Hide password" : "Show password"
                    }
                  >
                    <EyeIcon off={showLoginPassword} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.rowBetween}>
                <Pressable
                  style={styles.checkRow}
                  onPress={() => setRememberMe((prev) => !prev)}
                >
                  <View
                    style={[
                      styles.checkbox,
                      rememberMe && styles.checkboxChecked,
                    ]}
                  >
                    {rememberMe && <Text style={styles.checkmark}>âœ“</Text>}
                  </View>
                  <Text style={styles.checkText}>Remember me</Text>
                </Pressable>

                <Pressable
                  onPress={() => void handleForgotPassword()}
                  disabled={loginBusy}
                >
                  <Text style={styles.linkBlue}>Forgot Password?</Text>
                </Pressable>
              </View>

              {loginNotice && renderNotice(loginNotice)}

<Pressable
                  style={[styles.btnPrimary, loginBusy && styles.disabled]}
                  onPress={() => void handleSignIn()}
                  disabled={loginBusy}
                >
                  {loginBusy ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <Text style={styles.btnPrimaryText}>Sign In</Text>
                  )}
                </Pressable>

                {IS_STAFF_PORTAL ? null : (
                  <Pressable
                    style={styles.btnGoogle}
                    onPress={() => void handleGoogleSignIn()}
                    disabled={loginBusy}
                  >
                    <GoogleIcon size={20} />
                    <Text style={styles.btnGoogleText}>Continue with Google</Text>
                  </Pressable>
                )}

              <Pressable
                style={styles.btnRegisterOutline}
                onPress={switchToRegister}
                disabled={loginBusy}
              >
                <Text style={styles.btnRegisterOutlineText}>
                  New User? Register First
                </Text>
              </Pressable>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Don&apos;t have an account? </Text>
                <Pressable onPress={switchToRegister}>
                  <Text style={styles.footerLink}>Create one</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>
                    {IS_STAFF_PORTAL ? "STAFF ONBOARDING" : "GET STARTED"}
                  </Text>
                </View>
                <Text style={styles.title}>
                  {IS_STAFF_PORTAL ? "Create your staff account" : "Join EVCare"}
                </Text>
                <Text style={styles.subtitle}>
                  {IS_STAFF_PORTAL
                    ? "Mechanic, workshop, roadside & station teams"
                    : "Register your electric vehicle for smart care and diagnostics"}
                </Text>
              </View>

              {IS_STAFF_PORTAL && (
                <View style={styles.field}>
                  <Text style={styles.label}>Staff Role</Text>
                  <View style={styles.roleGrid}>
                    {SELF_SIGNUP_STAFF_ROLES.map((key) => {
                      const active = role === key;
                      return (
                        <Pressable
                          key={key}
                          style={[
                            styles.roleOption,
                            active && styles.roleBtnActive,
                          ]}
                          onPress={() => setRole(key)}
                        >
                          <Text
                            style={[
                              styles.roleOptionText,
                              active && styles.roleBtnTextActive,
                            ]}
                          >
                            {ROLE_META[key].label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              <View style={styles.field}>
                <Text style={styles.label}>Full Name</Text>
                <View style={styles.inputWrap}>
                  <UserIcon />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your full name"
                    placeholderTextColor="#9aa7b0"
                    value={fullName}
                    onChangeText={setFullName}
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Email Address</Text>
                <View style={styles.inputWrap}>
                  <MailIcon />
                  <TextInput
                    style={styles.input}
                    placeholder="you@domain.com"
                    placeholderTextColor="#9aa7b0"
                    value={registerEmail}
                    onChangeText={setRegisterEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Mobile Number</Text>
                  <Text style={styles.labelHint}>Optional</Text>
                </View>
                <View style={styles.inputWrap}>
                  <PakistanFlag />
                  <TextInput
                    style={styles.input}
                    placeholder="+92 3XX XXXXXXX"
                    placeholderTextColor="#9aa7b0"
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.inputWrap}>
                  <LockIcon />
                  <TextInput
                    style={styles.input}
                    placeholder={`Create secure password (min. ${MIN_PASSWORD_LENGTH} chars)`}
                    placeholderTextColor="#9aa7b0"
                    value={registerPassword}
                    onChangeText={setRegisterPassword}
                    secureTextEntry={!showRegisterPassword}
                  />
                  <Pressable
                    onPress={() => setShowRegisterPassword((prev) => !prev)}
                    hitSlop={8}
                  >
                    <EyeIcon off={showRegisterPassword} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.termsRow}>
                <Pressable
                  onPress={() => setAcceptedTerms((prev) => !prev)}
                  style={[
                    styles.checkbox,
                    acceptedTerms && styles.checkboxChecked,
                  ]}
                >
                  {acceptedTerms && <Text style={styles.checkmark}>âœ“</Text>}
                </Pressable>
                <Text style={styles.checkText}>
                  I agree to the{" "}
                  <Text
                    style={styles.linkBlue}
                    onPress={() => setPolicyDoc("terms")}
                  >
                    Terms of Service
                  </Text>{" "}
                  and{" "}
                  <Text
                    style={styles.linkBlue}
                    onPress={() => setPolicyDoc("privacy")}
                  >
                    Privacy Policy
                  </Text>
                </Text>
              </View>

              {registerNotice && renderNotice(registerNotice)}

              <Pressable
                style={[styles.btnPrimary, registerBusy && styles.disabled]}
                onPress={() => void handleRegister()}
                disabled={registerBusy}
              >
                {registerBusy ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.btnPrimaryText}>
                    {IS_STAFF_PORTAL ? "Create Staff Account" : "Create Free Account"}
                  </Text>
                )}
              </Pressable>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Already have an account? </Text>
                <Pressable onPress={switchToSignIn}>
                  <Text style={styles.footerLink}>Sign in</Text>
                </Pressable>
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Policy Modal */}
      <Modal
        visible={policyDoc !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPolicyDoc(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {policyDoc === "terms" ? "Terms of Service" : "Privacy Policy"}
            </Text>
            <Text style={styles.modalBody}>
              {policyDoc === "terms"
                ? "EVCare connects EV owners and service centers for diagnostics, garage management, and emergency assistance. Full legal terms will be published before production launch."
                : "EVCare uses Firebase Authentication to secure your account and only sends your verified ID token to the EVCare backend API. Full privacy documentation will be published before production launch."}
            </Text>
            <Pressable
              style={styles.btnPrimary}
              onPress={() => setPolicyDoc(null)}
            >
              <Text style={styles.btnPrimaryText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "#f3faf7",
  },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 18,
    paddingVertical: 28,
  },
  brand: {
    alignItems: "center",
    marginBottom: 24,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  brandName: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.6,
    color: "#0f172a",
  },
  brandTag: {
    marginTop: 6,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.5,
    color: "#7c8c94",
    textAlign: "center",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#e6efec",
    padding: 24,
    gap: 14,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
    maxWidth: 460,
    width: "100%",
    alignSelf: "center",
  },
  cardHeader: {
    alignItems: "center",
    marginBottom: 4,
  },
  badge: {
    backgroundColor: "#dff7ee",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  badgeText: {
    color: "#047857",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0f172a",
    textAlign: "center",
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    color: "#5b6b73",
    textAlign: "center",
  },
  roleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  roleOption: {
    flexGrow: 1,
    flexBasis: "45%",
    minHeight: 42,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#dfe8e5",
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  roleOptionText: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#334155",
    textAlign: "center",
  },
  roleBtnActive: {
    backgroundColor: "#00c389",
    borderColor: "#00c389",
  },
  roleBtnTextActive: {
    color: "#ffffff",
  },
  portalCallout: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#f0fdf8",
    borderWidth: 1,
    borderColor: "#d3f3e6",
    borderRadius: 9,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  portalCalloutText: {
    fontSize: 12.5,
    color: "#334155",
  },
  portalCalloutLink: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#047857",
  },
  field: {
    gap: 6,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  label: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#334155",
  },
  labelHint: {
    fontSize: 11,
    color: "#7c8c94",
    fontWeight: "500",
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 44,
    borderWidth: 1,
    borderColor: "#dfe8e5",
    borderRadius: 9,
    paddingHorizontal: 12,
    backgroundColor: "#ffffff",
  },
  input: {
    flex: 1,
    fontSize: 14,
    color: "#0f172a",
    paddingVertical: 0,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  termsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  checkbox: {
    width: 17,
    height: 17,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: "#00c389",
    borderColor: "#00c389",
  },
  checkmark: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "800",
    lineHeight: 13,
  },
  checkText: {
    flexShrink: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: "#5b6b73",
  },
  linkBlue: {
    color: "#1d74c6",
    fontSize: 12.5,
    fontWeight: "600",
  },
  btnPrimary: {
    height: 45,
    borderRadius: 9,
    backgroundColor: "#00c389",
    alignItems: "center",
    justifyContent: "center",
  },
  btnPrimaryText: {
    color: "#ffffff",
    fontSize: 14.5,
    fontWeight: "700",
  },
  btnRegisterOutline: {
    height: 43,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: "#00c389",
    backgroundColor: "#f0fdf8",
    alignItems: "center",
    justifyContent: "center",
  },
  btnRegisterOutlineText: {
    color: "#047857",
    fontSize: 14,
    fontWeight: "700",
  },
  btnGoogle: {
    height: 43,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#dfe8e5",
    backgroundColor: "#ffffff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  btnGoogleText: {
    color: "#1e293b",
    fontSize: 14,
    fontWeight: "600",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#e9f0ee",
  },
  dividerText: {
    fontSize: 12,
    color: "#7c8c94",
  },
  alert: {
    borderWidth: 1,
    borderRadius: 9,
    padding: 10,
    gap: 8,
  },
  alertText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  alertBtn: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  alertBtnText: {
    fontSize: 12,
    fontWeight: "700",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingTop: 4,
  },
  footerText: {
    fontSize: 12.5,
    color: "#7c8c94",
  },
  footerLink: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#047857",
  },
  disabled: {
    opacity: 0.65,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 22,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
  },
  modalBody: {
    fontSize: 13.5,
    lineHeight: 20,
    color: "#5b6b73",
  },
});

