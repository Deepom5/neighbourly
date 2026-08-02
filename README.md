# Neighbourly
 
A React Native module for browsing and filtering local neighbourhood services
(plumbers, electricians, cleaners, gardeners…). Demonstrates a REST‑backed
list screen with client‑side filtering, an explicit fetch state machine, a
performance‑tuned `FlatList`, and a small native bridge (`LocationModule`)
that reads **real device GPS** on both iOS and Android.
 
Built on React Native **0.86** with the New Architecture enabled by default.
Zero runtime dependencies added beyond what the RN template ships with.
 
---
 
## Run it
 <img width="2340" height="1737" alt="readme_showcase" src="https://github.com/user-attachments/assets/95ba7c90-eb00-4d1b-a186-5d97ea95258a" />

```bash
npm install
 
# iOS
cd ios && pod install && cd ..
npm run ios
 
# Android
npm run android
 
# Metro alone
npm start
 
# Tests
npm test
```
 
> If your system Ruby cannot build native gems, install CocoaPods once via
> Homebrew (`brew install cocoapods`) and use the `pod install` shown above.
> The bundler / `bundle exec pod install` flow from the RN template also
> works if you have a modern Ruby (3.x) via `rbenv` / Homebrew.
 
### First launch — location permission
 
The location bridge asks for permission the first time you tap **Use my
current location** in the header sheet:
 
- **iOS** — the system prompt is driven by `CLLocationManager`, using the
  `NSLocationWhenInUseUsageDescription` string in `ios/neighbourly/Info.plist`.
  On the simulator, set a fix via **Xcode → Features → Location → Apple**
  (or **Custom Location…**) so the request has something to return.
- **Android** — the runtime dialog is triggered from JS via
  `PermissionsAndroid.request(ACCESS_FINE_LOCATION)` before the native
  method is called. Manifest declares both fine and coarse permissions.
 
Both native modules are already registered in the respective app targets —
no manual Xcode / Gradle wiring required. If the module is somehow not
linked (e.g. Jest), the JS wrapper falls back to a stub coordinate and
reports `source: 'js-fallback'` so the screen never breaks.
 
---
 
## Architecture
 
Feature‑first layout under `src/`:
 
```
src/
├── api/            REST client + mock dataset  (single I/O seam)
├── components/     Presentational, React.memo where it matters
│                   (LocationHeader, LocationSheet, ServiceCard,
│                    CategoryTile, FloatingTabBar, StatusViews…)
├── context/        PreferencesContext — search radius + manual
│                   location override, shared across screens
├── hooks/          useServices, useServiceFilters, useLocation
├── native/         JS surface for LocationModule + geo helpers
├── screens/        CategoriesScreen, ServicesScreen, ProfileScreen
└── types/          Domain types (Service, ServiceCategory)
```
 
Each screen is a thin composition of hooks. Each hook has one job, so they
can evolve (or be replaced) independently:
 
| Hook                | Responsibility                                        |
| ------------------- | ----------------------------------------------------- |
| `useServices`       | Fetch lifecycle as a `useReducer` state machine.      |
| `useServiceFilters` | Category + rating filter state and memoised selector. |
| `useLocation`       | Wraps `LocationModule.getCurrentLocation()`.          |
| `usePreferences`    | Search radius + manual location override (context).   |
 
## State management — why `useReducer`, not Redux / Zustand / React Query
 
The fetch lifecycle has four discrete states
(`idle → loading → success | error`) with non‑trivial transitions (retry,
abort, re‑fetch, simulated error). Modelling that as a reducer forces every
transition to be **named**, which:
 
1. Kills the classic `loading = true && error != null` bug class.
2. Keeps the whole state machine unit‑testable in isolation
   (see `__tests__/useServices.test.ts`) — no renderer required.
3. Adds zero runtime dependencies. For a single‑feature module Redux
   Toolkit / React Query is overkill; the moment the module grows
   (pagination, cross‑screen cache, mutations), the reducer lifts verbatim
   into a `ServicesProvider` — no rewrite.
 
Filter state lives in its own hook (`useServiceFilters`) because filtering
is a UI selector, not part of the data lifecycle — keeping them apart means
the API layer stays reusable in any context (e.g. a widget) that does not
need filters.
 
## Performance optimisations
 
