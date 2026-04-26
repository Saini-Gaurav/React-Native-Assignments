import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import MapView, { Circle, Marker } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCard } from '../components/GlassCard';
import { OfflineBanner } from '../components/OfflineBanner';
import { PrimaryButton } from '../components/PrimaryButton';
import { GEOFENCE_RADIUS_METERS, OFFICE } from '../constants/geofence';
import {
  colors,
  contentColumnWidth,
  contentHorizontalInset,
  radii,
  spacing,
} from '../constants/theme';
import { useGeolocation } from '../hooks/useGeolocation';
import { useNetworkOffline } from '../hooks/useNetworkOffline';
import {
  attendanceSummary,
  formatRelativeTime,
} from '../lib/attendanceStats';
import {
  appendAttendanceRecord,
  getAttendanceRecords,
} from '../storage/attendanceStorage';

export function HomeScreen() {
  const { width, height } = useWindowDimensions();
  const inset = contentHorizontalInset(width);
  const columnW = contentColumnWidth(width);
  const mapMinHeight = Math.max(200, Math.min(height * 0.38, 340));

  const { state: loc, retry } = useGeolocation();
  const offline = useNetworkOffline();
  const mapRef = useRef<MapView>(null);
  const [saving, setSaving] = useState(false);
  const lastCheckInAt = useRef(0);
  const toastOpacity = useRef(new Animated.Value(0)).current;
  const [toastVisible, setToastVisible] = useState(false);

  const [summary, setSummary] = useState({
    total: 0,
    today: 0,
    last7Days: 0,
    last: null as null | { checkedInAt: string },
  });

  const refreshSummary = useCallback(async () => {
    const records = await getAttendanceRecords();
    setSummary(attendanceSummary(records));
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshSummary();
    }, [refreshSummary]),
  );

  const playSuccessToast = useCallback(() => {
    setToastVisible(true);
    toastOpacity.setValue(0);
    Animated.sequence([
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.delay(2000),
      Animated.timing(toastOpacity, {
        toValue: 0,
        duration: 320,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) setToastVisible(false);
    });
  }, [toastOpacity]);

  useEffect(() => {
    if (loc.kind !== 'ready' || Platform.OS === 'web') return;
    mapRef.current?.animateToRegion(
      {
        latitude: loc.latitude,
        longitude: loc.longitude,
        latitudeDelta: 0.004,
        longitudeDelta: 0.004,
      },
      450,
    );
  }, [loc]);

  const recenterOnUser = useCallback(() => {
    if (loc.kind !== 'ready' || Platform.OS === 'web') return;
    mapRef.current?.animateToRegion(
      {
        latitude: loc.latitude,
        longitude: loc.longitude,
        latitudeDelta: 0.004,
        longitudeDelta: 0.004,
      },
      400,
    );
    void Haptics.selectionAsync();
  }, [loc]);

  const onCheckIn = useCallback(async () => {
    if (loc.kind !== 'ready' || !loc.insideGeofence) {
      Alert.alert(
        'Outside geofence',
        `You must be within ${GEOFENCE_RADIUS_METERS}m of ${OFFICE.name} to check in.`,
      );
      return;
    }
    const now = Date.now();
    if (now - lastCheckInAt.current < 12_000) {
      Alert.alert(
        'Please wait',
        'A check-in was just recorded. Wait a few seconds before trying again.',
      );
      return;
    }
    lastCheckInAt.current = now;
    setSaving(true);
    try {
      await appendAttendanceRecord({
        checkedInAt: new Date().toISOString(),
        latitude: loc.latitude,
        longitude: loc.longitude,
        distanceFromCenterMeters: Math.round(loc.distanceM * 10) / 10,
      });
      await refreshSummary();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      playSuccessToast();
    } catch {
      Alert.alert('Could not save', 'Storage failed. Please try again.');
      lastCheckInAt.current = 0;
    } finally {
      setSaving(false);
    }
  }, [loc, playSuccessToast, refreshSummary]);

  const canCheckIn = loc.kind === 'ready' && loc.insideGeofence;

  return (
    <LinearGradient
      colors={['#0E141C', colors.bg, '#070A0E']}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safe} edges={['top']}>
        {offline ? <OfflineBanner /> : null}
        {toastVisible ? (
          <Animated.View
            style={[styles.toast, { opacity: toastOpacity }]}
            pointerEvents="none"
            accessibilityLiveRegion="polite"
          >
            <Ionicons name="checkmark-circle" size={22} color={colors.accent} />
            <Text style={styles.toastText}>Check-in saved on this device</Text>
          </Animated.View>
        ) : null}

        <View style={[styles.header, { paddingHorizontal: inset }]}>
          <View style={{ maxWidth: columnW, width: '100%', alignSelf: 'center' }}>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.kicker}>GeoAttend</Text>
                <Text style={styles.title}>Live presence</Text>
              </View>
              <View style={styles.badge}>
                <View
                  style={[
                    styles.dot,
                    loc.kind === 'ready' && loc.insideGeofence
                      ? styles.dotIn
                      : styles.dotOut,
                  ]}
                />
                <Text style={styles.badgeText}>
                  {loc.kind === 'loading'
                    ? 'Locating…'
                    : loc.kind === 'ready'
                      ? loc.insideGeofence
                        ? 'Inside zone'
                        : 'Outside zone'
                      : 'No fix'}
                </Text>
              </View>
            </View>

            <View style={styles.statsStrip}>
              <View style={styles.statChip}>
                <Text style={styles.statChipLabel}>Today</Text>
                <Text style={styles.statChipValue}>{summary.today}</Text>
              </View>
              <View style={styles.statChip}>
                <Text style={styles.statChipLabel}>Total</Text>
                <Text style={styles.statChipValue}>{summary.total}</Text>
              </View>
              <View style={[styles.statChip, styles.statChipWide]}>
                <Text style={styles.statChipLabel}>Last check-in</Text>
                <Text style={styles.statChipValueSmall} numberOfLines={1}>
                  {summary.last
                    ? formatRelativeTime(summary.last.checkedInAt)
                    : '—'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.scrollOuter}>
          <ScrollView
            style={{ width: columnW }}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingHorizontal: inset, paddingBottom: spacing(6) },
            ]}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View style={[styles.mapShell, { minHeight: mapMinHeight }]}>
              {Platform.OS === 'web' ? (
                <View style={styles.mapFallback}>
                  <Ionicons name="map-outline" size={40} color={colors.accent} />
                  <Text style={styles.mapFallbackTitle}>Device map preview</Text>
                  <Text style={styles.mapFallbackBody}>
                    Run on iOS or Android for the full interactive map. GPS and
                    geofence logic still apply when permissions are granted.
                  </Text>
                </View>
              ) : (
                <>
                  <MapView
                    ref={mapRef}
                    style={StyleSheet.absoluteFill}
                    showsUserLocation
                    showsMyLocationButton={false}
                    userLocationPriority="high"
                    initialRegion={{
                      latitude: OFFICE.latitude,
                      longitude: OFFICE.longitude,
                      latitudeDelta: 0.006,
                      longitudeDelta: 0.006,
                    }}
                  >
                    <Marker
                      coordinate={{
                        latitude: OFFICE.latitude,
                        longitude: OFFICE.longitude,
                      }}
                      title={OFFICE.name}
                      description={`${GEOFENCE_RADIUS_METERS}m geofence`}
                    />
                    <Circle
                      center={{
                        latitude: OFFICE.latitude,
                        longitude: OFFICE.longitude,
                      }}
                      radius={GEOFENCE_RADIUS_METERS}
                      strokeColor="rgba(46,230,166,0.95)"
                      fillColor="rgba(46,230,166,0.14)"
                      strokeWidth={2}
                    />
                  </MapView>
                  {loc.kind === 'ready' ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Recenter map on your location"
                      onPress={recenterOnUser}
                      style={({ pressed }) => [
                        styles.recenterFab,
                        pressed && styles.recenterFabPressed,
                      ]}
                    >
                      <Ionicons
                        name="locate"
                        size={22}
                        color={colors.text}
                      />
                    </Pressable>
                  ) : null}
                </>
              )}
            </View>

            <GlassCard style={styles.card}>
              {loc.kind === 'loading' ? (
                <Text style={styles.body}>
                  Requesting location access and waiting for a GPS fix…
                </Text>
              ) : null}
              {loc.kind === 'permission_denied' ? (
                <View style={styles.block}>
                  <Ionicons
                    name="hand-left-outline"
                    size={22}
                    color={colors.warning}
                  />
                  <Text style={styles.body}>
                    Location permission is required for live tracking and
                    geofenced check-in. Open settings and enable location for this
                    app, then retry.
                  </Text>
                  <PrimaryButton label="Try again" onPress={retry} />
                </View>
              ) : null}
              {loc.kind === 'services_disabled' ? (
                <View style={styles.block}>
                  <Ionicons
                    name="location-outline"
                    size={22}
                    color={colors.danger}
                  />
                  <Text style={styles.body}>
                    Location services appear to be turned off. Enable GPS /
                    location in system settings, then return here.
                  </Text>
                  <PrimaryButton label="Try again" onPress={retry} />
                </View>
              ) : null}
              {loc.kind === 'ready' ? (
                <>
                  <View style={styles.metrics}>
                    <View style={styles.metric}>
                      <Text style={styles.metricLabel}>Distance to office</Text>
                      <Text style={styles.metricValue}>
                        {loc.distanceM < 1000
                          ? `${Math.round(loc.distanceM)} m`
                          : `${(loc.distanceM / 1000).toFixed(2)} km`}
                      </Text>
                    </View>
                    <View style={styles.metric}>
                      <Text style={styles.metricLabel}>Geofence</Text>
                      <Text style={styles.metricValue}>
                        {GEOFENCE_RADIUS_METERS} m
                      </Text>
                    </View>
                    <View style={styles.metric}>
                      <Text style={styles.metricLabel}>Accuracy</Text>
                      <Text style={styles.metricValue}>
                        {loc.accuracy != null
                          ? `±${Math.round(loc.accuracy)} m`
                          : '—'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.coordsBox}>
                    <View style={styles.coordsTextWrap}>
                      <Text style={styles.metricLabel}>Your position</Text>
                      <Text style={styles.coordsText} selectable>
                        {loc.latitude.toFixed(6)}, {loc.longitude.toFixed(6)}
                      </Text>
                      <Text style={styles.coordsHint}>
                        Set these as OFFICE in geofence.ts to test check-in here.
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Copy coordinates"
                      onPress={async () => {
                        const snippet = `latitude: ${loc.latitude},\n  longitude: ${loc.longitude},`;
                        await Clipboard.setStringAsync(snippet);
                        Alert.alert(
                          'Copied',
                          'Paste into OFFICE in src/constants/geofence.ts, save, and reload.',
                        );
                      }}
                      style={({ pressed }) => [
                        styles.copyChip,
                        pressed && styles.copyChipPressed,
                      ]}
                    >
                      <Ionicons
                        name="copy-outline"
                        size={18}
                        color={colors.accent}
                      />
                      <Text style={styles.copyChipLabel}>Copy</Text>
                    </Pressable>
                  </View>
                  <Text style={styles.hint}>
                    {canCheckIn
                      ? 'You are inside the office geofence. You can check in now.'
                      : 'Move within the highlighted area on the map to unlock check-in.'}
                  </Text>
                  <PrimaryButton
                    label="Check in to attendance"
                    onPress={onCheckIn}
                    disabled={!canCheckIn}
                    loading={saving}
                    style={{ marginTop: spacing(3) }}
                  />
                  <Text style={styles.privacyFoot}>
                    All attendance data stays on this device (local storage only).
                  </Text>
                </>
              ) : null}
            </GlassCard>
          </ScrollView>
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },
  toast: {
    position: 'absolute',
    top: 52,
    left: 16,
    right: 16,
    zIndex: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: spacing(2.5),
    paddingHorizontal: spacing(3),
    borderRadius: radii.md,
    backgroundColor: 'rgba(18,25,34,0.96)',
    borderWidth: 1,
    borderColor: 'rgba(46,230,166,0.45)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 8,
      },
      android: { elevation: 8 },
    }),
  },
  toastText: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
  },
  header: { paddingTop: spacing(2) },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing(2),
  },
  statsStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing(2),
    marginBottom: spacing(2),
  },
  statChip: {
    flexGrow: 1,
    minWidth: 72,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: radii.sm,
    paddingVertical: spacing(2),
    paddingHorizontal: spacing(2.5),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  statChipWide: { flexGrow: 2, minWidth: 120 },
  statChipLabel: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  statChipValue: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  statChipValueSmall: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  scrollOuter: { flex: 1, alignItems: 'center' },
  kicker: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.accentDim,
    paddingHorizontal: spacing(3),
    paddingVertical: spacing(1.5),
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(46,230,166,0.35)',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  dotIn: { backgroundColor: colors.accent },
  dotOut: { backgroundColor: colors.warning },
  badgeText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '600',
  },
  scrollContent: { flexGrow: 1 },
  mapShell: {
    borderRadius: radii.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    marginBottom: spacing(3),
  },
  recenterFab: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(11,15,20,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  recenterFabPressed: { opacity: 0.88 },
  mapFallback: {
    flex: 1,
    minHeight: 200,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing(5),
    gap: spacing(2),
  },
  mapFallbackTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  mapFallbackBody: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 320,
  },
  card: { marginBottom: spacing(2) },
  block: { gap: spacing(3) },
  body: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing(2),
    marginBottom: spacing(2),
  },
  metric: {
    flexGrow: 1,
    minWidth: '28%',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: radii.sm,
    padding: spacing(2.5),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  metricLabel: {
    color: colors.textMuted,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  metricValue: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  hint: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
  },
  privacyFoot: {
    marginTop: spacing(3),
    textAlign: 'center',
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
  },
  coordsBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing(2),
    marginBottom: spacing(2),
    padding: spacing(2.5),
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  coordsTextWrap: { flex: 1, minWidth: 0 },
  coordsText: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    marginTop: 4,
  },
  coordsHint: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 6,
  },
  copyChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing(1.5),
    paddingHorizontal: spacing(2.5),
    borderRadius: radii.sm,
    backgroundColor: colors.accentDim,
    borderWidth: 1,
    borderColor: 'rgba(46,230,166,0.4)',
  },
  copyChipPressed: { opacity: 0.85 },
  copyChipLabel: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: '700',
  },
});
