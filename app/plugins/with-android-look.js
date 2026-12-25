const { withAndroidColors, withAndroidColorsNight, withAndroidManifest, withAndroidStyles, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

/** System pieces the app doesn't draw itself (dialogs, the moment before a page appears) in Pallow's colours. */
const LIGHT = { colorPrimary: '#262A66', dialog_card: '#FFFFFF', dialog_ink: '#20234F' };
const DARK = { colorPrimary: '#FFD65C', activityBackground: '#14163A', dialog_card: '#1F2250', dialog_ink: '#F3F3FC' };

const setAll = (colors) => (config) => {
  const list = (config.modResults.resources.color ??= []);
  for (const [name, value] of Object.entries(colors)) {
    const found = list.find((c) => c.$.name === name);
    if (found) found._ = value;
    else list.push({ $: { name }, _: value });
  }
  return config;
};

const ROUNDED = `<?xml version="1.0" encoding="utf-8"?>
<inset xmlns:android="http://schemas.android.com/apk/res/android" android:insetLeft="24dp" android:insetRight="24dp">
  <shape><solid android:color="@color/dialog_card" /><corners android:radius="24dp" /></shape>
</inset>
`;

module.exports = (config) => {
  // Android refuses plain http. It is only allowed in test builds that talk to a server on this computer.
  config = withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0].$;
    if (process.env.EXPO_PUBLIC_PALLOW_SERVER?.startsWith('http://')) app['android:usesCleartextTraffic'] = 'true';
    else delete app['android:usesCleartextTraffic'];
    return c;
  });
  config = withAndroidColors(config, setAll(LIGHT));
  config = withAndroidColorsNight(config, setAll(DARK));
  config = withAndroidStyles(config, (c) => {
    const styles = c.modResults.resources.style;
    const app = styles.find((s) => s.$.name === 'AppTheme');
    const set = (name, value) => {
      const item = app.item.find((i) => i.$.name === name);
      if (item) item._ = value;
      else app.item.push({ $: { name }, _: value });
    };
    set('colorAccent', '@color/colorPrimary');
    set('alertDialogTheme', '@style/PallowDialog');
    if (!styles.some((s) => s.$.name === 'PallowDialog')) {
      styles.push({
        $: { name: 'PallowDialog', parent: 'ThemeOverlay.AppCompat.Dialog.Alert' },
        item: [
          { $: { name: 'colorAccent' }, _: '@color/colorPrimary' },
          { $: { name: 'android:windowBackground' }, _: '@drawable/dialog_card' },
          { $: { name: 'android:textColorPrimary' }, _: '@color/dialog_ink' },
        ],
      });
    }
    return c;
  });
  return withDangerousMod(config, [
    'android',
    (c) => {
      const dir = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res/drawable');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, 'dialog_card.xml'), ROUNDED);

      // The widget: a picture for the widget list, and a redraw every few hours so passed days drop off.
      // expo-widgets writes this file, so this plugin has to come before it in app.json (later plugins run first).
      const res = path.join(dir, '..');
      fs.mkdirSync(path.join(res, 'drawable-nodpi'), { recursive: true });
      fs.copyFileSync(path.join(c.modRequest.projectRoot, 'assets/images/widget.png'), path.join(res, 'drawable-nodpi/widget_preview.png'));
      const info = fs.readdirSync(path.join(res, 'xml')).find((f) => fs.readFileSync(path.join(res, 'xml', f), 'utf8').includes('<appwidget-provider'));
      if (!info) throw new Error('The widget settings are missing. Is expo-widgets listed after with-android-look?');
      const file = path.join(res, 'xml', info);
      const xml = fs.readFileSync(file, 'utf8');
      fs.writeFileSync(
        file,
        xml.replace('android:updatePeriodMillis="0"', 'android:updatePeriodMillis="10800000"\n  android:previewImage="@drawable/widget_preview"')
      );
      return c;
    },
  ]);
};
