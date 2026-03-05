import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { COLORS, SEVERITY_COLORS, SEVERITY_BG } from "@/constants/colors";
import { Hazard, Severity } from "@/shared/types";

const SEVERITY_LABELS: Record<Severity, string> = {
  red: "Danger",
  yellow: "Caution",
  green: "Safe Spot",
};

const SEVERITY_ORDER: Severity[] = ["red", "yellow", "green"];

interface SearchLocationSheetProps {
  visible: boolean;
  locationName: string;
  hazards: Hazard[];
  onClose: () => void;
  onZoom: () => void;
}

interface CategoryGroup {
  category: string;
  count: number;
  confirmations: number;
}

interface SeverityGroup {
  severity: Severity;
  hazards: Hazard[];
  categories: CategoryGroup[];
  total: number;
}

function buildGroups(hazards: Hazard[]): SeverityGroup[] {
  const groups: SeverityGroup[] = [];

  for (const sev of SEVERITY_ORDER) {
    const sevHazards = hazards.filter((h) => h.severity === sev);
    if (!sevHazards.length) continue;

    const catMap = new Map<string, { count: number; confirmations: number }>();
    for (const h of sevHazards) {
      const existing = catMap.get(h.category) ?? { count: 0, confirmations: 0 };
      catMap.set(h.category, {
        count: existing.count + 1,
        confirmations: existing.confirmations + h.confirmations.length,
      });
    }

    const categories: CategoryGroup[] = Array.from(catMap.entries())
      .map(([category, v]) => ({ category, count: v.count, confirmations: v.confirmations }))
      .sort((a, b) => b.count - a.count);

    groups.push({ severity: sev, hazards: sevHazards, categories, total: sevHazards.length });
  }

  return groups;
}

