import React, { useState, useEffect } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { useApp } from './context/AppContext';
import BottomNav from './components/BottomNav';
import DiaryScreen from './components/DiaryScreen';
import CalendarScreen from './components/CalendarScreen';
import ScheduleScreen from './components/ScheduleScreen';
import NotesScreen from './components/NotesScreen';
import FortuneScreen from './components/FortuneScreen';
import LockScreen from './components/LockScreen';
import { Tab } from './types';

const App: React.FC = () => {
  // Initialize from local storage or default to Diary
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const saved = localStorage.getItem('activeTab');
    return (saved as Tab) || Tab.Diary;
  });

  const { isKeyboardOpen, isModalOpen, isLocked } = useApp();

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  // Back Button Logic
  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      const backListener = CapacitorApp.addListener('backButton', () => {
        // If a modal is open, the specific component handles the back button to close it.
        // We only handle navigation here if NO modal is open.
        if (!isModalOpen) {
          if (activeTab !== Tab.Diary) {
            setActiveTab(Tab.Diary);
          } else {
            // If on Diary tab and no modal, exit app
            CapacitorApp.exitApp();
          }
        }
      });

      return () => {
        backListener.then(h => h.remove());
      };
    }
  }, [isModalOpen, activeTab]);

  const renderScreen = () => {
    switch (activeTab) {
      case Tab.Diary:
        return <DiaryScreen />;
      case Tab.Calendar:
        return <CalendarScreen />;
      case Tab.Schedule:
        return <ScheduleScreen />;
      case Tab.Notes:
        return <NotesScreen />;
      case Tab.Fortune:
        return <FortuneScreen />;
      default:
        return <DiaryScreen />;
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-surface relative">
      {isLocked && <LockScreen />}
      <main className="flex-1 h-full w-full overflow-hidden relative">
        {renderScreen()}
      </main>
      {/* Hide BottomNav if keyboard is open to prevent it from riding up */}
      {!isKeyboardOpen && <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />}
    </div>
  );
};

export default App;