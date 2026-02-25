import React, { useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, Alert } from 'react-native';
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Image } from 'expo-image';
import { Bookmark as BookmarkIcon, RotateCcw, Trash2, ArrowLeft } from 'lucide-react-native';
import { useRouter } from 'expo-router';

interface TrashItem {
  _id: string;
  title: string;
  url: string;
  ogImage?: string;
  deletedAt?: number;
}

function TrashCard({ item }: { item: TrashItem }) {
  const restore = useMutation(api.bookmarks.restoreFromTrash);
  const remove = useMutation(api.bookmarks.remove);

  const handleRestore = async () => {
    await restore({ id: item._id });
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Permanently',
      `Are you sure you want to permanently delete "${item.title || item.url}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await remove({ id: item._id });
          },
        },
      ]
    );
  };

  return (
    <View className="bg-card rounded-2xl p-4 mb-3 flex-row items-center">
      <View className="w-14 h-14 rounded-xl bg-muted items-center justify-center overflow-hidden mr-4">
        {item.ogImage ? (
          <Image
            source={{ uri: item.ogImage }}
            className="w-full h-full"
            contentFit="cover"
          />
        ) : (
          <BookmarkIcon size={24} color="#71717a" />
        )}
      </View>

      <View className="flex-1 mr-2">
        <Text className="text-foreground font-bold text-base leading-tight" numberOfLines={1}>
          {item.title || item.url}
        </Text>
        <Text className="text-muted-foreground text-xs font-medium mt-1" numberOfLines={1}>
          {new URL(item.url).hostname}
        </Text>
        {item.deletedAt && (
          <Text className="text-muted-foreground text-xs mt-1">
            Deleted {new Date(item.deletedAt).toLocaleDateString()}
          </Text>
        )}
      </View>

      <View className="flex-row">
        <TouchableOpacity
          onPress={handleRestore}
          className="p-2 bg-green-100 rounded-full mr-2"
        >
          <RotateCcw size={16} color="#22c55e" />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleDelete}
          className="p-2 bg-red-100 rounded-full"
        >
          <Trash2 size={16} color="#ef4444" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function TrashScreen() {
  const router = useRouter();
  const trashItems = useQuery(api.bookmarks.listTrash) || [];

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-4 py-4 border-b border-border pt-12">
        <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
          <ArrowLeft size={24} color="#18181b" />
        </TouchableOpacity>
        <Text className="text-lg font-bold text-foreground ml-2">Trash</Text>
      </View>

      {trashItems.length === 0 ? (
        <View className="flex-1 items-center justify-center px-10">
          <Trash2 size={48} color="#d4d4d8" />
          <Text className="text-foreground font-semibold text-lg text-center mt-4">
            Trash is empty
          </Text>
          <Text className="text-muted-foreground text-center mt-2">
            Deleted bookmarks will appear here
          </Text>
        </View>
      ) : (
        <FlatList
          data={trashItems}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <TrashCard item={item} />}
          contentContainerStyle={{ padding: 16 }}
        />
      )}
    </View>
  );
}
