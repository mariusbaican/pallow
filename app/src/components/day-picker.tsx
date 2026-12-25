import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';
import { addDays, formatDay, fromDay, inDays, toDay, today, weekday, type Day } from '@/utils/dates';

import { Chip } from './chip';
import { Text } from './text';

/** A few taps for the usual days, and a calendar for the rest. */
export const DayPicker = ({ day, onDay }: { day: Day; onDay: (day: Day) => void }) => {
  const theme = useTheme();
  const [calendar, setCalendar] = useState(false);
  const now = today();
  const quick = [['Tomorrow', addDays(now, 1)], ['In a week', addDays(now, 7)], ['In a month', addDays(now, 30)]] as const;
  return (
    <View style={{ gap: 10 }}>
      <View style={styles.chips}>
        {quick.map(([name, d]) => <Chip key={name} title={name} on={day === d} onPress={() => onDay(d)} />)}
        <Chip title="Pick a day" icon="calendar" on={!quick.some(([, d]) => d === day)} onPress={() => setCalendar(true)} />
      </View>
      <Text v="strong">{weekday(day)}, {formatDay(day)}<Text color="soft">  {inDays(day)}</Text></Text>
      {calendar ? (
        <DateTimePicker
          value={fromDay(day)}
          mode="date"
          presentation="dialog"
          minimumDate={new Date()}
          accentColor={theme.dark ? theme.butter : theme.indigo}
          onValueChange={(_, date) => { setCalendar(false); if (date) onDay(toDay(date)); }}
          onDismiss={() => setCalendar(false)}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({ chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 } });
