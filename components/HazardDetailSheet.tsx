import React, { useEffect, useRef, useCallback, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
  Linking,
  Platform,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Hazard, Severity } from "@/shared/types";
import { COLORS, SEVERITY_COLORS, SEVERITY_BG } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/query-client";

function timeAgo(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h ago`;
  return `${Math.floor(diffH / 24)}d ago`;
}

function timeUntilExpiry(dateStr: string): string {
  const diffMs = new Date(dateStr).getTime() - Date.now();
  if (diffMs <= 0) return "expired";
  const h = Math.floor(diffMs / 3600000);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m)}m` : `${(m / 1000).toFixed(1)}km`;
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const SEVERITY_LABELS: Record<Severity, string> = {
  red: "Danger",
  yellow: "Caution",
  green: "Safe Spot",
};

interface HazardDetailSheetProps {
  hazard: Hazard | null;
  userLat?: number;
  userLng?: number;
  onClose: () => void;
}

export function HazardDetailSheet({ hazard, userLat, userLng, onClose }: HazardDetailSheetProps) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(500)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [displayedHazard, setDisplayedHazard] = useState<Hazard | null>(null);

  useEffect(() => {
    if (hazard) {
      setDisplayedHazard(hazard);
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, tension: 90, friction: 13, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: 500, duration: 220, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start(() => setDisplayedHazard(null));
    }
  }, [hazard]);

  const confirmMutation = useMutation({
    mutationFn: async () => {
      if (!displayedHazard || !user) return;
      await apiRequest("POST", `/api/hazards/${displayedHazard.id}/confirm`, { userId: user.id });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hazards"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const handleNavigate = useCallback(() => {
    if (!displayedHazard) return;
    const url = Platform.select({
      ios: `maps://app?daddr=${displayedHazard.lat},${displayedHazard.lng}`,
      android: `google.navigation:q=${displayedHazard.lat},${displayedHazard.lng}`,
      default: `https://maps.google.com/?daddr=${displayedHazard.lat},${displayedHazard.lng}`,
    });
    if (url) Linking.openURL(url);
  }, [displayedHazard]);

  if (!displayedHazard) return null;

  const color = SEVERITY_COLORS[displayedHazard.severity as Severity];
  const bgColor = SEVERITY_BG[displayedHazard.severity as Severity];
  const distance =
    userLat !== undefined && userLng !== undefined
      ? haversineDistance(userLat, userLng, displayedHazard.lat, displayedHazard.lng)
      : null;
  const withinConfirmRange = distance !== null && distance <= 120;
  const alreadyConfirmed = user ? displayedHazard.confirmations.includes(user.id) : false;

  return (
    <>
      <Animated.View
        style={[styles.backdrop, { opacity: fadeAnim }]}
        pointerEvents={hazard ? "auto" : "none"}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={[styles.sheet, { paddingBottom: insets.bottom + 16, transform: [{ translateY: slideAnim }] }]}
      >
        <View style={styles.grabber} />

        <View style={styles.header}>
          <View style={[styles.severityBadge, { backgroundColor: bgColor, borderColor: `${color}30` }]}>
            <View style={[styles.severityDot, { backgroundColor: color }]} />
            <Text style={[styles.severityText, { color }]}>
              {SEVERITY_LABELS[displayedHazard.severity as Severity]}
            </Text>
          </View>
          <Text style={styles.categoryText}>{displayedHazard.category}</Text>
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
            <Ionicons name="close" size={20} color={COLORS.textSecondary} />
          </Pressable>
        </View>

        {displayedHazard.photoUri ? (
          <Image
            source={{ uri: displayedHazard.photoUri }}
            style={styles.hazardPhoto}
            resizeMode="cover"
          />
        ) : null}

        {displayedHazard.description ? (
          <Text style={styles.description}>{displayedHazard.description}</Text>
        ) : null}

        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Ionicons name="time-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.statText}>{timeAgo(displayedHazard.createdAt)}</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="checkmark-done-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.statText}>{displayedHazard.confirmations.length} confirmed</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="hourglass-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.statText}>Expires {timeUntilExpiry(displayedHazard.expiresAt)}</Text>
          </View>
          {distance !== null && (
            <View style={styles.statItem}>
              <Ionicons name="navigate-outline" size={13} color={COLORS.textMuted} />
              <Text style={styles.statText}>{formatDistance(distance)} away</Text>
            </View>
          )}
          <View style={styles.statItem}>
            <MaterialCommunityIcons name="crosshairs-gps" size={13} color={COLORS.textMuted} />
            <Text style={styles.statText}>±{displayedHazard.accuracy}m</Text>
          </View>
          <View style={styles.statItem}>
            <Ionicons name="person-outline" size={13} color={COLORS.textMuted} />
            <Text style={styles.statText}>{displayedHazard.reporterName}</Text>
          </View>
        </View>

        <View style={styles.actions}>
          <Pressable
            style={[
              styles.confirmBtn,
              (!withinConfirmRange || alreadyConfirmed || !user) && styles.confirmBtnDisabled,
            ]}
            onPress={() => {
              if (withinConfirmRange && !alreadyConfirmed && user) {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                confirmMutation.mutate();
              }
            }}
            disabled={!withinConfirmRange || alreadyConfirmed || confirmMutation.isPending || !user}
          >
            <Ionicons
              name={alreadyConfirmed ? "checkmark-done" : "checkmark"}
              size={17}
              color={withinConfirmRange && !alreadyConfirmed ? COLORS.white : COLORS.textMuted}
            />
            <Text
              style={[
                styles.confirmBtnText,
                (!withinConfirmRange || alreadyConfirmed) && { color: COLORS.textMuted },
              ]}
            >
              {alreadyConfirmed ? "Confirmed" : withinConfirmRange ? "Confirm" : "Too far"}
            </Text>
          </Pressable>

          <Pressable style={styles.navigateBtn} onPress={handleNavigate}>
            <Ionicons name="navigate" size={17} color={COLORS.primary} />
            <Text style={[styles.confirmBtnText, { color: COLORS.primary }]}>Navigate</Text>
          </Pressable>
        </View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.18)",
    zIndex: 10,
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
    zIndex: 11,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 20,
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
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  severityBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  severityDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  severityText: {
    fontSize: 12,
    fontWeight: "700",
    fontFamily: "Nunito_700Bold",
  },
  categoryText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
    fontFamily: "Nunito_700Bold",
  },
  closeBtn: { padding: 4 },
  hazardPhoto: {
    width: "100%",
    height: 160,
    borderRadius: 13,
    marginBottom: 10,
  },
  description: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
    lineHeight: 20,
    fontFamily: "Nunito_400Regular",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 14,
  },
  statItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minWidth: "45%",
  },
  statText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontFamily: "Nunito_400Regular",
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  confirmBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 14,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
  },
  confirmBtnDisabled: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  navigateBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 14,
    borderRadius: 13,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  confirmBtnText: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.white,
    fontFamily: "Nunito_700Bold",
  },
});
