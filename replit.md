# PawPark

A community-driven pet safety app for Singapore parks. Dog owners can report and confirm real-time hazards on an interactive map.

## Architecture

- **Frontend**: Expo React Native (Expo Router file-based routing)
- **Backend**: Express.js with TypeScript (port 5000)
- **Storage**: In-memory hazard store (no DB required)
- **Maps**: react-native-maps@1.18.0 (pinned for Expo Go compatibility) + react-native-map-clustering
- **Fonts**: Nunito (Google Fonts via @expo-google-fonts/nunito)
- **Auth**: Replit Auth via X-Replit-User-* headers + express-session; mobile falls back to local guest name

## Key Features

1. **Replit Auth** - Login via Replit account (web auto-detects; mobile opens browser flow); guest name fallback
2. **Interactive Map** - Light/Waze-style Singapore map with color-coded hazard pins and clustering
3. **Pin Callout Tooltip** - Tap a pin to see a native callout bubble with severity, category, confirmations; tap Details to open full sheet
4. **Location Search** - Waze-style bottom search bar with OpenStreetMap Nominatim geocoding; hides all controls when focused
5. **Hazard Reporting** - 3-step flow: severity → category → confirm (with optional/required photo)
6. **Pin Detail Sheet** - Animated bottom sheet with full hazard info, photo display, confirm & navigate
7. **Confirmation System** - Only within 120m radius, duplicate prevention
8. **Auto-expiry** - Each hazard type has its own TTL (e.g., Flooding: 48h, Poison: 10 days, Spray Activity: 3 days)
9. **Severity Filters** - Filter pins by All / Danger / Caution / Safe
10. **Collapsible Side Menu** - Hamburger menu with profile stats, music links (Spotify, Apple Music)
11. **ER Vet Finder** - Deep blue (#003366) hospital button to find nearest 24/7 emergency vet clinics with call/navigate
12. **Auto-center on Load** - Map centers on user's GPS location on startup
13. **Categories**: Red (Poison, Broken Glass, Ticks/Fleas, Construction, Spray Activity, Other), Yellow (Flooding, Stray Animals, Aggressive Dogs, Ants Nest, Dog Poop, Muddy Ground, Recently Sprayed), Green (Dry Park, Shaded Area, Dog-Friendly, Water Point, Quiet Zone)

## Color Scheme (Waze-like Light Theme)

- Background: #FFFFFF (white)
- Card: #F7F8FA
- Primary: #0085FF (blue)
- Danger: #FF3B3B (red)
- Caution: #FF8C00 (orange)
- Safe: #00C853 (green)
- ER Blue: #003366 (deep blue)
- Text Primary: #1A1F2E

## Navigation (No Tab Bar)

- Single map screen with hamburger menu (top-left) → opens SideMenu drawer
- Bottom bar layout: [ER btn (left, deep blue)] [search pill (center)] [report/warning btn (right, red)]
- Search opens a full-screen overlay at top of screen (avoids keyboard blocking)
- All bottom controls hide when search overlay is open
- Tab layout exists but tab bar is hidden (`display: "none"`)
- Cluster markers zoom in on tap (using current map region delta / 2.5)
- ER vet selection drops a deep-blue hospital pin marker on the map
- Map auto-centers on GPS location using onMapReady + pending center pattern

## File Structure

```
app/
  _layout.tsx              - Root layout with fonts, auth provider, QueryClient
  (tabs)/
    _layout.tsx            - Tab layout with tab bar hidden
    index.tsx              - Map screen with bottom search, hamburger menu, ER button (native)
    index.web.tsx          - Web hazard list with ER vet section
    profile.tsx            - Profile (unused, content moved to SideMenu)

components/
  HazardPin.tsx            - Animated map pin with category icon
  HazardDetailSheet.tsx    - Bottom sheet for pin details with photo display
  ReportModal.tsx          - 3-step hazard reporting flow
  OnboardingModal.tsx      - Replit Auth + guest name entry
  SearchLocationSheet.tsx  - Location search results sheet
  SideMenu.tsx             - Collapsible side drawer with profile, stats, music links
  ERVetSheet.tsx           - Emergency vet clinic finder sheet

context/
  AuthContext.tsx          - Replit Auth + session/local user identity

constants/
  colors.ts                - Light/Waze theme color palette

shared/
  types.ts                 - Shared types: Hazard, Severity, Category, expiry map, category descriptions

server/
  index.ts                 - Express setup
  routes.ts                - Auth endpoints + /api/hazards CRUD
  storage.ts               - In-memory hazard store with seed data
```

## Auth Endpoints

- `GET /api/auth/user` — checks X-Replit-User-* headers, returns user or null
- `POST /api/auth/session` — saves local guest user in express-session
- `POST /api/auth/logout` — destroys session

## Workflows

- **Start Backend**: `npm run server:dev` (port 5000)
- **Start Frontend**: `npm run expo:dev` (port 8081)
