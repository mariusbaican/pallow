/**
 * app.json holds the settings. The phone app and the server that sorts notes are built apart:
 * the server uses only its own routes, and a finished app carries no server.
 * While developing, `npx expo start` runs both together.
 */
module.exports = ({ config }) => {
  if (process.env.PALLOW_BUILD === 'server') return { ...config, plugins: [['expo-router', { root: './src/server/routes' }]] };
  if (process.env.NODE_ENV === 'production') return { ...config, web: { ...config.web, output: 'single' } };
  return config;
};
