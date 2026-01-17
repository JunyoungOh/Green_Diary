# Migration Report: Capacitor to Native Android

This document details the migration strategy and component mapping from the existing Capacitor Hybrid App to the new Native Android (Kotlin/Compose) App.

## 1. Core Architecture

| Component | Capacitor (Current) | Native Android (New) |
| :--- | :--- | :--- |
| **Language** | TypeScript / React | Kotlin |
| **UI Framework** | React / Tailwind CSS | Jetpack Compose / Material3 |
| **Build System** | Vite + Gradle | Gradle (Kotlin DSL) |
| **Navigation** | React Router | Jetpack Navigation Compose |

## 2. Data Persistence

| Feature | Capacitor Implementation | Native Implementation |
| :--- | :--- | :--- |
| **Database** | `dexie` (IndexedDB) | `Room` (SQLite Object Mapping) |
| **Entities** | `types.ts` Interfaces | `Entities.kt` (Room `@Entity` classes) |
| **DAO** | `db.ts` methods | `DiaryDao`, `ScheduleDao`, etc. |
| **User Profile** | `userProfile` table (singleton) | `user_profile` table (singleton) |

### Migration Notes:
- The schema structure is identical.
- JSON arrays (e.g., `images`) are converted to Strings using `Gson` and `@TypeConverter` in Room.

## 3. Capacitor Plugin Replacements

| Capacitor Plugin | Functionality | Native Android Replacement | Implementation Location |
| :--- | :--- | :--- | :--- |
| `@capacitor/camera` | Take/Pick Photos | `ActivityResultContracts.TakePicture`, `PickVisualMedia` | *To be implemented in UI* |
| `@capacitor/filesystem` | Read/Write Files | `java.io.File`, `Context.filesDir` | `utils/FileUtils.kt` |
| `@capgo/capacitor-zip` | Zip/Unzip Backups | `java.util.zip` | `utils/ZipUtils.kt` |
| `@capacitor/local-notifications` | Scheduled Reminders | `AlarmManager`, `NotificationManager` | `utils/NotificationUtils.kt` & Manifest Receiver |
| `@capacitor-community/privacy-screen` | Hide App in Recents | `WindowManager.LayoutParams.FLAG_SECURE` | `utils/PrivacyUtils.kt` |
| `@capacitor/share` | Share Content | `Intent(Intent.ACTION_SEND)` | *Native Intent* |
| `@capacitor/haptics` | Vibration | `Vibrator` / `HapticFeedbackConstants` | *Native View Haptics* |

## 4. Key Files Created

- **`MainActivity.kt`**: Entry point, setups Theme and Privacy Screen.
- **`data/AppDatabase.kt`**: Main database definition.
- **`data/Entities.kt`**: Data models (DiaryEntry, Note, etc.).
- **`utils/FileUtils.kt`**: Handling image saving to internal storage.
- **`utils/ZipUtils.kt`**: Handling backup compression/decompression.
- **`utils/NotificationUtils.kt`**: Scheduling reminders via AlarmManager.
- **`ui/Theme.kt`**: Basic Material 3 Theme setup.

## 5. Implementation Status (Completed)

1.  **UI Implementation**:
    - `DiaryListScreen` (List & Calendar Tabs).
    - `WriteDiaryScreen` (Add/Edit/Delete, Image Picker).
    - `SettingsScreen` (Backup/Restore, Security).
    - `EntryDetailScreen` (View Mode).
    - `LockScreen` (Security).
2.  **Logic Wiring**: MVVM connected via `DiaryViewModel` and `DiaryRepository`.
3.  **Backup/Restore**: Fully implemented with ZIP export/import using Storage Access Framework.
4.  **Security**: App Lock on startup, Password Hashing, Privacy Screen (Window Flag).
5.  **Notifications**: Channel creation and Alarm scheduling.

## 6. Building

Run the following command in the `native_app` directory:

```bash
./gradlew assembleDebug
```
