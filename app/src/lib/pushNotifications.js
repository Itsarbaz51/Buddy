import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import apiClient from "./apiClient";

const TOKEN_STORAGE_KEY = "buddy.expoPushToken";
const NATIVE_CALL_TOKEN_STORAGE_KEY = "buddy.nativeCallPushToken";

export const hasRegisteredCallPushToken = async () =>
  Boolean(await AsyncStorage.getItem(TOKEN_STORAGE_KEY));

const getProjectId = () =>
  process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
  Constants.easConfig?.projectId ||
  Constants.expoConfig?.extra?.eas?.projectId;

export const registerCallPushNotifications = async () => {
  if (Platform.OS === "web") return null;
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("calls", {
      name: "Incoming calls",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 650, 400, 650, 1000],
      sound: "call-ringtone.wav",
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      showBadge: true,
    });
  }

  let permission = await Notifications.getPermissionsAsync();
  if (permission.status !== "granted") {
    permission = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowSound: true, allowBadge: true },
    });
  }
  if (permission.status !== "granted") return null;

  const projectId = getProjectId();
  if (!projectId) {
    console.warn("Remote call notifications need EXPO_PUBLIC_EAS_PROJECT_ID; local call alerts remain enabled.");
    return null;
  }

  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await apiClient.post("/notifications/expo-token", { token });
  await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
  return token;
};

export const unregisterCallPushNotifications = async () => {
  const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  const nativeToken = await AsyncStorage.getItem(NATIVE_CALL_TOKEN_STORAGE_KEY);
  const requests = [];
  if (token) {
    requests.push(apiClient.post("/notifications/expo-token/unsubscribe", { token }));
  }
  if (nativeToken) {
    requests.push(apiClient.post("/notifications/call-token/unsubscribe", JSON.parse(nativeToken)));
  }
  await Promise.allSettled(requests);
  await AsyncStorage.multiRemove([
    ...(token ? [TOKEN_STORAGE_KEY] : []),
    ...(nativeToken ? [NATIVE_CALL_TOKEN_STORAGE_KEY] : []),
  ]);
};

export const registerNativeCallPushToken = async ({ token, type }) => {
  if (!token || !type) return null;
  const storedToken = { token, tokenType: type };
  await apiClient.post("/notifications/call-token", storedToken);
  await AsyncStorage.setItem(NATIVE_CALL_TOKEN_STORAGE_KEY, JSON.stringify(storedToken));
  return storedToken;
};
