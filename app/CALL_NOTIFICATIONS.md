# Native incoming call setup

Buddy now uses CallKit on iOS and Android Core-Telecom for the lock-screen incoming-call UI. The native push is sent directly to APNs VoIP on iOS and FCM data messaging on Android. Keep `call-ringtone.wav` available to the native config plugin.

## Android

1. In Firebase, add an Android app whose package name matches `expo.android.package` in `app.json` (`com.anonymous.buddy` in this project).
2. Download its `google-services.json` into this `app/` directory. Do not commit that file. `app.config.js` enables Firebase automatically when the file exists.
3. Enable Firebase Cloud Messaging for that Firebase project and set the same service account JSON on the backend as `FIREBASE_SERVICE_ACCOUNT_JSON`.
4. Build and install a new native app. Core-Telecom needs Android 8 or later; the config sets min SDK 26. Android 14 and later may require the user to allow full-screen call notifications in system settings.

## iOS

1. Use the Apple Developer account for the app bundle ID (`IOS_BUNDLE_ID`, default `com.anonymous.buddy`) and enable Push Notifications and Background Modes → Voice over IP for that app identifier.
2. Create an APNs authentication key and set `APNS_VOIP_KEY_ID`, `APNS_TEAM_ID`, `APNS_VOIP_PRIVATE_KEY`, and the same `IOS_BUNDLE_ID` on the backend. Store the private key as a protected secret; preserve its newlines (or encode them as `\\n`).
3. Set `APNS_VOIP_HOST=sandbox` for a development-signed app; use `production` (or omit the variable) for App Store/TestFlight builds.
4. Build and install a new native app on a real iPhone. The iOS system call interface is not available in the simulator.

## Backend and rebuild

Set `FIREBASE_SERVICE_ACCOUNT_JSON` to the Firebase service-account JSON on the backend for Android FCM. Do not commit credentials. Apply the new Prisma migration before deploying the backend:

Set `EXPO_PUBLIC_EAS_PROJECT_ID` in the native build environment as well if you want Expo push notifications as a fallback (including the missed-call notification). `app.config.js` copies it into `extra.eas.projectId`.

```sh
cd ../backend
npx prisma migrate deploy
```

Then make a new EAS/native build for each platform. Expo Go and an existing installed app do not include the native call module. Users need to open the new app once, sign in, and allow notifications so its native call push token can register. The ordinary Expo notification remains as a fallback when native push credentials are unavailable.
