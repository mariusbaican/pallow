import { getLocales } from 'expo-localization';
import { ExpoSpeechRecognitionModule as Speech, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useEffect, useRef, useState } from 'react';

import { getSetting } from '@/db/queries';

export type SpeechProblem = 'denied' | 'unavailable' | 'network' | 'unheard';

/** The phone's own speech recognition. The recording itself is never kept. */
export const useSpeech = (onText: (text: string, final: boolean) => void) => {
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState<SpeechProblem | null>(null);
  const [level, setLevel] = useState(0);
  const wanted = useRef(false);

  useSpeechRecognitionEvent('start', () => setListening(true));
  useSpeechRecognitionEvent('end', () => {
    setListening(false);
    setLevel(0);
    wanted.current = false;
  });
  useSpeechRecognitionEvent('result', (e) => onText((e.results[0]?.transcript ?? '').replace(/\s+/g, ' ').trim(), e.isFinal));
  useSpeechRecognitionEvent('volumechange', (e) => setLevel(Math.max(0, Math.min(1, (e.value + 2) / 12))));
  useSpeechRecognitionEvent('error', (e) => {
    setListening(false);
    if (e.error === 'aborted') return;
    setProblem(e.error === 'not-allowed' ? 'denied' : e.error === 'network' ? 'network' : e.error === 'no-speech' || e.error === 'speech-timeout' ? 'unheard' : 'unavailable');
  });
  useEffect(() => () => {
    if (wanted.current) Speech.abort();
  }, []);

  const start = async (names: string[]) => {
    setProblem(null);
    if (!Speech.isRecognitionAvailable()) return setProblem('unavailable');
    const { granted } = await Speech.requestPermissionsAsync();
    if (!granted) return setProblem('denied');
    wanted.current = true;
    Speech.start({
      lang: getSetting('speech') ?? getLocales()[0]?.languageTag ?? 'en-US',
      interimResults: true,
      continuous: true,
      addsPunctuation: true,
      maxAlternatives: 1,
      contextualStrings: names.slice(0, 100),
      volumeChangeEventOptions: { enabled: true, intervalMillis: 120 },
    });
  };
  const stop = () => Speech.stop();
  return { listening, problem, level, start, stop, clearProblem: () => setProblem(null) };
};
