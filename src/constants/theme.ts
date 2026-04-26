export const colors = {
  bg: '#0B0F14',
  bgElevated: '#121922',
  surface: 'rgba(255,255,255,0.06)',
  surfaceBorder: 'rgba(255,255,255,0.12)',
  text: '#F4F7FA',
  textMuted: 'rgba(244,247,250,0.62)',
  accent: '#2EE6A6',
  accentDim: 'rgba(46,230,166,0.18)',
  warning: '#F5B942',
  danger: '#FF6B6B',
  mapTint: '#1a2332',
} as const;

export const radii = { sm: 10, md: 16, lg: 22, xl: 28 } as const;

export const spacing = (factor: number) => factor * 4;

/** Max width of the main content column (tablet / large phones). */
export const CONTENT_MAX_WIDTH = 560;

/**
 * Horizontal inset from the screen edge — shared by Live and History so spacing matches.
 * ~6% of width, clamped for a premium margin on phones.
 */
export function contentHorizontalInset(screenWidth: number): number {
  return Math.max(18, Math.min(screenWidth * 0.06, 28));
}

/** Width of the centered content column (inside insets on narrow screens). */
export function contentColumnWidth(screenWidth: number): number {
  return Math.min(screenWidth, CONTENT_MAX_WIDTH);
}
