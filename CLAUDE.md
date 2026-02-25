# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Rendium** is a bookmark manager mobile app built with Expo, React Native, and Convex. Users can save URLs, organize them into folders, pin important bookmarks, and trash items. The app supports share intent from other apps to quickly save links.

## Tech Stack

- **Framework**: Expo ~54.0.31 with Expo Router v6 (file-based routing)
- **Backend**: Convex (real-time database + serverless functions)
- **Auth**: Clerk with Google OAuth
  - Environment variables needed:
    - `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` - Clerk publishable key
    - `EXPO_PUBLIC_CONVEX_URL` - Convex deployment URL
    - `CLERK_ISSUER_URL` - Clerk issuer URL (for Convex JWT validation)
- **Styling**: NativeWind v4 (Tailwind CSS for React Native)
- **UI Components**: Custom components with `lucide-react-native` icons, `expo-image` for images
- **Navigation**: Drawer + Bottom Tabs (nested navigators)

## Common Commands

```bash
# Install dependencies
bun install

# Start development server (clear Metro cache if styling issues)
npx expo start --clear

# Run on specific platforms
npx expo run:android
npx expo run:ios
```

> CAUTION: ASK FIRST if the expo command are actually running by dev, NEVER KILL PORTS BY YOURSELF

```bash
# Linting
bun run lint

# Convex commands
npx convex dev          # Start Convex dev server
npx convex deploy       # Deploy Convex functions
npx convex codegen      # Regenerate types after schema changes
```

## Architecture

### Navigation Structure (Expo Router)

```
Root Stack (app/_layout.tsx)
├── (auth)/login                    # Google OAuth login
├── (drawer)/                       # Main app with drawer nav
│   ├── _layout.tsx                 # Drawer configuration + custom drawer content
│   ├── (tabs)/                     # Bottom tab navigator
│   │   ├── _layout.tsx             # Tabs config (Home, Settings)
│   │   ├── index.tsx               # Bookmarks list (home screen)
│   │   └── settings.tsx
│   ├── trash.tsx                   # Deleted bookmarks
│   └── folder/
│       └── [id].tsx                # Filtered bookmarks by folder
├── share.tsx                       # Standalone share intent screen
└── modal.tsx                       # Generic modal screen
```

### Backend (Convex)

Located in `convex/` directory:

- **Schema** (`schema.ts`): Defines `bookmarks` and `folders` tables with indexes
- **Functions**:
  - `bookmarks.ts`: CRUD operations, metadata fetching via Cheerio, trash/restore
  - `folders.ts`: Folder management
  - `users.ts`: User-related operations
  - `auth.config.ts`: Clerk JWT configuration for Convex

### Data Flow

1. **Authentication**: User signs in via Google OAuth (`app/(auth)/login.tsx`) using Clerk
2. **Bookmarks**: Fetched via `useQuery(api.bookmarks.list)` in real-time
3. **Mutations**: Created via `useMutation(api.bookmarks.create)` pattern
4. **Share Intent**: `app/share.tsx` receives shared URLs from other apps via `expo-share-intent`

### Key Patterns

**Convex Queries/Mutations in Components:**
```typescript
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";

const bookmarks = useQuery(api.bookmarks.list);
const createBookmark = useMutation(api.bookmarks.create);
```

**NativeWind Styling:**
- Use `className` prop for Tailwind classes
- Colors use semantic names: `bg-background`, `text-foreground`, `text-muted-foreground`
- Dark mode via `useColorScheme()` from nativewind

**Safe Area**: Expo Router provides SafeAreaProvider automatically. Use safe area utilities like `p-safe`, `pt-safe` instead of manual insets.

## Important Files

| File | Purpose |
|------|---------|
| `app/_layout.tsx` | Root layout with ClerkProvider, ConvexProviderWithClerk, ThemeProvider, global CSS import |
| `components/ConvexClientProvider.tsx` | Convex client wrapped with Clerk auth |
| `convex/schema.ts` | Database schema - modify to add fields/tables |
| `tailwind.config.js` | NativeWind config - content paths must include all component directories |
| `global.css` | Tailwind directives entry point |
| `metro.config.js` | Metro bundler config with NativeWind integration |

## Development Notes

- **NEVER STOPS EXPO COMMAND PORT**: ASK FIRST if you wanna run the app by expo cli, NEVER KILL PORTS BY YOURSELF
- **Convex Type Generation**: After modifying `schema.ts`, run `npx convex codegen` to update generated types
- **New Navigation Routes**: Follow Expo Router conventions - folders become routes, `_layout.tsx` defines navigators
- **Icons**: Always use `lucide-react-native` for consistency
- **Images**: Use `expo-image` component instead of React Native's Image
- **Share Intent**: Configured in `app.json` with `expo-share-intent` plugin; handles both iOS and Android
