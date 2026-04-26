import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { colors, spacing } from '../constants/theme';

export function OfflineBanner() {
  const { width } = useWindowDimensions();
  const pad = Math.min(width * 0.04, 20);

  return (
    <View style={[styles.wrap, { paddingHorizontal: pad }]}>
      <Ionicons name="cloud-offline" size={18} color={colors.warning} />
      <Text style={styles.text}>
        You are offline. Your position and check-ins are still saved on this
        device; map tiles may not load until you reconnect.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing(2),
    backgroundColor: 'rgba(245,185,66,0.12)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(245,185,66,0.35)',
    paddingVertical: spacing(2.5),
  },
  text: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.95,
  },
});
