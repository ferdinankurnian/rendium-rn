import { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Image, Alert, ActivityIndicator, Modal } from 'react-native';
import { useColorScheme } from 'nativewind';
import { Moon, Sun, Monitor, ChevronRight, Github, Info, Download, Upload, Trash2, LogOut, X, Check } from 'lucide-react-native';
import { useQuery, useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { useUser, useClerk } from '@clerk/clerk-expo';
import { useRouter } from 'expo-router';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

type ThemePreference = 'light' | 'dark' | 'system';

// Function to mask email (e.g., fe***@gmail.com)
function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (!domain) return email;

  const maskedLocal = localPart.length > 2
    ? localPart.slice(0, 2) + '*'.repeat(Math.min(localPart.length - 2, 3))
    : localPart;

  return `${maskedLocal}@${domain}`;
}

interface ImportStatus {
  visible: boolean;
  title: string;
  message: string;
}

export default function SettingsScreen() {
  const { colorScheme, setColorScheme } = useColorScheme();
  const [themePreference, setThemePreference] = useState<ThemePreference>('system');
  const { user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();
  const bookmarks = useQuery(api.bookmarks.list) || [];
  const trashBookmarks = useQuery(api.bookmarks.listTrash) || [];
  const folders = useQuery(api.folders.list) || [];

  const createFolder = useMutation(api.folders.create);
  const createBookmark = useMutation(api.bookmarks.create);
  const removePermanently = useMutation(api.bookmarks.remove);
  const removeFolder = useMutation(api.folders.remove);

  const [loadingStates, setLoadingStates] = useState({
    export: false,
    import: false,
    trash: false,
    clearAll: false,
  });
  const [importStatus, setImportStatus] = useState<ImportStatus | null>(null);
  const [clearAllModal, setClearAllModal] = useState(false);
  const [emptyTrashModal, setEmptyTrashModal] = useState(false);

  // Resolved dark mode state (actual appearance)
  const isDark = colorScheme === 'dark';

  // Handle theme change
  const handleThemeChange = (value: ThemePreference) => {
    setThemePreference(value);
    setColorScheme(value);
  };

  // Export bookmarks to HTML (Netscape format)
  const handleExport = useCallback(async () => {
    setLoadingStates(prev => ({ ...prev, export: true }));
    try {
      let html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<!-- This is an automatically generated file.
     It will be read and overwritten.
     DO NOT EDIT! -->
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>\n`;

      folders.forEach(folder => {
        html += `    <DT><H3 ADD_DATE="${Math.floor(folder.createdAt / 1000)}" LAST_MODIFIED="0"${folder.color ? ` COLOR="${folder.color}"` : ''}>${folder.name}</H3>\n`;
        html += `    <DL><p>\n`;

        const folderBookmarks = bookmarks.filter(b => b.folderId === folder._id);
        folderBookmarks.forEach(b => {
          html += `        <DT><A HREF="${b.url}" ADD_DATE="${Math.floor(b.createdAt / 1000)}">${b.title}</A>\n`;
        });

        html += `    </DL><p>\n`;
      });

      const validFolderIds = folders.map(f => f._id);
      const unassigned = bookmarks.filter(b => !b.folderId || !validFolderIds.includes(b.folderId));

      unassigned.forEach(b => {
        html += `    <DT><A HREF="${b.url}" ADD_DATE="${Math.floor(b.createdAt / 1000)}">${b.title}</A>\n`;
      });

      html += `</DL><p>`;

      const fileName = `rendium-bookmarks-${new Date().toISOString().split('T')[0]}.html`;
      const fileUri = FileSystem.cacheDirectory + fileName;

      await FileSystem.writeAsStringAsync(fileUri, html);
      await Sharing.shareAsync(fileUri, {
        mimeType: 'text/html',
        dialogTitle: 'Export Bookmarks',
      });
    } catch (error) {
      console.error('Export failed:', error);
      Alert.alert('Export Failed', 'Failed to export bookmarks.');
    } finally {
      setLoadingStates(prev => ({ ...prev, export: false }));
    }
  }, [bookmarks, folders]);

  // Import bookmarks from HTML
  const handleImport = useCallback(async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'text/html',
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) return;

      setLoadingStates(prev => ({ ...prev, import: true }));

      const fileUri = result.assets[0].uri;
      const content = await FileSystem.readAsStringAsync(fileUri);

      // Parse HTML
      const folderCache: Record<string, string> = {};
      let importCount = 0;

      // Simple regex-based parsing for React Native
      const dtRegex = /<DT>(.*?)<\/DT>/gi;
      let match;
      const dts: string[] = [];
      while ((match = dtRegex.exec(content)) !== null) {
        dts.push(match[1]);
      }

      for (const dtContent of dts) {
        const linkMatch = dtContent.match(/<A HREF="([^"]*)"[^>]*>(.*?)<\/A>/i);
        if (linkMatch) {
          const url = linkMatch[1];
          const title = linkMatch[2];

          // Find folder by looking at preceding H3
          let folderName = '';
          let folderColor = '';
          const h3Match = content.substring(0, content.indexOf(dtContent)).match(/<H3[^>]*>([^<]*)<\/H3>[^]*$/i);
          if (h3Match) {
            const h3Tag = content.substring(0, content.indexOf(dtContent)).match(/<H3([^>]*)>/i);
            folderName = h3Match[1];
            if (h3Tag) {
              const colorMatch = h3Tag[1].match(/COLOR="([^"]*)"/i);
              if (colorMatch) folderColor = colorMatch[1];
            }
          }

          let folderId: string | undefined = undefined;
          const systemFolders = ['Bookmarks bar', 'Other bookmarks', 'Mobile bookmarks', 'Bookmarks'];
          if (folderName && !systemFolders.includes(folderName)) {
            if (folderCache[folderName]) {
              folderId = folderCache[folderName];
            } else {
              folderId = await createFolder({ name: folderName, color: folderColor });
              folderCache[folderName] = folderId;
            }
          }

          await createBookmark({ url, title, pinned: false, folderId });
          importCount++;
        }
      }

      setImportStatus({
        visible: true,
        title: 'Import Successful',
        message: `Successfully imported ${importCount} bookmarks.`,
      });
    } catch (error) {
      console.error('Import failed:', error);
      setImportStatus({
        visible: true,
        title: 'Import Failed',
        message: 'Make sure it is a valid HTML bookmark file.',
      });
    } finally {
      setLoadingStates(prev => ({ ...prev, import: false }));
    }
  }, [createBookmark, createFolder]);

  // Empty trash
  const handleEmptyTrash = useCallback(async () => {
    setLoadingStates(prev => ({ ...prev, trash: true }));
    try {
      await Promise.all(trashBookmarks.map(b => removePermanently({ id: b._id })));
      setEmptyTrashModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to empty trash.');
    } finally {
      setLoadingStates(prev => ({ ...prev, trash: false }));
    }
  }, [trashBookmarks, removePermanently]);

  // Clear all data
  const handleClearAllData = useCallback(async () => {
    setLoadingStates(prev => ({ ...prev, clearAll: true }));
    try {
      const allBookmarks = [...bookmarks, ...trashBookmarks];
      await Promise.all([
        ...allBookmarks.map(b => removePermanently({ id: b._id })),
        ...folders.map(f => removeFolder({ id: f._id })),
      ]);
      setClearAllModal(false);
    } catch (error) {
      Alert.alert('Error', 'Failed to clear all data.');
    } finally {
      setLoadingStates(prev => ({ ...prev, clearAll: false }));
    }
  }, [bookmarks, trashBookmarks, folders, removePermanently, removeFolder]);

  const ThemeOption = ({ title, value, icon: Icon, isLast }: { title: string; value: ThemePreference; icon: any; isLast?: boolean }) => {
    const isActive = themePreference === value;
    return (
      <TouchableOpacity
        onPress={() => handleThemeChange(value)}
        className={`flex-row items-center justify-between p-4 ${!isLast ? 'border-b border-border' : ''}`}
      >
        <View className="flex-row items-center space-x-3">
          <Icon size={20} color={isActive ? (isDark ? '#fafafa' : '#18181b') : (isDark ? '#a1a1aa' : '#71717a')} />
          <Text className={`font-medium ml-3 ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
            {title}
          </Text>
        </View>
        {isActive && <View className="w-2 h-2 rounded-full bg-primary" />}
      </TouchableOpacity>
    );
  };

  const ActionButton = ({ icon: Icon, title, onPress, loading, danger, isLast }: { icon: any; title: string; onPress: () => void; loading?: boolean; danger?: boolean; isLast?: boolean }) => (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      className={`flex-row items-center justify-between p-4 ${!isLast ? 'border-b border-border' : ''}`}
    >
      <View className="flex-row items-center space-x-3">
        <Icon size={20} color={danger ? '#ef4444' : isDark ? '#fafafa' : '#18181b'} />
        <Text className={`font-medium ml-3 ${danger ? 'text-red-500' : 'text-foreground'}`}>{title}</Text>
      </View>
      {loading ? (
        <ActivityIndicator size="small" color={danger ? '#ef4444' : isDark ? '#fafafa' : '#18181b'} />
      ) : (
        <ChevronRight size={18} color={isDark ? '#a1a1aa' : '#71717a'} />
      )}
    </TouchableOpacity>
  );

  return (
    <ScrollView className="flex-1 bg-background p-4">
      {/* Account Info Section */}
      {isLoaded && user && (
        <View className="mb-8">
          <View className="flex-row items-center p-4 bg-card border border-border rounded-2xl">
            {/* Profile Picture */}
            {user.imageUrl ? (
              <Image
                source={{ uri: user.imageUrl }}
                className="w-16 h-16 rounded-full"
                resizeMode="cover"
              />
            ) : (
              <View className="w-16 h-16 rounded-full bg-primary/10 items-center justify-center">
                <Text className="text-2xl font-bold text-foreground">
                  {(user?.fullName || user?.firstName || 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
            )}

            {/* User Info */}
            <View className="ml-4 flex-1">
              <Text className="text-lg font-semibold text-foreground" numberOfLines={1}>
                {user?.fullName || user?.firstName || 'User'}
              </Text>
              <Text className="text-sm text-muted-foreground mt-0.5">
                {user?.emailAddresses[0]?.emailAddress ? maskEmail(user.emailAddresses[0].emailAddress) : ''}
              </Text>
            </View>

            {/* Sign Out Button */}
            <TouchableOpacity
              onPress={async () => {
                await signOut();
                router.replace('/(auth)/login');
              }}
              className="p-2 rounded-full bg-muted"
            >
              <LogOut size={20} color="#ef4444" />
            </TouchableOpacity>
          </View>

          {/* Stats Row */}
          <View className="flex-row mt-4 pt-4 border-border">
            <View className="flex-1 items-center">
              <Text className="text-2xl font-bold text-foreground">{bookmarks.length}</Text>
              <Text className="text-xs text-muted-foreground">Bookmarks</Text>
            </View>
            <View className="w-px bg-border" />
            <View className="flex-1 items-center">
              <Text className="text-2xl font-bold text-foreground">{folders.length}</Text>
              <Text className="text-xs text-muted-foreground">Folders</Text>
            </View>
            <View className="w-px bg-border" />
            <View className="flex-1 items-center">
              <Text className="text-2xl font-bold text-foreground">{trashBookmarks.length}</Text>
              <Text className="text-xs text-muted-foreground">In Trash</Text>
            </View>
          </View>
        </View>
      )}

      <Text className="text-sm font-semibold text-muted-foreground mb-4 px-2">Appearance</Text>

      <View className="bg-card border border-border rounded-xl overflow-hidden mb-8">
        <ThemeOption title="Light" value="light" icon={Sun} />
        <ThemeOption title="Dark" value="dark" icon={Moon} />
        <ThemeOption title="System" value="system" icon={Monitor} isLast />
      </View>

      <Text className="text-sm font-semibold text-muted-foreground mb-4 px-2">Data Management</Text>

      <View className="bg-card border border-border rounded-xl overflow-hidden mb-8">
        <ActionButton
          icon={Download}
          title="Export Bookmarks (HTML)"
          onPress={handleExport}
          loading={loadingStates.export}
        />
        <ActionButton
          icon={Upload}
          title="Import Bookmarks (HTML)"
          onPress={handleImport}
          loading={loadingStates.import}
          isLast
        />
      </View>

      <Text className="text-sm font-semibold text-red-500 mb-4 px-2">Danger Zone</Text>

      <View className="bg-card border border-border rounded-xl overflow-hidden mb-8">
        <ActionButton
          icon={Trash2}
          title={`Empty Trash (${trashBookmarks.length} items)`}
          onPress={() => setEmptyTrashModal(true)}
          loading={loadingStates.trash}
          danger
        />
        <ActionButton
          icon={LogOut}
          title="Clear All Data"
          onPress={() => setClearAllModal(true)}
          loading={loadingStates.clearAll}
          danger
          isLast
        />
      </View>

      <Text className="text-sm font-semibold text-muted-foreground mb-4 px-2">About</Text>

      <View className="bg-card border border-border rounded-xl overflow-hidden">
        <TouchableOpacity className="flex-row items-center justify-between p-4 border-b border-border">
          <View className="flex-row items-center">
            <Github size={20} color={isDark ? '#fafafa' : '#18181b'} />
            <Text className="text-foreground font-medium ml-3">Github Repository</Text>
          </View>
          <ChevronRight size={18} color={isDark ? '#a1a1aa' : '#71717a'} />
        </TouchableOpacity>

        <TouchableOpacity className="flex-row items-center justify-between p-4">
          <View className="flex-row items-center">
            <Info size={20} color={isDark ? '#fafafa' : '#18181b'} />
            <Text className="text-foreground font-medium ml-3">Version</Text>
          </View>
          <Text className="text-muted-foreground">1.0.0</Text>
        </TouchableOpacity>
      </View>

      <View className="mt-10 items-center">
        <Text className="text-2xl font-bold text-foreground">Rendium</Text>
        <Text className="text-muted-foreground mt-1">Version 1.0.0-mobile</Text>
      </View>

      {/* Import Status Modal */}
      <Modal
        visible={importStatus?.visible || false}
        transparent
        animationType="fade"
        onRequestClose={() => setImportStatus(null)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center p-6">
          <View className="bg-white dark:bg-zinc-900 rounded-2xl p-6 w-full max-w-sm">
            <Text className="text-lg font-bold text-foreground mb-2">{importStatus?.title}</Text>
            <Text className="text-muted-foreground mb-6">{importStatus?.message}</Text>
            <TouchableOpacity
              onPress={() => setImportStatus(null)}
              className="bg-primary py-3 rounded-xl items-center"
            >
              <Text className="text-primary-foreground font-medium">OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Empty Trash Confirmation Modal */}
      <Modal
        visible={emptyTrashModal}
        transparent
        animationType="fade"
        onRequestClose={() => setEmptyTrashModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center p-6">
          <View className="bg-white dark:bg-zinc-900 rounded-2xl p-6 w-full max-w-sm">
            <Text className="text-lg font-bold text-foreground mb-2">Empty Trash?</Text>
            <Text className="text-muted-foreground mb-6">
              This will permanently delete all {trashBookmarks.length} items. This action cannot be undone.
            </Text>
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={() => setEmptyTrashModal(false)}
                className="flex-1 py-3 rounded-xl items-center border border-border"
              >
                <Text className="text-foreground font-medium">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleEmptyTrash}
                disabled={loadingStates.trash}
                className="flex-1 py-3 rounded-xl items-center bg-red-500"
              >
                {loadingStates.trash ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text className="text-white font-medium">Delete</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Clear All Data Confirmation Modal */}
      <Modal
        visible={clearAllModal}
        transparent
        animationType="fade"
        onRequestClose={() => setClearAllModal(false)}
      >
        <View className="flex-1 bg-black/50 justify-center items-center p-6">
          <View className="bg-white dark:bg-zinc-900 rounded-2xl p-6 w-full max-w-sm">
            <Text className="text-lg font-bold text-red-500 mb-2">Delete Everything?</Text>
            <Text className="text-muted-foreground mb-6">
              This will wipe all your bookmarks and folders. You will lose everything permanently.
            </Text>
            <View className="flex-row gap-3">
              <TouchableOpacity
                onPress={() => setClearAllModal(false)}
                className="flex-1 py-3 rounded-xl items-center border border-border"
              >
                <Text className="text-foreground font-medium">Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleClearAllData}
                disabled={loadingStates.clearAll}
                className="flex-1 py-3 rounded-xl items-center bg-red-500"
              >
                {loadingStates.clearAll ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text className="text-white font-medium">Delete All</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
