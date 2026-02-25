import React, { useState } from "react";
import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { useOAuth } from "@clerk/clerk-expo";
import { Bookmark } from "lucide-react-native";
import * as WebBrowser from "expo-web-browser";
import { useRouter } from "expo-router";

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const { startOAuthFlow } = useOAuth({ strategy: "oauth_google" });
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async () => {
    setIsLoading(true);
    try {
      const { createdSessionId, setActive } = await startOAuthFlow();
      if (createdSessionId) {
        await setActive({ session: createdSessionId });
        router.replace("/(drawer)");
      }
    } catch (error) {
      console.error("Login failed:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-background items-center justify-center p-6">
      <View className="items-center mb-12">
        <View className="w-20 h-20 bg-primary rounded-3xl items-center justify-center mb-6 shadow-xl shadow-black/20">
          <Bookmark size={40} color="#ffffff" />
        </View>
        <Text className="text-4xl font-bold text-foreground tracking-tight">Rendium</Text>
        <Text className="text-muted-foreground mt-2 text-center text-base">
          Save everything, read everywhere.
        </Text>
      </View>

      <View className="w-full space-y-4">
        <TouchableOpacity
          onPress={handleLogin}
          disabled={isLoading}
          className="w-full bg-foreground h-14 rounded-2xl flex-row items-center justify-center space-x-3 active:opacity-90"
        >
          {isLoading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text className="text-background font-bold text-lg">Continue with Google</Text>
          )}
        </TouchableOpacity>

        <Text className="text-xs text-muted-foreground text-center mt-6 px-8">
          By continuing, you agree to our Terms of Service and Privacy Policy.
        </Text>
      </View>

      <View className="absolute bottom-12 items-center">
        <Text className="text-muted-foreground/50 text-xs font-medium tracking-widest uppercase">
          Clean & Minimalist
        </Text>
      </View>
    </View>
  );
}
