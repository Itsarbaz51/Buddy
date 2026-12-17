# Native incoming call setup

Buddy now uses CallKit on iOS and Android Core-Telecom for the lock-screen incoming-call UI. The native push is sent directly to APNs VoIP on iOS and FCM data messaging on Android. Keep `call-ringtone.wav` available to the native config plugin.

## Android

1. Open [Firebase Console](https://console.firebase.google.com/), create/select the Buddy project, then add an Android app with package name `com.anonymous.buddy` (from `expo.android.package` in `app.json`).
2. In the Firebase project, open **Project settings → Your apps → Android app**, download `google-services.json`, and place it at `app/google-services.json`. Do not commit this file. `app.config.js` detects it and adds it to the Android build.
3. In **Project settings → Service accounts**, generate a private key JSON. In the linked Google Cloud project's **IAM**, grant that service account **Firebase Cloud Messaging API Admin** (`roles/firebasecloudmessaging.admin`). Store the entire JSON securely as the backend environment variable `FIREBASE_SERVICE_ACCOUNT_JSON` (single-line JSON is easiest). Do not put this private key in the app or commit it.
4. Make sure the Firebase Cloud Messaging API is enabled for the Firebase project's linked Google Cloud project.
5. Build and install a new native Android app. Core-Telecom needs Android 8 or later; this app sets min SDK 26. Android 14 and later may require the user to allow full-screen call notifications in system settings.

On first launch, the app requests notification, microphone, camera, photo-library, and foreground-location permissions. Push tokens are registered after the customer signs in. If a permission is denied, the app still opens; the user can enable it later in Android Settings.

## iOS

1. Use the Apple Developer account for the app bundle ID (`IOS_BUNDLE_ID`, default `com.anonymous.buddy`) and enable Push Notifications and Background Modes → Voice over IP for that app identifier.
2. Create an APNs authentication key and set `APNS_VOIP_KEY_ID`, `APNS_TEAM_ID`, `APNS_VOIP_PRIVATE_KEY`, and the same `IOS_BUNDLE_ID` on the backend. Store the private key as a protected secret; preserve its newlines (or encode them as `\\n`).
3. Set `APNS_VOIP_HOST=sandbox` for a development-signed app; use `production` (or omit the variable) for App Store/TestFlight builds.
4. Build and install a new native app on a real iPhone. The iOS system call interface is not available in the simulator.

## Backend and rebuild

Set `FIREBASE_SERVICE_ACCOUNT_JSON` to the Firebase service-account JSON on the backend for Android FCM. Do not commit credentials. Apply the new Prisma migrations before deploying the backend:

Set `EXPO_PUBLIC_EAS_PROJECT_ID` in the native build environment as well if you want Expo push notifications as a fallback (including the missed-call notification). `app.config.js` copies it into `extra.eas.projectId`.

```sh
cd ../backend
npx prisma migrate deploy
```

Then make a new EAS/native build for each platform. Expo Go and an existing installed app do not include the native call module. Users need to open the new app once, sign in, and allow notifications so its native call push token can register. The ordinary Expo notification remains as a fallback when native push credentials are unavailable.
