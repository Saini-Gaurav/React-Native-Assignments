import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type ViewStyle,
} from 'react-native';

import { colors, radii, spacing } from '../constants/theme';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
};

export function PrimaryButton({
  label,
  onPress,
  disabled,
  loading,
  style,
}: Props) {
  const dimmed = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={dimmed}
      onPress={async () => {
        if (!dimmed) {
          await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onPress();
        }
      }}
      style={({ pressed }) => [
        styles.pressable,
        pressed && !dimmed && styles.pressed,
        style,
      ]}
    >
      <LinearGradient
        colors={
          dimmed
            ? ['rgba(46,230,166,0.25)', 'rgba(46,230,166,0.12)']
            : ['#3AF0B8', '#2EE6A6', '#1BC49A']
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        {loading ? (
          <ActivityIndicator color="#0B0F14" />
        ) : (
          <Text style={[styles.label, dimmed && styles.labelDimmed]}>{label}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  gradient: {
    paddingVertical: spacing(4),
    paddingHorizontal: spacing(5),
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  label: {
    color: '#06221A',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  labelDimmed: {
    color: colors.textMuted,
  },
});
