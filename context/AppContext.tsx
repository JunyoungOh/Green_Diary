import React, { createContext, useContext, useState, useEffect, useRef, ReactNode, useCallback } from 'react';
import { AppState, DiaryEntry, ScheduleEvent, Note, AppContextType, UserProfile, BackupData, Tab } from '../types';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { readImageFromFilesystem, saveImageToFilesystem } from '../utils/imageUtils';
import { db, migrateFromLocalStorage } from '../db';

const BACKUP_VERSION = '1.0.0';

const AppContext = createContext<AppContextType | undefined>(undefined);

// Helper to convert event time to Date object
const getNotificationDate = (event: ScheduleEvent): Date | null => {
  if (!event.time) return null;
  // Use endDate if available, otherwise date
  const targetDateStr = event.endDate || event.date;
  const [hours, minutes] = event.time.split(':').map(Number);
  const eventDate = new Date(targetDateStr);
  eventDate.setHours(hours, minutes, 0, 0);
  // Alarm starts at event time (offset 0 equivalent)
  return eventDate;
};

const requestNotificationPermission = async (): Promise<boolean> => {
  if (Capacitor.isNativePlatform()) {
    const result = await LocalNotifications.requestPermissions();
    return result.display === 'granted';
  } else {
    // Web fallback
    if (!('Notification' in window)) {
      console.log('This browser does not support notifications');
      return false;
    }
    if (Notification.permission === 'granted') {
      return true;
    }
    if (Notification.permission !== 'denied') {
      const permission = await Notification.requestPermission();
      return permission === 'granted';
    }
    return false;
  }
};

const createNotificationChannel = async () => {
    if (Capacitor.isNativePlatform()) {
        // Standard channel for all alarms
        await LocalNotifications.createChannel({
            id: 'greenday_channel_reminder',
            name: 'GreenDay Alarms',
            description: 'Notifications for your scheduled events',
            importance: 5, // High
            visibility: 1,
            vibration: true,
        });
    }
};

