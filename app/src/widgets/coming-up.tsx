import { Column, LazyColumn, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, openURL, padding, paddingAll, width } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';

export type ComingUpWidgetProps = {
  /** Soonest first. `gone` is when a birthday is over, in milliseconds; 0 for reminders, which stay until they're done. */
  items: { title: string; when: string; gone: number }[];
  /** Said when there is nothing to show. Names stay off the home screen when Pallow is locked. */
  empty: string;
};

const ComingUpWidget = (props: ComingUpWidgetProps, environment: WidgetEnvironment) => {
  'widget';
  const dark = environment.colorScheme === 'dark';
  const bg = dark ? '#262A66' : '#FFD65C';
  const ink = dark ? '#FFFFFF' : '#20234F';
  const now = Date.now();
  // The app may not have been opened for days, so yesterday's birthdays are left out here.
  const items = (props.items ?? []).filter((item) => !item.gone || item.gone > now).slice(0, 8);
  const open = openURL('pallow:///coming-up');
  return (
    <Column modifiers={[fillMaxSize(), background(bg), cornerRadius(24), paddingAll(16), open]}>
      <Text color={ink} style={{ fontSize: 18, fontWeight: '700' }}>
        Coming up
      </Text>
      <Spacer modifiers={[height(6)]} />
      {items.length === 0 ? (
        <Text color={ink} style={{ fontSize: 15 }}>
          {props.empty ?? 'Nothing coming up.'}
        </Text>
      ) : (
        <LazyColumn modifiers={[fillMaxWidth()]}>
          {items.map((item, i) => (
            <Row key={String(i)} modifiers={[fillMaxWidth(), padding(0, 4, 0, 4), open]}>
              <Text color={ink} maxLines={1} style={{ fontSize: 15, fontWeight: '700' }} modifiers={[width(88)]}>
                {item.when}
              </Text>
              <Text color={ink} maxLines={1} style={{ fontSize: 15 }}>
                {item.title}
              </Text>
            </Row>
          ))}
        </LazyColumn>
      )}
    </Column>
  );
};

export default createWidget<ComingUpWidgetProps>('ComingUp', ComingUpWidget, { items: [], empty: 'Nothing coming up.' });
