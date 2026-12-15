const appConfig = require("./app.json").expo;

module.exports = ({ config }) => {
  const plugins = [...(appConfig.plugins || [])];
  const mapsApiKey = process.env.GOOGLE_MAPS_API_KEY;
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;

  if (mapsApiKey) {
    plugins.push([
      "react-native-maps",
      { androidGoogleMapsApiKey: mapsApiKey },
    ]);
  }

  return {
    ...config,
    ...appConfig,
    extra: {
      ...(appConfig.extra || {}),
      ...(projectId ? { eas: { ...(appConfig.extra?.eas || {}), projectId } } : {}),
    },
    plugins,
  };
};
