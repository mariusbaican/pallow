import { useRouter } from 'expo-router';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/button';
import { Sofa } from '@/components/sofa';
import { Text } from '@/components/text';

export const EmptyPeople = () => {
  const router = useRouter();
  const { width } = useWindowDimensions();
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 24, alignItems: 'center' }}>
      <Sofa width={Math.min(width * 0.6, 260)} />
      <View style={{ gap: 6 }}>
        <Text v="heading" center>There’s room on the sofa</Text>
        <Text center color="soft">Say something about a friend and they’ll get their own cushion.</Text>
      </View>
      <View style={{ alignSelf: 'stretch', gap: 10 }}>
        <Button title="Add a note" icon="pencil" onPress={() => router.push('/note')} />
        <Button title="Add a friend" kind="quiet" icon="plus" onPress={() => router.push('/person/edit')} />
      </View>
    </ScrollView>
  );
};
