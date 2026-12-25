import type { ImageSourcePropType } from 'react-native';

/** Fabric, in the order new friends get them, so neighbours look different. */
export const CUSHIONS = {
  'rose-stripe': require('@/assets/images/cushions/rose-stripe.webp'),
  'ink-gingham': require('@/assets/images/cushions/ink-gingham.webp'),
  'butter-dot': require('@/assets/images/cushions/butter-dot.webp'),
  'sky-line': require('@/assets/images/cushions/sky-line.webp'),
  'ink-diag': require('@/assets/images/cushions/ink-diag.webp'),
  'mint-gingham': require('@/assets/images/cushions/mint-gingham.webp'),
  'coral-stripe': require('@/assets/images/cushions/coral-stripe.webp'),
  'sky-zig': require('@/assets/images/cushions/sky-zig.webp'),
  'butter-flower': require('@/assets/images/cushions/butter-flower.webp'),
  'ink-dot': require('@/assets/images/cushions/ink-dot.webp'),
  'rose-gingham': require('@/assets/images/cushions/rose-gingham.webp'),
  'mint-dot': require('@/assets/images/cushions/mint-dot.webp'),
  'sky-check': require('@/assets/images/cushions/sky-check.webp'),
  'rose-zig': require('@/assets/images/cushions/rose-zig.webp'),
  'butter-stripe': require('@/assets/images/cushions/butter-stripe.webp'),
  'ink-pin': require('@/assets/images/cushions/ink-pin.webp'),
  'coral-plain': require('@/assets/images/cushions/coral-plain.webp'),
  'sky-dot': require('@/assets/images/cushions/sky-dot.webp'),
  'rose-scallop': require('@/assets/images/cushions/rose-scallop.webp'),
  'ink-flower': require('@/assets/images/cushions/ink-flower.webp'),
  'mint-line': require('@/assets/images/cushions/mint-line.webp'),
  'butter-check': require('@/assets/images/cushions/butter-check.webp'),
  'rose-plain': require('@/assets/images/cushions/rose-plain.webp'),
  'sky-plain': require('@/assets/images/cushions/sky-plain.webp'),
} satisfies Record<string, ImageSourcePropType>;

export type CushionName = keyof typeof CUSHIONS;
export const CUSHION_NAMES = Object.keys(CUSHIONS) as CushionName[];
export const isCushion = (v: unknown): v is CushionName => typeof v === 'string' && v in CUSHIONS;
