import { Figtree_400Regular } from '@expo-google-fonts/figtree/400Regular';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_600SemiBold } from '@expo-google-fonts/figtree/600SemiBold';
import { Gabarito_700Bold } from '@expo-google-fonts/gabarito/700Bold';
import { Gabarito_800ExtraBold } from '@expo-google-fonts/gabarito/800ExtraBold';
import { Modak_400Regular } from '@expo-google-fonts/modak/400Regular';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { Stack, type Href } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';

import { useRouter } from '@/hooks/use-router';
import { LockGate } from '@/components/lock-gate';
import { useSetting } from '@/hooks/use-live';
import { clearOldCopies } from '@/services/backup';
import { keepNotificationsFresh } from '@/services/notify';
import { keepWidgetFresh } from '@/services/widget';
import { useTheme } from '@/theme';

void SplashScreen.preventAutoHideAsync();

/** Tapping a notification opens the friend it's about. */
const useNotificationTaps = () => {
  const router = useRouter();
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = response?.notification.request.content.data?.url;
    if (typeof url === 'string') router.push(url as Href);
  }, [response, router]);
};

export default function RootLayout() {
  const theme = useTheme();
  const [ready] = useFonts({ Modak_400Regular, Gabarito_700Bold, Gabarito_800ExtraBold, Figtree_400Regular, Figtree_500Medium, Figtree_600SemiBold });
  const welcomed = useSetting('welcomed') === 'yes';
  useNotificationTaps();

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);
  useEffect(() => void SystemUI.setBackgroundColorAsync(theme.bg), [theme.bg]);
  useEffect(keepNotificationsFresh, []);
  useEffect(keepWidgetFresh, []);
  useEffect(() => {
    // Off the start-up path: nothing on screen waits for it.
    const t = setTimeout(clearOldCopies, 4000);
    return () => clearTimeout(t);
  }, []);

  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <StatusBar style={theme.dark ? 'light' : 'dark'} />
        <LockGate>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.bg } }}>
            <Stack.Protected guard={!welcomed}>
              <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
            </Stack.Protected>
            <Stack.Protected guard={welcomed}>
              <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
              <Stack.Screen name="note" options={{ animation: 'slide_from_bottom', gestureEnabled: false }} />
              <Stack.Screen name="person/[id]" />
              <Stack.Screen name="person/notes" />
              <Stack.Screen name="person/edit" options={{ animation: 'slide_from_bottom' }} />
              <Stack.Screen name="fact" options={{ animation: 'slide_from_bottom' }} />
              <Stack.Screen name="reminder" options={{ animation: 'slide_from_bottom' }} />
              <Stack.Screen name="saved-note" />
              <Stack.Screen name="month" />
              <Stack.Screen name="settings" />
              <Stack.Screen name="groups" />
              <Stack.Screen name="privacy" />
            </Stack.Protected>
          </Stack>
        </LockGate>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}
