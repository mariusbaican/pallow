import { useEffect, useRef, useState } from 'react';
import { BackHandler } from 'react-native';

import { useRouter } from '@/hooks/use-router';
import { Screen } from '@/components/screen';
import { addNote, addPerson, getNote, keepNote, linkNote, refileNote, setSetting, undoKeep, type Receipt } from '@/db/queries';
import { write } from '@/db/client';
import { useSetting } from '@/hooks/use-live';
import { offerNotifications } from '@/services/notify';
import { hasServer, sortNote } from '@/services/sorter';
import type { CheckGroup } from '@/utils/resolve';
import type { KeepGroup } from '@/utils/settle';

import { AskFirst } from './ask-first';
import { Check } from './check';
import { ChoosePeople } from './choose-people';
import { Saved } from './saved';
import { Write } from './write';
import { Alert } from '@/utils/alert';

type Step =
  | { at: 'write'; busy: boolean }
  | { at: 'ask' }
  | { at: 'check'; groups: CheckGroup[]; mentioned: number[] }
  | { at: 'people'; mentioned: number[]; likely: number[]; why: 'offline' | 'busy' | 'off' | 'none' }
  | { at: 'saved'; receipt: Receipt; waiting: boolean };

/**
 * One note, start to finish: write or speak, check what was found, keep it, done.
 * Nothing about a friend is saved before the "keep" tap.
 */
export const NoteFlow = ({ about, speak, waitingId }: { about: number | null; speak: boolean; waitingId: number | null }) => {
  const router = useRouter();
  const ai = useSetting('ai');
  const [saved] = useState(() => (waitingId ? (getNote(waitingId)?.body ?? '') : ''));
  const [text, setText] = useState(saved);
  /** The microphone starts by itself once, never again when this page comes back. */
  const [speakFirst, setSpeakFirst] = useState(speak);
  const [voice, setVoice] = useState(false);
  const [step, setStep] = useState<Step>({ at: 'write', busy: false });
  const request = useRef<AbortController | null>(null);
  /** Something kept has a date, so notifications are worth offering, once the sofa moment is over. */
  const dated = useRef(false);
  const note = text.trim();

  const askForNotifications = () => {
    if (dated.current) setTimeout(() => void offerNotifications().catch(() => {}), 500);
  };

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
    askForNotifications();
  };

  const sort = async () => {
    request.current?.abort();
    const mine = new AbortController();
    request.current = mine;
    setStep({ at: 'write', busy: true });
    const result = await sortNote(note, about, mine.signal);
    if (mine.signal.aborted) return;
    if (result.ok) setStep({ at: 'check', groups: result.groups, mentioned: result.mentioned });
    else setStep({ at: 'people', mentioned: result.mentioned, likely: result.likely, why: result.why });
  };

  const next = () => (hasServer && ai === null ? setStep({ at: 'ask' }) : void sort());

  const keep = (groups: KeepGroup[], alsoAbout: number[]) => {
    // Kept with nobody, a note could never be found again.
    if (!groups.length && !alsoAbout.length) return setStep({ at: 'people', mentioned: [], likely: [], why: 'none' });
    const receipt = keepNote({ body: note, voice, waitingId }, groups, alsoAbout);
    setStep({ at: 'saved', receipt, waiting: false });
    dated.current = groups.some((g) => g.items.some((i) => i.kind === 'reminder' || i.birthday));
  };

  const keepForLater = (people: number[], waiting: boolean, newNames: string[]) => {
    const { noteId, added } = write(() => {
      const id = waitingId ?? addNote(note, [], { voice, waiting });
      if (waitingId) refileNote(id, note, waiting);
      const made = newNames.map((name) => addPerson({ name }, id));
      linkNote(id, [...people, ...made]);
      return { noteId: id, added: made };
    });
    if (waitingId) return leave();
    setStep({ at: 'saved', waiting, receipt: { noteId, people: getNote(noteId)!.people, added, birthdays: [], reopened: null } });
  };

  const back = () => {
    if (step.at === 'check' || step.at === 'people' || step.at === 'ask') return setStep({ at: 'write', busy: false });
    if (step.at === 'write' && step.busy) {
      request.current?.abort();
      return setStep({ at: 'write', busy: false });
    }
    if (step.at === 'write' && note && note !== saved.trim()) {
      return Alert.alert('Leave this note?', waitingId ? 'What you changed won’t be saved.' : 'What you wrote won’t be saved.', [
        { text: 'Keep writing', style: 'cancel' },
        { text: 'Leave', style: 'destructive', onPress: leave },
      ]);
    }
    leave();
  };

  const latestBack = useRef(back);
  useEffect(() => {
    latestBack.current = back;
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      latestBack.current();
      return true;
    });
    return () => {
      sub.remove();
      request.current?.abort();
    };
  }, []);

  return (
    <Screen>
      {step.at === 'write' ? (
        <Write text={text} onText={setText} onVoice={() => setVoice(true)} about={about} speak={speakFirst} onSpeaking={() => setSpeakFirst(false)} busy={step.busy} onClose={back} onNext={next} />
      ) : step.at === 'ask' ? (
        <AskFirst
          onBack={back}
          onAnswer={(yes) => {
            setSetting('ai', yes ? 'yes' : 'no');
            void sort();
          }}
        />
      ) : step.at === 'check' ? (
        <Check note={note} groups={step.groups} mentioned={step.mentioned} onBack={back} onKeep={keep} />
      ) : step.at === 'people' ? (
        <ChoosePeople why={step.why} mentioned={step.mentioned} likely={step.likely} onBack={back} onRetry={step.why === 'off' || step.why === 'none' ? undefined : () => void sort()} onKeep={keepForLater} />
      ) : (
        <Saved
          receipt={step.receipt}
          waiting={step.waiting}
          onDone={leave}
          onAnother={() => {
            askForNotifications();
            router.replace('/note');
          }}
          onUndo={() => {
            undoKeep(step.receipt);
            dated.current = false;
            setStep({ at: 'write', busy: false });
          }}
        />
      )}
    </Screen>
  );
};
