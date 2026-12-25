import { useColorScheme } from 'react-native';

const brand = { indigo: '#262A66', butter: '#FFD65C', rose: '#F59BAD', sky: '#A9C8F0', sofa: '#3C4296', seat: '#2E3378' };

const light = {
  dark: false,
  bg: '#F5F6FB',
  card: '#FFFFFF',
  wash: '#E9EBF6',
  line: '#E1E3F0',
  ink: '#20234F',
  soft: '#565A85',
  /** Filled buttons and ticks. */
  primary: brand.indigo,
  onPrimary: '#FFFFFF',
  accent: brand.butter,
  /** The butter strip at the top of the two main screens. */
  band: brand.butter,
  onBand: '#20234F',
  bandField: '#FFFFFF',
  notice: brand.indigo,
  onNotice: '#FFFFFF',
  danger: '#B0213A',
  floor: brand.rose,
  ...brand,
};

export type Theme = typeof light;

const dark: Theme = {
  ...light,
  dark: true,
  bg: '#14163A',
  card: '#1F224F',
  wash: '#2A2E62',
  line: '#30346B',
  ink: '#F3F4FF',
  soft: '#B4B8E0',
  primary: brand.butter,
  onPrimary: '#20234F',
  band: '#1F224F',
  onBand: '#FFFFFF',
  bandField: '#2E3269',
  notice: '#3C4296',
  onNotice: '#FFFFFF',
  danger: '#FF9BAA',
  floor: '#7E4A6B',
};

export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

export const FONT = {
  display: 'Modak_400Regular',
  extra: 'Gabarito_800ExtraBold',
  bold: 'Gabarito_700Bold',
  semi: 'Figtree_600SemiBold',
  medium: 'Figtree_500Medium',
  text: 'Figtree_400Regular',
};

/** Screen edge. Everything lines up on it. */
export const EDGE = 20;
