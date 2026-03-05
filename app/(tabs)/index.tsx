import React, { useState, useRef, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  FlatList,
  ActivityIndicator,
  Platform,
  Keyboard,
} from "react-native";
import MapView, { Marker, Callout, Region } from "react-native-maps";
import ClusteredMapView from "react-native-map-clustering";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import { COLORS, SEVERITY_COLORS, SEVERITY_BG } from "@/constants/colors";
import { HazardPin } from "@/components/HazardPin";
import { HazardDetailSheet } from "@/components/HazardDetailSheet";
import { SearchLocationSheet } from "@/components/SearchLocationSheet";
import { ReportModal } from "@/components/ReportModal";
import { OnboardingModal } from "@/components/OnboardingModal";
import { SideMenu } from "@/components/SideMenu";
import { ERVetSheet, ER_BLUE } from "@/components/ERVetSheet";
import type { VetClinic } from "@/components/ERVetSheet";
import { useAuth } from "@/context/AuthContext";
import { Hazard, Severity } from "@/shared/types";

const SINGAPORE_INITIAL: Region = {
  latitude: 1.3521,
  longitude: 103.8198,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

const SEVERITY_LABELS: Record<Severity, string> = {
  red: "Danger",
  yellow: "Caution",
  green: "Safe",
};

type FilterSeverity = "all" | Severity;

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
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

function ClusterMarker({ count, coordinate, onPress }: { count: number; coordinate: { latitude: number; longitude: number }; onPress: () => void }) {
  const size = count < 10 ? 38 : count < 50 ? 44 : 52;
  return (
    <Marker coordinate={coordinate} onPress={onPress} tracksViewChanges={false}>
      <View style={[styles.cluster, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={styles.clusterText}>{count}</Text>
      </View>
    </Marker>
  );
}

export default function MapScreen() {
  const insets = useSafeAreaInsets();
  const { user, isLoading: authLoading } = useAuth();
  const mapRef = useRef<MapView>(null);
  const mapReady = useRef(false);
  const pendingCenter = useRef<{ lat: number; lng: number } | null>(null);

  const [selectedHazard, setSelectedHazard] = useState<Hazard | null>(null);
  const [reportVisible, setReportVisible] = useState(false);
  const [filter, setFilter] = useState<FilterSeverity>("all");
  const [userLat, setUserLat] = useState<number | undefined>();
  const [userLng, setUserLng] = useState<number | undefined>();
  const [userAccuracy, setUserAccuracy] = useState(50);

  const [searchText, setSearchText] = useState("");
  const [searchResults, setSearchResults] = useState<NominatimResult[]>([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<NominatimResult | null>(null);
  const [showLocationSheet, setShowLocationSheet] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInputRef = useRef<TextInput>(null);

  const [menuVisible, setMenuVisible] = useState(false);
  const [erVisible, setERVisible] = useState(false);
  const [erVetPin, setErVetPin] = useState<VetClinic | null>(null);
  const currentRegion = useRef<Region>(SINGAPORE_INITIAL);

  const { data: hazards = [] } = useQuery<Hazard[]>({ queryKey: ["/api/hazards"] });

  const centerOnLocation = useCallback((lat: number, lng: number) => {
    if (mapReady.current) {
      mapRef.current?.animateToRegion(
        { latitude: lat, longitude: lng, latitudeDelta: 0.02, longitudeDelta: 0.02 },
        800
      );
    } else {
      pendingCenter.current = { lat, lng };
    }
  }, []);

  const handleMapReady = useCallback(() => {
    mapReady.current = true;
    if (pendingCenter.current) {
      const { lat, lng } = pendingCenter.current;
      pendingCenter.current = null;
      setTimeout(() => {
        mapRef.current?.animateToRegion(
          { latitude: lat, longitude: lng, latitudeDelta: 0.02, longitudeDelta: 0.02 },
          800
        );
      }, 300);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setUserLat(loc.coords.latitude);
      setUserLng(loc.coords.longitude);
      setUserAccuracy(loc.coords.accuracy ?? 50);
      centerOnLocation(loc.coords.latitude, loc.coords.longitude);
    })();
  }, [centerOnLocation]);

  const visibleHazards = hazards.filter(
    (h) => filter === "all" || h.severity === filter
  );

  const nearbyHazards = useCallback(
    (lat: number, lng: number): Hazard[] =>
      hazards.filter((h) => haversineDistance(lat, lng, h.lat, h.lng) <= 1000),
    [hazards]
  );

  const handleSearch = (text: string) => {
    setSearchText(text);
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (text.trim().length < 2) { setSearchResults([]); return; }
    searchTimer.current = setTimeout(async () => {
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
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);
    setSearchText(item.display_name.split(",")[0]);
    setSearchResults([]);
    setSearchFocused(false);
    setSelectedLocation(item);
    setShowLocationSheet(true);
    searchInputRef.current?.blur();
    Keyboard.dismiss();
    mapRef.current?.animateToRegion(
      { latitude: lat, longitude: lng, latitudeDelta: 0.015, longitudeDelta: 0.015 },
      600
    );
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const handleZoomToLocation = useCallback(() => {
    if (!selectedLocation) return;
    const lat = parseFloat(selectedLocation.lat);
    const lng = parseFloat(selectedLocation.lon);
    setShowLocationSheet(false);
    mapRef.current?.animateToRegion(
      { latitude: lat, longitude: lng, latitudeDelta: 0.012, longitudeDelta: 0.012 },
      400
    );
  }, [selectedLocation]);

  const handleCancelSearch = () => {
    setSearchText("");
    setSearchResults([]);
    setSearchFocused(false);
    setSelectedLocation(null);
    setShowLocationSheet(false);
    searchInputRef.current?.blur();
    Keyboard.dismiss();
  };

  const handleSelectVet = (vet: VetClinic) => {
    setERVisible(false);
    setErVetPin(vet);
    mapRef.current?.animateToRegion(
      { latitude: vet.lat, longitude: vet.lng, latitudeDelta: 0.008, longitudeDelta: 0.008 },
      600
    );
  };

  const handleClusterPress = useCallback(
    (cluster: { geometry: { coordinates: [number, number] }; properties: { point_count: number } }) => {
      const lat = cluster.geometry.coordinates[1];
      const lng = cluster.geometry.coordinates[0];
      const region = currentRegion.current;
      const newDelta = Math.max(region.latitudeDelta / 2.5, 0.003);
      mapRef.current?.animateToRegion(
        { latitude: lat, longitude: lng, latitudeDelta: newDelta, longitudeDelta: newDelta },
        400
      );
    },
    []
  );

  const topOffset = Platform.OS === "web" ? 67 : insets.top;
  const bottomOffset = Platform.OS === "web" ? 34 : insets.bottom;

  const renderCluster = useCallback(
    (cluster: { id: number; geometry: { coordinates: [number, number] }; onPress: () => void; properties: { point_count: number } }) => {
      const { id, geometry, properties } = cluster;
      const coordinate = {
        latitude: geometry.coordinates[1],
        longitude: geometry.coordinates[0],
      };
      return (
        <ClusterMarker
          key={`cluster-${id}`}
          count={properties.point_count}
          coordinate={coordinate}
          onPress={() => handleClusterPress(cluster)}
        />
      );
    },
    [handleClusterPress]
  );

  if (authLoading) {
    return (
      <View style={[styles.loading, { backgroundColor: COLORS.background }]}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const locationSheetHazards = selectedLocation
    ? nearbyHazards(parseFloat(selectedLocation.lat), parseFloat(selectedLocation.lon))
    : [];
  const locationDisplayName = searchText || (selectedLocation?.display_name.split(",")[0] ?? "");

  const hideControls = searchFocused;

  return (
    <View style={styles.root}>
      <ClusteredMapView
        ref={mapRef as React.RefObject<any>}
        style={StyleSheet.absoluteFill}
        initialRegion={SINGAPORE_INITIAL}
        showsUserLocation
        showsMyLocationButton={false}
        mapType="standard"
        renderCluster={renderCluster}
        clusteringEnabled
        radius={50}
        minPoints={3}
        animationEnabled
        preserveClusterPressBehavior
        onMapReady={handleMapReady}
        onRegionChangeComplete={(region: Region) => { currentRegion.current = region; }}
        onPress={() => { if (searchFocused) { setSearchFocused(false); searchInputRef.current?.blur(); Keyboard.dismiss(); } }}
      >
        {visibleHazards.map((h) => (
          <Marker
            key={h.id}
            coordinate={{ latitude: h.lat, longitude: h.lng }}
            tracksViewChanges={false}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSelectedHazard(h);
            }}
          >
            <HazardPin hazard={h} selected={selectedHazard?.id === h.id} />
            <Callout
              tooltip
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setSelectedHazard(h);
              }}
            >
              <View style={styles.calloutBox}>
                <View style={styles.calloutHeader}>
                  <View style={[styles.calloutDot, { backgroundColor: SEVERITY_COLORS[h.severity as Severity] }]} />
                  <Text style={[styles.calloutSeverity, { color: SEVERITY_COLORS[h.severity as Severity] }]}>
                    {SEVERITY_LABELS[h.severity as Severity]}
                  </Text>
                </View>
                <Text style={styles.calloutCategory}>{h.category}</Text>
                <View style={styles.calloutFooter}>
                  <Ionicons name="checkmark-done-outline" size={11} color={COLORS.textMuted} />
                  <Text style={styles.calloutStat}>{h.confirmations.length}</Text>
                  <Ionicons name="chevron-forward" size={11} color={COLORS.primary} style={{ marginLeft: 4 }} />
                  <Text style={styles.calloutDetails}>Details</Text>
                </View>
              </View>
            </Callout>
          </Marker>
        ))}

        {erVetPin && (
          <Marker
            coordinate={{ latitude: erVetPin.lat, longitude: erVetPin.lng }}
            tracksViewChanges={false}
            onPress={() => setErVetPin(null)}
          >
            <View style={styles.erPinContainer}>
              <MaterialCommunityIcons name="hospital-building" size={18} color={COLORS.white} />
              <View style={styles.erPinTail} />
            </View>
          </Marker>
        )}
      </ClusteredMapView>

      {!hideControls && (
        <Pressable
          style={[styles.hamburgerBtn, { top: topOffset + 10 }]}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setMenuVisible(true); }}
        >
          <Ionicons name="menu" size={22} color={COLORS.textPrimary} />
        </Pressable>
      )}

      {!hideControls && (
        <View style={[styles.filterRow, { top: topOffset + 10 }]}>
          {(["all", "red", "yellow", "green"] as FilterSeverity[]).map((f) => {
            const active = filter === f;
            const color = f === "all" ? COLORS.primary : SEVERITY_COLORS[f];
            return (
              <Pressable
                key={f}
                style={[styles.filterChip, active && { backgroundColor: color, borderColor: color }]}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setFilter(f);
                }}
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
        </View>
      )}

      {!hideControls && userLat !== undefined && (
        <Pressable
          style={[styles.myLocBtn, { top: topOffset + 10 }]}
          onPress={() =>
            mapRef.current?.animateToRegion(
              { latitude: userLat!, longitude: userLng!, latitudeDelta: 0.01, longitudeDelta: 0.01 },
              500
            )
          }
        >
          <Ionicons name="navigate" size={18} color={COLORS.primary} />
        </Pressable>
      )}

      {searchFocused && (
        <View style={[styles.searchOverlay, { paddingTop: topOffset + 10 }]}>
          <View style={styles.searchOverlayBar}>
            <Ionicons name="search-outline" size={16} color={COLORS.textMuted} />
            <TextInput
              ref={searchInputRef}
              style={styles.searchInput}
              placeholder="Search parks, streets..."
              placeholderTextColor={COLORS.textMuted}
              value={searchText}
              onChangeText={handleSearch}
              onFocus={() => setSearchFocused(true)}
              returnKeyType="search"
              autoFocus
            />
            {searchLoading && <ActivityIndicator size="small" color={COLORS.primary} />}
            {!!searchText && !searchLoading && (
              <Pressable hitSlop={12} onPress={handleCancelSearch}>
                <Ionicons name="close-circle" size={15} color={COLORS.textMuted} />
              </Pressable>
            )}
            <Pressable hitSlop={12} onPress={handleCancelSearch}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
          </View>

          {searchResults.length > 0 && (
            <View style={styles.searchOverlayResults}>
              <FlatList
                data={searchResults}
                keyExtractor={(_, i) => i.toString()}
                keyboardShouldPersistTaps="handled"
                ItemSeparatorComponent={() => <View style={styles.dropdownSep} />}
                renderItem={({ item }) => {
                  const lat = parseFloat(item.lat);
                  const lng = parseFloat(item.lon);
                  const nearby = nearbyHazards(lat, lng);
                  const reds = nearby.filter((h) => h.severity === "red").length;
                  const yellows = nearby.filter((h) => h.severity === "yellow").length;
                  const greens = nearby.filter((h) => h.severity === "green").length;
                  const parts: string[] = [];
                  if (reds) parts.push(`${reds} danger`);
                  if (yellows) parts.push(`${yellows} caution`);
                  if (greens) parts.push(`${greens} safe`);
                  const summary = parts.length ? parts.join(" · ") : "No hazards nearby";
                  return (
                    <Pressable style={styles.dropdownItem} onPress={() => handleSelectResult(item)}>
                      <Ionicons name="location-outline" size={15} color={COLORS.primary} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.dropdownName} numberOfLines={1}>
                          {item.display_name.split(",").slice(0, 2).join(", ")}
                        </Text>
                        <Text style={styles.dropdownSummary}>{summary}</Text>
                      </View>
                      {nearby.length > 0 && (
                        <View style={styles.dropdownCount}>
                          <Text style={styles.dropdownCountText}>{nearby.length}</Text>
                        </View>
                      )}
                    </Pressable>
                  );
                }}
              />
            </View>
          )}
        </View>
      )}

      {!hideControls && (
        <View style={[styles.bottomBar, { paddingBottom: bottomOffset + 12 }]}>
          <View style={styles.bottomBarInner}>
            <Pressable
              testID="er-button"
              style={styles.erBtn}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                setERVisible(true);
              }}
            >
              <MaterialCommunityIcons name="hospital-building" size={20} color={COLORS.white} />
            </Pressable>

            <Pressable
              testID="search-pill"
              style={styles.searchPill}
              onPress={() => {
                setSearchFocused(true);
                setTimeout(() => searchInputRef.current?.focus(), 100);
              }}
            >
              <Ionicons name="search-outline" size={16} color={COLORS.textMuted} />
              <Text style={styles.searchPlaceholder} numberOfLines={1}>
                {searchText || "Search parks, streets..."}
              </Text>
            </Pressable>

            {user && (
              <Pressable
                testID="report-button"
                style={styles.reportBtn}
                onPress={() => {
                  if (userLat === undefined) return;
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                  setReportVisible(true);
                }}
              >
                <Ionicons name="warning" size={20} color={COLORS.white} />
              </Pressable>
            )}
          </View>
        </View>
      )}

      <SideMenu visible={menuVisible} onClose={() => setMenuVisible(false)} />

      <HazardDetailSheet
        hazard={selectedHazard}
        userLat={userLat}
        userLng={userLng}
        onClose={() => setSelectedHazard(null)}
      />

      <SearchLocationSheet
        visible={showLocationSheet}
        locationName={locationDisplayName}
        hazards={locationSheetHazards}
        onClose={() => setShowLocationSheet(false)}
        onZoom={handleZoomToLocation}
      />

      <ERVetSheet
        visible={erVisible}
        userLat={userLat}
        userLng={userLng}
        onClose={() => { setERVisible(false); }}
        onSelectVet={handleSelectVet}
      />

      {user && userLat !== undefined && (
        <ReportModal
          visible={reportVisible}
          userLat={userLat!}
          userLng={userLng!}
          locationAccuracy={userAccuracy}
          onClose={() => setReportVisible(false)}
        />
      )}

      <OnboardingModal visible={!authLoading && !user} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.background },
  loading: { flex: 1, justifyContent: "center", alignItems: "center" },
  cluster: {
    backgroundColor: COLORS.primary,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 7,
    borderWidth: 2.5,
    borderColor: COLORS.white,
  },
  clusterText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: "800",
    fontFamily: "Nunito_800ExtraBold",
  },

  erPinContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: ER_BLUE,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2.5,
    borderColor: COLORS.white,
    shadowColor: ER_BLUE,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  erPinTail: {
    position: "absolute",
    bottom: -7,
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: ER_BLUE,
  },

  hamburgerBtn: {
    position: "absolute",
    left: 14,
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
    zIndex: 10,
  },

  filterRow: {
    position: "absolute",
    left: 64,
    zIndex: 9,
    flexDirection: "row",
    gap: 6,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  filterDot: { width: 7, height: 7, borderRadius: 4 },
  filterText: {
    fontSize: 12,
    fontWeight: "600",
    color: COLORS.textSecondary,
    fontFamily: "Nunito_700Bold",
  },

  myLocBtn: {
    position: "absolute",
    right: 14,
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    zIndex: 10,
  },

  searchOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: COLORS.background,
    zIndex: 25,
    paddingHorizontal: 14,
  },
  searchOverlayBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.card,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  searchOverlayResults: {
    marginTop: 8,
    backgroundColor: COLORS.background,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    maxHeight: 400,
    overflow: "hidden",
  },

  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    paddingTop: 8,
    zIndex: 10,
  },
  bottomBarInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.background,
    borderRadius: 28,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textMuted,
    fontFamily: "Nunito_400Regular",
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
    fontFamily: "Nunito_400Regular",
    padding: 0,
  },
  cancelText: {
    fontSize: 13,
    color: COLORS.primary,
    fontFamily: "Nunito_700Bold",
  },
  erBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: ER_BLUE,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: ER_BLUE,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  reportBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.danger,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: COLORS.danger,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },

  dropdownItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
  },
  dropdownSep: { height: 1, backgroundColor: COLORS.border, marginHorizontal: 12 },
  dropdownName: {
    fontSize: 13,
    fontWeight: "600",
    color: COLORS.textPrimary,
    fontFamily: "Nunito_700Bold",
  },
  dropdownSummary: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
    fontFamily: "Nunito_400Regular",
  },
  dropdownCount: {
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
    minWidth: 22,
    alignItems: "center",
    alignSelf: "center",
  },
  dropdownCountText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.white,
    fontFamily: "Nunito_700Bold",
  },

  calloutBox: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minWidth: 130,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  calloutHeader: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 3 },
  calloutDot: { width: 8, height: 8, borderRadius: 4 },
  calloutSeverity: { fontSize: 11, fontWeight: "700", fontFamily: "Nunito_700Bold" },
  calloutCategory: {
    fontSize: 13,
    fontWeight: "700",
    color: COLORS.textPrimary,
    fontFamily: "Nunito_700Bold",
    marginBottom: 6,
  },
  calloutFooter: { flexDirection: "row", alignItems: "center", gap: 3 },
  calloutStat: { fontSize: 11, color: COLORS.textMuted, fontFamily: "Nunito_400Regular" },
  calloutDetails: { fontSize: 11, color: COLORS.primary, fontFamily: "Nunito_700Bold" },
});
