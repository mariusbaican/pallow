const { withAndroidColors, withAndroidColorsNight, withAndroidStyles, withDangerousMod } = require('expo/config-plugins');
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
      return c;
    },
  ]);
};
