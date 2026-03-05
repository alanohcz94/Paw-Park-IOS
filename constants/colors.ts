const PRIMARY = "#0085FF";
const DANGER = "#FF3B3B";
const CAUTION = "#FF8C00";
const SAFE = "#00C853";

export const COLORS = {
  danger: DANGER,
  caution: CAUTION,
  safe: SAFE,
  primary: PRIMARY,

  background: "#FFFFFF",
  card: "#F7F8FA",
  surface: "#EEF0F4",
  border: "#E2E5EC",

  textPrimary: "#1A1F2E",
  textSecondary: "#5C6380",
  textMuted: "#9EA8C0",

  white: "#FFFFFF",
  black: "#000000",

  overlay: "rgba(26, 31, 46, 0.08)",
};

export const SEVERITY_COLORS: Record<"red" | "yellow" | "green", string> = {
  red: DANGER,
  yellow: CAUTION,
  green: SAFE,
};

export const SEVERITY_BG: Record<"red" | "yellow" | "green", string> = {
  red: "#FFF0F0",
  yellow: "#FFF8EE",
  green: "#F0FFF6",
};

export default {
  light: {
    text: "#1A1F2E",
    background: "#FFFFFF",
    tint: PRIMARY,
    tabIconDefault: "#9EA8C0",
    tabIconSelected: PRIMARY,
  },
};
