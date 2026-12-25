import { Column, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type ComingUpWidgetProps = {
  /** Up to three lines, soonest first. */
  items: { title: string; when: string }[];
  /** Names stay off the home screen when the person asked for that. */
  empty: string;
};

const ComingUpWidget = (props: ComingUpWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const dark = environment.colorScheme === 'dark';
  const bg = dark ? '#262A66' : '#FFD65C';
  const ink = dark ? '#FFFFFF' : '#20234F';
  const items = props.items ?? [];
  return (
    <Column modifiers={[fillMaxSize(), background(bg), cornerRadius(24), paddingAll(16)]}>
      <Text color={ink} style={{ fontSize: 18, fontWeight: '700' }}>
        Coming up
      </Text>
      <Spacer modifiers={[height(8)]} />
      {items.length === 0 ? (
        <Text color={ink} style={{ fontSize: 14 }}>
          {props.empty ?? 'Nothing coming up.'}
        </Text>
      ) : (
        items.map((item, i) => (
          <Column key={String(i)} modifiers={[fillMaxWidth()]}>
            <Row>
              <Text color={ink} maxLines={1} style={{ fontSize: 14 }}>
                {item.when + '  ' + item.title}
              </Text>
            </Row>
            <Spacer modifiers={[height(6)]} />
          </Column>
        ))
      )}
    </Column>
  );
};

export default createWidget<ComingUpWidgetProps>('ComingUp', ComingUpWidget, { items: [], empty: 'Nothing coming up.' });
