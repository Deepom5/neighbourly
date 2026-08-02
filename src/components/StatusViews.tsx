import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors, radii, spacing, typography } from '../theme';

export function LoadingState() {
  return (
    <View style={styles.center} accessibilityLabel="Loading services">
      <View style={styles.spinnerBubble}>
        <ActivityIndicator size="small" color={colors.textPrimary} />
      </View>
      <Text style={styles.text}>Fetching services…</Text>
    </View>
  );
}

type ErrorProps = Readonly<{
  message: string;
  onRetry: () => void;
}>;

export function ErrorState({ message, onRetry }: ErrorProps) {
  return (
    <View style={styles.center} accessibilityLabel="Error loading services">
      <View style={styles.errorGlyph}>
        <Text style={styles.errorGlyphText}>!</Text>
      </View>
      <Text style={styles.errorOverline}>Request failed</Text>
      <Text style={styles.errorTitle}>Something went wrong</Text>
      <Text style={styles.errorMessage}>{message}</Text>
      <Pressable
        onPress={onRetry}
        style={({ pressed }) => [
          styles.button,
          pressed && styles.buttonPressed,
        ]}
        accessibilityRole="button"
      >
        <Text style={styles.buttonText}>Retry</Text>
      </Pressable>
    </View>
  );
}

export function EmptyState() {
  return (
    <View style={styles.center} accessibilityLabel="No services match filters">
      <View style={styles.emptyGlyph}>
        <Text style={styles.emptyGlyphText}>—</Text>
      </View>
      <Text style={styles.errorOverline}>No results</Text>
      <Text style={styles.errorTitle}>No services match</Text>
      <Text style={styles.errorMessage}>
        Try widening your filters to see more results.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
  },
  spinnerBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    marginTop: spacing.md,
    ...typography.body,
  },
  errorGlyph: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.dangerSoft,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  errorGlyphText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.danger,
  },
  emptyGlyph: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceMuted,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  emptyGlyphText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.textMuted,
  },
  errorOverline: {
    ...typography.overline,
  },
  errorTitle: {
    ...typography.title,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  errorMessage: {
    ...typography.body,
    textAlign: 'center',
    marginBottom: spacing.xl,
    maxWidth: 320,
  },
  button: {
    backgroundColor: colors.ink,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  buttonText: {
    color: colors.textInverse,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
