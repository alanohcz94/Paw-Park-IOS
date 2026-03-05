# Objective
Fix 8 bugs and UI issues: add more seed data, fix search dropdown keyboard blocking, ensure auto-center on load, simplify loading screen, change onboarding title color, drop ER vet pin on map, add cluster zoom-in behavior, and reposition bottom bar (search center, ER left, hazard icon for report button).

# Tasks

### T001: Add More Seed Data Across Singapore
- **Blocked By**: []
- **Details**:
  - Add ~20 more seed hazards spread across real Singapore parks and areas (Bishan Park, East Coast Park, Botanic Gardens, Jurong Lake Gardens, Pasir Ris Park, Punggol Waterway, Woodlands Waterfront, Bukit Timah, etc.)
  - Mix of all severities and categories including new ones (Spray Activity, Aggressive Dogs)
  - Add some confirmations to a few hazards to show realistic data
  - Files: `server/storage.ts`
  - Acceptance: Map shows 20+ hazard pins scattered across Singapore when zoomed out

### T002: Fix Search Dropdown — Show Above Keyboard
- **Blocked By**: []
- **Details**:
  - Currently when search is focused and results appear, the keyboard blocks the dropdown results
  - Position search results in a dialog/overlay that appears above the search bar (above keyboard), not below it
  - Since search bar is at the bottom, results should appear as a list floating upward from the search bar
  - The dropdown is already positioned with `bottom: bottomOffset + 66` but needs to be positioned higher so it clears the keyboard
  - Use `useKeyboardHandler` or `Keyboard.addListener` to detect keyboard height and position the dropdown above it
  - Alternative simpler approach: when search is focused, move the entire search bar to the top of the screen so keyboard doesn't interfere, and show results below it
  - Files: `app/(tabs)/index.tsx`
  - Acceptance: Search results are fully visible and not blocked by the keyboard

### T003: Ensure Auto-Center on User Location After Load
- **Blocked By**: []
- **Details**:
  - Current code calls `animateToRegion` in the location useEffect, but this may fire before the map component is fully mounted
  - Add a slight delay or use `onMapReady` callback to ensure the map is ready before animating
  - Also ensure this works after the onboarding modal is dismissed (auth completes)
  - Files: `app/(tabs)/index.tsx`
  - Acceptance: After app loads and location is obtained, map smoothly centers on user's GPS position

### T004: Loading Screen — Remove Blue Paw, Keep Spinner Only
- **Blocked By**: []
- **Details**:
  - In the `authLoading` state, currently shows a blue paw icon + spinner
  - Remove the `MaterialCommunityIcons name="paw"` component, keep only the `ActivityIndicator` spinner
  - Files: `app/(tabs)/index.tsx`
  - Acceptance: Loading screen shows only a spinner, no paw icon

### T005: Onboarding Screen — Change "PawPark" Title to Black
- **Blocked By**: []
- **Details**:
  - In `OnboardingModal.tsx`, the title "Welcome to PawPark" currently uses `COLORS.textPrimary` (#1A1F2E) which is already near-black
  - Check if this refers to the Expo splash screen text or the onboarding modal title
  - If referring to splash screen: update `app.json` splash settings or the `_layout.tsx` splash background
  - If the user means the onboarding modal appears with white text (it doesn't currently), verify the styling
  - Most likely the user wants the overall load/splash experience to have dark text on white background — verify the splash screen backgroundColor is white (#FFFFFF) and text is dark
  - Files: `components/OnboardingModal.tsx`, `app.json`
  - Acceptance: "PawPark" text appears in black/dark color on the onboarding/load screen

### T006: Drop Pin on Map When Selecting ER Vet Clinic
- **Blocked By**: []
- **Details**:
  - When user taps a vet clinic in the ERVetSheet, currently it just zooms to the location
  - Add state to track selected ER vet clinic in MapScreen
  - Render a special Marker on the map at the vet clinic's coordinates with a hospital/ER icon (deep blue pin)
  - The pin should remain visible until dismissed (e.g., when the ER sheet is closed or another action clears it)
  - Files: `app/(tabs)/index.tsx`, `components/ERVetSheet.tsx`
  - Acceptance: Tapping a vet clinic drops a visible deep-blue hospital pin on the map at that location

### T007: Cluster Tap Auto-Zooms In
- **Blocked By**: []
- **Details**:
  - Currently when a cluster marker is tapped, `onPress` is passed from react-native-map-clustering but may not zoom in
  - Override the cluster press behavior to zoom into the cluster area
  - Use `mapRef.current?.animateToRegion()` to zoom in when a cluster is tapped, using the cluster's coordinates and a tighter delta
  - The `ClusteredMapView` has `preserveClusterPressBehavior` set — this may need adjustment or the onPress should explicitly zoom
  - Files: `app/(tabs)/index.tsx`
  - Acceptance: Tapping a cluster zooms the map in to reveal individual pins

### T008: Reposition Bottom Bar — Search Center, ER Left, Hazard Icon for Report
- **Blocked By**: []
- **Details**:
  - Current layout: [search pill] [ER btn] [+ btn] in a row
  - New layout: [ER btn (left)] [search pill (center, takes remaining space)] [hazard icon btn (right)]
  - Change the (+) report button icon from `add` to a hazard/warning icon (e.g., `warning` or `alert-circle` from Ionicons, or `alert-octagon` from MaterialCommunityIcons)
  - ER button moves to the left side of the bottom bar
  - Search pill stays in the center/middle, flexible width
  - Report button stays on the right with the new hazard icon
  - Files: `app/(tabs)/index.tsx`
  - Acceptance: Bottom bar shows ER on left, search in center, hazard report icon on right

### T009: Code Review + Testing
- **Blocked By**: [T001–T008]
- **Details**:
  - Run architect review on all changes
  - Run e2e tests to verify the fixes
  - Acceptance: Clean review, passing tests
