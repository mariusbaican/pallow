import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Input } from '@/components/input';
import { Patch } from '@/components/patch';
import { Press } from '@/components/press';
import { Card, Line } from '@/components/screen';
import { Text } from '@/components/text';
import { useTheme } from '@/theme';
import { FIELD, QUICK, SECTION_OF, SECTIONS, type Field } from '@/utils/fields';
import { findKinds, type Kind } from '@/utils/find-kind';

const FEW = 8;

type Props = {
  /** What this friend already has, where only one fits: a job, a home. It isn't offered again, only found by searching. */
  taken: Map<Field, string>;
  /** Names you've made up before, most used first. */
  own: string[];
  onPick: (kind: Kind) => void;
};

const nameOf = (k: Kind) => k.label ?? FIELD[k.field].label;

/** What kind of detail is it? Search for one, tap a likely one, or make your own. */
export const KindPicker = ({ taken, own, onPick }: Props) => {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [all, setAll] = useState(false);
  const { kinds, create } = findKinds(query, own);
  const searching = !!query.trim();
  const free = (f: Field) => !taken.has(f);

  const tile = (k: Kind) => (
    <Press key={`${k.field}-${k.label}`} accessibilityLabel={nameOf(k)} onPress={() => onPick(k)} style={[styles.tile, { backgroundColor: theme.cloth[SECTION_OF[k.field]].bg }]}>
      <Patch size={26} icon={FIELD[k.field].icon} color={theme.cloth[SECTION_OF[k.field]].patch} />
      <Text v="strong" style={{ fontSize: 15.5 }}>{nameOf(k)}</Text>
    </Press>
  );

  const quick: Kind[] = [
    ...own.slice(0, 2).map((label) => ({ field: 'other' as const, label })),
    ...QUICK.filter(free).map((field) => ({ field, label: null })),
  ].slice(0, FEW);

  return (
    <View style={{ gap: 18 }}>
      <View>
      <Input
        style={{ paddingLeft: 50 }}
        value={query}
        onChangeText={setQuery}
        placeholder="Search, or name your own"
        accessibilityLabel="What do you want to add?"
        autoCorrect={false}
        returnKeyType="done"
        maxLength={30}
        onSubmitEditing={() => {
          if (kinds[0]) onPick(kinds[0]);
          else if (create) onPick({ field: 'other', label: create });
        }}
      />
      <View pointerEvents="none" style={styles.glass}><Icon name="search" color={theme.soft} size={21} /></View>
      </View>
      {searching ? (
        <Card>
          {kinds.slice(0, FEW).map((k, i) => {
            const now = k.label ? null : taken.get(k.field);
            return (
              <View key={`${k.field}-${k.label}`}>
                {i ? <Line inset={74} /> : null}
                <Press row tint={theme.wash} accessibilityLabel={now ? `${nameOf(k)}, now ${now}` : nameOf(k)} onPress={() => onPick(k)} style={styles.row}>
                  <Patch icon={FIELD[k.field].icon} color={theme.cloth[SECTION_OF[k.field]].patch} />
                  <View style={{ flex: 1 }}>
                    <Text v="strong">{nameOf(k)}</Text>
                    {now ? <Text v="small" numberOfLines={1}>Now: {now}</Text> : null}
                  </View>
                </Press>
              </View>
            );
          })}
          {create ? (
            <View>
              {kinds.length ? <Line inset={74} /> : null}
              <Press row tint={theme.wash} accessibilityLabel={`Create ${create}`} onPress={() => onPick({ field: 'other', label: create })} style={styles.row}>
                <View style={[styles.plus, { backgroundColor: theme.primary }]}><Icon name="plus" color={theme.onPrimary} size={21} weight={2.6} /></View>
                <Text v="strong" style={{ flex: 1 }}>Create “{create}”</Text>
              </Press>
            </View>
          ) : null}
        </Card>
      ) : (
        <>
          <View style={styles.tiles}>{quick.map(tile)}</View>
          {all ? (
            <>
              {own.length ? (
                <View style={{ gap: 10 }}>
                  <Text v="heading">Your own</Text>
                  <View style={styles.tiles}>{own.map((label) => tile({ field: 'other', label }))}</View>
                </View>
              ) : null}
              {SECTIONS.map((s) => (
                <View key={s.key} style={{ gap: 10 }}>
                  <Text v="heading">{s.title}</Text>
                  <View style={styles.tiles}>{s.fields.filter(free).map((field) => tile({ field, label: null }))}</View>
                </View>
              ))}
            </>
          ) : (
            <Button title="See all" kind="quiet" icon="down" onPress={() => setAll(true)} style={{ minHeight: 48 }} />
          )}
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  glass: { position: 'absolute', left: 17, top: 0, bottom: 0, justifyContent: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 46, borderRadius: 15, paddingLeft: 10, paddingRight: 15, paddingVertical: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 9, minHeight: 60 },
  plus: { width: 42, height: 39, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
});
