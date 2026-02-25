import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, Pressable, Clipboard, TextInput, Image as RNImage } from 'react-native';
import { useColorScheme } from 'nativewind';
import { Bookmark as BookmarkIcon, Pin, FolderOpen, Trash2, Link2, X, Check, Edit3 } from 'lucide-react-native';
import * as WebBrowser from 'expo-web-browser';
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

interface Bookmark {
  _id: Id<"bookmarks">;
  title: string;
  url: string;
  description?: string;
  ogImage?: string;
  pinned?: boolean;
  folderId?: Id<"folders">;
}

interface BookmarkCardProps {
  bookmark: Bookmark;
  viewMode?: 'list' | 'grid';
}

const FOLDER_COLORS: Record<string, { bg: string; text: string; darkBg: string; darkText: string }> = {
  '': { bg: 'bg-gray-200', text: 'text-gray-700', darkBg: 'bg-gray-800', darkText: 'text-gray-300' },
  'red': { bg: 'bg-red-100', text: 'text-red-700', darkBg: 'bg-red-900/30', darkText: 'text-red-400' },
  'orange': { bg: 'bg-orange-100', text: 'text-orange-700', darkBg: 'bg-orange-900/30', darkText: 'text-orange-400' },
  'yellow': { bg: 'bg-yellow-100', text: 'text-yellow-700', darkBg: 'bg-yellow-900/30', darkText: 'text-yellow-400' },
  'green': { bg: 'bg-green-100', text: 'text-green-700', darkBg: 'bg-green-900/30', darkText: 'text-green-400' },
  'blue': { bg: 'bg-blue-100', text: 'text-blue-700', darkBg: 'bg-blue-900/30', darkText: 'text-blue-400' },
  'purple': { bg: 'bg-purple-100', text: 'text-purple-700', darkBg: 'bg-purple-900/30', darkText: 'text-purple-400' },
  'pink': { bg: 'bg-pink-100', text: 'text-pink-700', darkBg: 'bg-pink-900/30', darkText: 'text-pink-400' },
};

function getFolderBadgeColor(color: string | undefined, isDark: boolean) {
  const colorDef = FOLDER_COLORS[color || ''];
  if (!colorDef) return isDark ? { bg: 'bg-gray-800', text: 'text-gray-300' } : { bg: 'bg-gray-200', text: 'text-gray-700' };
  return isDark ? { bg: colorDef.darkBg, text: colorDef.darkText } : { bg: colorDef.bg, text: colorDef.text };
}

