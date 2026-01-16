import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

interface FontPickerProps {
  currentFont: string;
  onFontSelect: (font: string) => void;
  className?: string;
}

const fonts = [
  { id: 'Pretendard', name: '기본', family: 'Pretendard, "Plus Jakarta Sans", sans-serif' },
  { id: 'Dahyun', name: '다현체', family: 'Dahyun, Pretendard, sans-serif' },
  { id: 'Peace', name: '평화체', family: 'Peace, Pretendard, sans-serif' },
];

const FontPicker: React.FC<FontPickerProps> = ({ currentFont, onFontSelect, className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);

  const handleSelect = async (fontId: string) => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
    onFontSelect(fontId);
    setIsOpen(false);
  };

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface border border-gray-200 hover:bg-gray-50 active:scale-95 transition-all shadow-sm"
      >
        <div className="flex items-baseline text-xs">
            <span style={{ fontFamily: 'Pretendard' }}>가</span>
            <span style={{ fontFamily: 'Dahyun' }} className="mx-0.5">가</span>
            <span style={{ fontFamily: 'Peace' }}>가</span>
        </div>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          ></div>
          <div className="absolute right-0 top-full mt-2 w-32 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-fade-in flex flex-col">
            {fonts.map((font) => (
              <button
                key={font.id}
                onClick={() => handleSelect(font.id)}
                className={`flex items-center justify-between px-4 py-3 hover:bg-gray-50 transition-colors ${
                  currentFont === font.id ? 'bg-primary/10 text-primary-dark' : 'text-text-main'
                }`}
              >
                <span className="text-sm" style={{ fontFamily: font.family }}>가</span>
                <span className="text-xs text-gray-400">{font.name}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default FontPicker;
