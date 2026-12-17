import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { getRecordingPermissionsAsync, requestRecordingPermissionsAsync } from "expo-audio";
import { Platform } from "react-native";

const STARTUP_PERMISSIONS_KEY = "buddy.startupPermissionsRequested.v1";
let startupPermissionsPromise;

const requestIfNeeded = async (getPermission, requestPermission) => {
  try {
    const current = await getPermission();
    if (current?.status !== "granted") await requestPermission();
  } catch (error) {
    console.warn("Startup permission request failed:", error?.message || error);
  }
};

const runStartupPermissionRequests = async () => {
  if (Platform.OS === "web") return;

  try {
    if (await AsyncStorage.getItem(STARTUP_PERMISSIONS_KEY)) return;
  } catch {
    // Continue with permission requests if local storage is unavailable.
  }

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("calls", {
      name: "Incoming calls",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 650, 400, 650, 1000],
      sound: "call-ringtone.wav",
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      showBadge: true,
    }).catch(() => {});
  }

  await requestIfNeeded(
    Notifications.getPermissionsAsync,
    () => Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: true },
    }),
  );
  await requestIfNeeded(
    getRecordingPermissionsAsync,
    requestRecordingPermissionsAsync,
  );
  await requestIfNeeded(
    ImagePicker.getCameraPermissionsAsync,
    ImagePicker.requestCameraPermissionsAsync,
  );
  await requestIfNeeded(
    ImagePicker.getMediaLibraryPermissionsAsync,
    ImagePicker.requestMediaLibraryPermissionsAsync,
  );
  await requestIfNeeded(
    Location.getForegroundPermissionsAsync,
    Location.requestForegroundPermissionsAsync,
  );

  await AsyncStorage.setItem(STARTUP_PERMISSIONS_KEY, "done").catch(() => {});
};

export const requestStartupPermissions = () => {
  startupPermissionsPromise ||= runStartupPermissionRequests();
  return startupPermissionsPromise;
};
