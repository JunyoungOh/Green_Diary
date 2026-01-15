import React from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Tab } from '../types';

interface BottomNavProps {
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onTabChange }) => {
  const navItems = [
    { id: Tab.Diary, icon: 'edit_square' },
    { id: Tab.Calendar, icon: 'calendar_month' },
    { id: Tab.Schedule, icon: 'checklist' },
    { id: Tab.Notes, icon: 'sticky_note_2' },
    { id: Tab.Fortune, icon: 'auto_awesome' },
  ];

  const handleTabChange = async (tab: Tab) => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
    onTabChange(tab);
  };

  return (
    <nav className="shrink-0 bg-white/90 backdrop-blur-xl border-t border-black/[0.03] pb-safe pt-3 px-6 z-20 absolute bottom-0 w-full">
      <ul className="flex items-center justify-between">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <li key={item.id} className="flex-1">
              <button
                onClick={() => handleTabChange(item.id)}
                className={`w-full flex flex-col items-center justify-center gap-1 group transition-colors duration-300 ${
                  isActive ? 'text-text-main' : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                <div className={`relative p-1 transition-transform duration-300 ${isActive ? '-translate-y-1' : ''}`}>
                  <span className={`material-symbols-rounded text-[32px] ${isActive ? 'text-primary icon-filled drop-shadow-sm' : ''}`}>
                    {item.icon}
                  </span>
                  {isActive && (
                    <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-primary shadow-[0_0_8px_rgba(43,238,43,0.6)]"></div>
                  )}
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default BottomNav;