Applied on `ServicesScreen` / `FlatList`:
 
- **Stable `keyExtractor`** returning `item.id` — no index churn on filter
  changes.
- **`getItemLayout`** with a constant row height (`SERVICE_CARD_HEIGHT`
  exported from `ServiceCard.tsx` so the two cannot drift). Gives O(1)
  scroll‑to‑index and cheaper initial layout.
- **`initialNumToRender=8`, `maxToRenderPerBatch=8`, `windowSize=7`** —
  tuned so the first paint is fast and off‑screen work is bounded.
- **`removeClippedSubviews`** — reclaims native views on Android for long
  lists.
- **`React.memo` rows + filter chips** — filter toggles don't re‑render
  unchanged rows.
- **`useCallback`** for `renderItem`, `keyExtractor`, `getItemLayout`,
  `toggleCategory`, `setMinRating`, `clearFilters` — prevents memoised
  children from busting their memoisation.
- **`useMemo` filter selector** (`applyFilters`) — runs only when the source
  list or filter state actually changes. Pull‑to‑refresh does not re‑filter.
- **In‑flight fetch abort** via `AbortController` in `useServices` — rapid
  refetches don't race, avoiding stale writes to state.
- **Single I/O seam** in `servicesApi.ts` — future swap to a streaming or
  paginated response won't ripple through the UI layer.
 
## Native bridge — `LocationModule`
 
Same JS contract, two platform implementations — both reading real device
GPS, not mocks:
 
- **iOS** — `ios/neighbourly/LocationModule.mm` (Objective‑C++, chosen so no
  bridging header is required). Uses `CLLocationManager` with a
  `<CLLocationManagerDelegate>`: requests **When In Use** authorization on
  first call, then a one‑shot `requestLocation`. Latest‑wins semantics —
  overlapping calls cancel the previous promise with `E_LOCATION_CANCELLED`.
- **Android** — `android/app/src/main/java/com/neighbourly/location/LocationModule.kt`
  plus `LocationPackage.kt`, registered in `MainApplication.kt`. Fast path
  reads `LocationManager.getLastKnownLocation` across every enabled
  provider (freshest wins, accepted if < 2 min old). Slow path subscribes
  with `requestLocationUpdates` and a self‑removing `LocationListener`,
  timing out after 8 s so the JS promise never hangs.
- **JS bridge** — `src/native/LocationModule.ts` requests the Android
  runtime permission via `PermissionsAndroid` before hitting the native
  method. Denials propagate as rejections into `useLocation.error`.
 
Exports one method:
`getCurrentLocation() → Promise<Coordinates>`.
`Coordinates` includes `{ latitude, longitude, accuracy, timestamp,
source }` where `source` is `ios-native | android-native | js-fallback`
(visible in the location sheet subtitle for debugging).
 
The JS wrapper degrades gracefully: if the native module is not linked
(e.g. Jest), it returns a JS fallback with `source: 'js-fallback'` so the
screen never breaks.
 
### Location UX
 
The `LocationHeader` at the top of each screen shows the current
"Delivering to" address, resolved from coordinates via the offline
`labelForCoordinates` helper (three anchor cities — SF Mission District,
LA Downtown, London Soho — fall back to raw `lat°, lng°` otherwise).
Tapping the strip opens the `LocationSheet` bottom sheet:
 
- **Use my current location** — clears any manual override and re‑reads
  GPS; shows a loading spinner and the resolved fix (or the error).
- **Or pick a city** — writes to `PreferencesContext.manualCoords` so the
  whole app renders as if the user were there, without touching the GPS.
  Handy for the demo since we don't ship a real reverse‑geocoder.
 
## Error handling
 
- The API layer throws a typed `ServicesApiError`; the reducer preserves the
  last known good data on error so the UI can degrade gracefully.
- A **"Simulate error"** switch in the header short‑circuits the next fetch,
  making error handling trivial to demo on video.
- The full‑screen `ErrorState` component offers a **Try again** action;
  pull‑to‑refresh always retries with a fresh request.
 
## Tests
 
```bash
npm test
```
 
10 tests across 3 suites:
 
- Reducer state transitions (`useServices.test.ts`).
- Filter selector — single category, rating, combined AND semantics,
  multi‑category union (`useServiceFilters.test.ts`).
- Screen smoke test (`App.test.tsx`).
