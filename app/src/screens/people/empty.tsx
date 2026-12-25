import { useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useRouter } from '@/hooks/use-router';
import { Button } from '@/components/button';
import { Scroll } from '@/components/scroll';
import { seating, Sofa } from '@/components/sofa';
import { Squish } from '@/components/squish';
import { Text } from '@/components/text';
import { cushionPath } from '@/utils/cushion-path';

export const EmptyPeople = () => {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const sofa = Math.min(width * 0.76, 330);
  const [seat] = seating(1, sofa, [0, 136]);
  return (
    <Scroll contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 28, gap: 24, alignItems: 'center' }}>
      <Sofa width={sofa}>
        <Squish onPress={() => router.push('/note')} accessibilityLabel="Add a note" style={{ position: 'absolute', left: seat.x, top: seat.y }}>
          <Svg width={seat.size} height={seat.size * 0.9} viewBox="0 0 120 108" fill="none">
            <Path d={cushionPath(2, 2, 116, 104, 1.2)} fill="#FFFFFF" fillOpacity={0.14} stroke="#FFD65C" strokeWidth={3} strokeDasharray={[8, 7]} strokeLinecap="round" />
            <Path d="M60 40v28M46 54h28" stroke="#FFD65C" strokeWidth={6} strokeLinecap="round" />
          </Svg>
        </Squish>
      </Sofa>
      <View style={{ gap: 6 }}>
        <Text v="heading" center>There’s room on the sofa</Text>
        <Text center color="soft">Say something about a friend and they’ll get their own cushion.</Text>
      </View>
      <View style={{ alignSelf: 'stretch', gap: 10 }}>
        <Button title="Add a note" icon="pencil" onPress={() => router.push('/note')} />
        <Button title="Add a friend" kind="quiet" icon="plus" onPress={() => router.push('/person/edit')} />
      </View>
    </Scroll>
  );
};
