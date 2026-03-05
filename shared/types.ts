export type Severity = "red" | "yellow" | "green";

export type Category =
  | "Poison"
  | "Broken Glass"
  | "Ticks / Fleas"
  | "Construction / Works"
  | "Spray Activity"
  | "Other"
  | "Flooding"
  | "Stray / Loose Animals"
  | "Aggressive Dogs"
  | "Ants Nest"
  | "Waste / Dog Poop"
  | "Muddy Ground"
  | "Recently Sprayed Area"
  | "Dry / Clean Park"
  | "Shaded Area"
  | "Dog-Friendly Area"
  | "Water Point Available"
  | "Quiet Walking Zone";

export const RED_CATEGORIES: Category[] = [
  "Poison",
  "Broken Glass",
  "Ticks / Fleas",
  "Construction / Works",
  "Spray Activity",
  "Other",
];

export const YELLOW_CATEGORIES: Category[] = [
  "Flooding",
  "Stray / Loose Animals",
  "Aggressive Dogs",
  "Ants Nest",
  "Waste / Dog Poop",
  "Muddy Ground",
  "Recently Sprayed Area",
];

export const GREEN_CATEGORIES: Category[] = [
  "Dry / Clean Park",
  "Shaded Area",
  "Dog-Friendly Area",
  "Water Point Available",
  "Quiet Walking Zone",
];

export const CATEGORIES_BY_SEVERITY: Record<Severity, Category[]> = {
  red: RED_CATEGORIES,
  yellow: YELLOW_CATEGORIES,
  green: GREEN_CATEGORIES,
};

export const EXPIRY_HOURS: Record<string, number> = {
  Flooding: 48,
  "Stray / Loose Animals": 24,
  "Aggressive Dogs": 24,
  "Broken Glass": 5 * 24,
  "Ants Nest": 5 * 24,
  Poison: 10 * 24,
  "Ticks / Fleas": 7 * 24,
  "Construction / Works": 7 * 24,
  "Spray Activity": 3 * 24,
  "Waste / Dog Poop": 3 * 24,
  "Muddy Ground": 2 * 24,
  "Recently Sprayed Area": 3 * 24,
  "Dry / Clean Park": 7 * 24,
  "Shaded Area": 30 * 24,
  "Dog-Friendly Area": 30 * 24,
  "Water Point Available": 30 * 24,
  "Quiet Walking Zone": 14 * 24,
  Other: 3 * 24,
};

export const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  "Spray Activity": "Toxic chemicals sprayed on grass — keep pets away from treated areas",
  "Aggressive Dogs": "Aggressive or uncontrolled dog spotted — exercise caution",
};

export interface Hazard {
  id: string;
  severity: Severity;
  category: Category;
  description?: string;
  lat: number;
  lng: number;
  accuracy: number;
  photoUri?: string;
  reporterId: string;
  reporterName: string;
  createdAt: string;
  expiresAt: string;
  confirmations: string[];
}

export interface CreateHazardPayload {
  severity: Severity;
  category: Category;
  description?: string;
  lat: number;
  lng: number;
  accuracy: number;
  photoUri?: string;
  reporterId: string;
  reporterName: string;
}
