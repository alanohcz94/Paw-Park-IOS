import React, { useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  FlatList,
  ActivityIndicator,
  Linking,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { COLORS, SEVERITY_COLORS, SEVERITY_BG } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { OnboardingModal } from "@/components/OnboardingModal";
import { Hazard, Severity } from "@/shared/types";

const ER_BLUE = "#003366";

const SEVERITY_LABELS: Record<Severity, string> = {
  red: "Danger",
  yellow: "Caution",
  green: "Safe Spot",
};

type FilterSeverity = "all" | Severity;

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
}

interface VetClinic {
  name: string;
  address: string;
  phone?: string;
  is24h: boolean;
}

const KNOWN_ER_VETS: VetClinic[] = [
  { name: "Animal Recovery Centre (ARC)", address: "76 Playfair Road", phone: "+6562803188", is24h: true },
  { name: "Mount Pleasant (Whitley)", address: "232 Whitley Road", phone: "+6562508333", is24h: true },
  { name: "Veterinary Emergency Service", address: "59 Jalan Pemimpin", phone: "+6565523383", is24h: true },
  { name: "Island Vet Clinic (Clementi)", address: "326 Clementi Ave 5", phone: "+6567764908", is24h: true },
  { name: "Animal & Avian Vet Clinic", address: "325 Jurong East St 31", phone: "+6562614141", is24h: true },
];