const scheduleNotification = async (event: ScheduleEvent) => {
  if (!event.alarm || !event.time) return;

  const notificationDate = getNotificationDate(event);
  if (!notificationDate) return;
  
  // Only schedule if future
  if (notificationDate.getTime() <= Date.now()) return;

  // Use a hash of ID for notification ID (needs to be integer for Android)
  let hash = 0;
  for (let i = 0; i < event.id.length; i++) {
    const char = event.id.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  const notifId = Math.abs(hash);

  if (Capacitor.isNativePlatform()) {
    // Basic implementation: Schedule one notification at event time.
    // If complex duration logic is needed (e.g. repeating), it would go here.
    // For now, we respect the user request to "Start at specified time".
    await LocalNotifications.schedule({
      notifications: [
        {
          title: `[Reminder] ${event.title}`,
          body: '',
          id: notifId,
          schedule: { at: notificationDate },
          channelId: 'greenday_channel_reminder',
          extra: { eventId: event.id, duration: event.alarm.duration }
        }
      ]
    });
  } else {
    // Web Fallback
    const delay = notificationDate.getTime() - Date.now();
    setTimeout(async () => {
      if (Notification.permission === 'granted') {
        new Notification(`[Reminder] ${event.title}`, {
          body: '',
          icon: '/favicon.ico',
          tag: event.id,
        });

        if ('vibrate' in navigator) {
            navigator.vibrate([500, 200, 500]);
        }
      }
    }, delay);
  }
};

const cancelNotification = async (eventId: string) => {
  let hash = 0;
  for (let i = 0; i < eventId.length; i++) {
    const char = eventId.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  const notifId = Math.abs(hash);

  if (Capacitor.isNativePlatform()) {
    await LocalNotifications.cancel({ notifications: [{ id: notifId }] });
  }
};

const initialState: AppState = {
  diaryEntries: [],
  scheduleEvents: [
    { id: '1', title: 'Welcome to GreenDay', date: new Date().toISOString().split('T')[0], time: '09:00', color: 'bg-green-400', completed: false }
  ],
  notes: [
    { id: '1', title: 'First Note', content: 'Welcome to your new diary app!', createdAt: Date.now(), color: 'bg-white', pinned: true }
  ],
  userProfile: {
    name: '',
    birthDate: '',
    language: 'en',
    compressImages: true
  }
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(initialState);
  const [isLoading, setIsLoading] = useState(true);
  
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const saved = localStorage.getItem('activeTab');
    return (saved as Tab) || Tab.Diary;
  });
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  const lastActiveTime = useRef<number>(Date.now());
  const isInitialMount = useRef(true);

  // Initialize DB and Load Data
  useEffect(() => {
    const init = async () => {
      // 1. Migrate if needed
      await migrateFromLocalStorage();

      // 2. Fetch all data
      const [entries, events, notes, profile] = await Promise.all([
        db.diaryEntries.toArray(),
        db.scheduleEvents.toArray(),
        db.notes.toArray(),
        db.userProfile.get('current_user')
      ]);

      const newState: AppState = {
        diaryEntries: entries || [],
        scheduleEvents: events || [],
        notes: notes || [],
        userProfile: profile || { name: '', birthDate: '', language: 'en', compressImages: true }
      };

      // Ensure compressImages defaults to true if undefined (migration case)
      if (newState.userProfile.compressImages === undefined) {
        newState.userProfile.compressImages = true;
      }

      setState(newState);
      setIsLoading(false);

      // Check lock state after loading profile
      if (newState.userProfile.password) {
        setIsLocked(true);
      }
    };
    init();
  }, []);

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  // Theme Logic
  useEffect(() => {
    const themes = {
      green: {
        '--color-primary': '#2bee2b',
        '--color-primary-dark': '#22aa22',
        '--color-surface': '#f8fcf8',
        '--color-surface-dark': '#102210',
        '--color-text-main': '#0d1b0d',
        '--color-text-muted': '#4c9a4c',
        '--shadow-glow': '0 0 15px rgba(43, 238, 43, 0.3)',
      },
      mono: {
        '--color-primary': '#ffffff',
        '--color-primary-dark': '#999999',
        '--color-surface': '#000000',
        '--color-surface-dark': '#111111',
        '--color-text-main': '#ffffff',
        '--color-text-muted': '#a3a3a3',
        '--shadow-glow': '0 0 15px rgba(255, 255, 255, 0.3)',
      },
      pink: {
        '--color-primary': '#fbbf24', // Amber/Yellow
        '--color-primary-dark': '#f59e0b',
        '--color-surface': '#fff1f2', // Light Pink
        '--color-surface-dark': '#fbcfe8', // Lighter Pink for contrast or Dark Pink
        '--color-text-main': '#881337',
        '--color-text-muted': '#be185d',
        '--shadow-glow': '0 0 15px rgba(251, 191, 36, 0.3)',
      }
    };

    const currentTheme = state.userProfile.theme || 'green';
    const themeVars = themes[currentTheme] || themes['green'];

    const root = document.documentElement;
    Object.entries(themeVars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  }, [state.userProfile.theme]);

  // Font Logic
  useEffect(() => {
    const fontMap: Record<string, string> = {
      'pretendard': '"Pretendard", "Plus Jakarta Sans", sans-serif',
      'dahyun': '"Dahyun", "Pretendard", sans-serif',
      'peace': '"Peace", "Pretendard", sans-serif',
    };
    const font = state.userProfile.fontFamily || 'pretendard';
    const fontValue = fontMap[font] || fontMap['pretendard'];
    document.documentElement.style.setProperty('--font-content', fontValue);
  }, [state.userProfile.fontFamily]);
  
  // Setup Notifications & Keyboard Listeners
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      
      const setupNotifications = async () => {
        await requestNotificationPermission();
        await createNotificationChannel();
      };
      
      setupNotifications();
    }

    // Global Keyboard Listeners & App State Listeners
    if (Capacitor.isNativePlatform()) {
      const showListener = Keyboard.addListener('keyboardWillShow', () => {
        setIsKeyboardOpen(true);
      });
      const hideListener = Keyboard.addListener('keyboardWillHide', () => {
        setIsKeyboardOpen(false);
      });

      // App State Listener for Auto-Lock
      const appStateListener = CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) {
          // App went to background
          lastActiveTime.current = Date.now();
        } else {
          // App came to foreground
          const timeElapsed = Date.now() - lastActiveTime.current;
          // 5 minutes = 5 * 60 * 1000 ms
          if (timeElapsed > 5 * 60 * 1000 && state.userProfile.password) {
            setIsLocked(true);
          }
        }
      });

      // Notification Action Listener (Deep Link)
      const notificationActionListener = LocalNotifications.addListener('localNotificationActionPerformed', (notification) => {
        const eventId = notification.notification.extra?.eventId;
        if (eventId) {
          setActiveTab(Tab.Schedule);
          setSelectedEventId(eventId);
        }
      });

      return () => {
        showListener.then(h => h.remove());
        hideListener.then(h => h.remove());
        appStateListener.then(h => h.remove());
        notificationActionListener.then(h => h.remove());
      };
    }
  }, [state.userProfile.password]);

  const addDiaryEntry = useCallback(async (entry: DiaryEntry) => {
    await db.diaryEntries.put(entry);
    setState(prev => {
      const filtered = prev.diaryEntries.filter(e => e.date !== entry.date);
      return { ...prev, diaryEntries: [...filtered, entry] };
    });
  }, []);

  const getDiaryEntry = useCallback((date: string) => {
    return state.diaryEntries.find(e => e.date === date);
  }, [state.diaryEntries]);

  const deleteDiaryEntry = useCallback(async (date: string) => {
    // We need to find the entry ID to delete by key, but here we treat date as key often.
    // However, our schema says 'id' is PK.
    // In DiaryScreen/CalendarScreen, we use formatDateKey(date) as ID usually.
    // Let's ensure we delete by the correct ID.
    // If we look at previous code: addDiaryEntry passes { id: key, date: key ... }
    // So ID is the date string.
    await db.diaryEntries.delete(date);
    setState(prev => ({
      ...prev,
      diaryEntries: prev.diaryEntries.filter(e => e.date !== date)
    }));
  }, []);

  const addScheduleEvent = useCallback(async (event: ScheduleEvent) => {
    await db.scheduleEvents.put(event);
    setState(prev => ({ ...prev, scheduleEvents: [...prev.scheduleEvents, event] }));
    if (event.alarm && event.time && !event.completed) {
      scheduleNotification(event);
    }
  }, []);

  const updateScheduleEvent = useCallback(async (event: ScheduleEvent) => {
    await db.scheduleEvents.put(event);
    setState(prev => ({
      ...prev,
      scheduleEvents: prev.scheduleEvents.map(e => e.id === event.id ? event : e)
    }));
    cancelNotification(event.id);
    if (event.alarm && event.time && !event.completed) {
      scheduleNotification(event);
    }
  }, []);

  const toggleScheduleEvent = useCallback(async (id: string) => {
    // Note: We need to access state.scheduleEvents.
    // To avoid dependency on state (and frequent updates), we could use functional state update pattern more,
    // but here we need the 'event' object first to check completion status.
    // So we'll have to depend on state.scheduleEvents or use a ref for state?
    // Using functional update for setState is good, but we need to know the event to put in DB.
    // A better way is to fetch from DB or find in previous state inside setState, but we need to await DB.

    // For now, let's just use state.scheduleEvents in dependency array.
    // It will change when events change, which is fine.
    // Or we can find it in the state passed to setState, but we need to do the DB operation.

    // Re-implementing to avoid state dependency if possible?
    // Actually, context re-renders when state changes, so useCallback will re-create.
    // This is expected. But 'unlockApp' does NOT depend on state, so it should be stable.
    // 'toggleScheduleEvent' DOES depend on state (to find the event).

    // Wait, if we use the state from the closure, we need to add state to dependency.
    const event = state.scheduleEvents.find(e => e.id === id);
    if (event) {
        const updated = { ...event, completed: !event.completed };
        await db.scheduleEvents.put(updated);

        setState(prev => {
            const updatedEvents = prev.scheduleEvents.map(e => e.id === id ? updated : e);
            return { ...prev, scheduleEvents: updatedEvents };
        });

        if (updated.completed) {
            cancelNotification(id);
        } else if (updated.alarm && updated.time) {
            scheduleNotification(updated);
        }
    }
  }, [state.scheduleEvents]);

  const deleteScheduleEvent = useCallback(async (id: string) => {
    await db.scheduleEvents.delete(id);
    cancelNotification(id);
    setState(prev => ({
      ...prev,
      scheduleEvents: prev.scheduleEvents.filter(e => e.id !== id)
    }));
  }, []);

  const addNote = useCallback(async (note: Note) => {
    await db.notes.put(note);
    setState(prev => ({ ...prev, notes: [note, ...prev.notes] }));
  }, []);

  const updateNote = useCallback(async (note: Note) => {
    await db.notes.put(note);
    setState(prev => ({
      ...prev,
      notes: prev.notes.map(n => n.id === note.id ? note : n)
    }));
  }, []);

  const deleteNote = useCallback(async (id: string) => {
    await db.notes.delete(id);
    setState(prev => ({ ...prev, notes: prev.notes.filter(n => n.id !== id) }));
  }, []);

  const togglePinNote = useCallback(async (id: string) => {
    const note = state.notes.find(n => n.id === id);
    if (note) {
        const updated = { ...note, pinned: !note.pinned };
        await db.notes.put(updated);
        setState(prev => ({
            ...prev,
            notes: prev.notes.map(n =>
                n.id === id ? updated : n
            ).sort((a, b) => (b.pinned === a.pinned ? 0 : b.pinned ? 1 : -1))
        }));
    }
  }, [state.notes]);

  const updateUserProfile = useCallback(async (profile: UserProfile) => {
    await db.userProfile.put(profile, 'current_user');
    setState(prev => ({ ...prev, userProfile: profile }));
  }, []);

  const lockApp = useCallback(() => {
    if (state.userProfile.password) {
      setIsLocked(true);
    }
  }, [state.userProfile.password]);

  const unlockApp = useCallback(() => {
    setIsLocked(false);
    lastActiveTime.current = Date.now();
  }, []);

  const exportData = useCallback(async (): Promise<BackupData> => {
    // Deep clone state to avoid mutating original state during processing
    const stateClone = JSON.parse(JSON.stringify(state)) as AppState;

    if (Capacitor.isNativePlatform()) {
      // Iterate through diary entries and convert image paths to base64
      for (const entry of stateClone.diaryEntries) {
        if (entry.images && entry.images.length > 0) {
          const newImages: string[] = [];
          for (const img of entry.images) {
            // Check if it's a file URI (starts with file:// or doesn't start with data:)
            if (!img.startsWith('data:') && !img.startsWith('http')) {
              const base64 = await readImageFromFilesystem(img);
              if (base64) {
                newImages.push(base64);
              } else {
                // If failed to read, keep original path? Or skip?
                // Keeping original path might be useless on other devices,
                // but safer than losing the reference entirely if it's just a read error.
                newImages.push(img);
              }
            } else {
              newImages.push(img);
            }
          }
          entry.images = newImages;
        }
      }
    }

    return {
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      data: stateClone
    };
  }, [state]);

  const importData = useCallback(async (backup: BackupData): Promise<{ success: boolean; message: string }> => {
    try {
      // In Native mode with ZIP backup, 'backup' argument might be used differently by the UI,
      // but AppContext.importData usually takes a JS object.
      // If we are restoring from ZIP (Native), the logic is handled in `restoreBackupFile` in `backupUtils.ts`
      // which returns the parsed data. We then pass that data here to update State/DB.

      if (!backup || !backup.data) {
        return { success: false, message: '잘못된 백업 파일 형식입니다.' };
      }
      if (!backup.version) {
        return { success: false, message: '백업 파일 버전 정보가 없습니다.' };
      }
      const { data } = backup;
      if (!Array.isArray(data.diaryEntries) || 
          !Array.isArray(data.scheduleEvents) || 
          !Array.isArray(data.notes)) {
        return { success: false, message: '백업 데이터 구조가 올바르지 않습니다.' };
      }

      // Process images if on native platform
      // NOTE: When restoring from ZIP via `restoreBackupFile`, images are already moved to filesystem
      // and paths in `data` are updated to point to them. So we don't need to process base64 here usually.
      // But if importing a legacy JSON backup with Base64, we still need this.
      if (Capacitor.isNativePlatform() && data.diaryEntries) {
        for (const entry of data.diaryEntries) {
          if (entry.images && entry.images.length > 0) {
            const newImages: string[] = [];
            for (const img of entry.images) {
              if (img.startsWith('data:')) {
                // Legacy Base64 support
                const savedUri = await saveImageToFilesystem(img);
                newImages.push(savedUri);
              } else {
                // ZIP restore path (already valid file URI or relative path processed by restoreBackupFile)
                newImages.push(img);
              }
            }
            entry.images = newImages;
          }
        }
      }

      // Update DB with imported data
      await db.transaction('rw', db.diaryEntries, db.scheduleEvents, db.notes, db.userProfile, async () => {
          await db.diaryEntries.clear();
          await db.scheduleEvents.clear();
          await db.notes.clear();

          if (data.diaryEntries?.length) await db.diaryEntries.bulkPut(data.diaryEntries);
          if (data.scheduleEvents?.length) await db.scheduleEvents.bulkPut(data.scheduleEvents);
          if (data.notes?.length) await db.notes.bulkPut(data.notes);
          if (data.userProfile) await db.userProfile.put(data.userProfile, 'current_user');
      });

      setState({
        diaryEntries: data.diaryEntries || [],
        scheduleEvents: data.scheduleEvents || [],
        notes: data.notes || [],
        userProfile: data.userProfile || { name: '', birthDate: '', language: 'en' }
      });
      return { success: true, message: '백업을 성공적으로 불러왔습니다.' };
    } catch (error) {
      console.error('Import error:', error);
      return { success: false, message: '백업 파일을 불러오는 중 오류가 발생했습니다.' };
    }
  }, []);

  return (
    <AppContext.Provider value={{
      state,
      isKeyboardOpen,
      isModalOpen,
      setIsModalOpen,
      addDiaryEntry,
      getDiaryEntry,
      deleteDiaryEntry,
      addScheduleEvent,
      updateScheduleEvent,
      toggleScheduleEvent,
      deleteScheduleEvent,
      addNote,
      updateNote,
      deleteNote,
      togglePinNote,
      updateUserProfile,
      lockApp,
      unlockApp,
      exportData,
      importData,
      isLocked: isLocked,
      activeTab,
      setActiveTab,
      selectedEventId,
      setSelectedEventId
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
