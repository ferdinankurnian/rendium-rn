import React from 'react';
import { View, Text, FlatList, TouchableOpacity } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { BookmarkCard } from '@/components/BookmarkCard';
import { ChevronLeft } from 'lucide-react-native';
import { Id } from '@/convex/_generated/dataModel';
import { useColorScheme } from 'nativewind';

const FOLDER_COLORS: Record<string, { bg: string; darkBg: string }> = {
  '': { bg: 'bg-gray-400', darkBg: 'bg-gray-500' },
  'red': { bg: 'bg-red-500', darkBg: 'bg-red-600' },
  'orange': { bg: 'bg-orange-500', darkBg: 'bg-orange-600' },
  'yellow': { bg: 'bg-yellow-500', darkBg: 'bg-yellow-600' },
  'green': { bg: 'bg-green-500', darkBg: 'bg-green-600' },
  'blue': { bg: 'bg-blue-500', darkBg: 'bg-blue-600' },
  'purple': { bg: 'bg-purple-500', darkBg: 'bg-purple-600' },
  'pink': { bg: 'bg-pink-500', darkBg: 'bg-pink-600' },
};

function getFolderColorClass(color: string | undefined, isDark: boolean) {
  const colorDef = FOLDER_COLORS[color || ''];
  if (!colorDef) return isDark ? 'bg-gray-500' : 'bg-gray-400';
  return isDark ? colorDef.darkBg : colorDef.bg;
}

export default function FolderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colorScheme } = useColorScheme();
  const isDark = colorScheme === 'dark';

  const folder = useQuery(api.folders.getById, { id: id as Id<"folders"> });
  const bookmarks = useQuery(api.bookmarks.list, { folderId: id as Id<"folders"> }) || [];

  return (
    <View className="flex-1 bg-background">
      <View className="px-4 py-6 border-b border-border flex-row items-center pt-12">
        <TouchableOpacity onPress={() => router.back()} className="mr-4">
          <ChevronLeft size={24} className="text-foreground" />
        </TouchableOpacity>
        <View className={`w-3 h-3 rounded-full mr-3 ${getFolderColorClass(folder?.color, isDark)}`} />
        <Text className="text-xl font-bold text-foreground">{folder?.name || 'Loading...'}</Text>
      </View>

      <FlatList
        data={bookmarks}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => <BookmarkCard bookmark={item} />}
        contentContainerStyle={{ padding: 16 }}
        ListEmptyComponent={() => (
          <View className="mt-20 items-center justify-center">
            <Text className="text-muted-foreground">This folder is empty</Text>
          </View>
        )}
      />
    </View>
  );
}
