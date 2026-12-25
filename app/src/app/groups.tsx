import { useState } from 'react';
import { View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { Button, IconButton } from '@/components/button';
import { Input } from '@/components/input';
import { Card, Line, Screen, TopBar } from '@/components/screen';
import { Scroll } from '@/components/scroll';
import { SettingRow } from '@/components/setting-row';
import { Text } from '@/components/text';
import { addGroup, deleteGroup, listGroups, renameGroup, type Group } from '@/db/queries';
import { useLive } from '@/hooks/use-live';
import { EDGE, useTheme } from '@/theme';
import { Alert } from '@/utils/alert';

export default function Groups() {
  const theme = useTheme();
  const groups = useLive(listGroups);
  const [editing, setEditing] = useState<Group | 'new' | null>(null);
  const [name, setName] = useState('');
  const save = () => {
    if (name.trim()) {
      if (editing === 'new') addGroup(name);
      else if (editing) renameGroup(editing.id, name);
    }
    setEditing(null);
  };
  const remove = (g: Group) =>
    Alert.alert(`Delete “${g.name}”?`, 'Your friends stay. Only the group goes.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { deleteGroup(g.id); setEditing(null); } },
    ]);
  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <TopBar title="Groups" right={editing && editing !== 'new' ? <IconButton name="trash" label="Delete group" color={theme.danger} onPress={() => remove(editing)} /> : undefined} />
        <Scroll contentContainerStyle={{ paddingHorizontal: EDGE, paddingVertical: 8, gap: 16 }} keyboardShouldPersistTaps="handled">
          {editing ? (
            <>
              <Input label="Group name" value={name} onChangeText={setName} autoFocus maxLength={30} placeholder="Climbing, work, family…" onSubmitEditing={save} returnKeyType="done" />
              <Button title="Save" disabled={!name.trim()} onPress={save} />
            </>
          ) : (
            <>
              {groups.length ? (
                <Card>
                  {groups.map((g, i) => (
                    <View key={g.id}>
                      {i ? <Line /> : null}
                      <SettingRow title={g.name} value={g.count === 1 ? '1 friend' : `${g.count} friends`} onPress={() => { setName(g.name); setEditing(g); }} />
                    </View>
                  ))}
                </Card>
              ) : (
                <Text color="soft">Groups help once there are many friends. Add someone to a group from their page.</Text>
              )}
              <Button title="New group" kind="quiet" icon="plus" onPress={() => { setName(''); setEditing('new'); }} />
            </>
          )}
        </Scroll>
      </KeyboardAvoidingView>
    </Screen>
  );
}
