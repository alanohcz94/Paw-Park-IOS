import { Hazard, CreateHazardPayload, EXPIRY_HOURS } from "../shared/types";

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

const hazardsMap = new Map<string, Hazard>();

function seedData() {
  const sampleHazards: Array<CreateHazardPayload & { confirmations?: string[] }> = [
    { severity: "red", category: "Poison", lat: 1.3521, lng: 103.8198, accuracy: 8, reporterId: "seed-user-1", reporterName: "Park Walker" },
    { severity: "yellow", category: "Stray / Loose Animals", lat: 1.3545, lng: 103.822, accuracy: 15, reporterId: "seed-user-2", reporterName: "Dog Owner" },
    { severity: "green", category: "Dog-Friendly Area", lat: 1.3498, lng: 103.8175, accuracy: 5, reporterId: "seed-user-3", reporterName: "Paw Parent" },
    { severity: "yellow", category: "Flooding", lat: 1.356, lng: 103.821, accuracy: 12, reporterId: "seed-user-4", reporterName: "Regular Walker" },
    { severity: "green", category: "Water Point Available", lat: 1.3505, lng: 103.8205, accuracy: 7, reporterId: "seed-user-5", reporterName: "Dog Lover" },

    { severity: "red", category: "Broken Glass", lat: 1.3942, lng: 103.8485, accuracy: 6, reporterId: "seed-user-6", reporterName: "Morning Jogger", confirmations: ["seed-user-1", "seed-user-3"] },
    { severity: "red", category: "Spray Activity", lat: 1.3872, lng: 103.8448, accuracy: 10, reporterId: "seed-user-7", reporterName: "Bishan Regular", description: "NParks spraying near pond area" },
    { severity: "green", category: "Shaded Area", lat: 1.3935, lng: 103.8510, accuracy: 5, reporterId: "seed-user-8", reporterName: "Labrador Dad" },

    { severity: "red", category: "Ticks / Fleas", lat: 1.3008, lng: 103.9120, accuracy: 12, reporterId: "seed-user-9", reporterName: "Beach Runner", confirmations: ["seed-user-2"] },
    { severity: "green", category: "Quiet Walking Zone", lat: 1.3025, lng: 103.9195, accuracy: 8, reporterId: "seed-user-10", reporterName: "ECP Regular" },
    { severity: "yellow", category: "Waste / Dog Poop", lat: 1.3012, lng: 103.9065, accuracy: 10, reporterId: "seed-user-11", reporterName: "Corgi Mom" },

    { severity: "green", category: "Dog-Friendly Area", lat: 1.3148, lng: 103.8159, accuracy: 4, reporterId: "seed-user-12", reporterName: "Botanic Explorer", confirmations: ["seed-user-3", "seed-user-5", "seed-user-8"] },
    { severity: "yellow", category: "Stray / Loose Animals", lat: 1.3165, lng: 103.8142, accuracy: 18, reporterId: "seed-user-13", reporterName: "Swan Lake Visitor" },

    { severity: "red", category: "Construction / Works", lat: 1.3385, lng: 103.7295, accuracy: 20, reporterId: "seed-user-14", reporterName: "West Side Walker", confirmations: ["seed-user-4"] },
    { severity: "green", category: "Water Point Available", lat: 1.3402, lng: 103.7310, accuracy: 6, reporterId: "seed-user-15", reporterName: "Jurong Dog Dad" },
    { severity: "yellow", category: "Muddy Ground", lat: 1.3370, lng: 103.7280, accuracy: 14, reporterId: "seed-user-16", reporterName: "Trail Hiker" },

    { severity: "yellow", category: "Aggressive Dogs", lat: 1.3730, lng: 103.9508, accuracy: 15, reporterId: "seed-user-17", reporterName: "Pasir Ris Mum", confirmations: ["seed-user-9"] },
    { severity: "green", category: "Dry / Clean Park", lat: 1.3745, lng: 103.9535, accuracy: 8, reporterId: "seed-user-18", reporterName: "East Sider" },

    { severity: "yellow", category: "Ants Nest", lat: 1.4080, lng: 103.9025, accuracy: 10, reporterId: "seed-user-19", reporterName: "Punggol Pioneer" },
    { severity: "green", category: "Shaded Area", lat: 1.4095, lng: 103.9040, accuracy: 6, reporterId: "seed-user-20", reporterName: "Waterway Regular" },

    { severity: "red", category: "Poison", lat: 1.4382, lng: 103.7862, accuracy: 8, reporterId: "seed-user-21", reporterName: "North Walker", confirmations: ["seed-user-14", "seed-user-16"] },
    { severity: "yellow", category: "Recently Sprayed Area", lat: 1.4395, lng: 103.7848, accuracy: 12, reporterId: "seed-user-22", reporterName: "Woodlands Paw" },

    { severity: "red", category: "Ticks / Fleas", lat: 1.3500, lng: 103.7783, accuracy: 15, reporterId: "seed-user-23", reporterName: "Hill Climber", confirmations: ["seed-user-7"] },
    { severity: "green", category: "Quiet Walking Zone", lat: 1.3515, lng: 103.7760, accuracy: 7, reporterId: "seed-user-24", reporterName: "Nature Lover" },

    { severity: "yellow", category: "Flooding", lat: 1.2812, lng: 103.8635, accuracy: 18, reporterId: "seed-user-25", reporterName: "HDB Dog Owner" },
    { severity: "red", category: "Spray Activity", lat: 1.2830, lng: 103.8650, accuracy: 10, reporterId: "seed-user-26", reporterName: "Bedok Dad", description: "Pesticide spraying near playground" },
  ];

  for (const payload of sampleHazards) {
    const id = generateId();
    const now = new Date();
    const hoursAgo = Math.floor(Math.random() * 12);
    const createdAt = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
    const hours = EXPIRY_HOURS[payload.category] ?? 72;
    const expiresAt = new Date(createdAt.getTime() + hours * 60 * 60 * 1000);
    const { confirmations: seedConfirms, ...rest } = payload;
    const hazard: Hazard = {
      id,
      ...rest,
      createdAt: createdAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      confirmations: seedConfirms ?? [],
    };
    hazardsMap.set(id, hazard);
  }
}

seedData();

function isExpired(hazard: Hazard): boolean {
  return new Date(hazard.expiresAt) < new Date();
}

export const storage = {
  getHazards(): Hazard[] {
    const active: Hazard[] = [];
    for (const hazard of hazardsMap.values()) {
      if (!isExpired(hazard)) {
        active.push(hazard);
      }
    }
    return active;
  },

  createHazard(payload: CreateHazardPayload): Hazard {
    const id = generateId();
    const now = new Date();
    const hours = EXPIRY_HOURS[payload.category] ?? 72;
    const expiresAt = new Date(now.getTime() + hours * 60 * 60 * 1000);

    const hazard: Hazard = {
      id,
      ...payload,
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      confirmations: [],
    };

    hazardsMap.set(id, hazard);
    return hazard;
  },

  confirmHazard(id: string, userId: string): Hazard | null {
    const hazard = hazardsMap.get(id);
    if (!hazard || isExpired(hazard)) return null;
    if (!hazard.confirmations.includes(userId)) {
      hazard.confirmations.push(userId);
    }
    return hazard;
  },

  getHazard(id: string): Hazard | null {
    const hazard = hazardsMap.get(id);
    if (!hazard || isExpired(hazard)) return null;
    return hazard;
  },
};
