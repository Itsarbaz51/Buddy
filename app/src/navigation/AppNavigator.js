import React from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import { COLORS } from "../theme/colors";

import LoginScreen from "../screens/auth/LoginScreen";
import RegisterScreen from "../screens/auth/RegisterScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";

import HomeScreen from "../screens/buddy/HomeScreen";
import BookingsScreen from "../screens/buddy/BookingsScreen";
import ConnectScreen from "../screens/buddy/ConnectScreen";
import ProfileScreen from "../screens/buddy/ProfileScreen";
import CompanionsScreen from "../screens/buddy/CompanionsScreen";
import CompanionDetailScreen from "../screens/buddy/CompanionDetailScreen";
import CompanionProfileScreen from "../screens/buddy/CompanionProfileScreen";
import AvailabilityScreen from "../screens/buddy/AvailabilityScreen";
import SubscriptionScreen from "../screens/buddy/SubscriptionScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function MainTabs() {
  const insets = useSafeAreaInsets();
  const { unreadMissedCallCount } = useSocket();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textMuted,
        tabBarStyle: {
          backgroundColor: COLORS.white,
          borderTopColor: COLORS.border,
          height: 58 + Math.max(insets.bottom, 6),
          paddingBottom: Math.max(insets.bottom, 6),
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: "700",
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = "home-outline";
          if (route.name === "HomeTab") {
            iconName = focused ? "home" : "home-outline";
          } else if (route.name === "BookingsTab") {
            iconName = focused ? "calendar" : "calendar-outline";
          } else if (route.name === "ConnectTab") {
            iconName = focused ? "call" : "call-outline";
          } else if (route.name === "ProfileTab") {
            iconName = focused ? "person" : "person-outline";
          }
          return <Ionicons name={iconName} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: "Home" }} />
      <Tab.Screen name="BookingsTab" component={BookingsScreen} options={{ title: "Bookings" }} />
      <Tab.Screen
        name="ConnectTab"
        component={ConnectScreen}
        options={{
          title: "Connect",
          tabBarBadge: unreadMissedCallCount > 0
            ? (unreadMissedCallCount > 99 ? "99+" : unreadMissedCallCount)
            : undefined,
          tabBarBadgeStyle: { backgroundColor: COLORS.red, color: COLORS.white, fontSize: 10 },
        }}
      />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: "Profile" }} />
    </Tab.Navigator>
  );
}

function SplashLoader() {
  return (
    <View style={styles.splash}>
      <View style={styles.heartBadge}>
        <Ionicons name="heart" size={32} color={COLORS.white} />
      </View>
      <Text style={styles.splashTitle}>Buddy</Text>
      <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: 14 }} />
    </View>
  );
}

export default function AppNavigator() {
  const { isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return <SplashLoader />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen name="CompanionsExplore" component={CompanionsScreen} />
            <Stack.Screen name="CompanionDetail" component={CompanionDetailScreen} />
            <Stack.Screen name="CompanionProfile" component={CompanionProfileScreen} />
            <Stack.Screen name="Availability" component={AvailabilityScreen} />
            <Stack.Screen name="Subscription" component={SubscriptionScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  heartBadge: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: COLORS.pink,
    alignItems: "center",
    justifyContent: "center",
  },
  splashTitle: {
    marginTop: 12,
    fontSize: 24,
    fontWeight: "900",
    color: COLORS.text,
  },
});
