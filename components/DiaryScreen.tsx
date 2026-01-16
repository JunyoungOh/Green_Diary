import React, { useState, useEffect, useRef } from 'react';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Keyboard } from '@capacitor/keyboard';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { NativeBiometric } from '@capgo/capacitor-native-biometric';
import { useApp } from '../context/AppContext';
import { formatDateKey, getDayName, getMonthName } from '../utils/dateUtils';
import { saveImageToFilesystem, getImageSrc, compressImage, deleteImageFromFilesystem, takePhoto, pickImages } from '../utils/imageUtils';
import { createBackupFile, restoreBackupFile } from '../utils/backupUtils';
import { BackupData } from '../types';
import ImageViewerModal from './ImageViewerModal';
import BackupLoadingModal from './BackupLoadingModal';
import LicenseModal from './LicenseModal';
import FontPicker from './FontPicker';

const DiaryScreen: React.FC = () => {
  const { getDiaryEntry, addDiaryEntry, state, exportData, importData, isKeyboardOpen, updateUserProfile, setIsModalOpen } = useApp();
  const today = new Date();
  const dateKey = formatDateKey(today);

  const [mood, setMood] = useState('Happy');
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [font, setFont] = useState('Pretendard');
  const [isSaved, setIsSaved] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [showBackupModal, setShowBackupModal] = useState(false);
  const [backupPath, setBackupPath] = useState('');
  const [isScrolled, setIsScrolled] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [passwordHintInput, setPasswordHintInput] = useState('');
  const [useBiometric, setUseBiometric] = useState(false);
  const [isSettingPassword, setIsSettingPassword] = useState(false);
  const [viewImage, setViewImage] = useState<string | null>(null);
  const [showCompressionWarning, setShowCompressionWarning] = useState(false);
  const [showImageSourceModal, setShowImageSourceModal] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [backupProgress, setBackupProgress] = useState(0);
  const [showLicenseModal, setShowLicenseModal] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToInput = () => {
    if (textareaRef.current) {
      setTimeout(() => {
        textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  };

  useEffect(() => {
    if (Capacitor.isNativePlatform()) {
      const listener = Keyboard.addListener('keyboardDidShow', () => {
        scrollToInput();
      });
      return () => {
        // Fix: Remove only this listener, not all
        listener.then(h => h.remove());
      };
    }
  }, []);

  // Back button handler for Settings
  useEffect(() => {
    if (showSettings) {
      setIsModalOpen(true);
      let backListener: Promise<any>;

      if (Capacitor.isNativePlatform()) {
        backListener = CapacitorApp.addListener('backButton', () => {
          setShowSettings(false);
        });
      }

      return () => {
        if (backListener) {
          backListener.then(h => h.remove());
        }
        setIsModalOpen(false);
      };
    }
  }, [showSettings, setIsModalOpen]);

  const handleScroll = () => {
    if (scrollContainerRef.current) {
      const scrollTop = scrollContainerRef.current.scrollTop;
      setIsScrolled(scrollTop > 10);
    }
  };

  // Load existing entry
  useEffect(() => {
    const entry = getDiaryEntry(dateKey);
    if (entry) {
      setMood(entry.mood);
      setText(entry.content);
      setImages(entry.images || []);
      if (entry.font) setFont(entry.font);
    }
  }, [dateKey, getDiaryEntry]);

  const handleSave = async () => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Medium });
    }
    addDiaryEntry({
      id: dateKey,
      date: dateKey,
      mood,
      content: text,
      images,
      font
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleSetPassword = async () => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
    if (!passwordInput) return;
    if (passwordInput !== confirmPasswordInput) {
      showBackupMessage('error', '비밀번호가 일치하지 않습니다.');
      return;
    }

    // Check biometric availability if selected
    let biometricEnabled = useBiometric;
    if (useBiometric && Capacitor.isNativePlatform()) {
      try {
        const result = await NativeBiometric.isAvailable();
        if (!result.isAvailable) {
          showBackupMessage('error', '이 기기에서 생체 인식을 사용할 수 없습니다.');
          biometricEnabled = false;
        }
      } catch (e) {
        console.error('Biometric check failed', e);
        biometricEnabled = false;
      }
    }

    updateUserProfile({
      ...state.userProfile,
      password: passwordInput,
      passwordHint: passwordHintInput || null,
      biometricEnabled
    });

    setIsSettingPassword(false);
    setPasswordInput('');
    setConfirmPasswordInput('');
    setPasswordHintInput('');
    setUseBiometric(false);
    showBackupMessage('success', '비밀번호가 설정되었습니다.');
  };

  const handleRemovePassword = async () => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
    updateUserProfile({ ...state.userProfile, password: null, biometricEnabled: false, passwordHint: null });
    showBackupMessage('success', '비밀번호가 해제되었습니다.');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processAndAddImages(files);
    }
  };

  const processAndAddImages = async (filesOrBase64: FileList | string[]) => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }

    const newImages: string[] = [];

    // Check if input is FileList (from Web input) or string[] (from Camera/Gallery)
    if (filesOrBase64 instanceof FileList) {
        for (let i = 0; i < filesOrBase64.length; i++) {
            const file = filesOrBase64[i];
            try {
                let base64 = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onloadend = () => {
                        if (reader.result) resolve(reader.result as string);
                        else reject('Failed to read file');
                    };
                    reader.onerror = reject;
                    reader.readAsDataURL(file);
                });

                if (state.userProfile.compressImages) {
                    base64 = await compressImage(base64);
                }
                const savedUri = await saveImageToFilesystem(base64);
                newImages.push(savedUri);
            } catch (error) {
                console.error('Error processing image:', error);
            }
        }
    } else {
        // Handle array of base64 strings (from Camera/Gallery plugin)
        for (let base64 of filesOrBase64) {
            try {
                if (state.userProfile.compressImages) {
                    base64 = await compressImage(base64);
                }
                const savedUri = await saveImageToFilesystem(base64);
                newImages.push(savedUri);
            } catch (error) {
                console.error('Error processing image:', error);
            }
        }
    }

    if (newImages.length > 0) {
        setImages(prev => [...prev, ...newImages]);
    }
  };

  const handleCameraCapture = async () => {
    setShowImageSourceModal(false);
    const result = await takePhoto();
    if (result) {
        await processAndAddImages([result]);
    }
  };

  const handleGalleryPick = async () => {
    setShowImageSourceModal(false);
    const results = await pickImages();
    if (results.length > 0) {
        await processAndAddImages(results);
    }
  };

  const openImagePicker = () => {
    if (Capacitor.isNativePlatform()) {
        setShowImageSourceModal(true);
    } else {
        // Fallback for web
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.multiple = true;
        input.onchange = (e) => {
            const files = (e.target as HTMLInputElement).files;
            if (files) processAndAddImages(files);
        };
        input.click();
    }
  };

  const removeImage = async (index: number) => {
    const imagePath = images[index];
    if (imagePath) {
      await deleteImageFromFilesystem(imagePath);
    }
    setImages(prev => prev.filter((_, i) => i !== index));
  };

  const setMainImage = async (index: number) => {
    if (Capacitor.isNativePlatform()) {
        await Haptics.impact({ style: ImpactStyle.Light });
    }
    if (index === 0) return; // Already main
    const newImages = [...images];
    const [selected] = newImages.splice(index, 1);
    newImages.unshift(selected);
    setImages(newImages);
  };

  const moods = [
    { icon: 'sentiment_satisfied', label: 'Happy' },
    { icon: 'celebration', label: 'Excited' },
    { icon: 'favorite', label: 'Love' },
    { icon: 'spa', label: 'Calm' },
    { icon: 'psychology', label: 'Thoughtful' },
    { icon: 'sentiment_neutral', label: 'Indifferent' },
    { icon: 'sentiment_dissatisfied', label: 'Sad' },
  ];

  const handleMoodSelect = async (label: string) => {
     if (Capacitor.isNativePlatform()) {
       await Haptics.impact({ style: ImpactStyle.Light });
     }
     setMood(label);
  };

  // Backup functions
  const showBackupMessage = (type: 'success' | 'error', text: string) => {
    setBackupMessage({ type, text });
    // Give more time for success messages with path info
    const timeout = type === 'success' ? 5000 : 3000;
    setTimeout(() => setBackupMessage(null), timeout);
  };

  const handleExport = async () => {
    try {
      const now = new Date();
      const date = now.toISOString().split('T')[0];
      const time = now.toTimeString().split(' ')[0].replace(/:/g, '');
      
      if (Capacitor.isNativePlatform()) {
        // Native: Use ZIP backup
        const filename = `greenday_backup_${date}_${time}.zip`;

        try {
          setIsBackingUp(true);
          setBackupProgress(0);

          // Create ZIP backup
          const uri = await createBackupFile(state, filename, (progress) => {
            setBackupProgress(progress);
          });
          
          setIsBackingUp(false);

          // Share the file
          await Share.share({
            title: 'GreenDay Backup',
            text: 'Here is your GreenDay diary backup file.',
            url: uri,
            dialogTitle: '백업 파일 공유'
          });

          showBackupMessage('success', '백업 공유 준비 완료');
        } catch (error) {
          setIsBackingUp(false);
          console.error('Backup share failed:', error);
          showBackupMessage('error', '백업 파일 공유에 실패했습니다.');
        }
      } else {
        // Web: Legacy JSON download
        const filename = `greenday_backup_${date}_${time}.json`;
        // For web browsers, use standard download
        // Web images are already base64 in state, so exportData is safe
        const backup = await exportData();
        const jsonString = JSON.stringify(backup, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        setBackupPath('다운로드 폴더');
        setShowBackupModal(true);
      }
    } catch (error) {
      console.error('Export error:', error);
      showBackupMessage('error', '백업 파일 생성에 실패했습니다.');
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    event.target.value = '';

    // Native ZIP Restore Logic (This input is mostly for Web, but if Native uses it...)
    // Wait, on Native we usually don't use <input type="file"> but maybe share target or file picker.
    // However, if the user picks a file via this input on Android (possible in WebView):

    // Check if it's ZIP
    if (file.name.endsWith('.zip')) {
        if (!Capacitor.isNativePlatform()) {
             showBackupMessage('error', 'ZIP 백업은 모바일 앱에서만 복원할 수 있습니다.');
             return;
        }

        // Handling ZIP on Native from input is tricky because we need the full file path for Zip plugin.
        // The <input> gives us a File object which doesn't expose the full path easily in WebView.
        // We'd need to write the Blob to a temp file first.

        try {
            setIsBackingUp(true); // Reuse loading modal
            setBackupProgress(10); // Fake progress for restore start

            // Read blob as base64 to write to file
            const reader = new FileReader();
            reader.readAsDataURL(file);
            reader.onloadend = async () => {
                const base64data = reader.result as string;
                // remove prefix
                const data = base64data.split(',')[1];

                const tempFilename = 'restore_temp.zip';
                const result = await Filesystem.writeFile({
                    path: tempFilename,
                    data: data,
                    directory: Directory.Cache
                });

                setBackupProgress(50);

                // Now restore from this path
                const restoreResult = await restoreBackupFile(result.uri);

                setBackupProgress(100);
                setIsBackingUp(false);

                if (restoreResult.success && restoreResult.data) {
                    // restoreResult.data is already parsed BackupData from restoreBackupFile
                    await importData(restoreResult.data as BackupData);
                    showBackupMessage('success', '백업을 성공적으로 복원했습니다.');
                } else {
                    showBackupMessage('error', restoreResult.message);
                }
            };
        } catch (e) {
            setIsBackingUp(false);
            showBackupMessage('error', '파일 처리 중 오류가 발생했습니다.');
        }
        return;
    }

    if (!file.name.endsWith('.json')) {
      showBackupMessage('error', '지원되지 않는 파일 형식입니다.');
      return;
    }

    // Legacy JSON Import
    try {
      const text = await file.text();
      const backup: BackupData = JSON.parse(text);
      const result = await importData(backup);
      
      if (result.success) {
        showBackupMessage('success', result.message);
      } else {
        showBackupMessage('error', result.message);
      }
    } catch (error) {
      console.error('Import error:', error);
      showBackupMessage('error', '백업 파일을 읽는 중 오류가 발생했습니다.');
    }
  };

  const getDataSummary = () => {
    return {
      diaries: state.diaryEntries.length,
      schedules: state.scheduleEvents.length,
      notes: state.notes.length
    };
  };

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="flex flex-col h-full bg-surface pb-nav-safe overflow-y-auto no-scrollbar"
    >
      {/* Sticky Header including date section */}
      <div className={`sticky top-0 z-10 bg-surface/95 backdrop-blur-sm transition-all duration-300 ${isScrolled ? 'shadow-sm' : ''}`}>
        {/* Header Row */}
        <header className={`flex items-center justify-between px-6 transition-all duration-300 ${isScrolled ? 'py-3' : 'p-6 pb-2'}`}>
          {/* Compact Date - Visible only when scrolled */}
          {!showSettings && (
            <div className={`absolute left-1/2 -translate-x-1/2 transition-opacity duration-300 ${isScrolled ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
              <span className="font-serif text-lg font-medium text-text-main">
                {getDayName(today)}, {getMonthName(today)} {today.getDate()}
              </span>
            </div>
          )}

          {showSettings ? (
            <button 
              onClick={() => setShowSettings(false)}
              className="flex size-10 items-center justify-center rounded-full hover:bg-black/5 transition-colors text-text-main"
            >
              <span className="material-symbols-rounded text-[28px]">arrow_back</span>
            </button>
          ) : (
            <div className="size-10"></div>
          )}
          {/* Keyhole button for backup */}
          <button 
            onClick={() => setShowSettings(!showSettings)}
            className={`flex size-10 items-center justify-center rounded-full transition-all duration-300 ${
              showSettings
                ? 'bg-primary text-black shadow-md' 
                : 'hover:bg-black/5 text-text-muted hover:text-text-main'
            }`}
          >
            <span className="material-symbols-rounded text-[24px]">lock</span>
          </button>
        </header>

        {/* Date Section - also sticky */}
        {!showSettings && (
          <div className={`px-6 text-center overflow-hidden transition-all duration-300 ${isScrolled ? 'max-h-0 opacity-0' : 'max-h-[200px] opacity-100 pt-0 pb-2 animate-fade-in'}`}>
            <p className="text-text-muted text-xs font-bold uppercase tracking-widest mb-2">Daily Entry</p>
            <h1 className="font-serif text-[40px] leading-tight font-medium text-text-main tracking-tight">
              {getDayName(today)},<br />
              <span className="italic text-text-muted">{getMonthName(today)} {today.getDate()}</span>
            </h1>
          </div>
        )}
      </div>

      {/* Hidden file input for backup import */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Backup Message Toast */}
      {backupMessage && (
        <div 
          className={`fixed top-4 left-1/2 -translate-x-1/2 px-6 py-3 rounded-xl shadow-lg z-50 transition-all duration-300 ${
            backupMessage.type === 'success' 
              ? 'bg-primary text-black'
              : 'bg-red-500 text-white'
          }`}
        >
          {backupMessage.text}
        </div>
      )}

      {/* Backup Success Modal */}
      {showBackupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6 animate-fade-in" onClick={() => setShowBackupModal(false)}>
          <div className="bg-surface rounded-2xl p-6 w-full max-w-sm shadow-xl text-center" onClick={e => e.stopPropagation()}>
             <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
               <span className="material-symbols-rounded text-primary-dark text-3xl">check_circle</span>
             </div>
             <h3 className="text-lg font-bold text-text-main mb-2">백업 파일 생성 성공!</h3>
             <p className="text-sm text-text-muted mb-4 break-all bg-surface p-3 rounded-lg border border-gray-100 text-left">
               <span className="block text-xs text-gray-400 mb-1">저장 경로:</span>
               {backupPath}
             </p>
             <button
               onClick={() => setShowBackupModal(false)}
               className="w-full py-3 bg-primary text-black rounded-xl font-bold hover:brightness-110 transition-colors"
             >
               확인
             </button>
          </div>
        </div>
      )}

      {showSettings ? (
        /* Settings Screen */
        <div className="px-6 space-y-6 pb-8">
          <div className="pt-4 pb-4 text-center">
            <h1 className="text-2xl font-bold text-text-main">설정</h1>
            <p className="text-text-muted mt-1">보안 및 데이터 관리</p>
          </div>

          {/* Security Section */}
          <div className="bg-surface rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-text-main mb-2 flex items-center gap-2">
              <span className="material-symbols-rounded text-primary">security</span>
              보안 설정
            </h2>
            <div className="mt-4">
              {state.userProfile.password ? (
                <div className="space-y-4">
                  <div className="p-4 bg-surface rounded-xl border border-gray-100">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-rounded text-primary-dark">lock</span>
                        <span className="text-sm font-bold text-primary-dark">잠금 방식 설정</span>
                      </div>
                      <button
                        onClick={handleRemovePassword}
                        className="text-xs font-bold text-red-500 hover:text-red-700 underline"
                      >
                        비밀번호 해제
                      </button>
                    </div>

                    <div className="flex gap-2 p-1 bg-gray-100/50 rounded-lg">
                      <button
                        onClick={() => updateUserProfile({ ...state.userProfile, biometricEnabled: false })}
                        className={`flex-1 py-2 px-3 rounded-md text-sm font-bold transition-all ${
                          !state.userProfile.biometricEnabled
                            ? 'bg-white text-primary-dark shadow-sm'
                            : 'text-gray-400 hover:text-gray-600'
                        }`}
                      >
                        비밀번호
                      </button>
                      <button
                        onClick={async () => {
                          if (Capacitor.isNativePlatform()) {
                             try {
                               const result = await NativeBiometric.isAvailable();
                               if (result.isAvailable) {
                                 updateUserProfile({ ...state.userProfile, biometricEnabled: true });
                               } else {
                                 showBackupMessage('error', '이 기기에서 생체 인식을 사용할 수 없습니다.');
                               }
                             } catch (e) {
                               showBackupMessage('error', '생체 인식 확인 중 오류가 발생했습니다.');
                             }
                          } else {
                             // Allow enabling on web for testing purposes if needed, or disable
                             showBackupMessage('error', '모바일 앱에서만 사용할 수 있습니다.');
                          }
                        }}
                        className={`flex-1 py-2 px-3 rounded-md text-sm font-bold transition-all ${
                          state.userProfile.biometricEnabled
                            ? 'bg-white text-primary-dark shadow-sm'
                            : 'text-gray-400 hover:text-gray-600'
                        }`}
                      >
                        생체 인식
                      </button>
                    </div>

                    <p className="text-xs text-gray-400 mt-2 px-1">
                      {state.userProfile.biometricEnabled
                        ? '생체 인식을 사용하여 잠금을 해제합니다. (3회 실패 시 비밀번호 사용)'
                        : '비밀번호를 사용하여 잠금을 해제합니다.'}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                   {!isSettingPassword ? (
                     <button
                       onClick={() => setIsSettingPassword(true)}
                       className="w-full py-3 px-4 bg-surface text-gray-700 rounded-xl font-medium hover:bg-gray-100 transition-all border border-gray-200"
                     >
                       비밀번호 설정하기
                     </button>
                   ) : (
                     <div className="bg-surface p-4 rounded-xl space-y-3 animate-fade-in">
                        <input
                          type="password"
                          placeholder="새 비밀번호 (4자리)"
                          maxLength={4}
                          value={passwordInput}
                          onChange={e => setPasswordInput(e.target.value)}
                          className="w-full p-3 bg-surface border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/50"
                        />
                        <input
                          type="password"
                          placeholder="비밀번호 확인"
                          maxLength={4}
                          value={confirmPasswordInput}
                          onChange={e => setConfirmPasswordInput(e.target.value)}
                          className="w-full p-3 bg-surface border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/50"
                        />
                        <input
                          type="text"
                          placeholder="비밀번호 힌트 (선택)"
                          value={passwordHintInput}
                          onChange={e => setPasswordHintInput(e.target.value)}
                          className="w-full p-3 bg-surface border border-gray-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary/50"
                        />

                        <label className="flex items-center gap-2 p-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={useBiometric}
                            onChange={(e) => setUseBiometric(e.target.checked)}
                            className="accent-primary w-4 h-4"
                          />
                          <span className="text-sm text-text-main">생체 인식 (지문/Face ID) 사용</span>
                        </label>

                        <div className="bg-blue-50 p-3 rounded-lg border border-blue-100">
                          <p className="text-xs text-blue-700 leading-relaxed">
                            <span className="font-bold block mb-1">⚠️ 주의사항</span>
                            이 앱은 여러분의 소중한 일기를 보호하기 위해 서버에 아무것도 저장하지 않습니다. 따라서 비밀번호를 잊어버리면 개발자도 찾아드릴 수 없으니 유의하시기 바랍니다.
                          </p>
                        </div>

                        <div className="flex gap-2 pt-2">
                          <button
                            onClick={() => setIsSettingPassword(false)}
                            className="flex-1 py-3 bg-surface border border-gray-200 rounded-xl text-sm font-bold text-text-muted hover:bg-gray-50"
                          >
                            취소
                          </button>
                          <button
                            onClick={handleSetPassword}
                            disabled={!passwordInput || passwordInput.length < 4}
                            className="flex-1 py-3 bg-primary text-black rounded-xl text-sm font-bold hover:brightness-110 disabled:opacity-50 disabled:hover:brightness-100 shadow-sm"
                          >
                            설정 완료
                          </button>
                        </div>
                     </div>
                   )}
                </div>
              )}
            </div>
          </div>

          {/* Theme Settings */}
          <div className="bg-surface rounded-2xl p-5 shadow-sm border border-gray-100">
             <h2 className="text-lg font-semibold text-text-main mb-4 flex items-center gap-2">
               <span className="material-symbols-rounded text-primary">palette</span>
               컬러 테마
             </h2>
             <div className="grid grid-cols-3 gap-3">
               {[
                 { id: 'green', name: '그린데이', color: '#2bee2b' },
                 { id: 'yellow', name: '옐로우', color: '#facc15' },
                 { id: 'pink', name: '핑크', color: '#ec4899' }
               ].map(theme => (
                 <button
                   key={theme.id}
                   onClick={() => updateUserProfile({ ...state.userProfile, theme: theme.id as any })}
                   className={`flex flex-col items-center gap-2 p-3 rounded-xl border transition-all ${
                     (state.userProfile.theme || 'green') === theme.id
                       ? 'bg-surface border-primary ring-1 ring-primary'
                       : 'bg-surface border-gray-100 hover:bg-surface'
                   }`}
                 >
                   <div
                      className="w-8 h-8 rounded-full shadow-sm border border-gray-100"
                      style={{ backgroundColor: theme.color }}
                   ></div>
                   <span className={`text-xs font-bold ${(state.userProfile.theme || 'green') === theme.id ? 'text-text-main' : 'text-text-muted'}`}>
                     {theme.name}
                   </span>
                 </button>
               ))}
             </div>
          </div>

          {/* Image Compression Settings */}
          <div className="bg-surface rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-text-main mb-4 flex items-center gap-2">
              <span className="material-symbols-rounded text-primary">image</span>
              이미지 설정
            </h2>
            <div className="flex items-center justify-between p-3 bg-surface rounded-xl">
               <div className="flex items-center gap-2">
                 <div className="p-2 bg-surface rounded-lg shadow-sm">
                   <span className="material-symbols-rounded text-text-muted">compress</span>
                 </div>
                 <div>
                   <p className="font-bold text-text-main text-sm">이미지 자동 압축</p>
                   <p className="text-xs text-text-muted">저장 용량을 절약합니다</p>
                 </div>
               </div>
               <label className="relative inline-flex items-center cursor-pointer">
                 <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={state.userProfile.compressImages}
                    onChange={(e) => {
                      const newValue = e.target.checked;
                      if (!newValue) {
                        setShowCompressionWarning(true);
                      }
                      updateUserProfile({ ...state.userProfile, compressImages: newValue });
                    }}
                 />
                 <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-surface after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
               </label>
            </div>
            {showCompressionWarning && !state.userProfile.compressImages && (
               <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2 animate-fade-in">
                 <span className="material-symbols-rounded text-amber-500 text-lg shrink-0 mt-0.5">warning</span>
                 <p className="text-xs text-amber-800 leading-relaxed">
                   <strong>주의:</strong> 이미지 압축을 끄면 앱 용량이 빠르게 증가할 수 있으며, 백업 파일 크기도 커집니다.
                 </p>
                 <button onClick={() => setShowCompressionWarning(false)} className="ml-auto text-amber-400 hover:text-amber-600">
                   <span className="material-symbols-rounded text-lg">close</span>
                 </button>
               </div>
            )}
          </div>

          {/* Data Summary Card */}
          <div className="bg-surface rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-text-main mb-4 flex items-center gap-2">
              <span className="material-symbols-rounded text-primary">database</span>
              현재 데이터
            </h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 bg-surface rounded-xl">
                <div className="text-2xl font-bold text-primary">{getDataSummary().diaries}</div>
                <div className="text-sm text-text-muted">일기</div>
              </div>
              <div className="text-center p-3 bg-surface rounded-xl">
                <div className="text-2xl font-bold text-blue-500">{getDataSummary().schedules}</div>
                <div className="text-sm text-text-muted">일정</div>
              </div>
              <div className="text-center p-3 bg-surface rounded-xl">
                <div className="text-2xl font-bold text-amber-500">{getDataSummary().notes}</div>
                <div className="text-sm text-text-muted">노트</div>
              </div>
            </div>
          </div>

          {/* Export Section */}
          <div className="bg-surface rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-text-main mb-2 flex items-center gap-2">
              <span className="material-symbols-rounded text-primary">cloud_download</span>
              백업 내보내기
            </h2>
            <p className="text-sm text-text-muted mb-4">
              모든 데이터를 {Capacitor.isNativePlatform() ? 'ZIP' : 'JSON'} 파일로 내보냅니다.
            </p>
            <button
              onClick={handleExport}
              className="w-full py-3 px-4 bg-primary text-black rounded-xl font-medium hover:brightness-110 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <span className="material-symbols-rounded">download</span>
              백업 파일 내보내기
            </button>
          </div>

          {/* Import Section */}
          <div className="bg-surface rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-text-main mb-2 flex items-center gap-2">
              <span className="material-symbols-rounded text-blue-500">cloud_upload</span>
              백업 불러오기
            </h2>
            <p className="text-sm text-text-muted mb-4">
              이전에 내보낸 백업 파일을 선택하여 데이터를 복원합니다.
            </p>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
              <p className="text-sm text-amber-700 flex items-start gap-2">
                <span className="material-symbols-rounded text-amber-500 shrink-0">warning</span>
                <span>주의: 불러오기를 하면 현재 데이터가 모두 교체됩니다.</span>
              </p>
            </div>
            <button
              onClick={handleImportClick}
              className="w-full py-3 px-4 bg-blue-500 text-white rounded-xl font-medium hover:bg-blue-600 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <span className="material-symbols-rounded">upload</span>
              백업 파일 선택
            </button>
          </div>

          {/* App Info & Licenses */}
          <div className="bg-surface rounded-2xl p-5">
            <div className="text-center text-gray-400 text-sm">
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="text-2xl">🌿</span>
                <span className="font-semibold text-text-muted">GreenDay Diary</span>
              </div>
              <p className="mb-4">버전 1.0.0</p>

              <button
                onClick={() => setShowLicenseModal(true)}
                className="text-xs text-text-muted underline hover:text-text-main transition-colors"
              >
                오픈소스 라이선스
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Original Diary Content */
        <>
      {/* Mood Selector */}
      <div className="mt-8">
        <div className="px-6 mb-4">
          <h2 className="text-lg font-bold text-text-main">How are you feeling?</h2>
        </div>
        <div className="flex gap-4 overflow-x-auto px-6 pb-6 pt-2 no-scrollbar snap-x snap-mandatory">
          {moods.map((m) => {
            const isSelected = mood === m.label;
            return (
              <button
                key={m.label}
                onClick={() => handleMoodSelect(m.label)}
                className={`group relative flex flex-col items-center justify-center gap-3 min-w-[80px] snap-center transition-all duration-300 ${isSelected ? 'scale-105' : 'opacity-60 hover:opacity-100'}`}
              >
                <div className={`size-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 ${isSelected ? 'bg-primary ring-4 ring-white shadow-primary/30' : 'bg-surface border border-gray-100'}`}>
                  <span className={`material-symbols-rounded text-[32px] ${isSelected ? 'text-black icon-filled' : 'text-text-main'}`}>
                    {m.icon}
                  </span>
                </div>
                <span className={`text-sm font-bold ${isSelected ? 'text-text-main' : 'text-gray-400'}`}>
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-black/5 mx-6 mb-8"></div>

      {/* Main Image Capture (First Image) */}
      <div className="px-6 mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-text-main">Image of the Day</h2>
        </div>
        <div
            className="relative group cursor-pointer active:scale-[0.99] transition-transform"
            onClick={openImagePicker}
        >
          {images.length > 0 ? (
            <div className="w-full aspect-[4/3] rounded-[2rem] overflow-hidden shadow-md relative">
              <img
                src={getImageSrc(images[0])}
                alt="Main memory"
                className="w-full h-full object-cover"
                onClick={(e) => {
                  e.stopPropagation();
                  e.preventDefault();
                  setViewImage(getImageSrc(images[0]));
                }}
              />
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                <span className="material-symbols-rounded text-white text-4xl">add_photo_alternate</span>
              </div>
              <button 
                onClick={(e) => { e.preventDefault(); removeImage(0); }}
                className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full z-20 hover:bg-red-500 transition-colors"
              >
                <span className="material-symbols-rounded text-lg">close</span>
              </button>
            </div>
          ) : (
            <div className="w-full aspect-[4/3] rounded-[2rem] bg-surface border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-3 hover:border-primary hover:bg-surface transition-all duration-300">
              <div className="size-14 rounded-full bg-surface flex items-center justify-center text-primary">
                <span className="material-symbols-rounded text-[32px]">add_a_photo</span>
              </div>
              <p className="text-text-muted font-medium">Tap to capture a memory</p>
            </div>
          )}
        </div>
      </div>

      {/* Text Area */}
      <div className="px-6 flex-1 flex flex-col scroll-mt-[80px]" ref={textareaRef}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-text-main">Daily Entry</h2>
          <FontPicker
            currentFont={font}
            onFontSelect={setFont}
          />
        </div>
        <div className="relative rounded-[2rem] bg-surface shadow-soft p-1 transition-shadow hover:shadow-md h-[250px] mb-4 overflow-hidden focus-within:ring-2 focus-within:ring-primary">
          <textarea
            value={text}
            onFocus={scrollToInput}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-full bg-transparent border-none p-6 text-base leading-relaxed text-text-main placeholder:text-gray-400 focus:ring-0 outline-none resize-none rounded-[2rem] overflow-y-auto"
            style={{ fontFamily: font === 'Pretendard' ? 'Pretendard, "Plus Jakarta Sans", sans-serif' : font === 'Dahyun' ? 'Dahyun, Pretendard, sans-serif' : 'Peace, Pretendard, sans-serif' }}
            placeholder="Write about your day... What made you feel Happy today?"
          ></textarea>
        </div>

        {/* Save Button (Moved from Header) */}
        {!isKeyboardOpen && (
          <button
            onClick={handleSave}
            className={`w-full py-4 rounded-xl font-bold text-black shadow-lg shadow-primary/30 active:scale-95 transition-all duration-300 mb-8 sm:mb-8 ${isSaved ? 'bg-black text-white' : 'bg-primary'}`}
          >
            {isSaved ? 'Entry Saved!' : 'Save Entry'}
          </button>
        )}

        {/* Thumbnail Gallery (All Images) */}
        {images.length > 0 && (
          <div className="mb-6">
             <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">More Memories</h3>
             </div>
             <div className="flex gap-3 overflow-x-auto no-scrollbar py-4 px-6 -mx-6 items-center">
                {images.map((img, idx) => {
                  const isMain = idx === 0;
                  return (
                   <div
                      key={idx}
                      className={`relative shrink-0 w-24 h-24 rounded-2xl overflow-hidden shadow-sm group transition-all duration-300 ${isMain ? 'ring-4 ring-primary scale-105 z-10' : ''}`}
                   >
                      <img
                        src={getImageSrc(img)}
                        alt={`Memory ${idx + 1}`}
                        className="w-full h-full object-cover"
                        onClick={() => setViewImage(getImageSrc(img))}
                      />
                      {/* Delete Button */}
                      <button 
                        onClick={(e) => { e.stopPropagation(); removeImage(idx); }}
                        className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-20"
                      >
                         <span className="material-symbols-rounded text-sm">close</span>
                      </button>

                      {/* Set Main Button (Star) */}
                      {!isMain && (
                        <button
                          onClick={(e) => { e.stopPropagation(); setMainImage(idx); }}
                          className="absolute bottom-1 right-1 p-1 bg-black/50 text-white rounded-full transition-opacity z-20 hover:bg-yellow-400 hover:text-white"
                        >
                           <span className="material-symbols-rounded text-sm">star</span>
                        </button>
                      )}

                      {isMain && (
                         <div className="absolute top-0 left-0 bg-primary text-black text-[10px] font-bold px-2 py-0.5 rounded-br-lg z-20">
                            Main
                         </div>
                      )}
                   </div>
                )})}
                {/* Add Button for Small Images */}
                 <div
                    onClick={openImagePicker}
                    className="shrink-0 w-24 h-24 rounded-2xl bg-surface border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 relative cursor-pointer active:scale-95 transition-transform"
                 >
                    <span className="material-symbols-rounded">add</span>
                 </div>
             </div>
          </div>
        )}
      </div>
        </>
      )}

      {/* Image Source Modal */}
      {showImageSourceModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 animate-fade-in" onClick={() => setShowImageSourceModal(false)}>
            <div className="bg-white w-full max-w-sm sm:rounded-2xl rounded-t-2xl p-6 shadow-xl animate-slide-up" onClick={e => e.stopPropagation()}>
                <h3 className="text-lg font-bold text-text-main mb-4 text-center">Add Photo</h3>
                <div className="flex flex-col gap-3">
                    <button
                        onClick={handleCameraCapture}
                        className="flex items-center justify-center gap-3 p-4 bg-surface rounded-xl border border-gray-100 hover:bg-gray-50 active:bg-gray-100 transition-colors"
                    >
                        <span className="material-symbols-rounded text-primary-dark">photo_camera</span>
                        <span className="font-bold text-text-main">Take Photo</span>
                    </button>
                    <button
                        onClick={handleGalleryPick}
                        className="flex items-center justify-center gap-3 p-4 bg-surface rounded-xl border border-gray-100 hover:bg-gray-50 active:bg-gray-100 transition-colors"
                    >
                        <span className="material-symbols-rounded text-blue-500">photo_library</span>
                        <span className="font-bold text-text-main">Choose from Gallery</span>
                    </button>
                </div>
                <button
                    onClick={() => setShowImageSourceModal(false)}
                    className="w-full mt-4 py-3 text-gray-400 font-bold text-sm hover:text-gray-600"
                >
                    Cancel
                </button>
            </div>
        </div>
      )}

      {/* Image Viewer */}
      <ImageViewerModal
        isOpen={!!viewImage}
        onClose={() => setViewImage(null)}
        imageUrl={viewImage || ''}
      />

      {/* Backup Loading Modal */}
      {isBackingUp && <BackupLoadingModal progress={backupProgress} />}

      {/* License Modal */}
      <LicenseModal
        isOpen={showLicenseModal}
        onClose={() => setShowLicenseModal(false)}
      />
    </div>
  );
};

export default DiaryScreen;