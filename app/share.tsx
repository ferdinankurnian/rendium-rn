import React, { useEffect, useState } from "react";
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, ScrollView } from "react-native";
import { useShareIntent } from "expo-share-intent";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "expo-router";
import { X, Check, Bookmark, Folder } from "lucide-react-native";
import { Id } from "@/convex/_generated/dataModel";

export default function ShareScreen() {
  const { hasShareIntent, shareIntent, resetShareIntent } = useShareIntent();
  const router = useRouter();
  const createBookmark = useMutation(api.bookmarks.create);
  const folders = useQuery(api.folders.list) || [];

  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<Id<"folders"> | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (hasShareIntent && shareIntent.type === "text" && shareIntent.value) {
      // Extract URL from text if needed, but usually it's just the URL
      setUrl(shareIntent.value);
      // Try to set a placeholder title
      try {
        const hostname = new URL(shareIntent.value).hostname;
        setTitle(hostname);
      } catch {
        setTitle("New Bookmark");
      }
    }
  }, [hasShareIntent, shareIntent]);

  const handleSave = async () => {
    if (!url) return;
    setIsSaving(true);
    try {
      await createBookmark({
        url,
        title,
        pinned: false,
        folderId: selectedFolder,
      });
      resetShareIntent();
      router.replace("/(drawer)/(tabs)");
    } catch (e) {
      console.error("Failed to save bookmark:", e);
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    resetShareIntent();
    router.replace("/(drawer)/(tabs)");
  };

  if (!hasShareIntent && !isSaving) {
    return (
      <View className="flex-1 bg-background items-center justify-center p-6">
        <Text className="text-foreground text-center">No share intent found. Open this app from the share menu of another app.</Text>
        <TouchableOpacity onPress={handleClose} className="mt-4 bg-primary px-6 py-2 rounded-full">
          <Text className="text-primary-foreground font-bold">Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-4 py-6 border-b border-border pt-12">
        <TouchableOpacity onPress={handleClose}>
          <X size={24} className="text-foreground" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-foreground">Add to Rendium</Text>
        <TouchableOpacity onPress={handleSave} disabled={isSaving || !url}>
          {isSaving ? (
            <ActivityIndicator size="small" color="#18181b" />
          ) : (
            <Check size={24} className="text-primary" />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView className="flex-1 p-4">
        <View className="mb-6">
          <Text className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">URL</Text>
          <View className="bg-muted p-3 rounded-xl border border-border">
            <Text className="text-foreground" numberOfLines={2}>{url || "No URL found"}</Text>
          </View>
        </View>

        <View className="mb-6">
          <Text className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Title</Text>
          <TextInput
            className="bg-card p-4 rounded-xl border border-border text-foreground"
            placeholder="Bookmark Title"
            placeholderTextColor="#71717a"
            value={title}
            onChangeText={setTitle}
          />
        </View>

        <View className="mb-6">
          <Text className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Select Folder</Text>
          <View className="flex-row flex-wrap gap-2">
            <TouchableOpacity 
              onPress={() => setSelectedFolder(undefined)}
              className={`px-4 py-2 rounded-full border ${!selectedFolder ? 'bg-primary border-primary' : 'bg-card border-border'}`}
            >
              <Text className={!selectedFolder ? 'text-primary-foreground font-medium' : 'text-foreground font-medium'}>None</Text>
            </TouchableOpacity>
            {folders.map((folder: any) => (
              <TouchableOpacity 
                key={folder._id}
                onPress={() => setSelectedFolder(folder._id)}
                className={`flex-row items-center px-4 py-2 rounded-full border ${selectedFolder === folder._id ? 'bg-primary border-primary' : 'bg-card border-border'}`}
              >
                <Folder size={14} color={selectedFolder === folder._id ? '#ffffff' : '#71717a'} className="mr-2" />
                <Text className={`ml-1 ${selectedFolder === folder._id ? 'text-primary-foreground font-medium' : 'text-foreground font-medium'}`}>
                  {folder.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View className="mt-10 p-6 bg-accent/5 rounded-2xl items-center border border-dashed border-border">
          <Bookmark size={48} className="text-muted-foreground mb-4 opacity-20" />
          <Text className="text-muted-foreground text-center italic">
            &quot;Metadata (images, description) will be automatically fetched after saving.&quot;
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
