import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
  Linking,
  Platform,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { COLORS } from "@/constants/colors";

const ER_BLUE = "#003366";

interface VetClinic {
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  is24h: boolean;
  distanceM?: number;
}

const KNOWN_ER_VETS: VetClinic[] = [
  {
    name: "Animal Recovery Centre (ARC)",
    address: "76 Playfair Road, Singapore 367996",
    lat: 1.3290,
    lng: 103.8885,
    phone: "+6562803188",
    is24h: true,
  },
  {
    name: "Mount Pleasant (Whitley)",
    address: "232 Whitley Road, Singapore 297824",
    lat: 1.3224,
    lng: 103.8278,
    phone: "+6562508333",
    is24h: true,
  },
  {
    name: "Veterinary Emergency Service",
    address: "59 Jalan Pemimpin, Singapore 577218",
    lat: 1.3535,
    lng: 103.8316,
    phone: "+6565523383",
    is24h: true,
  },
  {
    name: "Island Vet Clinic (Clementi)",
    address: "326 Clementi Ave 5, Singapore 120326",
    lat: 1.3112,
    lng: 103.7650,
    phone: "+6567764908",
    is24h: true,
  },
  {
    name: "Animal & Avian Vet Clinic",
    address: "325 Jurong East St 31, Singapore 600325",
    lat: 1.3461,
    lng: 103.7307,
    phone: "+6562614141",
    is24h: true,
  },
];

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

function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m)}m` : `${(m / 1000).toFixed(1)}km`;
}

interface ERVetSheetProps {
  visible: boolean;
  userLat?: number;
  userLng?: number;
  onClose: () => void;
  onSelectVet: (vet: VetClinic) => void;
}

export function ERVetSheet({ visible, userLat, userLng, onClose, onSelectVet }: ERVetSheetProps) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(500)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [loading, setLoading] = useState(false);
  const [clinics, setClinics] = useState<VetClinic[]>([]);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, tension: 90, friction: 13, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 180, useNativeDriver: true }),
      ]).start();
      loadClinics();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, { toValue: 500, duration: 220, useNativeDriver: true }),
        Animated.timing(fadeAnim, { toValue: 0, duration: 180, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  const loadClinics = async () => {
    setLoading(true);
    const withDist = KNOWN_ER_VETS.map((v) => ({
      ...v,
      distanceM:
        userLat !== undefined && userLng !== undefined
          ? haversineDistance(userLat, userLng, v.lat, v.lng)
          : undefined,
    }));
    withDist.sort((a, b) => (a.distanceM ?? Infinity) - (b.distanceM ?? Infinity));

    try {
      if (userLat !== undefined && userLng !== undefined) {
        const url = `https://nominatim.openstreetmap.org/search?q=veterinary+emergency+24+hour&format=json&limit=5&countrycodes=sg&viewbox=${userLng - 0.05},${userLat + 0.05},${userLng + 0.05},${userLat - 0.05}&bounded=0`;
        const res = await fetch(url, { headers: { "User-Agent": "PawParkApp/1.0" } });
        const data = await res.json();
        const extra: VetClinic[] = data
          .filter((d: any) => {
            const lat = parseFloat(d.lat);
            const lng = parseFloat(d.lon);
            return !withDist.some((v) => haversineDistance(v.lat, v.lng, lat, lng) < 200);
          })
          .map((d: any) => ({
            name: d.display_name.split(",")[0],
            address: d.display_name.split(",").slice(1, 3).join(",").trim(),
            lat: parseFloat(d.lat),
            lng: parseFloat(d.lon),
            is24h: false,
            distanceM: haversineDistance(userLat, userLng, parseFloat(d.lat), parseFloat(d.lon)),
          }));
        setClinics([...withDist, ...extra].sort((a, b) => (a.distanceM ?? Infinity) - (b.distanceM ?? Infinity)));
      } else {
        setClinics(withDist);
      }
    } catch {
      setClinics(withDist);
    }
    setLoading(false);
  };

  if (!visible) return null;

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
      >
        <View style={styles.grabber} />

        <View style={styles.header}>
          <View style={styles.erBadge}>
            <MaterialCommunityIcons name="hospital-building" size={16} color={COLORS.white} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Emergency Vet Clinics</Text>
            <Text style={styles.subtitle}>24/7 clinics near you</Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={12}>
            <Ionicons name="close" size={20} color={COLORS.textSecondary} />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator color={ER_BLUE} />
            <Text style={styles.loadingText}>Finding nearby clinics...</Text>
          </View>
        ) : (
          <FlatList
            data={clinics}
            keyExtractor={(_, i) => i.toString()}
            style={{ maxHeight: 320 }}
            showsVerticalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            renderItem={({ item }) => (
              <Pressable
                style={styles.clinicItem}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  onSelectVet(item);
                }}
              >
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={styles.clinicName}>{item.name}</Text>
                  <Text style={styles.clinicAddress} numberOfLines={1}>{item.address}</Text>
                  <View style={styles.clinicMeta}>
                    {item.is24h && (
                      <View style={styles.tag24h}>
                        <Text style={styles.tag24hText}>24/7</Text>
                      </View>
                    )}
                    {item.distanceM !== undefined && (
                      <Text style={styles.distText}>{formatDistance(item.distanceM)}</Text>
                    )}
                  </View>
                </View>
                <View style={styles.clinicActions}>
                  {item.phone && (
                    <Pressable
                      style={styles.callBtn}
                      onPress={(e) => {
                        e.stopPropagation();
                        Linking.openURL(`tel:${item.phone}`);
                      }}
                    >
                      <Ionicons name="call" size={16} color={COLORS.white} />
                    </Pressable>
                  )}
                  <Pressable
                    style={styles.navBtn}
                    onPress={(e) => {
                      e.stopPropagation();
                      const url = Platform.select({
                        ios: `maps://app?daddr=${item.lat},${item.lng}`,
                        android: `google.navigation:q=${item.lat},${item.lng}`,
                        default: `https://maps.google.com/?daddr=${item.lat},${item.lng}`,
                      });
                      if (url) Linking.openURL(url);
                    }}
                  >
                    <Ionicons name="navigate" size={16} color={ER_BLUE} />
                  </Pressable>
                </View>
              </Pressable>
            )}
          />
        )}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.18)",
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
    gap: 12,
    marginBottom: 14,
  },
  erBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: ER_BLUE,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.textPrimary,
    fontFamily: "Nunito_700Bold",
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontFamily: "Nunito_400Regular",
  },
  closeBtn: { padding: 4 },
  loadingContainer: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 30,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontFamily: "Nunito_400Regular",
  },
  separator: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  clinicItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    gap: 12,
  },
  clinicName: {
    fontSize: 14,
    fontWeight: "700",
    color: COLORS.textPrimary,
    fontFamily: "Nunito_700Bold",
  },
  clinicAddress: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontFamily: "Nunito_400Regular",
  },
  clinicMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 2,
  },
  tag24h: {
    backgroundColor: `${ER_BLUE}15`,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: `${ER_BLUE}30`,
  },
  tag24hText: {
    fontSize: 10,
    fontWeight: "700",
    color: ER_BLUE,
    fontFamily: "Nunito_700Bold",
  },
  distText: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontFamily: "Nunito_400Regular",
  },
  clinicActions: {
    flexDirection: "row",
    gap: 8,
  },
  callBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.safe,
    justifyContent: "center",
    alignItems: "center",
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: `${ER_BLUE}12`,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: `${ER_BLUE}25`,
  },
});

export { VetClinic, ER_BLUE };
