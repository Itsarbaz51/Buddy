const appConfig = require("./app.json").expo;

module.exports = ({ config }) => {
  const plugins = [...(appConfig.plugins || [])];
  const mapsApiKey = process.env.GOOGLE_MAPS_API_KEY;

  if (mapsApiKey) {
    plugins.push([
      "react-native-maps",
      { androidGoogleMapsApiKey: mapsApiKey },
    ]);
  }

  return {
    ...config,
    ...appConfig,
    plugins,
  };
};
