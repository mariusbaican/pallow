import { useState } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { FONT, useTheme } from '@/theme';

import { Text } from './text';

export const Input = ({ label, hint, style, onFocus, onBlur, ...props }: TextInputProps & { label?: string; hint?: string }) => {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      {label ? <Text v="small">{label}</Text> : null}
      <TextInput
        accessibilityLabel={label ?? props.placeholder}
        placeholderTextColor={theme.soft}
        selectionColor={theme.dark ? theme.butter : theme.sofa}
        cursorColor={theme.dark ? theme.butter : theme.sofa}
        maxFontSizeMultiplier={1.6}
        {...props}
        onFocus={(e) => { setFocused(true); onFocus?.(e); }}
        onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        style={[
          { backgroundColor: theme.card, borderRadius: 16, borderWidth: 2, borderColor: focused ? theme.primary : theme.line, minHeight: 54, paddingHorizontal: 16, paddingVertical: 13, fontFamily: FONT.medium, fontSize: 17, color: theme.ink },
          props.multiline && { textAlignVertical: 'top', lineHeight: 24 },
          style,
        ]}
      />
      {hint ? <Text v="small">{hint}</Text> : null}
    </View>
  );
};
