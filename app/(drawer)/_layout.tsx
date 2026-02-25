import { Drawer } from "expo-router/drawer";
import { DrawerContentScrollView } from "@react-navigation/drawer";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { useColorScheme } from "nativewind";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import {
  Folder,
  Settings,
  Home,
  Plus,
  X,
  Check,
  Trash2,
  ChevronRight,
  BookOpen,
} from "lucide-react-native";
import { useRouter, usePathname } from "expo-router";
import { Image as RNImage } from "react-native";
import { useState } from "react";
const FOLDER_COLORS = [
  { value: '', label: 'Default', bg: 'bg-gray-400', darkBg: 'bg-gray-500' },
  { value: 'red', label: 'Red', bg: 'bg-red-500', darkBg: 'bg-red-600' },
  { value: 'orange', label: 'Orange', bg: 'bg-orange-500', darkBg: 'bg-orange-600' },
  { value: 'yellow', label: 'Yellow', bg: 'bg-yellow-500', darkBg: 'bg-yellow-600' },
  { value: 'green', label: 'Green', bg: 'bg-green-500', darkBg: 'bg-green-600' },
  { value: 'blue', label: 'Blue', bg: 'bg-blue-500', darkBg: 'bg-blue-600' },
  { value: 'purple', label: 'Purple', bg: 'bg-purple-500', darkBg: 'bg-purple-600' },
  { value: 'pink', label: 'Pink', bg: 'bg-pink-500', darkBg: 'bg-pink-600' },
];

function getFolderColorClass(color: string | undefined, isDark: boolean) {
  const colorDef = FOLDER_COLORS.find(c => c.value === (color || ''));
  if (!colorDef) return isDark ? 'bg-gray-500' : 'bg-gray-400';
  return isDark ? colorDef.darkBg : colorDef.bg;
}

