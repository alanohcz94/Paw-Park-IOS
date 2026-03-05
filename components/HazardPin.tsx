import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Animated } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Hazard, Severity } from "@/shared/types";
import { COLORS, SEVERITY_COLORS } from "@/constants/colors";

const ICON_MAP: Record<string, keyof typeof MaterialCommunityIcons.glyphMap> = {
  Poison: "skull-crossbones",
  "Broken Glass": "glass-fragile",
  "Ticks / Fleas": "bug",
  "Construction / Works": "hard-hat",
  "Spray Activity": "spray-bottle",
  Other: "alert-circle",
  Flooding: "water",
  "Stray / Loose Animals": "dog-side",
  "Aggressive Dogs": "dog",
  "Ants Nest": "bee",
  "Waste / Dog Poop": "delete",
  "Muddy Ground": "water-minus",
  "Recently Sprayed Area": "spray",
  "Dry / Clean Park": "weather-sunny",
  "Shaded Area": "tree",
  "Dog-Friendly Area": "dog",
  "Water Point Available": "water-pump",
  "Quiet Walking Zone": "walk",
};

interface HazardPinProps {
  hazard: Hazard;
  selected?: boolean;
}

export function HazardPin({ hazard, selected = false }: HazardPinProps) {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const color = SEVERITY_COLORS[hazard.severity as Severity];
  const iconName = ICON_MAP[hazard.category] ?? "alert-circle";

  useEffect(() => {
    if (selected) {
      Animated.sequence([
        Animated.timing(scaleAnim, { toValue: 1.3, duration: 160, useNativeDriver: true }),
        Animated.timing(scaleAnim, { toValue: 1.15, duration: 100, useNativeDriver: true }),
      ]).start();
    } else {
      Animated.timing(scaleAnim, { toValue: 1, duration: 140, useNativeDriver: true }).start();
    }
  }, [selected]);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: color,
          transform: [{ scale: scaleAnim }],
          shadowColor: color,
          borderColor: selected ? COLORS.white : `${color}80`,
          borderWidth: selected ? 2.5 : 2,
        },
      ]}
    >
      <MaterialCommunityIcons name={iconName} size={15} color={COLORS.white} />
      <View style={[styles.tail, { borderTopColor: color }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  tail: {
    position: "absolute",
    bottom: -7,
    width: 0,
    height: 0,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderTopWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
});
