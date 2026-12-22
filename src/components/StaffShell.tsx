import type { ReactNode } from "react";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import type { Href } from "expo-router";
import { usePathname, useRouter } from "expo-router";
import { signOut } from "firebase/auth";
import type { ServerProfile } from "@/lib/api";
import { auth } from "@/lib/firebase";
import { getRoleMeta } from "@/lib/roles";
import type { RoleKey } from "@/lib/roles";
import { clearSessionProfile } from "@/lib/session";
import { colors, radius } from "@/lib/theme";

interface NavItem {
  href: string;
  label: string;
}

const NAV_BY_ROLE: Record<RoleKey, NavItem[]> = {
  ev_owner: [],
  mechanic: [
    { href: "/mechanic-requests", label: "Requests" },
    { href: "/pricing", label: "Pricing" },
  ],
  partner: [
    { href: "/partner-dashboard", label: "Dashboard" },
    { href: "/partner-garage", label: "Garage Profile" },
    { href: "/pricing", label: "Pricing" },
  ],
  roadside_partner: [{ href: "/roadside", label: "Dispatch" }],
  station_operator: [{ href: "/station", label: "My Station" }],
  admin: [{ href: "/rules", label: "Maintenance Rules" }],
};

const PAGE_TITLES: Record<string, string> = {
  "/mechanic-requests": "Requests",
  "/pricing": "Pricing",
  "/partner-dashboard": "Workshop Dashboard",
  "/partner-garage": "Garage Profile",
  "/roadside": "Roadside Dispatch",
  "/station": "My Station",
  "/rules": "Maintenance Rules",
};

interface StaffShellProps {
  profile: ServerProfile;
  children: ReactNode;
}

export default function StaffShell({ profile, children }: StaffShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const [signingOut, setSigningOut] = useState(false);
  const compact = width < 1024;
  const normalizedPath = (pathname || "/").replace(/\/+$/, "") || "/";
  const roleKey = (getRoleMeta(profile.role)?.key ?? profile.role) as RoleKey;
  const navItems = NAV_BY_ROLE[roleKey] ?? [];
  const roleLabel = getRoleMeta(profile.role)?.label ?? profile.role;
  const pageTitle = PAGE_TITLES[normalizedPath] ?? "EV Care Portal";

  const handleSignOut = async () => {
    if (signingOut) {
      return;
    }
    setSigningOut(true);
    try {
      await signOut(auth);
    } catch {
      // The local session is cleared even if the network sign-out fails.
    } finally {
      clearSessionProfile();
      setSigningOut(false);
      router.replace("/");
    }
  };

  const goTo = (href: string) => {
    if (normalizedPath !== href) {
      router.push(href as Href);
    }
  };

  const renderNavItems = (itemStyle: object, textStyle: object) =>
    navItems.map((item) => {
      const active = normalizedPath === item.href;
      return (
        <Pressable
          key={item.href}
          onPress={() => goTo(item.href)}
          style={[itemStyle, active && styles.navItemActive]}
        >
          <Text style={[textStyle, active && styles.navTextActive]}>
            {item.label}
          </Text>
        </Pressable>
      );
    });

  return (
    <View style={styles.root}>
      <View style={styles.body}>
        {!compact ? (
          <View style={styles.sidebar}>
            <View style={styles.brandBlock}>
              <View style={styles.brandMark}>
                <Text style={styles.brandMarkText}>EV</Text>
              </View>
              <View style={styles.brandTextBlock}>
                <Text style={styles.brandName}>EV Care Portal</Text>
                <Text style={styles.brandSub}>Staff Desktop</Text>
              </View>
            </View>

            <Text style={styles.navSectionLabel}>Workspace</Text>
            <View style={styles.navList}>
              {renderNavItems(styles.navItem, styles.navText)}
            </View>

            <View style={styles.sidebarFooter}>
              <Text style={styles.sidebarFooterLabel}>Signed in as</Text>
              <Text style={styles.sidebarFooterName} numberOfLines={1}>
                {profile.full_name || profile.email}
              </Text>
              <Text style={styles.sidebarFooterRole} numberOfLines={2}>
                {roleLabel}
              </Text>
            </View>
          </View>
        ) : null}

        <View style={styles.main}>
          <View style={styles.topbar}>
            <View style={styles.topbarTitleBlock}>
              {compact ? (
                <Text style={styles.topbarBrand}>EV Care Portal</Text>
              ) : null}
              <Text style={styles.topbarTitle}>{pageTitle}</Text>
            </View>

            <View style={styles.topbarRight}>
              <View style={styles.identity}>
                <Text style={styles.identityName} numberOfLines={1}>
                  {profile.full_name || profile.email}
                </Text>
                <Text style={styles.identityRole} numberOfLines={1}>
                  {roleLabel}
                </Text>
              </View>
              <Pressable
                onPress={handleSignOut}
                disabled={signingOut}
                style={[styles.signOutBtn, signingOut && styles.signOutBtnBusy]}
              >
                {signingOut ? (
                  <ActivityIndicator size="small" color={colors.muted} />
                ) : (
                  <Text style={styles.signOutText}>Sign out</Text>
                )}
              </Pressable>
            </View>
          </View>

          {compact ? (
            <View style={styles.compactNavWrap}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.compactNav}
              >
                {renderNavItems(styles.compactNavItem, styles.compactNavText)}
              </ScrollView>
            </View>
          ) : null}

          <View style={[styles.content, compact && styles.contentCompact]}>
            {children}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.appBg,
  },
  body: {
    flex: 1,
    flexDirection: "row",
  },
  sidebar: {
    width: 248,
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 16,
  },
  brandBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 8,
    paddingBottom: 20,
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  brandMark: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  brandMarkText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800",
  },
  brandTextBlock: {
    flex: 1,
  },
  brandName: {
    fontSize: 14,
    fontWeight: "800",
    color: colors.text,
  },
  brandSub: {
    fontSize: 11,
    color: colors.subtle,
    marginTop: 1,
  },
  navSectionLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.subtle,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  navList: {
    gap: 4,
  },
  navItem: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "transparent",
  },
  navItemActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.successBorder,
  },
  navText: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  navTextActive: {
    color: colors.success,
  },
  sidebarFooter: {
    marginTop: "auto",
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 14,
    paddingHorizontal: 8,
  },
  sidebarFooterLabel: {
    fontSize: 11,
    color: colors.subtle,
    marginBottom: 4,
  },
  sidebarFooterName: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  sidebarFooterRole: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  main: {
    flex: 1,
    minWidth: 0,
  },
  topbar: {
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topbarTitleBlock: {
    flex: 1,
    minWidth: 0,
  },
  topbarBrand: {
    fontSize: 11,
    fontWeight: "700",
    color: colors.primaryDark,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  topbarTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: colors.text,
  },
  topbarRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  identity: {
    alignItems: "flex-end",
    maxWidth: 220,
  },
  identityName: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.text,
  },
  identityRole: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 1,
  },
  signOutBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
    minWidth: 76,
    alignItems: "center",
  },
  signOutBtnBusy: {
    opacity: 0.7,
  },
  signOutText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.muted,
  },
  compactNavWrap: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  compactNav: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  compactNavItem: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.surface,
  },
  compactNavText: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
  },
  content: {
    flex: 1,
    width: "100%",
    maxWidth: 1280,
    alignSelf: "center",
    padding: 24,
  },
  contentCompact: {
    padding: 16,
  },
});
