import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import { AppState, DiaryEntry, ScheduleEvent, Note, AppContextType, UserProfile, BackupData } from '../types';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';

const BACKUP_VERSION = '1.0.0';

const AppContext = createContext<AppContextType | undefined>(undefined);

// Helper to convert event time to Date object
const getNotificationDate = (event: ScheduleEvent): Date | null => {
  if (!event.time) return null;
  const [hours, minutes] = event.time.split(':').map(Number);
  const eventDate = new Date(event.date);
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

const scheduleNotification = async (event: ScheduleEvent) => {
  if (!event.alarm || !event.time) return;

  const notificationDate = getNotificationDate(event);
  if (!notificationDate) return;
  
  // Only schedule if future
  if (notificationDate.getTime() <= Date.now()) return;

  const offsetText = event.alarm.offset === 0
    ? '지금'
    : `${event.alarm.offset}분 후`;

  // Use a hash of ID for notification ID (needs to be integer for Android)
  // Simple hash function
  let hash = 0;
  for (let i = 0; i < event.id.length; i++) {
    const char = event.id.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  const notifId = Math.abs(hash);

  if (Capacitor.isNativePlatform()) {
    await LocalNotifications.schedule({
      notifications: [
        {
          title: 'GreenDay 일정 알림',
          body: `${event.title} - ${offsetText} 시작`,
          id: notifId,
          schedule: { at: notificationDate },
          sound: event.alarm.type === 'sound' ? undefined : undefined, // Default sound
          extra: { eventId: event.id },
          channelId: 'default' // Ensure you have a channel on Android if customized
        }
      ]
    });
  } else {
    // Web Fallback
    const delay = notificationDate.getTime() - Date.now();
    setTimeout(async () => {
      if (Notification.permission === 'granted') {
        new Notification('GreenDay 일정 알림', {
          body: `${event.title} - ${offsetText} 시작`,
          icon: '/favicon.ico',
          tag: event.id,
        });
        if (event.alarm?.type === 'vibrate' && 'vibrate' in navigator) {
            navigator.vibrate([200, 100, 200, 100, 200]);
        }
      }
    }, delay);
  }
};

const cancelNotification = async (eventId: string) => {
  // Recalculate hash ID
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
  // Web fallback doesn't easily support cancelling setTimeouts without storing IDs separately,
  // but in this hybrid approach, we assume native for Android focus.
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
    language: 'ko'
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
  
  const isInitialMount = useRef(true);

  useEffect(() => {
    localStorage.setItem('greenDayData', JSON.stringify(state));
  }, [state]);
  
  // Schedule all notifications on initial load
  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      
      const setupNotifications = async () => {
        // Request permissions on startup
        await requestNotificationPermission();

        // In a real app, you might check if notifications are already scheduled using LocalNotifications.getPending()
        // Here we just re-schedule future ones or rely on what's there.
        // For simplicity, we can just ensure permissions are asked.
      };
      
      setupNotifications();
    }
  }, []);

  const addDiaryEntry = (entry: DiaryEntry) => {
    setState(prev => {
      // Remove existing entry for same date if exists, then add new one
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
    // Reschedule notification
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

  const exportData = (): BackupData => {
    return {
      version: BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      data: state
    };
  };

  const importData = (backup: BackupData): { success: boolean; message: string } => {
    try {
      // Validate backup structure
      if (!backup || !backup.data) {
        return { success: false, message: '잘못된 백업 파일 형식입니다.' };
      }

      if (!backup.version) {
        return { success: false, message: '백업 파일 버전 정보가 없습니다.' };
      }

      const { data } = backup;

      // Validate required fields
      if (!Array.isArray(data.diaryEntries) || 
          !Array.isArray(data.scheduleEvents) || 
          !Array.isArray(data.notes)) {
        return { success: false, message: '백업 데이터 구조가 올바르지 않습니다.' };
      }

      // Import the data
      setState({
        diaryEntries: data.diaryEntries || [],
        scheduleEvents: data.scheduleEvents || [],
        notes: data.notes || [],
        userProfile: data.userProfile || { name: '', birthDate: '', language: 'ko' }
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
      exportData,
      importData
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
