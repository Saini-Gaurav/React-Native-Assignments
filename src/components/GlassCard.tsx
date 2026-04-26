import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';

import { colors, radii, spacing } from '../constants/theme';

type Props = {
  children: ReactNode;
  style?: ViewStyle;
} & Pick<ViewProps, 'accessibilityLabel' | 'accessibilityRole'>;

export function GlassCard({ children, style, ...a11y }: Props) {
  return (
    <View style={[styles.card, style]} {...a11y}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.surfaceBorder,
    padding: spacing(4),
  },
});