export function SearchLocationSheet({
  visible,
  locationName,
  hazards,
  onClose,
  onZoom,
}: SearchLocationSheetProps) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(600)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, tension: 85, friction: 13, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: 600, duration: 240, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  const groups = buildGroups(hazards);
  const totalHazards = hazards.length;
  const dangerous = hazards.filter((h) => h.severity === "red").length;

  return (
    <>
      <Animated.View
        style={[styles.backdrop, { opacity: fadeAnim }]}
        pointerEvents={visible ? "auto" : "none"}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          { paddingBottom: insets.bottom + 16, transform: [{ translateY: slideAnim }] },
        ]}
        pointerEvents={visible ? "auto" : "none"}
      >
        <View style={styles.grabber} />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.locationIcon}>
              <Ionicons name="location" size={16} color={COLORS.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.locationName} numberOfLines={2}>{locationName}</Text>
              <Text style={styles.radiusNote}>Within 1km radius</Text>
            </View>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
            <Ionicons name="close" size={20} color={COLORS.textSecondary} />
          </Pressable>
        </View>

        {totalHazards === 0 ? (
          <View style={styles.emptyArea}>
            <Ionicons name="checkmark-circle" size={40} color={COLORS.safe} />
            <Text style={styles.emptyTitle}>All clear nearby!</Text>
            <Text style={styles.emptySubtitle}>
              No hazards have been reported within 1km of this location.
            </Text>
          </View>
        ) : (
          <>
            <View style={styles.summaryRow}>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryValue}>{totalHazards}</Text>
                <Text style={styles.summaryLabel}>Total</Text>
              </View>
              {SEVERITY_ORDER.map((sev) => {
                const group = groups.find((g) => g.severity === sev);
                if (!group) return null;
                const color = SEVERITY_COLORS[sev];
                return (
                  <View key={sev} style={[styles.summaryCard, { borderTopColor: color, borderTopWidth: 2 }]}>
                    <Text style={[styles.summaryValue, { color }]}>{group.total}</Text>
                    <Text style={styles.summaryLabel}>{SEVERITY_LABELS[sev]}</Text>
                  </View>
                );
              })}
            </View>

            {dangerous > 0 && (
              <View style={styles.warningBanner}>
                <Ionicons name="alert-circle" size={14} color={COLORS.danger} />
                <Text style={styles.warningText}>
                  {dangerous} active danger{dangerous > 1 ? "s" : ""} — keep pets on leash
                </Text>
              </View>
            )}

            <ScrollView
              style={styles.groupList}
              showsVerticalScrollIndicator={false}
              nestedScrollEnabled
            >
              {groups.map((group) => {
                const color = SEVERITY_COLORS[group.severity];
                const bg = SEVERITY_BG[group.severity];
                return (
                  <View key={group.severity} style={styles.severitySection}>
                    <View style={[styles.severityHeader, { backgroundColor: bg, borderColor: `${color}30` }]}>
                      <View style={[styles.severityDot, { backgroundColor: color }]} />
                      <Text style={[styles.severityTitle, { color }]}>
                        {SEVERITY_LABELS[group.severity]}
                      </Text>
                      <View style={[styles.severityCount, { backgroundColor: color }]}>
                        <Text style={styles.severityCountText}>{group.total}</Text>
                      </View>
                    </View>

                    {group.categories.map((cat) => (
                      <View key={cat.category} style={styles.categoryRow}>
                        <View style={styles.categoryLeft}>
                          <MaterialCommunityIcons
                            name="chevron-right"
                            size={14}
                            color={COLORS.textMuted}
                          />
                          <Text style={styles.categoryName}>{cat.category}</Text>
                        </View>
                        <View style={styles.categoryRight}>
                          {cat.confirmations > 0 && (
                            <View style={styles.confirmBadge}>
                              <Ionicons name="checkmark-done" size={10} color={COLORS.textMuted} />
                              <Text style={styles.confirmText}>{cat.confirmations}</Text>
                            </View>
                          )}
                          <View style={[styles.countBadge, { backgroundColor: `${color}18` }]}>
                            <Text style={[styles.countText, { color }]}>×{cat.count}</Text>
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                );
              })}
            </ScrollView>
          </>
        )}

        <Pressable style={styles.zoomBtn} onPress={onZoom}>
          <Ionicons name="navigate-outline" size={16} color={COLORS.white} />
          <Text style={styles.zoomBtnText}>Show on Map</Text>
        </Pressable>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.2)",
    zIndex: 20,
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.background,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 10,
    zIndex: 21,
    maxHeight: "80%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 24,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: "center",
    marginBottom: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 14,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    flex: 1,
  },
  locationIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    backgroundColor: `${COLORS.primary}12`,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: `${COLORS.primary}22`,
  },
  locationName: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.textPrimary,
    fontFamily: "Nunito_700Bold",
    lineHeight: 21,
  },
  radiusNote: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontFamily: "Nunito_400Regular",
    marginTop: 1,
  },
  closeBtn: { padding: 4, marginTop: 2 },
  emptyArea: { alignItems: "center", paddingVertical: 32, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  emptySubtitle: { fontSize: 13, color: COLORS.textSecondary, textAlign: "center", lineHeight: 19, fontFamily: "Nunito_400Regular" },
  summaryRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 12,
  },
  summaryCard: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopWidth: 2,
    borderTopColor: COLORS.border,
    gap: 2,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: "800",
    color: COLORS.textPrimary,
    fontFamily: "Nunito_800ExtraBold",
  },
  summaryLabel: { fontSize: 10, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
  warningBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: `${COLORS.danger}0D`,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: `${COLORS.danger}25`,
    marginBottom: 12,
  },
  warningText: { fontSize: 13, color: COLORS.danger, fontFamily: "Nunito_700Bold", flex: 1 },
  groupList: { maxHeight: 280 },
  severitySection: { marginBottom: 10 },
  severityHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 11,
    borderWidth: 1,
    marginBottom: 4,
  },
  severityDot: { width: 9, height: 9, borderRadius: 5 },
  severityTitle: { flex: 1, fontSize: 13, fontWeight: "700", fontFamily: "Nunito_700Bold" },
  severityCount: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 24,
    alignItems: "center",
  },
  severityCountText: { fontSize: 11, fontWeight: "700", color: COLORS.white, fontFamily: "Nunito_700Bold" },
  categoryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  categoryLeft: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  categoryName: { fontSize: 13, color: COLORS.textSecondary, fontFamily: "Nunito_400Regular" },
  categoryRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  confirmBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: COLORS.surface,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  confirmText: { fontSize: 10, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  countText: { fontSize: 12, fontWeight: "700", fontFamily: "Nunito_700Bold" },
  zoomBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 12,
  },
  zoomBtnText: {
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.white,
    fontFamily: "Nunito_700Bold",
  },
});
