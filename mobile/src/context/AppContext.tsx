import React, { createContext, useContext, useState, useEffect, useRef, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { AppState, DiaryEntry, ScheduleEvent, Note, AppContextType, UserProfile, BackupData } from '../types';

const BACKUP_VERSION = '1.0.0';

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEY = 'greenDayData';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Notification scheduling utilities
const scheduledNotifications: Map<string, string> = new Map(); // eventId -> notificationId

const requestNotificationPermission = async (): Promise<boolean> => {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== 'granted') {
    console.log('Notification permission denied');
    return false;
  }
  
  // For Android, we need to set up a notification channel
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('schedule-alarms', {
      name: '일정 알림',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2BEE2B',
      sound: 'default',
    });
  }
  
  return true;
};

const scheduleNotification = async (event: ScheduleEvent) => {
  if (!event.alarm || !event.time) return;
  
  // Cancel existing notification for this event
  await cancelNotification(event.id);
  
  try {
    // Parse the event date and time
    const [hours, minutes] = event.time.split(':').map(Number);
    const eventDate = new Date(event.date);
    eventDate.setHours(hours, minutes, 0, 0);
    
    // Calculate notification time (subtract offset minutes)
    const notificationTime = new Date(eventDate.getTime() - event.alarm.offset * 60 * 1000);
    const now = new Date();
    
    // Only schedule if the notification time is in the future
    if (notificationTime.getTime() > now.getTime()) {
      const offsetText = event.alarm.offset === 0 
        ? '지금' 
        : `${event.alarm.offset}분 후`;
      
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'GreenDay 일정 알림',
          body: `${event.title} - ${offsetText} 시작`,
          sound: event.alarm.type === 'sound' ? 'default' : undefined,
          vibrate: event.alarm.type === 'vibrate' ? [0, 250, 250, 250] : undefined,
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: notificationTime,
          channelId: Platform.OS === 'android' ? 'schedule-alarms' : undefined,
        },
      });
      
      scheduledNotifications.set(event.id, notificationId);
    }
  } catch (error) {
    console.error('Failed to schedule notification:', error);
  }
};

const cancelNotification = async (eventId: string) => {
  const notificationId = scheduledNotifications.get(eventId);
  if (notificationId) {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
      scheduledNotifications.delete(eventId);
    } catch (error) {
      console.error('Failed to cancel notification:', error);
    }
  }
};

const initialState: AppState = {
  diaryEntries: [],
  scheduleEvents: [
    {
      id: '1',
      title: 'Welcome to GreenDay',
      date: new Date().toISOString().split('T')[0],
      time: '09:00',
      color: 'bg-green-400',
      completed: false
    }
  ],
  notes: [
    {
      id: '1',
      title: 'First Note',
      content: 'Welcome to your new diary app!',
      createdAt: Date.now(),
      color: 'bg-white',
      pinned: true
    }
  ],
  userProfile: {
    name: '',
    birthDate: '',
    language: 'ko'
  }
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, setState] = useState<AppState>(initialState);
  const [isLoaded, setIsLoaded] = useState(false);
  const isInitialMount = useRef(true);

  // Load data from AsyncStorage on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
        if (jsonValue !== null) {
          setState(JSON.parse(jsonValue));
        }
      } catch (e) {
        console.error('Failed to load data from storage:', e);
      } finally {
        setIsLoaded(true);
      }
    };
    loadData();
  }, []);
  
  // Schedule all notifications on initial load
  useEffect(() => {
    if (isLoaded && isInitialMount.current) {
      isInitialMount.current = false;
      
      const setupNotifications = async () => {
        const hasPermission = await requestNotificationPermission();
        if (hasPermission) {
          // Cancel all existing notifications and reschedule
          await Notifications.cancelAllScheduledNotificationsAsync();
          
          for (const event of state.scheduleEvents) {
            if (!event.completed && event.alarm && event.time) {
              await scheduleNotification(event);
            }
          }
        }
      };
      
      setupNotifications();
    }
  }, [isLoaded]);

  // Save data to AsyncStorage whenever state changes
  useEffect(() => {
    if (isLoaded) {
      const saveData = async () => {
        try {
          await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch (e) {
          console.error('Failed to save data to storage:', e);
        }
      };
      saveData();
    }
  }, [state, isLoaded]);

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

  const addScheduleEvent = async (event: ScheduleEvent) => {
    setState(prev => ({ ...prev, scheduleEvents: [...prev.scheduleEvents, event] }));
    // Schedule notification if alarm is set
    if (event.alarm && event.time && !event.completed) {
      await scheduleNotification(event);
    }
  };

  const updateScheduleEvent = async (event: ScheduleEvent) => {
    setState(prev => ({
      ...prev,
      scheduleEvents: prev.scheduleEvents.map(e => e.id === event.id ? event : e)
    }));
    // Reschedule notification
    await cancelNotification(event.id);
    if (event.alarm && event.time && !event.completed) {
      await scheduleNotification(event);
    }
  };

  const toggleScheduleEvent = async (id: string) => {
    let eventToUpdate: ScheduleEvent | undefined;
    
    setState(prev => {
      const updatedEvents = prev.scheduleEvents.map(e => {
        if (e.id === id) {
          const updated = { ...e, completed: !e.completed };
          eventToUpdate = updated;
          return updated;
        }
        return e;
      });
      return { ...prev, scheduleEvents: updatedEvents };
    });
    
    // Handle notification scheduling outside setState
    if (eventToUpdate) {
      if (eventToUpdate.completed) {
        await cancelNotification(id);
      } else if (eventToUpdate.alarm && eventToUpdate.time) {
        await scheduleNotification(eventToUpdate);
      }
    }
  };

  const deleteScheduleEvent = async (id: string) => {
    // Cancel any scheduled notification
    await cancelNotification(id);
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

  if (!isLoaded) {
    return null; // Or a loading spinner
  }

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
