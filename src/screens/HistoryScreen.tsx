import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useState } from 'react';
import {
  Alert,
  FlatList,
  ListRenderItem,
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GlassCard } from '../components/GlassCard';
import {
  colors,
  contentColumnWidth,
  contentHorizontalInset,
  radii,
  spacing,
} from '../constants/theme';
import {
  attendanceSummary,
  formatRelativeTime,
} from '../lib/attendanceStats';
import { buildAttendanceCsv } from '../lib/exportAttendance';
import { getAttendanceRecords } from '../storage/attendanceStorage';
import type { AttendanceRecord } from '../types/attendance';

function formatWhen(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function HistoryScreen() {
  const { width } = useWindowDimensions();
  const inset = contentHorizontalInset(width);
  const columnW = contentColumnWidth(width);
  const [rows, setRows] = useState<AttendanceRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const summary = attendanceSummary(rows);

  const load = useCallback(async () => {
    const data = await getAttendanceRecords();
    setRows(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const onExport = useCallback(async () => {
    if (rows.length === 0) {
      Alert.alert('Nothing to export', 'Check in at least once to create records.');
      return;
    }
    try {
      const body = buildAttendanceCsv(rows);
      const result = await Share.share({
        title: 'GeoAttend attendance',
        message: body,
      });
      if (result.action === Share.dismissedAction) return;
    } catch {
      Alert.alert('Could not share', 'Try again in a moment.');
    }
  }, [rows]);

  const renderItem: ListRenderItem<AttendanceRecord> = useCallback(
    ({ item, index }) => (
      <GlassCard
        style={styles.row}
        accessibilityLabel={`Check-in ${index + 1}, ${formatWhen(item.checkedInAt)}`}
      >
        <View style={styles.rowTop}>
          <View style={styles.iconWrap}>
            <Ionicons name="checkmark-circle" size={22} color={colors.accent} />
          </View>
          <View style={styles.rowMain}>
            <Text style={styles.rowTitle}>Check-in</Text>
            <Text style={styles.rowSub}>{formatWhen(item.checkedInAt)}</Text>
          </View>
          <View style={styles.indexBadge}>
            <Text style={styles.indexBadgeText}>#{rows.length - index}</Text>
          </View>
        </View>
        <View style={styles.meta}>
          <Text style={styles.metaText}>
            {item.distanceFromCenterMeters.toFixed(1)} m from office center ·{' '}
            {formatRelativeTime(item.checkedInAt)}
          </Text>
          <Text style={styles.metaMuted}>
            {item.latitude.toFixed(5)}, {item.longitude.toFixed(5)}
          </Text>
        </View>
      </GlassCard>
    ),
    [rows.length],
  );

  const listHeader = (
    <>
      <GlassCard style={styles.summaryCard}>
        <Text style={styles.summaryTitle}>Overview</Text>
        <View style={styles.summaryGrid}>
          <View style={styles.summaryCell}>
            <Text style={styles.summaryValue}>{summary.total}</Text>
            <Text style={styles.summaryLabel}>All time</Text>
          </View>
          <View style={styles.summaryCell}>
            <Text style={styles.summaryValue}>{summary.today}</Text>
            <Text style={styles.summaryLabel}>Today</Text>
          </View>
          <View style={styles.summaryCell}>
            <Text style={styles.summaryValue}>{summary.last7Days}</Text>
            <Text style={styles.summaryLabel}>Last 7 days</Text>
          </View>
        </View>
      </GlassCard>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Export attendance as a CSV file via share"
        onPress={() => void onExport()}
        style={({ pressed }) => [
          styles.exportBtn,
          pressed && styles.exportBtnPressed,
        ]}
      >
        <Ionicons name="share-outline" size={20} color={colors.accent} />
        <Text style={styles.exportBtnText}>Export CSV (share)</Text>
      </Pressable>
    </>
  );

  return (
    <LinearGradient
      colors={['#0E141C', colors.bg, '#070A0E']}
      style={styles.gradient}
    >
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={[styles.header, { paddingHorizontal: inset }]}>
          <View style={{ maxWidth: columnW, width: '100%', alignSelf: 'center' }}>
            <View style={styles.headerRow}>
              <View>
                <Text style={styles.kicker}>History</Text>
                <Text style={styles.title}>Attendance log</Text>
              </View>
              <View style={styles.countPill}>
                <Text style={styles.countText}>{rows.length}</Text>
                <Text style={styles.countLabel}>entries</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.listOuter}>
          <FlatList
            style={{ width: columnW }}
            data={rows}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            ListHeaderComponent={listHeader}
            contentContainerStyle={[
              styles.listContent,
              {
                paddingHorizontal: inset,
                paddingBottom: spacing(8),
                flexGrow: 1,
              },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                tintColor={colors.accent}
              />
            }
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons
                  name="calendar-outline"
                  size={48}
                  color={colors.textMuted}
                />
                <Text style={styles.emptyTitle}>No check-ins yet</Text>
                <Text style={styles.emptyBody}>
                  When you check in from the Live tab inside the geofence, entries
                  appear here. Everything stays on this device.
                </Text>
              </View>
            }
            ItemSeparatorComponent={() => <View style={{ height: spacing(2) }} />}
            showsVerticalScrollIndicator={false}
          />
        </View>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: { flex: 1 },
  safe: { flex: 1 },
  header: { paddingTop: spacing(2) },
  listOuter: {
    flex: 1,
    alignItems: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: spacing(2),
  },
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
  countPill: {
    alignItems: 'flex-end',
    backgroundColor: colors.surface,
    paddingHorizontal: spacing(3),
    paddingVertical: spacing(1.5),
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
  },
  countText: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '800',
  },
  countLabel: {
    color: colors.textMuted,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  summaryCard: {
    marginBottom: spacing(2),
    paddingVertical: spacing(3),
  },
  summaryTitle: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: spacing(2),
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: spacing(2),
  },
  summaryCell: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: radii.sm,
    padding: spacing(2.5),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  summaryValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  summaryLabel: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing(2),
    paddingVertical: spacing(2.5),
    marginBottom: spacing(3),
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(46,230,166,0.4)',
    backgroundColor: colors.accentDim,
  },
  exportBtnPressed: { opacity: 0.9 },
  exportBtnText: {
    color: colors.accent,
    fontSize: 15,
    fontWeight: '700',
  },
  listContent: {},
  row: { padding: spacing(3.5) },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing(2),
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.accentDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowMain: { flex: 1 },
  rowTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '700',
  },
  rowSub: {
    color: colors.textMuted,
    fontSize: 14,
    marginTop: 2,
  },
  indexBadge: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  indexBadgeText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  meta: {
    marginTop: spacing(2.5),
    paddingTop: spacing(2.5),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    gap: 4,
  },
  metaText: { color: colors.text, fontSize: 13, fontWeight: '600' },
  metaMuted: { color: colors.textMuted, fontSize: 12 },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing(8),
    paddingHorizontal: spacing(1),
    gap: spacing(2),
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptyBody: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    maxWidth: 320,
  },
});