function CustomDrawerContent(props: any) {
  const realFolders = useQuery(api.folders.list);
  const dummyFolders = [
    { _id: "f1", name: "Design Inspiration", color: "purple" },
    { _id: "f2", name: "Coding Tutorials", color: "blue" },
    { _id: "f3", name: "Read Later", color: "orange" },
    { _id: "f4", name: "Work Project", color: "green" },
  ];
  const folders = realFolders || dummyFolders;

  const router = useRouter();
  const pathname = usePathname();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";
  const [modalVisible, setModalVisible] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [selectedColor, setSelectedColor] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const createFolder = useMutation(api.folders.create);

  const handleCreateFolder = async () => {
    if (!folderName.trim()) return;
    setIsSaving(true);
    try {
      await createFolder({ name: folderName.trim(), color: selectedColor || undefined });
      setModalVisible(false);
      setFolderName("");
      setSelectedColor("");
    } catch (e) {
      console.error("Failed to create folder:", e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setModalVisible(false);
    setFolderName("");
    setSelectedColor("");
  };

  return (
    <DrawerContentScrollView {...props} className="bg-white dark:bg-zinc-800">
      <View className="mb-4">
        <RNImage
          source={require("@/assets/images/rendium.png")}
          className="w-16 h-16"
          resizeMode="contain"
        />
      </View>

      <View className="flex-1 gap-2">
        <TouchableOpacity
          onPress={() => router.push("/(drawer)/(tabs)")}
          className={`flex-row items-center p-4 py-3 rounded-xl ${pathname.includes("(tabs)") || pathname === "/" ? "bg-muted" : ""}`}
        >
          <View className="w-8 h-8 rounded-lg items-center justify-center">
            <BookOpen size={18} color={isDark ? "#ffffff" : "#18181b"} />
          </View>
          <Text className="text-foreground text-lg ml-4">All Bookmarks</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.push("/(drawer)/trash")}
          className={`flex-row items-center p-4 py-3 rounded-xl ${pathname.includes("trash") ? "bg-muted" : ""}`}
        >
          <View className="w-8 h-8 rounded-lg items-center justify-center">
            <Trash2 size={18} color="#ef4444" />
          </View>
          <Text className="text-foreground text-lg ml-4">Trash</Text>
        </TouchableOpacity>

        <View>
          <View className="flex-row items-center justify-between px-4 mb-4">
            <Text className="text-xl font-semibold text-foreground">
              Folders
            </Text>
            <TouchableOpacity
              onPress={() => setModalVisible(true)}
              className="bg-muted p-3 rounded-full active:opacity-70"
            >
              <Plus size={18} color={isDark ? "#ffffff" : "#18181b"} />
            </TouchableOpacity>
          </View>

          <ScrollView className="px-4">
            {folders.map((folder: any) => (
              <TouchableOpacity
                key={folder._id}
                onPress={() => router.push(`/(drawer)/folder/${folder._id}`)}
                className="flex-row items-center p-4 py-3 rounded-xl mb-1 active:bg-zinc-100 dark:active:bg-zinc-800"
              >
                <View className={`w-2 h-2 rounded-full mr-4 ${getFolderColorClass(folder.color, isDark)}`} />
                <Text className="text-foreground text-lg ml-4">
                  {folder.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </View>

      {/* Create Folder Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={handleClose}
      >
        <View className="flex-1 bg-white dark:bg-zinc-950 pt-12">
          <View className="flex-row items-center justify-between px-4 py-4 border-b border-zinc-200 dark:border-zinc-800">
            <TouchableOpacity onPress={handleClose}>
              <X size={24} color={isDark ? "#ffffff" : "#18181b"} />
            </TouchableOpacity>
            <Text className="text-lg font-bold text-zinc-900 dark:text-white">
              New Folder
            </Text>
            <TouchableOpacity
              onPress={handleCreateFolder}
              disabled={isSaving || !folderName.trim()}
            >
              {isSaving ? (
                <ActivityIndicator
                  size="small"
                  className="text-zinc-900 dark:text-white"
                />
              ) : (
                <Check
                  size={24}
                  color={
                    folderName.trim()
                      ? isDark
                        ? "#fafafa"
                        : "#18181b"
                      : "#71717a"
                  }
                />
              )}
            </TouchableOpacity>
          </View>

          <View className="p-4">
            <Text className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-2">
              Folder Name
            </Text>
            <TextInput
              className="bg-zinc-100 dark:bg-zinc-900 p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 text-zinc-900 dark:text-white mb-6"
              placeholder="My Collection"
              placeholderTextColor="#71717a"
              value={folderName}
              onChangeText={setFolderName}
              autoFocus
              onSubmitEditing={handleCreateFolder}
            />

            <Text className="text-xs font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider mb-3">
              Color Tag
            </Text>
            <View className="flex-row flex-wrap gap-3">
              {FOLDER_COLORS.map((color) => (
                <TouchableOpacity
                  key={color.value || 'default'}
                  onPress={() => setSelectedColor(color.value)}
                  className={`w-10 h-10 rounded-full ${color.bg} items-center justify-center ${
                    selectedColor === color.value
                      ? 'ring-2 ring-offset-2 ring-zinc-900 dark:ring-white dark:ring-offset-zinc-900'
                      : ''
                  }`}
                >
                  {selectedColor === color.value && (
                    <Check size={20} color="#ffffff" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>
    </DrawerContentScrollView>
  );
}

export default function DrawerLayout() {
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === "dark";

  return (
    <Drawer
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerType: "front",
        drawerStyle: {
          width: "85%",
          backgroundColor: isDark ? "#09090b" : "#ffffff",
        },
        overlayColor: isDark ? "rgba(255,255,255,0.2)" : "rgba(0,0,0,0.5)",
        swipeEdgeWidth: 150, // Extend gesture area dari edge kiri
        swipeMinDistance: 20,
      }}
    >
      <Drawer.Screen
        name="(tabs)"
        options={{
          drawerLabel: "Home",
          title: "Home",
        }}
      />
    </Drawer>
  );
}
