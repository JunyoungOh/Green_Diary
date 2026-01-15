import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { AppState, DiaryEntry, ScheduleEvent, Note, AppContextType, UserProfile, BackupData, Tab } from '../types';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { readImageFromFilesystem, saveImageToFilesystem } from '../utils/imageUtils';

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
  // Subtract offset minutes
  if (event.alarm) {
    return new Date(eventDate.getTime() - event.alarm.offset * 60 * 1000);
  }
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
        // Create channels for different alarm types (Sound, Vibrate, Both)
        // Note: Android Channels are immutable once created, so we use different IDs to apply new settings.

        // 1. Sound Only
        await LocalNotifications.createChannel({
            id: 'greenday_channel_sound_v4',
            name: 'GreenDay Alarms (Sound)',
            description: 'Alarms with sound only',
            importance: 5, // High
            visibility: 1,
            sound: 'greenday_alarm',
            vibration: false,
        });

        // 2. Vibrate Only
        await LocalNotifications.createChannel({
            id: 'greenday_channel_vibrate_v4',
            name: 'GreenDay Alarms (Vibrate)',
            description: 'Alarms with vibration only',
            importance: 5,
            visibility: 1,
            sound: undefined,
            vibration: true,
        });

        // 3. Both
        await LocalNotifications.createChannel({
            id: 'greenday_channel_both_v4',
            name: 'GreenDay Alarms',
            description: 'Alarms with sound and vibration',
            importance: 5,
            visibility: 1,
            sound: 'greenday_alarm',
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

  const bodyText = event.alarm.offset === 0
      ? `${event.title} - 지금 시작합니다.`
      : `${event.title} - ${event.alarm.offset}분 후에 시작합니다.`;

  // Use a hash of ID for notification ID (needs to be integer for Android)
  let hash = 0;
  for (let i = 0; i < event.id.length; i++) {
    const char = event.id.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  const notifId = Math.abs(hash);

  if (Capacitor.isNativePlatform()) {
    // Select channel based on alarm type
    let channelId = 'greenday_channel_sound_v4'; // Default
    if (event.alarm.type === 'vibrate') {
        channelId = 'greenday_channel_vibrate_v4';
    } else if (event.alarm.type === 'both') {
        channelId = 'greenday_channel_both_v4';
    }

    await LocalNotifications.schedule({
      notifications: [
        {
          title: 'GreenDay 일정 알림',
          body: bodyText,
          id: notifId,
          schedule: { at: notificationDate },
          channelId: channelId,
          extra: { eventId: event.id }
        }
      ]
    });
  } else {
    // Web Fallback
    const delay = notificationDate.getTime() - Date.now();
    setTimeout(async () => {
      if (Notification.permission === 'granted') {
        new Notification('GreenDay 일정 알림', {
          body: bodyText,
          icon: '/favicon.ico',
          tag: event.id,
        });

        if ((event.alarm?.type === 'vibrate' || event.alarm?.type === 'both') && 'vibrate' in navigator) {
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
    language: 'en'
  }
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(() => {
    try {
      const localData = localStorage.getItem('greenDayData');
      return localData ? JSON.parse(localData) : initialState;
    } catch {
      return initialState;
    }
  });
  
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

  // Initialize lock state
  useEffect(() => {
    if (isInitialMount.current) {
      if (state.userProfile.password) {
        setIsLocked(true);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('greenDayData', JSON.stringify(state));
  }, [state]);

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

  const addDiaryEntry = (entry: DiaryEntry) => {
    setState(prev => {
      const filtered = prev.diaryEntries.filter(e => e.date !== entry.date);
      return { ...prev, diaryEntries: [...filtered, entry] };
    });
  };

  const getDiaryEntry = (date: string) => {
    return state.diaryEntries.find(e => e.date === date);
  };

  const deleteDiaryEntry = (date: string) => {
    setState(prev => ({
      ...prev,
      diaryEntries: prev.diaryEntries.filter(e => e.date !== date)
    }));
  };

  const addScheduleEvent = (event: ScheduleEvent) => {
    setState(prev => ({ ...prev, scheduleEvents: [...prev.scheduleEvents, event] }));
    if (event.alarm && event.time && !event.completed) {
      scheduleNotification(event);
    }
  };

  const updateScheduleEvent = (event: ScheduleEvent) => {
    setState(prev => ({
      ...prev,
      scheduleEvents: prev.scheduleEvents.map(e => e.id === event.id ? event : e)
    }));
    cancelNotification(event.id);
    if (event.alarm && event.time && !event.completed) {
      scheduleNotification(event);
    }
  };

  const toggleScheduleEvent = (id: string) => {
    setState(prev => {
      const updatedEvents = prev.scheduleEvents.map(e => {
        if (e.id === id) {
          const updated = { ...e, completed: !e.completed };
          if (updated.completed) {
            cancelNotification(id);
          } else if (updated.alarm && updated.time) {
            scheduleNotification(updated);
          }
          return updated;
        }
        return e;
      });
      return { ...prev, scheduleEvents: updatedEvents };
    });
  };

  const deleteScheduleEvent = (id: string) => {
    cancelNotification(id);
    setState(prev => ({
      ...prev,
      scheduleEvents: prev.scheduleEvents.filter(e => e.id !== id)
    }));
  };

  const addNote = (note: Note) => {
    setState(prev => ({ ...prev, notes: [note, ...prev.notes] }));
  };

  const updateNote = (note: Note) => {
    setState(prev => ({
      ...prev,
      notes: prev.notes.map(n => n.id === note.id ? note : n)
    }));
  };

  const deleteNote = (id: string) => {
    setState(prev => ({ ...prev, notes: prev.notes.filter(n => n.id !== id) }));
  };

  const togglePinNote = (id: string) => {
    setState(prev => ({
      ...prev,
      notes: prev.notes.map(n => 
        n.id === id ? { ...n, pinned: !n.pinned } : n
      ).sort((a, b) => (b.pinned === a.pinned ? 0 : b.pinned ? 1 : -1))
    }));
  };

  const updateUserProfile = (profile: UserProfile) => {
    setState(prev => ({ ...prev, userProfile: profile }));
  };

  const lockApp = () => {
    if (state.userProfile.password) {
      setIsLocked(true);
    }
  };

  const unlockApp = () => {
    setIsLocked(false);
    lastActiveTime.current = Date.now();
  };

  const exportData = async (): Promise<BackupData> => {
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
  };

  const importData = async (backup: BackupData): Promise<{ success: boolean; message: string }> => {
    try {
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
      if (Capacitor.isNativePlatform() && data.diaryEntries) {
        for (const entry of data.diaryEntries) {
          if (entry.images && entry.images.length > 0) {
            const newImages: string[] = [];
            for (const img of entry.images) {
              if (img.startsWith('data:')) {
                // Save base64 to filesystem
                const savedUri = await saveImageToFilesystem(img);
                newImages.push(savedUri);
              } else {
                newImages.push(img);
              }
            }
            entry.images = newImages;
          }
        }
      }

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
  };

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
