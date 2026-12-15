import AsyncStorage from "@react-native-async-storage/async-storage";

const ACCESS_TOKEN_KEY = "@buddy_access_token";

let inMemoryToken = null;

export const extractAccessTokenFromHeaders = (headers) => {
  if (!headers) return null;

  const rawSetCookie =
    headers["set-cookie"] ||
    headers["Set-Cookie"] ||
    (typeof headers.get === "function" ? headers.get("set-cookie") : null);

  if (!rawSetCookie) return null;

  const cookieStrings = Array.isArray(rawSetCookie)
    ? rawSetCookie
    : [String(rawSetCookie)];

  for (const entry of cookieStrings) {
    const match = entry.match(/accessToken=([^;]+)/);
    if (match && match[1]) {
      return decodeURIComponent(match[1]);
    }
  }

  return null;
};

export const loadAccessToken = async () => {
  if (inMemoryToken) return inMemoryToken;
  try {
    const stored = await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
    inMemoryToken = stored || null;
    return inMemoryToken;
  } catch {
    return null;
  }
};

export const saveAccessToken = async (token) => {
  inMemoryToken = token || null;
  try {
    if (token) {
      await AsyncStorage.setItem(ACCESS_TOKEN_KEY, token);
    } else {
      await AsyncStorage.removeItem(ACCESS_TOKEN_KEY);
    }
  } catch {
    // Keep in-memory token if storage fails
  }
};

export const clearAccessToken = async () => {
  inMemoryToken = null;
  try {
    await AsyncStorage.removeItem(ACCESS_TOKEN_KEY);
  } catch {
    // Ignore
  }
};

export const getAccessTokenSync = () => inMemoryToken;
