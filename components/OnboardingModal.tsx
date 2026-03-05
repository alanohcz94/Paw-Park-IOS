import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons, Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import * as Haptics from "expo-haptics";
import { COLORS } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/lib/query-client";

interface OnboardingModalProps {
  visible: boolean;
}

export function OnboardingModal({ visible }: OnboardingModalProps) {
  const insets = useSafeAreaInsets();
  const { loginWithName, refreshUser } = useAuth();
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [replitLoading, setReplitLoading] = useState(false);
  const [showNameEntry, setShowNameEntry] = useState(false);

  const handleReplitLogin = async () => {
    try {
      setReplitLoading(true);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const baseUrl = getApiUrl();
      const domain = new URL(baseUrl).hostname;
      const authUrl = `https://replit.com/auth_with_repl_site?domain=${domain}`;
      await WebBrowser.openBrowserAsync(authUrl);
      await refreshUser();
    } catch {
    } finally {
      setReplitLoading(false);
    }
  };

  const handleNameContinue = async () => {
    if (name.trim().length < 2) return;
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await loginWithName(name.trim());
    setLoading(false);
  };

  return (
    <Modal visible={visible} animationType="fade">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.container}
      >
        <View
          style={[
            styles.inner,
            { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 },
          ]}
        >
          <View style={styles.iconWrap}>
            <MaterialCommunityIcons name="paw" size={48} color={COLORS.primary} />
          </View>

          <Text style={styles.title}>Welcome to PawPark</Text>
          <Text style={styles.subtitle}>
            Keep Singapore parks safe for every dog. Report hazards, confirm sightings, and help your community.
          </Text>

          <View style={styles.featuresRow}>
            {[
              { icon: "warning-outline" as const, label: "Report hazards" },
              { icon: "location-outline" as const, label: "Live map" },
              { icon: "shield-checkmark-outline" as const, label: "Verify reports" },
            ].map((f) => (
              <View key={f.label} style={styles.featureItem}>
                <View style={styles.featureIcon}>
                  <Ionicons name={f.icon} size={20} color={COLORS.primary} />
                </View>
                <Text style={styles.featureLabel}>{f.label}</Text>
              </View>
            ))}
          </View>

          {!showNameEntry ? (
            <View style={styles.authSection}>
              <Pressable
                style={[styles.replitBtn, replitLoading && styles.btnDisabled]}
                onPress={handleReplitLogin}
                disabled={replitLoading}
              >
                {replitLoading ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <MaterialCommunityIcons
                      name="web"
                      size={20}
                      color={COLORS.white}
                    />
                    <Text style={styles.replitBtnText}>Continue with Replit</Text>
                  </>
                )}
              </Pressable>

              <View style={styles.dividerRow}>
                <View style={styles.divider} />
                <Text style={styles.dividerText}>or</Text>
                <View style={styles.divider} />
              </View>

              <Pressable
                style={styles.guestBtn}
                onPress={() => setShowNameEntry(true)}
              >
                <Text style={styles.guestBtnText}>Continue as Guest</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.nameSection}>
              <Pressable
                onPress={() => setShowNameEntry(false)}
                style={styles.backRow}
              >
                <Ionicons name="chevron-back" size={16} color={COLORS.textSecondary} />
                <Text style={styles.backText}>Back</Text>
              </Pressable>

              <Text style={styles.inputLabel}>Your display name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Max's Dad, Bella's Mom..."
                placeholderTextColor={COLORS.textMuted}
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
                returnKeyType="done"
                onSubmitEditing={handleNameContinue}
                maxLength={24}
                autoFocus
              />

              <Pressable
                style={[
                  styles.continueBtn,
                  (name.trim().length < 2 || loading) && styles.btnDisabled,
                ]}
                onPress={handleNameContinue}
                disabled={name.trim().length < 2 || loading}
              >
                {loading ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <>
                    <Text style={styles.continueBtnText}>Get Started</Text>
                    <Ionicons name="arrow-forward" size={18} color={COLORS.white} />
                  </>
                )}
              </Pressable>
            </View>
          )}

          <Text style={styles.privacy}>
            No personal data collected. Location is only used to show nearby hazards.
          </Text>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  inner: {
    flex: 1,
    paddingHorizontal: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  iconWrap: {
    width: 80,
    height: 80,
    borderRadius: 22,
    backgroundColor: `${COLORS.primary}15`,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
    borderWidth: 1.5,
    borderColor: `${COLORS.primary}25`,
  },
  title: {
    fontSize: 26,
    fontWeight: "800",
    color: COLORS.black,
    textAlign: "center",
    marginBottom: 10,
    fontFamily: "Nunito_800ExtraBold",
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 28,
    fontFamily: "Nunito_400Regular",
  },
  featuresRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 32,
    width: "100%",
  },
  featureItem: {
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: `${COLORS.primary}10`,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: `${COLORS.primary}20`,
  },
  featureLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    textAlign: "center",
    fontFamily: "Nunito_400Regular",
  },
  authSection: {
    width: "100%",
    gap: 12,
    marginBottom: 20,
  },
  replitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
  },
  replitBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.white,
    fontFamily: "Nunito_700Bold",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  divider: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  dividerText: {
    fontSize: 13,
    color: COLORS.textMuted,
    fontFamily: "Nunito_400Regular",
  },
  guestBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: "center",
  },
  guestBtnText: {
    fontSize: 15,
    fontWeight: "600",
    color: COLORS.textSecondary,
    fontFamily: "Nunito_700Bold",
  },
  nameSection: {
    width: "100%",
    gap: 12,
    marginBottom: 20,
  },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 4,
  },
  backText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontFamily: "Nunito_400Regular",
  },
  inputLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontFamily: "Nunito_700Bold",
  },
  input: {
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 14,
    padding: 15,
    fontSize: 16,
    color: COLORS.textPrimary,
    fontFamily: "Nunito_400Regular",
  },
  continueBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 14,
  },
  btnDisabled: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  continueBtnText: {
    fontSize: 16,
    fontWeight: "700",
    color: COLORS.white,
    fontFamily: "Nunito_700Bold",
  },
  privacy: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: "center",
    fontFamily: "Nunito_400Regular",
    lineHeight: 18,
    paddingHorizontal: 20,
  },
});
