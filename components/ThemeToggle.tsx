import { useState, useEffect } from "react";
import { Pressable, Text, View } from "react-native";
import { colorScheme, useColorScheme } from "nativewind";
import { Sun, Moon, Monitor } from "lucide-react-native";

type Theme = "light" | "dark" | "system";

export function ThemeToggle() {
  const { colorScheme: currentScheme } = useColorScheme();
  const [theme, setTheme] = useState<Theme>("system");

  // Initialize from stored preference
  useEffect(() => {
    // NativeWind doesn't persist preference, you'd need AsyncStorage for that
    // For now, we just track the current state
  }, []);

  const themes: { key: Theme; icon: React.ReactNode; label: string }[] = [
    { key: "light", icon: <Sun size={20} />, label: "Light" },
    { key: "dark", icon: <Moon size={20} />, label: "Dark" },
    { key: "system", icon: <Monitor size={20} />, label: "System" },
  ];

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);
    colorScheme.set(newTheme);
  };

  return (
    <View className="flex-row gap-2">
      {themes.map(({ key, icon, label }) => (
        <Pressable
          key={key}
          onPress={() => handleThemeChange(key)}
          className={`flex-row items-center px-4 py-2 rounded-full border ${
            theme === key
              ? "bg-primary border-primary"
              : "bg-card border-border"
          }`}
        >
          <Text
            className={
              theme === key ? "text-primary-foreground" : "text-foreground"
            }
          >
            {icon}
          </Text>
          <Text
            className={`ml-2 font-medium ${
              theme === key
                ? "text-primary-foreground"
                : "text-foreground"
            }`}
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
