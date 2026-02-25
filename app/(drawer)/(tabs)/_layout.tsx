import React from "react";
import { Tabs, useNavigation } from "expo-router";
import { Settings, Menu, BookOpen } from "lucide-react-native";
import { TouchableOpacity, View } from "react-native";
import { useColorScheme } from "nativewind";
import { DrawerNavigationProp } from "@react-navigation/drawer";
import { vars } from "nativewind";

// Theme colors synced with CSS variables in global.css
const themes = {
  light: vars({
    "--tab-bg": "#ffffff",
    "--tab-border": "#e4e4e7",
    "--header-bg": "#ffffff",
    "--text": "#000000",
    "--text-muted": "#71717a",
  }),
  dark: vars({
    "--tab-bg": "#09090b",
    "--tab-border": "#27272a",
    "--header-bg": "#09090b",
    "--text": "#ffffff",
    "--text-muted": "#a1a1aa",
  }),
};

export default function TabLayout() {
  const navigation = useNavigation<DrawerNavigationProp<any>>();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const theme = isDark ? themes.dark : themes.light;

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: isDark ? "#ffffff" : "#000000",
        tabBarInactiveTintColor: isDark ? "#a1a1aa" : "#71717a",
        tabBarStyle: {
          backgroundColor: isDark ? "#09090b" : "#ffffff",
          borderTopWidth: 1,
          borderTopColor: isDark ? "#27272a" : "#e4e4e7",
          paddingBottom: 8,
          height: 75,
          elevation: 0,
        },
        headerStyle: {
          backgroundColor: isDark ? "#09090b" : "#ffffff",
          elevation: 0,
          shadowOpacity: 0,
          borderBottomWidth: 1,
          borderBottomColor: isDark ? "#27272a" : "#e4e4e7",
        },
        headerTitleStyle: {
          fontWeight: "500",
          fontSize: 20,
          color: isDark ? "#ffffff" : "#000000",
        },
        headerLeft: () => (
          <TouchableOpacity
            onPress={() => navigation.openDrawer()}
            className="mx-4 p-2"
          >
            <Menu size={22} color={isDark ? "#ffffff" : "#000000"} />
          </TouchableOpacity>
        ),
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "All Bookmarks",
          tabBarLabel: "All Bookmarks",
          tabBarIcon: ({ color }) => <BookOpen size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarLabel: "Settings",
          tabBarIcon: ({ color }) => <Settings size={22} color={color} />,
        }}
      />
    </Tabs>
  );
}
