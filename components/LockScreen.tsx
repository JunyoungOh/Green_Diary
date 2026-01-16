import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useApp } from '../context/AppContext';

const LockScreen: React.FC = () => {
  const { state, unlockApp } = useApp();
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [showHint, setShowHint] = useState(false);

  const handleNumberClick = async (num: string) => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
    if (input.length < 4) {
      const newInput = input + num;
      setInput(newInput);
      if (newInput.length === 4) {
        checkPassword(newInput);
      }
    }
  };

  const handleDelete = async () => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
    setInput(prev => prev.slice(0, -1));
    setError(false);
  };

  const checkPassword = (password: string) => {
    if (password === state.userProfile.password) {
      unlockApp();
      setInput('');
      setError(false);
      setShowHint(false);
    } else {
      setError(true);
      setShowHint(true);
      setTimeout(() => {
        setInput('');
        setError(false);
      }, 500);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-surface flex flex-col items-center justify-center p-6 animate-fade-in">
      <div className="mb-8 text-center animate-slide-up">
        <div className="size-20 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4 text-primary-dark">
          <span className="material-symbols-rounded text-4xl">lock</span>
        </div>
        <h2 className="text-2xl font-bold text-text-main mb-2">App Locked</h2>
        <p className="text-text-muted">Enter your passcode</p>
      </div>

      {showHint && state.userProfile.passwordHint && (
        <div className="mb-6 px-4 py-2 bg-red-50 text-red-500 rounded-lg text-sm animate-shake">
          Hint: {state.userProfile.passwordHint}
        </div>
      )}

      <div className="flex gap-4 mb-12 animate-slide-up" style={{ animationDelay: '0.1s' }}>
        {[0, 1, 2, 3].map(i => (
          <div
            key={i}
            className={`size-4 rounded-full border-2 transition-all duration-300 ${
              input.length > i
                ? 'bg-primary border-primary'
                : error
                  ? 'border-red-500 bg-red-100'
                  : 'border-gray-300'
            }`}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-x-8 gap-y-6 max-w-[280px] animate-slide-up" style={{ animationDelay: '0.2s' }}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
          <button
            key={num}
            onClick={() => handleNumberClick(num.toString())}
            className="size-16 rounded-full bg-white shadow-sm border border-gray-100 text-2xl font-bold text-text-main active:bg-gray-50 active:scale-95 transition-all"
          >
            {num}
          </button>
        ))}
        <div className="size-16"></div>
        <button
          onClick={() => handleNumberClick('0')}
          className="size-16 rounded-full bg-white shadow-sm border border-gray-100 text-2xl font-bold text-text-main active:bg-gray-50 active:scale-95 transition-all"
        >
          0
        </button>
        <button
          onClick={handleDelete}
          className="size-16 rounded-full flex items-center justify-center text-text-muted active:text-text-main active:scale-95 transition-all"
        >
          <span className="material-symbols-rounded text-2xl">backspace</span>
        </button>
      </div>
    </div>
  );
};

export default LockScreen;
