# GeoAttend — Geofence attendance (Expo + TypeScript)

Small React Native app: **live GPS**, **map** with a **100 m office geofence**, **check-in only inside the fence**, **local attendance history**, and handling for **permissions**, **location services off**, and **offline** use.

**Highlights (beyond the brief):** dashboard stats (today / total / last check-in), **recenter** control on the map, **success haptics + toast** after check-in, **CSV export** from History (human-readable header + spreadsheet-friendly rows via share), **tablet-friendly** max content width, **safe-area-aware** tab bar.

## Ready to submit?

Use this as a final pass before you hand it in:

- [ ] Set **`OFFICE`** in `src/constants/geofence.ts` to a place you can demo (or use **Copy** on Live to paste your current coords).
- [ ] On a **real device or emulator**, walk through: permission prompt, **inside** geofence → check-in → **History** shows the row; **outside** geofence → button stays disabled.
- [ ] Toggle **location off** / **airplane mode** once and confirm the app still behaves (banner + messaging where relevant).
- [ ] Run `npm install` and `npx tsc --noEmit` with no errors.
- [ ] Optional: record a **short screen capture** (map + check-in + history) for your submission — reviewers notice polished demos.

## Prerequisites

- **Node.js** (LTS recommended)
- **npm** (comes with Node)
- A **physical phone** is best for real GPS (Expo Go). Emulators work if you **set a mock location** (see [Testing](#testing)).

## Install and run

```bash
cd React-Native-Assignments
npm install
npm start
```

Then:

- Install **Expo Go** on your phone ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent) / [iOS](https://apps.apple.com/app/expo-go/id982107779)).
- Scan the QR code from the terminal or DevTools page.

Scripts:

| Command        | Purpose                          |
|----------------|----------------------------------|
| `npm start`    | Start Metro / Expo dev server      |
| `npm run android` | Open in Android emulator/device |
| `npm run ios`     | Open in iOS simulator (macOS)   |

> **Web:** Map and GPS are aimed at **iOS/Android**. The **Live** tab shows a web placeholder; use a device for the full map.

---

## Values you should change to test

### 1. Office / geofence center (required for meaningful check-in)

The app compares **your real device GPS** to a **fixed point** (the “office”). That point is **not** simulated location data from the app—it is only the center of the circle on the map.

**File:** `src/constants/geofence.ts`

```ts
export const OFFICE = {
  name: 'Headquarters',   // Label on the map marker
  latitude: 37.78967,     // ← set to your test latitude
  longitude: -122.3972,  // ← set to your test longitude
} as const;

export const GEOFENCE_RADIUS_METERS = 100; // Assignment: 100 m (change only if you intend to)
```

**How to get *your* current coordinates (this repo cannot know your GPS):**

1. Run the app on a phone or emulator with location enabled and open the **Live** tab.
2. When you have a fix, use **Copy** next to **Your position** — it copies values you can paste into `geofence.ts`.
3. In `src/constants/geofence.ts`, set `OFFICE.latitude` and `OFFICE.longitude` to those numbers (or stand where you want the office and copy while there).
4. Reload the app. You should show **Inside zone** and can **Check in**.

**Other options:** Google Maps (long-press a point → coordinates), Apple Maps, or any app that shows decimal degrees.

After saving, reload the app. **Check-in unlocks only when** your live position is within **100 m** of `OFFICE`.

### 2. Attendance data (optional reset)

Records are stored with **AsyncStorage** on the device.

- **Easiest:** uninstall the app / clear Expo Go data for the project, or
- Add a temporary “clear history” in dev (not included by default).

---

## Testing

### On a real device (recommended)

1. Set `OFFICE` in `geofence.ts` to **your current area** (or travel within 100 m of the preset point).
2. Grant **location permission** when prompted.
3. Open **Live**: confirm the map, circle, and **Inside zone** / **Outside zone** badge.
4. When **Inside zone**, tap **Check in to attendance**.
5. Open **History**: confirm the new row (works **offline** too; map tiles may lag without internet).

### Android emulator

1. In emulator **Extended controls → Location**, set a point **inside** your `OFFICE` radius (or set `OFFICE` to match the emulator’s mock location).
2. Use **High accuracy** / location on for the virtual device.

### iOS Simulator

**Features → Location → Custom Location…** (or a preset). Align with `OFFICE` the same way as on Android.

### Scenarios to verify (assignment / edge cases)

| Scenario              | What to check                                      |
|-----------------------|----------------------------------------------------|
| Permission denied     | Message + **Try again** after allowing in Settings |
| Location / GPS off    | System settings message + **Try again**          |
| Outside geofence      | Check-in disabled; hint text explains              |
| Inside geofence       | Check-in enabled; success alert                    |
| Offline (airplane mode) | Banner; check-in + history still use local storage |
| History               | Pull down to refresh list                          |

---

## Project layout (short)

| Path | Role |
|------|------|
| `App.tsx` | Root: safe area + navigation |
| `src/constants/geofence.ts` | **Office coordinates & radius — edit for testing** |
| `src/lib/distance.ts` | Haversine distance (meters) |
| `src/lib/attendanceStats.ts` | Today / totals / relative times for UI |
| `src/lib/exportAttendance.ts` | CSV export (readable summary + table) |
| `src/hooks/useGeolocation.ts` | Permissions, services check, GPS watch |
| `src/hooks/useNetworkOffline.ts` | Offline banner |
| `src/screens/HomeScreen.tsx` | Map, metrics, check-in |
| `src/screens/HistoryScreen.tsx` | Local attendance log |
| `src/storage/attendanceStorage.ts` | AsyncStorage read/write |

---

## Tech stack

- Expo SDK **54**, React Native **0.81**, TypeScript  
- `expo-location`, `react-native-maps`, `@react-native-async-storage/async-storage`, `@react-navigation/bottom-tabs`, `expo-network`

---

## License

Private / assignment use unless you add your own license.
