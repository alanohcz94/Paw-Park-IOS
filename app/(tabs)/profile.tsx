import React from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { COLORS, SEVERITY_COLORS, SEVERITY_BG } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { Hazard, Severity } from "@/shared/types";

const SEVERITY_LABELS: Record<Severity, string> = {
  red: "Danger",
  yellow: "Caution",
  green: "Safe Spot",
};

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { data: hazards = [] } = useQuery<Hazard[]>({ queryKey: ["/api/hazards"] });

  const topPad = Platform.OS === "web" ? 67 : insets.top;

  const myReports = hazards.filter((h) => h.reporterId === user?.id);
  const myConfirms = hazards.filter((h) => user && h.confirmations.includes(user.id));

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: logout },
    ]);
  };

  const statCards = [
    { label: "Reports", value: myReports.length, icon: "flag-outline" as const, color: COLORS.primary },
    { label: "Confirmed", value: myConfirms.length, icon: "checkmark-done-outline" as const, color: COLORS.safe },
    {
      label: "Danger",
      value: myReports.filter((h) => h.severity === "red").length,
      icon: "alert-circle-outline" as const,
      color: COLORS.danger,
    },
  ];

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: insets.bottom + 100 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.profileCard}>
        <View style={styles.avatarCircle}>
          <MaterialCommunityIcons name="paw" size={32} color={COLORS.primary} />
        </View>
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{user?.displayName ?? "Guest"}</Text>
          <View style={styles.sourceChip}>
            {user?.source === "replit" ? (
              <>
                <MaterialCommunityIcons name="web" size={12} color={COLORS.primary} />
                <Text style={styles.sourceText}>Replit Account</Text>
              </>
            ) : (
              <>
                <Ionicons name="person-outline" size={12} color={COLORS.textMuted} />
                <Text style={[styles.sourceText, { color: COLORS.textMuted }]}>Guest</Text>
              </>
            )}
          </View>
        </View>
        <Pressable style={styles.logoutBtn} onPress={handleLogout} hitSlop={10}>
          <Ionicons name="log-out-outline" size={20} color={COLORS.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        {statCards.map((card) => (
          <View key={card.label} style={[styles.statCard, { borderTopColor: card.color, borderTopWidth: 2 }]}>
            <Ionicons name={card.icon} size={20} color={card.color} />
            <Text style={[styles.statValue, { color: card.color }]}>{card.value}</Text>
            <Text style={styles.statLabel}>{card.label}</Text>
          </View>
        ))}
      </View>

      {myReports.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Reports</Text>
          {myReports.slice(0, 10).map((h) => {
            const color = SEVERITY_COLORS[h.severity as Severity];
            const bg = SEVERITY_BG[h.severity as Severity];
            return (
              <View key={h.id} style={styles.reportItem}>
                <View style={[styles.reportBadge, { backgroundColor: bg, borderColor: `${color}30` }]}>
                  <View style={[styles.reportDot, { backgroundColor: color }]} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.reportCategory}>{h.category}</Text>
                  <Text style={styles.reportSeverity}>
                    {SEVERITY_LABELS[h.severity as Severity]} · {h.confirmations.length} confirmed
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <View style={styles.emptyState}>
          <Ionicons name="flag-outline" size={36} color={COLORS.textMuted} />
          <Text style={styles.emptyTitle}>No reports yet</Text>
          <Text style={styles.emptySubtitle}>
            Tap the + button on the map to report a hazard and help keep parks safe.
          </Text>
        </View>
      )}

      <View style={styles.aboutCard}>
        <Text style={styles.aboutTitle}>About PawPark</Text>
        <Text style={styles.aboutText}>
          A community-driven app keeping Singapore parks safe for our furry friends. All hazard data is community-submitted and auto-expires.
        </Text>
        <View style={styles.aboutRow}>
          <MaterialCommunityIcons name="map-marker-check" size={14} color={COLORS.textMuted} />
          <Text style={styles.aboutRowText}>Confirmation requires being within 200m</Text>
        </View>
        <View style={styles.aboutRow}>
          <MaterialCommunityIcons name="timer-outline" size={14} color={COLORS.textMuted} />
          <Text style={styles.aboutRowText}>Danger: 2h · Caution: 6h · Safe: 24h</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: `${COLORS.primary}15`,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: `${COLORS.primary}25`,
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 18, fontWeight: "800", color: COLORS.textPrimary, fontFamily: "Nunito_800ExtraBold" },
  sourceChip: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  sourceText: { fontSize: 12, color: COLORS.primary, fontFamily: "Nunito_700Bold" },
  logoutBtn: { padding: 6 },
  statsRow: { flexDirection: "row", gap: 10, paddingHorizontal: 16, marginBottom: 20 },
  statCard: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: { fontSize: 22, fontWeight: "800", fontFamily: "Nunito_800ExtraBold" },
  statLabel: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
  section: { paddingHorizontal: 16, marginBottom: 20, gap: 8 },
  sectionTitle: { fontSize: 15, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold", marginBottom: 4 },
  reportItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  reportBadge: {
    width: 32,
    height: 32,
    borderRadius: 9,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  reportDot: { width: 10, height: 10, borderRadius: 5 },
  reportCategory: { fontSize: 14, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  reportSeverity: { fontSize: 12, color: COLORS.textSecondary, fontFamily: "Nunito_400Regular", marginTop: 2 },
  emptyState: { alignItems: "center", paddingVertical: 40, paddingHorizontal: 32, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  emptySubtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: "center", lineHeight: 20, fontFamily: "Nunito_400Regular" },
  aboutCard: {
    marginHorizontal: 16,
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  aboutTitle: { fontSize: 15, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  aboutText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, fontFamily: "Nunito_400Regular" },
  aboutRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  aboutRowText: { fontSize: 12, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
});
