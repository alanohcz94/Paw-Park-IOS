import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  TextInput,
  ScrollView,
  Image,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { Severity, Category, CATEGORIES_BY_SEVERITY, CATEGORY_DESCRIPTIONS } from "@/shared/types";
import { COLORS, SEVERITY_COLORS, SEVERITY_BG } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { apiRequest } from "@/lib/query-client";

const SEVERITY_CONFIG = [
  { id: "red" as Severity, label: "Danger", subtitle: "Immediate hazard to pets", icon: "alert-circle" as const },
  { id: "yellow" as Severity, label: "Caution", subtitle: "Exercise care in this area", icon: "alert" as const },
  { id: "green" as Severity, label: "Safe Spot", subtitle: "Good location for pets", icon: "checkmark-circle" as const },
];

interface ReportModalProps {
  visible: boolean;
  userLat: number;
  userLng: number;
  locationAccuracy: number;
  onClose: () => void;
}

export function ReportModal({ visible, userLat, userLng, locationAccuracy, onClose }: ReportModalProps) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [severity, setSeverity] = useState<Severity | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [description, setDescription] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setStep(1);
      setSeverity(null);
      setCategory(null);
      setDescription("");
      setPhotoUri(null);
    }
  }, [visible]);

  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!severity || !category || !user) return;
      await apiRequest("POST", "/api/hazards", {
        severity,
        category,
        description: description.trim() || undefined,
        lat: userLat,
        lng: userLng,
        accuracy: Math.round(locationAccuracy),
        photoUri: photoUri ?? undefined,
        reporterId: user.id,
        reporterName: user.displayName,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/hazards"] });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      onClose();
    },
  });

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images" as ImagePicker.MediaType],
      quality: 0.7,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!result.canceled && result.assets[0]) setPhotoUri(result.assets[0].uri);
  };

  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return;
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.7,
      allowsEditing: true,
      aspect: [4, 3],
    });
    if (!result.canceled && result.assets[0]) setPhotoUri(result.assets[0].uri);
  };

  const categories = severity ? CATEGORIES_BY_SEVERITY[severity] : [];
  const photoRequired = severity === "red";
  const canSubmit = !!(severity && category && (!photoRequired || photoUri));

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose}>
      <View style={[styles.container, { paddingBottom: insets.bottom }]}>
        <View style={styles.header}>
          {step > 1 ? (
            <Pressable onPress={() => setStep((step - 1) as 1 | 2 | 3)} style={styles.navBtn} hitSlop={12}>
              <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
            </Pressable>
          ) : (
            <View style={{ width: 40 }} />
          )}
          <View style={styles.headerCenter}>
            <Text style={styles.stepIndicator}>Step {step} of 3</Text>
            <Text style={styles.headerTitle}>
              {["Choose Severity", "Choose Category", "Confirm Report"][step - 1]}
            </Text>
          </View>
          <Pressable onPress={onClose} style={styles.navBtn} hitSlop={12}>
            <Ionicons name="close" size={22} color={COLORS.textSecondary} />
          </Pressable>
        </View>

        <View style={styles.progressBar}>
          {[1, 2, 3].map((s) => (
            <View
              key={s}
              style={[styles.progressSeg, s <= step && { backgroundColor: COLORS.primary }]}
            />
          ))}
        </View>

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.stepContent}>
            {step === 1 && (
              <>
                <Text style={styles.stepHint}>How serious is this hazard for dogs?</Text>
                {SEVERITY_CONFIG.map((s) => {
                  const color = SEVERITY_COLORS[s.id];
                  const bg = SEVERITY_BG[s.id];
                  const selected = severity === s.id;
                  return (
                    <Pressable
                      key={s.id}
                      style={[styles.severityCard, selected && { borderColor: color, backgroundColor: bg }]}
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setSeverity(s.id); setCategory(null); }}
                    >
                      <View style={[styles.severityIcon, { backgroundColor: selected ? color : COLORS.surface }]}>
                        <Ionicons name={s.icon} size={24} color={selected ? COLORS.white : color} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.severityLabel, selected && { color }]}>{s.label}</Text>
                        <Text style={styles.severitySubtitle}>{s.subtitle}</Text>
                      </View>
                      {selected && <Ionicons name="checkmark-circle" size={20} color={color} />}
                    </Pressable>
                  );
                })}
                <Pressable style={[styles.nextBtn, !severity && styles.nextBtnOff]} onPress={() => severity && setStep(2)} disabled={!severity}>
                  <Text style={[styles.nextBtnText, !severity && { color: COLORS.textMuted }]}>Next</Text>
                  <Ionicons name="arrow-forward" size={17} color={severity ? COLORS.white : COLORS.textMuted} />
                </Pressable>
              </>
            )}

            {step === 2 && severity && (
              <>
                <Text style={styles.stepHint}>What kind of hazard is it?</Text>
                {categories.map((cat) => {
                  const color = SEVERITY_COLORS[severity];
                  const selected = category === cat;
                  return (
                    <Pressable
                      key={cat}
                      style={[styles.catItem, selected && { borderColor: color, backgroundColor: SEVERITY_BG[severity] }]}
                      onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); setCategory(cat); }}
                    >
                      <Text style={[styles.catText, selected && { color }]}>{cat}</Text>
                      {selected && <Ionicons name="checkmark" size={17} color={color} />}
                    </Pressable>
                  );
                })}
                <Pressable style={[styles.nextBtn, !category && styles.nextBtnOff]} onPress={() => category && setStep(3)} disabled={!category}>
                  <Text style={[styles.nextBtnText, !category && { color: COLORS.textMuted }]}>Next</Text>
                  <Ionicons name="arrow-forward" size={17} color={category ? COLORS.white : COLORS.textMuted} />
                </Pressable>
              </>
            )}

            {step === 3 && severity && category && (
              <>
                {severity === "red" && (
                  <View style={styles.photoBanner}>
                    <Ionicons name="camera" size={14} color={COLORS.danger} />
                    <Text style={styles.photoBannerText}>Photo required for danger reports</Text>
                  </View>
                )}

                {!photoUri ? (
                  <View style={styles.photoRow}>
                    <Pressable style={styles.photoBtn} onPress={takePhoto}>
                      <Ionicons name="camera-outline" size={22} color={COLORS.primary} />
                      <Text style={styles.photoBtnText}>Camera</Text>
                    </Pressable>
                    <Pressable style={styles.photoBtn} onPress={pickPhoto}>
                      <Ionicons name="images-outline" size={22} color={COLORS.primary} />
                      <Text style={styles.photoBtnText}>Gallery</Text>
                    </Pressable>
                  </View>
                ) : (
                  <View style={styles.preview}>
                    <Image source={{ uri: photoUri }} style={styles.previewImg} />
                    <Pressable style={styles.removePhoto} onPress={() => setPhotoUri(null)}>
                      <Ionicons name="close-circle" size={24} color={COLORS.danger} />
                    </Pressable>
                  </View>
                )}

                {!photoUri && severity !== "red" && (
                  <Text style={styles.optionalText}>Photo helps others find the exact spot (optional)</Text>
                )}

                {CATEGORY_DESCRIPTIONS[category] && (
                  <View style={styles.catDescBanner}>
                    <Ionicons name="information-circle" size={14} color={COLORS.primary} />
                    <Text style={styles.catDescText}>{CATEGORY_DESCRIPTIONS[category]}</Text>
                  </View>
                )}

                {(category === "Other" || category === "Spray Activity") && (
                  <TextInput
                    style={styles.descInput}
                    placeholder={category === "Spray Activity" ? "Details about the spray (area, chemical type)..." : "Describe the hazard (max 100 chars)..."}
                    placeholderTextColor={COLORS.textMuted}
                    value={description}
                    onChangeText={setDescription}
                    multiline
                    maxLength={100}
                    numberOfLines={3}
                  />
                )}

                <View style={styles.locationChip}>
                  <MaterialCommunityIcons name="crosshairs-gps" size={13} color={COLORS.textMuted} />
                  <Text style={styles.locationChipText}>
                    {userLat.toFixed(5)}, {userLng.toFixed(5)} · ±{Math.round(locationAccuracy)}m
                  </Text>
                </View>

                <Pressable
                  style={[styles.submitBtn, (!canSubmit || submitMutation.isPending) && styles.submitBtnOff]}
                  onPress={() => canSubmit && submitMutation.mutate()}
                  disabled={!canSubmit || submitMutation.isPending}
                >
                  {submitMutation.isPending ? (
                    <ActivityIndicator color={COLORS.white} />
                  ) : (
                    <>
                      <Ionicons name="flag" size={17} color={COLORS.white} />
                      <Text style={styles.submitBtnText}>Submit Report</Text>
                    </>
                  )}
                </Pressable>

                {submitMutation.isError && (
                  <Text style={styles.errorText}>Failed to submit. Please try again.</Text>
                )}
              </>
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  navBtn: { width: 40, height: 40, justifyContent: "center" },
  headerCenter: { flex: 1, alignItems: "center" },
  stepIndicator: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontFamily: "Nunito_400Regular",
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  headerTitle: { fontSize: 17, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  progressBar: { flexDirection: "row", gap: 5, paddingHorizontal: 20, marginBottom: 18 },
  progressSeg: { flex: 1, height: 3, borderRadius: 2, backgroundColor: COLORS.border },
  stepContent: { paddingHorizontal: 20, gap: 10, paddingBottom: 32 },
  stepHint: { fontSize: 14, color: COLORS.textSecondary, fontFamily: "Nunito_400Regular", marginBottom: 2 },
  severityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 15,
    borderRadius: 14,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  severityIcon: { width: 48, height: 48, borderRadius: 13, justifyContent: "center", alignItems: "center" },
  severityLabel: { fontSize: 16, fontWeight: "700", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  severitySubtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1, fontFamily: "Nunito_400Regular" },
  catItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 15,
    borderRadius: 13,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  catText: { fontSize: 15, fontWeight: "600", color: COLORS.textPrimary, fontFamily: "Nunito_700Bold" },
  nextBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 14,
    marginTop: 4,
  },
  nextBtnOff: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  nextBtnText: { fontSize: 15, fontWeight: "700", color: COLORS.white, fontFamily: "Nunito_700Bold" },
  photoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: `${COLORS.danger}10`,
    borderRadius: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: `${COLORS.danger}25`,
  },
  photoBannerText: { fontSize: 13, color: COLORS.danger, fontFamily: "Nunito_400Regular" },
  catDescBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    backgroundColor: `${COLORS.primary}10`,
    borderRadius: 10,
    padding: 11,
    borderWidth: 1,
    borderColor: `${COLORS.primary}25`,
  },
  catDescText: { fontSize: 13, color: COLORS.primary, fontFamily: "Nunito_400Regular", flex: 1 },
  photoRow: { flexDirection: "row", gap: 10 },
  photoBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: 18,
    borderRadius: 13,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderStyle: "dashed",
  },
  photoBtnText: { fontSize: 13, color: COLORS.primary, fontFamily: "Nunito_700Bold" },
  optionalText: { fontSize: 12, color: COLORS.textMuted, textAlign: "center", fontFamily: "Nunito_400Regular" },
  preview: { position: "relative", borderRadius: 13, overflow: "hidden" },
  previewImg: { width: "100%", height: 160, borderRadius: 13 },
  removePhoto: { position: "absolute", top: 8, right: 8, backgroundColor: COLORS.background, borderRadius: 12 },
  descInput: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    padding: 13,
    color: COLORS.textPrimary,
    fontSize: 14,
    minHeight: 72,
    textAlignVertical: "top",
    fontFamily: "Nunito_400Regular",
  },
  locationChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.card,
    borderRadius: 9,
    padding: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  locationChipText: { fontSize: 12, color: COLORS.textSecondary, fontFamily: "Nunito_400Regular" },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.danger,
    paddingVertical: 15,
    borderRadius: 14,
    marginTop: 4,
  },
  submitBtnOff: { backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border },
  submitBtnText: { fontSize: 15, fontWeight: "700", color: COLORS.white, fontFamily: "Nunito_700Bold" },
  errorText: { textAlign: "center", color: COLORS.danger, fontSize: 13, fontFamily: "Nunito_400Regular" },
});