export function BookmarkCard({ bookmark, viewMode = 'list' }: BookmarkCardProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const tintColor = isDark ? '#fafafa' : '#18181b';

  const [showMenu, setShowMenu] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showMove, setShowMove] = useState(false);
  const [editTitle, setEditTitle] = useState(bookmark.title || '');

  const togglePin = useMutation(api.bookmarks.togglePin);
  const moveToTrash = useMutation(api.bookmarks.moveToTrash);
  const updateMetadata = useMutation(api.bookmarks.updateMetadata);
  const moveToFolder = useMutation(api.bookmarks.moveToFolder);
  const foldersQuery = useQuery(api.folders.list);
  const folders = foldersQuery ?? [];

  // Get folder info
  const folder = folders.find((f: any) => f._id === bookmark.folderId);
  const folderName = folder?.name;
  const folderColor = folder?.color;

  const handlePress = async () => {
    await WebBrowser.openBrowserAsync(bookmark.url);
  };

  const handleCopyLink = () => {
    Clipboard.setString(bookmark.url);
    setShowMenu(false);
  };

  const handlePin = async () => {
    await togglePin({ id: bookmark._id, pinned: !bookmark.pinned });
    setShowMenu(false);
  };

  const handleTrash = async () => {
    await moveToTrash({ id: bookmark._id });
    setShowMenu(false);
  };

  const handleSaveTitle = async () => {
    await updateMetadata({ id: bookmark._id, title: editTitle });
    setShowEdit(false);
  };

  const handleMoveToFolder = async (folderId: Id<"folders"> | undefined) => {
    await moveToFolder({ id: bookmark._id, folderId });
    setShowMove(false);
    setShowMenu(false);
  };

  const isGrid = viewMode === 'grid';

  return (
    <>
      <TouchableOpacity
        onPress={handlePress}
        onLongPress={() => setShowMenu(true)}
        delayLongPress={300}
        className={isGrid
          ? "bg-card rounded-2xl p-3 m-1.5 flex-1 active:opacity-90"
          : "bg-card rounded-2xl p-4 mb-3 flex-row items-center active:opacity-90"
        }
        style={{
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
          elevation: 3,
          flex: isGrid ? 1 : undefined,
        }}
      >
        {isGrid ? (
          // Grid View Layout - 1.91:1 aspect ratio (standard OG)
          <>
            <View className="rounded-xl bg-muted items-center justify-center overflow-hidden mb-3 w-full" style={{ aspectRatio: 1.91 }}>
              {bookmark.ogImage?.trim() ? (
                <RNImage
                  source={{ uri: bookmark.ogImage.startsWith('http') ? bookmark.ogImage : `https://${bookmark.ogImage}` }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              ) : (
                <BookmarkIcon size={32} color={isDark ? '#a1a1aa' : '#71717a'} />
              )}
            </View>

            <View className="flex-1 px-1">
              {/* Title with Pin */}
              <View className="flex-row items-start mb-1">
                {bookmark.pinned && (
                  <Pin size={12} color={tintColor} style={{ marginRight: 4, marginTop: 3 }} />
                )}
                <Text className="text-foreground font-bold text-sm leading-tight flex-1" numberOfLines={2}>
                  {bookmark.title || bookmark.url}
                </Text>
              </View>

              {/* URL */}
              <Text className="text-muted-foreground text-xs mb-1.5" numberOfLines={1}>
                {new URL(bookmark.url).hostname}
              </Text>

              {/* Description */}
              {bookmark.description && (
                <Text className="text-muted-foreground/70 text-xs leading-relaxed mb-2" numberOfLines={2}>
                  {bookmark.description}
                </Text>
              )}

              {/* Folder Badge */}
              {folderName && (
                <View className={`self-start px-2 py-0.5 rounded-full ${getFolderBadgeColor(folderColor, isDark).bg}`}>
                  <Text className={`text-xs font-medium ${getFolderBadgeColor(folderColor, isDark).text}`} numberOfLines={1}>
                    {folderName}
                  </Text>
                </View>
              )}
            </View>
          </>
        ) : (
          // List View Layout
          <>
            <View className="w-14 h-14 rounded-xl bg-muted items-center justify-center overflow-hidden mr-4">
              {bookmark.ogImage?.trim() ? (
                <RNImage
                  source={{ uri: bookmark.ogImage.startsWith('http') ? bookmark.ogImage : `https://${bookmark.ogImage}` }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
              ) : (
                <BookmarkIcon size={24} color={isDark ? '#a1a1aa' : '#71717a'} />
              )}
            </View>

            <View className="flex-1 mr-2">
              <View className="flex-row items-center">
                {bookmark.pinned && (
                  <Pin size={12} color={tintColor} style={{ marginRight: 4 }} />
                )}
                <Text className="text-foreground font-bold text-base leading-tight flex-1" numberOfLines={1}>
                  {bookmark.title || bookmark.url}
                </Text>
              </View>
              <Text className="text-muted-foreground text-xs font-medium mt-1" numberOfLines={1}>
                {new URL(bookmark.url).hostname}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => setShowMenu(true)}
              className="p-2 bg-muted/50 rounded-full active:opacity-70"
            >
              <MoreVertical size={16} color="#18181b" />
            </TouchableOpacity>
          </>
        )}
      </TouchableOpacity>

      {/* Action Menu Modal */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showMenu}
        onRequestClose={() => setShowMenu(false)}
      >
        <Pressable
          className="flex-1 bg-black/50 justify-end"
          onPress={() => setShowMenu(false)}
        >
          <View className="bg-background rounded-t-3xl p-4">
            <View className="w-12 h-1 bg-muted rounded-full self-center mb-4" />

            <Text className="text-foreground font-bold text-lg mb-4 px-2" numberOfLines={1}>
              {bookmark.title || bookmark.url}
            </Text>

            <TouchableOpacity
              onPress={handlePin}
              className="flex-row items-center px-4 py-4 rounded-xl active:bg-muted"
            >
              <Pin size={20} color="#18181b" />
              <Text className="text-foreground font-medium ml-3">
                {bookmark.pinned ? 'Unpin' : 'Pin'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => { setShowMenu(false); setShowEdit(true); }}
              className="flex-row items-center px-4 py-4 rounded-xl active:bg-muted"
            >
              <Edit3 size={20} color="#18181b" />
              <Text className="text-foreground font-medium ml-3">Edit Title</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => { setShowMenu(false); setShowMove(true); }}
              className="flex-row items-center px-4 py-4 rounded-xl active:bg-muted"
            >
              <FolderOpen size={20} color="#18181b" />
              <Text className="text-foreground font-medium ml-3">Move to Folder</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleCopyLink}
              className="flex-row items-center px-4 py-4 rounded-xl active:bg-muted"
            >
              <Link2 size={20} color="#18181b" />
              <Text className="text-foreground font-medium ml-3">Copy Link</Text>
            </TouchableOpacity>

            <View className="h-px bg-border my-2" />

            <TouchableOpacity
              onPress={handleTrash}
              className="flex-row items-center px-4 py-4 rounded-xl active:bg-red-50"
            >
              <Trash2 size={20} color="#ef4444" />
              <Text className="text-red-500 font-medium ml-3">Move to Trash</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowMenu(false)}
              className="bg-muted py-4 rounded-2xl mt-4 active:opacity-70"
            >
              <Text className="text-foreground font-semibold text-center">Cancel</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* Edit Title Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showEdit}
        onRequestClose={() => setShowEdit(false)}
      >
        <View className="flex-1 bg-background pt-12">
          <View className="flex-row items-center justify-between px-4 py-4 border-b border-border">
            <TouchableOpacity onPress={() => setShowEdit(false)}>
              <X size={24} color="#18181b" />
            </TouchableOpacity>
            <Text className="text-lg font-bold text-foreground">Edit Title</Text>
            <TouchableOpacity onPress={handleSaveTitle}>
              <Check size={24} color="#18181b" />
            </TouchableOpacity>
          </View>

          <View className="p-4">
            <Text className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Title</Text>
            <TextInput
              className="bg-card p-4 rounded-xl border border-border text-foreground"
              value={editTitle}
              onChangeText={setEditTitle}
              autoFocus
              onSubmitEditing={handleSaveTitle}
            />
          </View>
        </View>
      </Modal>

      {/* Move to Folder Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showMove}
        onRequestClose={() => setShowMove(false)}
      >
        <View className="flex-1 bg-background pt-12">
          <View className="flex-row items-center justify-between px-4 py-4 border-b border-border">
            <TouchableOpacity onPress={() => setShowMove(false)}>
              <X size={24} color="#18181b" />
            </TouchableOpacity>
            <Text className="text-lg font-bold text-foreground">Move to Folder</Text>
            <View style={{ width: 24 }} />
          </View>

          <View className="p-4">
            <TouchableOpacity
              onPress={() => handleMoveToFolder(undefined)}
              className={`flex-row items-center px-4 py-4 rounded-xl mb-2 ${!bookmark.folderId ? 'bg-primary' : 'bg-card'}`}
            >
              <FolderOpen size={20} color={!bookmark.folderId ? '#ffffff' : '#18181b'} />
              <Text className={`font-medium ml-3 ${!bookmark.folderId ? 'text-white' : 'text-foreground'}`}>
                No Folder
              </Text>
            </TouchableOpacity>

            {folders.map((folder: any) => (
              <TouchableOpacity
                key={folder._id}
                onPress={() => handleMoveToFolder(folder._id)}
                className={`flex-row items-center px-4 py-4 rounded-xl mb-2 ${bookmark.folderId === folder._id ? 'bg-primary' : 'bg-card'}`}
              >
                <FolderOpen size={20} color={bookmark.folderId === folder._id ? '#ffffff' : '#18181b'} />
                <Text className={`font-medium ml-3 ${bookmark.folderId === folder._id ? 'text-white' : 'text-foreground'}`}>
                  {folder.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>
    </>
  );
}
