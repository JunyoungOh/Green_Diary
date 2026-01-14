import React, { useState, useEffect } from 'react';
import BottomNav from './components/BottomNav';
import DiaryScreen from './components/DiaryScreen';
import CalendarScreen from './components/CalendarScreen';
import ScheduleScreen from './components/ScheduleScreen';
import NotesScreen from './components/NotesScreen';
import FortuneScreen from './components/FortuneScreen';
import SettingsScreen from './components/SettingsScreen';
import { Tab } from './types';

const App: React.FC = () => {
  // Initialize from local storage or default to Diary
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const saved = localStorage.getItem('activeTab');
    return (saved as Tab) || Tab.Diary;
  });

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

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
      case Tab.Settings:
        return <SettingsScreen />;
      default:
        return <DiaryScreen />;
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-surface relative">
      <main className="flex-1 h-full w-full overflow-hidden relative">
        {renderScreen()}
      </main>
      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

export default App;