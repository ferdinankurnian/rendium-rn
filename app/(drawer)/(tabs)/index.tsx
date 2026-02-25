import React, { useState, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TouchableOpacity,
  ScrollView,
  PanResponder,
} from "react-native";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { BookmarkCard } from "@/components/BookmarkCard";
import { Search, Plus, X, Check, Folder, Link2, LayoutGrid, List } from "lucide-react-native";
import { useColorScheme } from "nativewind";
import { useNavigation } from "expo-router";
import { DrawerActions } from "@react-navigation/native";
import { Id } from "@/convex/_generated/dataModel";
import { useUIStore } from "@/store/ui-store";

export default function HomeScreen() {
  const navigation = useNavigation();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const [searchQuery, setSearchQuery] = useState("");
  const { viewMode, setViewMode } = useUIStore();

  // PanResponder untuk swipe buka drawer dari mana aja di layar
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        // Detect swipe dari kiri ke kanan (dx > 50) dan horizontal (abs(dx) > abs(dy))
        return (
          gestureState.dx > 50 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy * 2)
        );
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > 100) {
          // Swipe cukup panjang, buka drawer
          navigation.dispatch(DrawerActions.openDrawer());
        }
      },
    }),
  ).current;
  const realBookmarks = useQuery(api.bookmarks.list);
  const folders = useQuery(api.folders.list) || [];
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [selectedFolder, setSelectedFolder] = useState<
    Id<"folders"> | undefined
  >(undefined);
  const [isSaving, setIsSaving] = useState(false);
  const createBookmark = useMutation(api.bookmarks.create);

  // Dummy data buat preview design ko
  const dummyBookmarks = [
    {
      _id: "1",
      title: "Shadcn UI - Beautifully designed components",
      url: "https://ui.shadcn.com",
      ogImage: "https://ui.shadcn.com/og.jpg",
      createdAt: Date.now(),
    },
    {
      _id: "2",
      title: "Tailwind CSS v4.0 - The future of CSS",
      url: "https://tailwindcss.com",
      ogImage: "https://tailwindcss.com/api/og",
      createdAt: Date.now(),
    },
    {
      _id: "3",
      title: "Lucide React Native Icons",
      url: "https://lucide.dev",
      createdAt: Date.now(),
    },
    {
      _id: "4",
      title: "Expo Router - File-based routing for Native",
      url: "https://expo.github.io/router",
      ogImage: "https://docs.expo.dev/static/images/og.png",
      createdAt: Date.now(),
    },
  ];

  const bookmarks = realBookmarks || dummyBookmarks;

  const filteredBookmarks = bookmarks.filter(
    (b) =>
      b.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.url.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const handleSave = async () => {
    if (!url) return;
    setIsSaving(true);
    try {
      await createBookmark({
        url,
        title: title || undefined,
        pinned: false,
        folderId: selectedFolder,
      });
      setModalVisible(false);
      setUrl("");
      setTitle("");
      setSelectedFolder(undefined);
    } catch (e) {
      console.error("Failed to save bookmark:", e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setModalVisible(false);
    setUrl("");
    setTitle("");
    setSelectedFolder(undefined);
  };

  if (!bookmarks && !refreshing) {
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="large" color="#18181b" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-background" {...panResponder.panHandlers}>
      <View className="px-4 py-4 border-b border-border bg-background">
        <View className="flex-row items-center bg-muted rounded-full px-4 py-1 border border-border">
          <Search size={18} color={isDark ? "#ffffff" : "#18181b"} />
          <TextInput
            placeholder="Search bookmarks..."
            className="flex-1 ml-2 text-foreground"
            placeholderTextColor="#71717a"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          <TouchableOpacity
            onPress={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')}
            className="p-2 ml-2"
          >
            {viewMode === 'list' ? (
              <LayoutGrid size={18} color={isDark ? "#ffffff" : "#18181b"} />
            ) : (
              <List size={18} color={isDark ? "#ffffff" : "#18181b"} />
            )}
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={filteredBookmarks}
        keyExtractor={(item) => item._id}
        numColumns={viewMode === 'grid' ? 2 : 1}
        key={viewMode}
        renderItem={({ item }) => <BookmarkCard bookmark={item} viewMode={viewMode} />}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#18181b"
          />
        }
        ListEmptyComponent={() => (
          <View className="mt-20 items-center justify-center px-10">
            <Text className="text-foreground font-semibold text-lg text-center">
              {searchQuery ? "No bookmarks found" : "No bookmarks yet"}
            </Text>
            <Text className="text-muted-foreground text-center mt-2">
              {searchQuery
                ? "Try searching for something else or clear the filter."
                : "Add your first bookmark to get started!"}
            </Text>
          </View>
        )}
      />

      {/* Floating Action Button */}
      <TouchableOpacity
        onPress={() => setModalVisible(true)}
        className="absolute bottom-6 right-6"
      >
        <View
          className="bg-primary w-14 h-14 rounded-full items-center justify-center"
          style={{
            elevation: 5,
            shadowColor: isDark ? "#000000" : "#000000",
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: isDark ? 0.4 : 0.2,
            shadowRadius: 8,
          }}
        >
          <Plus size={24} color={isDark ? "#09090b" : "#ffffff"} />
        </View>
      </TouchableOpacity>

      {/* Add Bookmark Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={handleClose}
      >
        <View className="flex-1 bg-background">
          <View className="flex-row items-center justify-between px-4 py-4 border-b border-border pt-12">
            <TouchableOpacity onPress={handleClose}>
              <X size={24} color={isDark ? "#fafafa" : "#18181b"} />
            </TouchableOpacity>
            <Text className="text-lg font-bold text-foreground">
              Add Bookmark
            </Text>
            <TouchableOpacity onPress={handleSave} disabled={isSaving || !url}>
              {isSaving ? (
                <ActivityIndicator
                  size="small"
                  color={isDark ? "#fafafa" : "#18181b"}
                />
              ) : (
                <Check
                  size={24}
                  color={url ? (isDark ? "#fafafa" : "#18181b") : "#71717a"}
                />
              )}
            </TouchableOpacity>
          </View>

          <ScrollView className="flex-1 p-4">
            <View className="mb-6">
              <Text className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                URL *
              </Text>
              <TextInput
                className="bg-card p-4 rounded-xl border border-border text-foreground"
                placeholder="https://example.com"
                placeholderTextColor="#71717a"
                value={url}
                onChangeText={setUrl}
                autoCapitalize="none"
                keyboardType="url"
              />
            </View>

            <View className="mb-6">
              <Text className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Title (optional)
              </Text>
              <TextInput
                className="bg-card p-4 rounded-xl border border-border text-foreground"
                placeholder="Custom title"
                placeholderTextColor="#71717a"
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View className="mb-6">
              <Text className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Folder
              </Text>
              <View className="flex-row flex-wrap gap-2">
                <TouchableOpacity
                  onPress={() => setSelectedFolder(undefined)}
                  className={`px-4 py-2 rounded-full border ${!selectedFolder ? "bg-primary border-primary" : "bg-card border-border"}`}
                >
                  <Text
                    className={
                      !selectedFolder
                        ? "text-primary-foreground font-medium"
                        : "text-foreground font-medium"
                    }
                  >
                    None
                  </Text>
                </TouchableOpacity>
                {folders.map((folder: any) => (
                  <TouchableOpacity
                    key={folder._id}
                    onPress={() => setSelectedFolder(folder._id)}
                    className={`flex-row items-center px-4 py-2 rounded-full border ${selectedFolder === folder._id ? "bg-primary border-primary" : "bg-card border-border"}`}
                  >
                    <Folder
                      size={14}
                      color={
                        selectedFolder === folder._id ? "#ffffff" : "#71717a"
                      }
                    />
                    <Text
                      className={`ml-1 ${selectedFolder === folder._id ? "text-primary-foreground font-medium" : "text-foreground font-medium"}`}
                    >
                      {folder.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
