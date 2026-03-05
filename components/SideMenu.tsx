import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Alert,
  Linking,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons, FontAwesome5 } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { COLORS, SEVERITY_COLORS } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { Hazard, Severity } from "@/shared/types";

const SEVERITY_LABELS: Record<Severity, string> = {
  red: "Danger",
  yellow: "Caution",
  green: "Safe Spot",
};

interface SideMenuProps {
  visible: boolean;
  onClose: () => void;
}

export function SideMenu({ visible, onClose }: SideMenuProps) {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const slideAnim = useRef(new Animated.Value(-320)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const { data: hazards = [] } = useQuery<Hazard[]>({ queryKey: ["/api/hazards"] });

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, tension: 80, friction: 12, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: -320, duration: 220, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  const myReports = hazards.filter((h) => h.reporterId === user?.id);
  const myConfirms = hazards.filter((h) => user && h.confirmations.includes(user.id));

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: () => { logout(); onClose(); } },
    ]);
  };

  const openSpotify = () => {
    Linking.openURL("spotify://").catch(() => {
      Linking.openURL("https://open.spotify.com/");
    });
  };

  const openAppleMusic = () => {
    Linking.openURL("music://").catch(() => {
      Linking.openURL("https://music.apple.com/");
    });
  };

  return (
    <>
      <Animated.View
        style={[styles.backdrop, { opacity: fadeAnim, pointerEvents: visible ? "auto" : "none" }]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={[
          styles.drawer,
          {
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 16,
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        <View style={styles.drawerHeader}>
          <Pressable onPress={onClose} hitSlop={12}>
            <Ionicons name="close" size={22} color={COLORS.textSecondary} />
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }}>
          <View style={styles.profileSection}>
            <View style={styles.avatarCircle}>
              <MaterialCommunityIcons name="paw" size={28} color={COLORS.primary} />
            </View>
            <Text style={styles.userName}>{user?.displayName ?? "Guest"}</Text>
            <View style={styles.sourceChip}>
              {user?.source === "replit" ? (
                <>
                  <MaterialCommunityIcons name="web" size={11} color={COLORS.primary} />
                  <Text style={[styles.sourceText, { color: COLORS.primary }]}>Replit Account</Text>
                </>
              ) : (
                <>
                  <Ionicons name="person-outline" size={11} color={COLORS.textMuted} />
                  <Text style={styles.sourceText}>Guest</Text>
                </>
              )}
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={[styles.statCard, { borderTopColor: COLORS.primary }]}>
              <Text style={[styles.statValue, { color: COLORS.primary }]}>{myReports.length}</Text>
              <Text style={styles.statLabel}>Reports</Text>
            </View>
            <View style={[styles.statCard, { borderTopColor: COLORS.safe }]}>
              <Text style={[styles.statValue, { color: COLORS.safe }]}>{myConfirms.length}</Text>
              <Text style={styles.statLabel}>Confirmed</Text>
            </View>
          </View>

          {myReports.length > 0 && (
            <View style={styles.reportsSection}>
              <Text style={styles.sectionTitle}>Recent Reports</Text>
              {myReports.slice(0, 5).map((h) => (
                <View key={h.id} style={styles.reportItem}>
                  <View style={[styles.reportDot, { backgroundColor: SEVERITY_COLORS[h.severity as Severity] }]} />
                  <Text style={styles.reportText} numberOfLines={1}>{h.category}</Text>
                  <Text style={styles.reportMeta}>{h.confirmations.length}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Music</Text>

          <Pressable style={styles.menuItem} onPress={openSpotify}>
            <FontAwesome5 name="spotify" size={18} color="#1DB954" />
            <Text style={styles.menuItemText}>Open Spotify</Text>
            <Ionicons name="open-outline" size={14} color={COLORS.textMuted} />
          </Pressable>

          {Platform.OS === "ios" && (
            <Pressable style={styles.menuItem} onPress={openAppleMusic}>
              <Ionicons name="musical-notes" size={18} color="#FC3C44" />
              <Text style={styles.menuItemText}>Apple Music</Text>
              <Ionicons name="open-outline" size={14} color={COLORS.textMuted} />
            </Pressable>
          )}

          {Platform.OS === "web" && (
            <Pressable style={styles.menuItem} onPress={openAppleMusic}>
              <Ionicons name="musical-notes" size={18} color="#FC3C44" />
              <Text style={styles.menuItemText}>Apple Music</Text>
              <Ionicons name="open-outline" size={14} color={COLORS.textMuted} />
            </Pressable>
          )}

          <View style={styles.divider} />

          <View style={styles.aboutSection}>
            <Text style={styles.aboutTitle}>PawPark</Text>
            <Text style={styles.aboutText}>
              Keeping Singapore parks safe for every dog.
            </Text>
            <View style={styles.aboutRow}>
              <MaterialCommunityIcons name="map-marker-check" size={13} color={COLORS.textMuted} />
              <Text style={styles.aboutRowText}>Confirm within 120m</Text>
            </View>
            <View style={styles.aboutRow}>
              <MaterialCommunityIcons name="timer-outline" size={13} color={COLORS.textMuted} />
              <Text style={styles.aboutRowText}>Auto-expiry by category</Text>
            </View>
          </View>
        </ScrollView>

        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.25)",
    zIndex: 30,
  },
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 300,
    backgroundColor: COLORS.background,
    zIndex: 31,
    paddingHorizontal: 20,
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 30,
    borderRightWidth: 1,
    borderRightColor: COLORS.border,
  },
  drawerHeader: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: 8,
  },
  profileSection: { alignItems: "center", marginBottom: 16, gap: 6 },
  avatarCircle: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: `${COLORS.primary}15`,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: `${COLORS.primary}25`,
  },
  userName: { fontSize: 17, fontWeight: "800", color: COLORS.textPrimary, fontFamily: "Nunito_800ExtraBold" },
  sourceChip: { flexDirection: "row", alignItems: "center", gap: 4 },
  sourceText: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
  statsRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  statCard: {
    flex: 1,
    alignItems: "center",
    gap: 2,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopWidth: 2,
  },
  statValue: { fontSize: 20, fontWeight: "800", fontFamily: "Nunito_800ExtraBold" },
  statLabel: { fontSize: 10, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
  reportsSection: { marginBottom: 12, gap: 6 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textSecondary,
    fontFamily: "Nunito_700Bold",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  reportItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 6,
  },
  reportDot: { width: 8, height: 8, borderRadius: 4 },
  reportText: { flex: 1, fontSize: 13, color: COLORS.textPrimary, fontFamily: "Nunito_400Regular" },
  reportMeta: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 16 },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  menuItemText: { flex: 1, fontSize: 14, color: COLORS.textPrimary, fontFamily: "Nunito_600SemiBold" },
  aboutSection: { gap: 6 },
  aboutTitle: { fontSize: 14, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  aboutText: { fontSize: 12, color: COLORS.textSecondary, fontFamily: "Nunito_400Regular" },
  aboutRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  aboutRowText: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: `${COLORS.danger}30`,
    backgroundColor: `${COLORS.danger}08`,
  },
  logoutText: { fontSize: 14, fontWeight: "600", color: COLORS.danger, fontFamily: "Nunito_700Bold" },
});
