import React, { useState, useEffect, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import { useApp } from '../context/AppContext';

const LockScreen: React.FC = () => {
  const { state, unlockApp } = useApp();
  const [input, setInput] = useState('');
  const [error, setError] = useState(false);
  const [showHint, setShowHint] = useState(false);

  // State to toggle between Biometric and Password views
  const [showPasswordInput, setShowPasswordInput] = useState(!state.userProfile.biometricEnabled);
  const [biometricAttempts, setBiometricAttempts] = useState(0);

  // Use a ref to track if biometric verification is currently active
  const isVerifying = useRef(false);
  // Use a ref to track if the component is mounted
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const verifyBiometric = async () => {
      // Prevent multiple concurrent calls
      if (isVerifying.current) return;
      if (!state.userProfile.biometricEnabled || !Capacitor.isNativePlatform()) return;

      isVerifying.current = true;
      try {
        const available = await NativeBiometric.isAvailable();
        if (!available.isAvailable) {
          setShowPasswordInput(true);
          return;
        }

        const result = await NativeBiometric.verifyIdentity({
          reason: '앱 잠금 해제',
          title: 'GreenDay 잠금 해제',
          subtitle: '지문 또는 Face ID를 사용하세요',
          description: '생체 인식을 사용하여 잠금을 해제합니다'
        });

        if (!isMounted.current) return;

        if (result.success) {
           unlockApp();
           return;
        }
      } catch (e: any) {
        if (!isMounted.current) return;

        console.error('Biometric verification failed', e);

        // Ignore "User canceled" or "Authentication in progress" type errors
        // Code 10: User canceled
        // Code 13: Canceled by system (e.g. another prompt)
        const msg = e?.message || '';
        if (msg.includes('Code: 10') || msg.includes('Code: 13') || msg.includes('Canceled')) {
            return;
        }

        // Increment attempts on failure
        setBiometricAttempts(prev => {
          const newCount = prev + 1;
          if (newCount >= 3) {
            setShowPasswordInput(true);
          }
          return newCount;
        });
      } finally {
        if (isMounted.current) {
            isVerifying.current = false;
        }
      }
  };

  // Trigger biometric on mount if enabled and password input is hidden
  useEffect(() => {
    if (!showPasswordInput && state.userProfile.biometricEnabled) {
      // Small delay to ensure UI is ready
      const timer = setTimeout(() => {
        verifyBiometric();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [showPasswordInput, state.userProfile.biometricEnabled]);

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
      {showPasswordInput ? (
        <>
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

          {/* Option to go back to biometric if enabled but failed < 3 times?
              No, user requested fallback to password after failures.
              Once we fall back, we stay in password mode for this session.
          */}
        </>
      ) : (
        <div className="flex flex-col items-center animate-fade-in">
           <div className="size-24 bg-primary/10 rounded-full flex items-center justify-center mb-6 animate-pulse">
             <span className="material-symbols-rounded text-5xl text-primary">fingerprint</span>
           </div>
           <h2 className="text-xl font-bold text-text-main mb-2">생체 인식 인증</h2>
           <p className="text-text-muted mb-8">잠금을 해제하려면 인증해주세요.</p>

           <button
             onClick={verifyBiometric}
             className="px-6 py-3 bg-surface border border-gray-200 rounded-xl font-bold text-text-main shadow-sm active:scale-95 transition-all mb-4"
           >
             다시 시도
           </button>

           <button
             onClick={() => setShowPasswordInput(true)}
             className="text-sm text-text-muted underline p-2"
           >
             비밀번호 사용
           </button>
        </div>
      )}
    </div>
  );
};

export default LockScreen;
