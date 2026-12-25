import { StyleSheet, Text as RNText, type TextProps } from 'react-native';

import { FONT, useTheme, type Theme } from '@/theme';

const styles = StyleSheet.create({
  title: { fontFamily: FONT.extra, fontSize: 30, lineHeight: 34, letterSpacing: -0.6 },
  heading: { fontFamily: FONT.bold, fontSize: 20, lineHeight: 25, letterSpacing: -0.2 },
  strong: { fontFamily: FONT.semi, fontSize: 16, lineHeight: 22 },
  body: { fontFamily: FONT.text, fontSize: 16, lineHeight: 23 },
  small: { fontFamily: FONT.medium, fontSize: 14, lineHeight: 19 },
  tiny: { fontFamily: FONT.semi, fontSize: 12.5, lineHeight: 17 },
});

type Props = TextProps & { v?: keyof typeof styles; color?: keyof Theme; center?: boolean };

export const Text = ({ v = 'body', color, center, style, ...props }: Props) => {
  const theme = useTheme();
  const fallback = v === 'small' || v === 'tiny' ? 'soft' : 'ink';
  return (
    <RNText
      // Headings stop growing before they push the page off the screen; reading text follows the phone's setting.
      maxFontSizeMultiplier={v === 'title' ? 1.35 : 1.8}
      accessibilityRole={v === 'title' || v === 'heading' ? 'header' : undefined}
      {...props}
      style={[styles[v], { color: theme[color ?? fallback] as string }, center && { textAlign: 'center' }, style]}
    />
  );
};
