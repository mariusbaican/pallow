import { useEffect, useRef } from 'react';
import { Linking, StyleSheet, TextInput, useWindowDimensions, View, type TextInputInstance } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import Animated, { cubicBezier, FadeIn } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { Footer, TopBar } from '@/components/screen';
import { Sewing } from '@/components/sewing';
import { Text } from '@/components/text';
import { allNames, getPerson } from '@/db/queries';
import { useSpeech, type SpeechProblem } from '@/hooks/use-speech';
import { EDGE, FONT, useTheme } from '@/theme';
import { MAX_NOTE } from '@/utils/contract';
import { firstName } from '@/utils/names';

const PROBLEM: Record<SpeechProblem, string> = {
  denied: 'Pallow needs the microphone to listen. You can allow it in your phone’s settings, or just type.',
  unavailable: 'This phone can’t turn speech into text right now. You can type instead.',
  network: 'Speech needs a connection for this language. You can type instead.',
  unheard: 'Nothing was heard. Tap the microphone to try again.',
};

type Props = {
  text: string;
  onText: (text: string) => void;
  onVoice: () => void;
  about: number | null;
  speak: boolean;
  onSpeaking: () => void;
  busy: boolean;
  onClose: () => void;
  onNext: () => void;
};

export const Write = ({ text, onText, onVoice, about, speak, onSpeaking, busy, onClose, onNext }: Props) => {
  const theme = useTheme();
  const input = useRef<TextInputInstance>(null);
  /** What was already there when speaking started, so speech is added rather than replacing it. */
  const before = useRef('');
  const person = about ? getPerson(about) : null;

  const speech = useSpeech((said, final) => {
    if (!said) return;
    const joined = [before.current, said].filter(Boolean).join(' ').slice(0, MAX_NOTE);
    onText(joined);
    if (final) before.current = joined;
    onVoice();
  });
  const { start } = speech;

  const listen = () => {
    if (speech.listening) return speech.stop();
    before.current = text.trim();
    input.current?.blur();
    void start(allNames().map((p) => p.name));
  };

  useEffect(() => {
    if (busy) return;
    // Wait for the page to finish sliding in, or Android drops the keyboard.
    const t = setTimeout(() => {
      if (!speak) return input.current?.focus();
      onSpeaking();
      listen();
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const heading = person ? `What’s new with ${firstName(person)}?` : 'What’s new with your people?';
  // On a small phone the keyboard leaves little room, and all of it should go to the writing.
  const { height, fontScale } = useWindowDimensions();
  const tight = height / fontScale < 700;
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <TopBar close onBack={onClose} title={tight ? (person ? firstName(person) : 'What’s new?') : undefined} />
      <View style={styles.page}>
        {tight ? null : <Text v="title">{heading}</Text>}
        <View style={[styles.paper, { backgroundColor: theme.card }]}>
          <TextInput
            ref={input}
            value={text}
            onChangeText={onText}
            editable={!busy && !speech.listening}
            multiline
            maxLength={MAX_NOTE}
            placeholder={speech.listening ? 'Listening… Say it the way you’d tell another friend.' : person ? 'Started a new job, met at the market…' : 'Dinner with Ana. She started a new job, and her exam is on Tuesday…'}
            placeholderTextColor={theme.soft}
            accessibilityLabel={heading}
            selectionColor={theme.dark ? theme.butter : theme.sofa}
            cursorColor={theme.dark ? theme.butter : theme.sofa}
            maxFontSizeMultiplier={1.6}
            style={[styles.input, { color: theme.ink }]}
          />
          {busy ? (
            <Animated.View entering={FadeIn.duration(220)} style={[styles.sewing, { backgroundColor: theme.dark ? 'rgba(31,34,79,0.88)' : 'rgba(255,255,255,0.88)' }]}>
              <Sewing />
            </Animated.View>
          ) : null}
          {speech.problem ? (
            <Press onPress={() => (speech.problem === 'denied' ? void Linking.openSettings() : speech.clearProblem())} style={[styles.problem, { backgroundColor: theme.wash }]}>
              <Text v="small" color="ink">{PROBLEM[speech.problem]}</Text>
            </Press>
          ) : null}
        </View>
      </View>
      <Footer>
        <View style={styles.actions}>
          <View>
            {speech.listening ? (
              <Animated.View
                pointerEvents="none"
                style={[styles.halo, { backgroundColor: theme.rose, transform: [{ scale: 1 + speech.level * 0.35 }], transitionProperty: 'transform', transitionDuration: 140, transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1) }]}
              />
            ) : null}
            <Press onPress={listen} disabled={busy} accessibilityLabel={speech.listening ? 'Stop listening' : 'Speak'} style={[styles.mic, { backgroundColor: speech.listening ? theme.rose : theme.accent }]}>
              <Icon name={speech.listening ? 'stop' : 'mic'} color="#20234F" size={26} weight={speech.listening ? 5 : 2.2} />
            </Press>
          </View>
          <Button title={busy ? 'Sorting' : speech.listening ? 'Done talking' : 'Sort it out'} busy={busy} disabled={!text.trim() && !speech.listening} onPress={speech.listening ? speech.stop : onNext} style={{ flex: 1 }} />
        </View>
      </Footer>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: EDGE, gap: 14 },
  paper: { flex: 1, borderRadius: 24, overflow: 'hidden' },
  input: { flex: 1, padding: 20, fontFamily: FONT.text, fontSize: 19, lineHeight: 28, textAlignVertical: 'top' },
  sewing: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' },
  problem: { margin: 12, borderRadius: 14, padding: 14 },
  actions: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  mic: { width: 64, height: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, borderRadius: 24, opacity: 0.4 },
});
