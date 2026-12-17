const appConfig = require("./app.json").expo;
const fs = require("node:fs");
const path = require("node:path");

module.exports = ({ config }) => {
  const plugins = [...(appConfig.plugins || []), [
    "expo-callkit-telecom",
    {
      sounds: ["./assets/call-ringtone.wav"],
      defaultRingtoneIos: "call-ringtone.wav",
      defaultRingtoneAndroid: "call-ringtone.wav",
      incomingCallTimeout: 45,
      supportsVideo: true,
      microphonePermission: "Buddy needs microphone access to make calls.",
      notificationStringsAndroid: {
        default: {
          incomingCall: "Buddy voice call",
          incomingVideoCall: "Buddy video call",
          answer: "Answer",
          decline: "Decline",
        },
      },
    },
  ]];
  const mapsApiKey = process.env.GOOGLE_MAPS_API_KEY;
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
  const iosBundleId = appConfig.ios?.bundleIdentifier || process.env.IOS_BUNDLE_ID || config.ios?.bundleIdentifier || "com.anonymous.buddy";
  const googleServicesPath = path.join(__dirname, "google-services.json");

  if (!projectId && !appConfig.extra?.eas?.projectId) {
    console.warn("EXPO_PUBLIC_EAS_PROJECT_ID is missing; Expo remote push fallback cannot register tokens.");
  }
  if (!fs.existsSync(googleServicesPath)) {
    console.warn("app/google-services.json is missing; Android native incoming-call push cannot register an FCM token.");
  }

  if (mapsApiKey) {
    plugins.push([
      "react-native-maps",
      { androidGoogleMapsApiKey: mapsApiKey },
    ]);
  }

  return {
    ...config,
    ...appConfig,
    ios: {
      ...appConfig.ios,
      bundleIdentifier: iosBundleId,
      deploymentTarget: "16.0",
    },
    android: {
      ...appConfig.android,
      ...(fs.existsSync(googleServicesPath) ? { googleServicesFile: "./google-services.json" } : {}),
    },
    extra: {
      ...(appConfig.extra || {}),
      ...(projectId ? { eas: { ...(appConfig.extra?.eas || {}), projectId } } : {}),
    },
    plugins,
  };
};
