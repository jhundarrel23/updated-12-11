# Profile Module

This module contains all profile-related components, screens, hooks, and utilities for the mobile application.

## 📁 Folder Structure

```
src/profile/
├── components/           # Reusable profile components
│   ├── ProfileHeader.js     # User profile header with avatar and basic info
│   ├── ProfileStats.js      # Statistics display component
│   ├── ProfileMenu.js       # Profile menu with navigation items
│   └── ProfileSettings.js  # Profile settings form component
├── screens/              # Profile screens
│   ├── ProfileScreen.js    # Main profile screen
│   └── ProfileScreen.styles.js # Styles for profile screen
├── hooks/                # Custom hooks for profile functionality
│   ├── useProfileData.js   # Hook for fetching and managing profile data
│   └── useProfileSettings.js # Hook for managing user settings
└── index.js             # Module exports
```

## 🚀 Components

### ProfileScreen
Main profile screen with tabbed navigation (Overview, Edit, Settings).

**Features:**
- Tab-based navigation
- Pull-to-refresh functionality
- Error handling and loading states
- Responsive design

### ProfileHeader
Displays user's basic information with avatar and edit button.

**Props:**
- `profileData` - User profile data object
- `onEditPress` - Callback for edit button press

### ProfileStats
Shows user statistics in a grid layout.

**Props:**
- `profileData` - User profile data with statistics

### ProfileMenu
Navigation menu with various profile-related options.

**Props:**
- `onMenuPress` - Callback for menu item selection

### ProfileSettings
Form component for editing profile information and preferences.

**Props:**
- `profileData` - Current profile data
- `onSave` - Callback for saving changes
- `onCancel` - Callback for canceling changes
- `loading` - Loading state

## 🔧 Hooks

### useProfileData
Manages profile data fetching and updates.

**Returns:**
- `profileData` - User profile data
- `loading` - Loading state
- `error` - Error state
- `refreshProfile` - Function to refresh profile data
- `updateProfile` - Function to update profile data
- `refetch` - Function to refetch profile data

### useProfileSettings
Manages user settings and preferences.

**Returns:**
- `settings` - Current settings object
- `loading` - Loading state
- `error` - Error state
- `updateSettings` - Function to update settings
- `saveSettings` - Function to save settings
- `resetSettings` - Function to reset to default settings
- `clearError` - Function to clear error state

## 📱 Usage

```javascript
import { ProfileScreen } from '../profile';

// In your navigation or main app
<ProfileScreen navigation={navigation} />
```

## 🎨 Styling

The profile module uses the app's design system:
- Colors from `../../constants/colors`
- Layout from `../../constants/layout`
- Typography from `../../constants/typography`

## 🔗 API Integration

The profile module integrates with the following backend endpoints:
- `GET /api/user/profile` - Fetch user profile
- `PUT /api/user/profile` - Update user profile
- `GET /api/coordinator/analytics` - Fetch coordinator statistics

## 📋 Features

- **Profile Management**: View and edit user profile information
- **Statistics Display**: Show user activity statistics
- **Settings Management**: Manage app preferences and settings
- **Responsive Design**: Optimized for mobile devices
- **Error Handling**: Comprehensive error handling and user feedback
- **Loading States**: Proper loading indicators
- **Pull-to-Refresh**: Refresh functionality
- **Tab Navigation**: Easy navigation between profile sections