export default function WebMapScreen() {
  const insets = useSafeAreaInsets();
  const { user, isLoading: authLoading } = useAuth();
  const [filter, setFilter] = useState<FilterSeverity>("all");
  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<NominatimResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedResult, setSelectedResult] = useState<NominatimResult | null>(null);
  const [showER, setShowER] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: hazards = [] } = useQuery<Hazard[]>({ queryKey: ["/api/hazards"] });

  const visibleHazards = hazards.filter(
    (h) => filter === "all" || h.severity === filter
  );

  const handleSearch = (text: string) => {
    setSearchText(text);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (text.trim().length < 2) { setSearchResults([]); return; }
    searchTimerRef.current = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(text + ", Singapore")}&format=json&limit=5&countrycodes=sg`;
        const res = await fetch(url, { headers: { "User-Agent": "PawParkApp/1.0" } });
        const data: NominatimResult[] = await res.json();
        setSearchResults(data);
      } catch { setSearchResults([]); }
      finally { setSearchLoading(false); }
    }, 600);
  };

  const handleSelectResult = useCallback((item: NominatimResult) => {
    setSelectedResult(item);
    setSearchText(item.display_name.split(",")[0]);
    setSearchResults([]);
  }, []);

  const nearbyHazards = selectedResult
    ? visibleHazards.filter((h) => {
        const lat = parseFloat(selectedResult.lat);
        const lng = parseFloat(selectedResult.lon);
        const d = Math.abs(h.lat - lat) * 111000 + Math.abs(h.lng - lng) * 111000;
        return d < 1000;
      })
    : visibleHazards;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 67, paddingBottom: insets.bottom + 34 }]}>
      <View style={styles.headerArea}>
        <View style={styles.logoRow}>
          <MaterialCommunityIcons name="paw" size={24} color={COLORS.primary} />
          <Text style={styles.logoText}>PawPark</Text>
        </View>
        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={15} color={COLORS.textMuted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search parks in Singapore..."
              placeholderTextColor={COLORS.textMuted}
              value={searchText}
              onChangeText={handleSearch}
            />
            {searchLoading && <ActivityIndicator size="small" color={COLORS.primary} />}
            {!!searchText && !searchLoading && (
              <Pressable onPress={() => { setSearchText(""); setSearchResults([]); setSelectedResult(null); }}>
                <Ionicons name="close-circle" size={14} color={COLORS.textMuted} />
              </Pressable>
            )}
          </View>
          <Pressable
            style={styles.erButton}
            onPress={() => setShowER(!showER)}
          >
            <MaterialCommunityIcons name="hospital-building" size={18} color={COLORS.white} />
          </Pressable>
        </View>
      </View>

      {searchResults.length > 0 && (
        <View style={styles.searchDropdown}>
          {searchResults.map((item, i) => (
            <Pressable key={i} style={styles.dropdownItem} onPress={() => handleSelectResult(item)}>
              <Ionicons name="location-outline" size={14} color={COLORS.primary} />
              <Text style={styles.dropdownText} numberOfLines={1}>
                {item.display_name.split(",").slice(0, 2).join(", ")}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      <View style={styles.filterRow}>
        {(["all", "red", "yellow", "green"] as FilterSeverity[]).map((f) => {
          const active = filter === f;
          const color = f === "all" ? COLORS.primary : SEVERITY_COLORS[f];
          return (
            <Pressable
              key={f}
              style={[styles.filterChip, active && { backgroundColor: color, borderColor: color }]}
              onPress={() => setFilter(f)}
            >
              {f !== "all" && (
                <View style={[styles.filterDot, { backgroundColor: active ? COLORS.white : color }]} />
              )}
              <Text style={[styles.filterText, active && { color: COLORS.white }]}>
                {f === "all" ? "All" : SEVERITY_LABELS[f]}
              </Text>
            </Pressable>
          );
        })}
        <Text style={styles.countText}>{nearbyHazards.length} hazards</Text>
      </View>

      {selectedResult && (
        <View style={styles.locationBanner}>
          <Ionicons name="location" size={14} color={COLORS.primary} />
          <Text style={styles.locationBannerText} numberOfLines={1}>
            {searchText} — showing hazards within 1km
          </Text>
          <Pressable onPress={() => { setSelectedResult(null); setSearchText(""); }}>
            <Ionicons name="close" size={14} color={COLORS.textMuted} />
          </Pressable>
        </View>
      )}

      {showER && (
        <View style={styles.erSection}>
          <View style={styles.erHeader}>
            <MaterialCommunityIcons name="hospital-building" size={18} color={ER_BLUE} />
            <Text style={styles.erTitle}>24/7 Emergency Vet Clinics</Text>
            <Pressable onPress={() => setShowER(false)}>
              <Ionicons name="close" size={16} color={COLORS.textMuted} />
            </Pressable>
          </View>
          {KNOWN_ER_VETS.map((vet, i) => (
            <View key={i} style={styles.erItem}>
              <View style={{ flex: 1 }}>
                <Text style={styles.erName}>{vet.name}</Text>
                <Text style={styles.erAddress}>{vet.address}</Text>
              </View>
              {vet.phone && (
                <Pressable
                  style={styles.erCallBtn}
                  onPress={() => Linking.openURL(`tel:${vet.phone}`)}
                >
                  <Ionicons name="call" size={14} color={COLORS.white} />
                </Pressable>
              )}
            </View>
          ))}
        </View>
      )}

      {!showER && (
        <>
          {nearbyHazards.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="checkmark-circle-outline" size={40} color={COLORS.safe} />
              <Text style={styles.emptyTitle}>All clear!</Text>
              <Text style={styles.emptySubtitle}>
                {selectedResult
                  ? "No hazards reported near this location."
                  : "No hazards match the current filter."}
              </Text>
            </View>
          ) : (
            <FlatList
              data={nearbyHazards}
              keyExtractor={(h) => h.id}
              contentContainerStyle={{ gap: 10, paddingBottom: 20 }}
              showsVerticalScrollIndicator={false}
              renderItem={({ item: h }) => {
                const color = SEVERITY_COLORS[h.severity as Severity];
                const bg = SEVERITY_BG[h.severity as Severity];
                return (
                  <View style={styles.hazardCard}>
                    <View style={[styles.hazardBadge, { backgroundColor: bg, borderColor: `${color}30` }]}>
                      <View style={[styles.hazardDot, { backgroundColor: color }]} />
                      <Text style={[styles.hazardSeverity, { color }]}>{SEVERITY_LABELS[h.severity as Severity]}</Text>
                    </View>
                    <Text style={styles.hazardCategory}>{h.category}</Text>
                    {h.description ? <Text style={styles.hazardDesc} numberOfLines={2}>{h.description}</Text> : null}
                    <View style={styles.hazardMeta}>
                      <View style={styles.metaItem}>
                        <Ionicons name="checkmark-done-outline" size={12} color={COLORS.textMuted} />
                        <Text style={styles.metaText}>{h.confirmations.length} confirmed</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <Ionicons name="person-outline" size={12} color={COLORS.textMuted} />
                        <Text style={styles.metaText}>{h.reporterName}</Text>
                      </View>
                      <View style={styles.metaItem}>
                        <MaterialCommunityIcons name="crosshairs-gps" size={12} color={COLORS.textMuted} />
                        <Text style={styles.metaText}>±{h.accuracy}m</Text>
                      </View>
                    </View>
                  </View>
                );
              }}
            />
          )}
        </>
      )}

      <View style={styles.webNote}>
        <Ionicons name="phone-portrait-outline" size={14} color={COLORS.textMuted} />
        <Text style={styles.webNoteText}>
          Scan the QR code in Replit to use the full map on your phone via Expo Go
        </Text>
      </View>

      <OnboardingModal visible={!authLoading && !user} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background, paddingHorizontal: 16 },
  headerArea: { marginBottom: 12, gap: 10 },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  logoText: { fontSize: 22, fontWeight: "800", color: COLORS.textPrimary, fontFamily: "Nunito_800ExtraBold" },
  searchRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    fontFamily: "Nunito_400Regular",
  },
  erButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: ER_BLUE,
    justifyContent: "center",
    alignItems: "center",
  },
  searchDropdown: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
    overflow: "hidden",
  },
  dropdownItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dropdownText: { fontSize: 13, color: COLORS.textPrimary, fontFamily: "Nunito_400Regular", flex: 1 },
  filterRow: { flexDirection: "row", gap: 6, marginBottom: 12, alignItems: "center" },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterDot: { width: 7, height: 7, borderRadius: 4 },
  filterText: { fontSize: 12, fontWeight: "600", color: COLORS.textSecondary, fontFamily: "Nunito_700Bold" },
  countText: { marginLeft: "auto", fontSize: 12, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
  locationBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: `${COLORS.primary}10`,
    borderRadius: 10,
    padding: 10,
    borderWidth: 1,
    borderColor: `${COLORS.primary}25`,
    marginBottom: 10,
  },
  locationBannerText: { flex: 1, fontSize: 12, color: COLORS.primary, fontFamily: "Nunito_700Bold" },
  erSection: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  erHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  erTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    color: ER_BLUE,
    fontFamily: "Nunito_700Bold",
  },
  erItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  erName: { fontSize: 13, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  erAddress: { fontSize: 11, color: COLORS.textSecondary, fontFamily: "Nunito_400Regular" },
  erCallBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.safe,
    justifyContent: "center",
    alignItems: "center",
  },
  hazardCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hazardBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    borderWidth: 1,
  },
  hazardDot: { width: 7, height: 7, borderRadius: 4 },
  hazardSeverity: { fontSize: 11, fontWeight: "700", fontFamily: "Nunito_700Bold" },
  hazardCategory: { fontSize: 16, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  hazardDesc: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19, fontFamily: "Nunito_400Regular" },
  hazardMeta: { flexDirection: "row", gap: 12, marginTop: 2 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 60 },
  emptyTitle: { fontSize: 18, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  emptySubtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: "center", fontFamily: "Nunito_400Regular" },
  webNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    backgroundColor: COLORS.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 12,
  },
  webNoteText: { fontSize: 12, color: COLORS.textMuted, fontFamily: "Nunito_400Regular", flex: 1 },
});
