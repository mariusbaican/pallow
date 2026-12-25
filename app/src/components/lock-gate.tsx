import * as LocalAuthentication from 'expo-local-authentication';
import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';

import { setSetting } from '@/db/queries';
import { useSetting } from '@/hooks/use-live';
import { useTheme } from '@/theme';

import { Button } from './button';
import { Sofa } from './sofa';
import { Text } from './text';

/** Long enough to answer a message and come back, short enough to matter. */
const GRACE = 60_000;

/** Covers the app until the phone's own lock says yes. The app never sees a fingerprint or face. */
export const LockGate = ({ children }: { children: React.ReactNode }) => {
  const theme = useTheme();
  const wanted = useSetting('lock') === 'yes';
  const [locked, setLocked] = useState(wanted);
  const left = useRef<number | null>(null);
  const asking = useRef(false);

  const unlock = async () => {
    if (asking.current) return;
    asking.current = true;
    // Someone who has since removed their phone's PIN must not be shut out of their own notes.
    const level = await LocalAuthentication.getEnrolledLevelAsync().catch(() => null);
    if (level === LocalAuthentication.SecurityLevel.NONE) {
      asking.current = false;
      setSetting('lock', 'no');
      return setLocked(false);
    }
    const result = await LocalAuthentication.authenticateAsync({ promptMessage: 'Unlock Pallow', cancelLabel: 'Not now' }).catch(() => ({ success: false }));
    asking.current = false;
    if (result.success) setLocked(false);
  };

  useEffect(() => {
    if (!wanted) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (asking.current) return;
      if (state === 'background') left.current = Date.now();
      if (state === 'active' && left.current && Date.now() - left.current > GRACE) setLocked(true);
      if (state === 'active') left.current = null;
    });
    return () => sub.remove();
  }, [wanted]);

  const covered = wanted && locked;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (covered) void unlock();
  }, [covered]);

  return (
    <View style={{ flex: 1 }}>
      <View style={{ flex: 1 }} importantForAccessibility={covered ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={covered}>
        {children}
      </View>
      {covered ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: theme.dark ? theme.bg : theme.butter, alignItems: 'center', justifyContent: 'center', gap: 28, padding: 32 }]}>
          <Sofa width={220} />
          <Text v="title" center>Pallow is locked</Text>
          <Button title="Unlock" icon="lock" onPress={() => void unlock()} style={{ alignSelf: 'stretch' }} />
        </View>
      ) : null}
    </View>
  );
};
