import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState, DiaryEntry, ScheduleEvent, Note, AppContextType, UserProfile } from '../types';

const AppContext = createContext<AppContextType | undefined>(undefined);

const STORAGE_KEY = 'greenDayData';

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

  const addScheduleEvent = (event: ScheduleEvent) => {
    setState(prev => ({ ...prev, scheduleEvents: [...prev.scheduleEvents, event] }));
  };

  const updateScheduleEvent = (event: ScheduleEvent) => {
    setState(prev => ({
      ...prev,
      scheduleEvents: prev.scheduleEvents.map(e => e.id === event.id ? event : e)
    }));
  };

  const toggleScheduleEvent = (id: string) => {
    setState(prev => ({
      ...prev,
      scheduleEvents: prev.scheduleEvents.map(e =>
        e.id === id ? { ...e, completed: !e.completed } : e
      )
    }));
  };

  const deleteScheduleEvent = (id: string) => {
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
      updateUserProfile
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
