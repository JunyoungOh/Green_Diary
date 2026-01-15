import React, { useState, useEffect, useRef } from 'react';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Keyboard } from '@capacitor/keyboard';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useApp } from '../context/AppContext';
import { formatDateKey, getDayName, getMonthName } from '../utils/dateUtils';
import { saveImageToFilesystem, getImageSrc } from '../utils/imageUtils';
import { BackupData } from '../types';
import ImageViewerModal from './ImageViewerModal';

const DiaryScreen: React.FC = () => {
  const { getDiaryEntry, addDiaryEntry, state, exportData, importData, isKeyboardOpen, updateUserProfile } = useApp();
  const today = new Date();
  const dateKey = formatDateKey(today);

  const [mood, setMood] = useState('Happy');
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isSaved, setIsSaved] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [backupMessage, setBackupMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [isSettingPassword, setIsSettingPassword] = useState(false);
  const [viewImage, setViewImage] = useState<string | null>(null);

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
      images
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
    updateUserProfile({ ...state.userProfile, password: passwordInput });
    setIsSettingPassword(false);
    setPasswordInput('');
    setConfirmPasswordInput('');
    showBackupMessage('success', '비밀번호가 설정되었습니다.');
  };

  const handleRemovePassword = async () => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
    updateUserProfile({ ...state.userProfile, password: null });
    showBackupMessage('success', '비밀번호가 해제되었습니다.');
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      if (Capacitor.isNativePlatform()) {
        await Haptics.impact({ style: ImpactStyle.Light });
      }

      const newImages: string[] = [];

      // Process all selected files
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        try {
          // Read file as Base64 first
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
               if (reader.result) resolve(reader.result as string);
               else reject('Failed to read file');
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });

          // Save to filesystem and get URI
          const savedUri = await saveImageToFilesystem(base64);
          newImages.push(savedUri);
        } catch (error) {
          console.error('Error processing image:', error);
        }
      }

      if (newImages.length > 0) {
        setImages(prev => [...prev, ...newImages]);
      }
    }
  };

  const removeImage = (index: number) => {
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
      const backup = exportData();
      const jsonString = JSON.stringify(backup, null, 2);
      
      const date = new Date().toISOString().split('T')[0];
      const filename = `greenday_backup_${date}.json`;
      
      if (Capacitor.isNativePlatform()) {
        // For Capacitor native apps, save to Documents directory
        try {
          // First, try to save to Downloads/Documents directory which persists after app deletion
          const result = await Filesystem.writeFile({
            path: `Download/${filename}`,
            data: jsonString,
            directory: Directory.ExternalStorage,
            encoding: Encoding.UTF8,
          });
          
          showBackupMessage('success', `백업 완료! 저장 위치: ${result.uri || 'Download/' + filename}`);
        } catch (externalError) {
          // Fallback to Documents directory if ExternalStorage fails
          console.log('External storage failed, trying Documents:', externalError);
          const result = await Filesystem.writeFile({
            path: filename,
            data: jsonString,
            directory: Directory.Documents,
            encoding: Encoding.UTF8,
          });
          
          showBackupMessage('success', `백업 완료! 저장 위치: 문서/${filename}`);
        }
      } else {
        // For web browsers, use standard download
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        showBackupMessage('success', '백업 파일이 다운로드되었습니다.');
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

    if (!file.name.endsWith('.json')) {
      showBackupMessage('error', 'JSON 파일만 선택할 수 있습니다.');
      return;
    }

    try {
      const text = await file.text();
      const backup: BackupData = JSON.parse(text);
      const result = importData(backup);
      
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
              ? 'bg-green-500 text-white' 
              : 'bg-red-500 text-white'
          }`}
        >
          {backupMessage.text}
        </div>
      )}

      {showSettings ? (
        /* Settings Screen */
        <div className="px-6 space-y-6 pb-8">
          <div className="pt-4 pb-4 text-center">
            <h1 className="text-2xl font-bold text-gray-800">설정</h1>
            <p className="text-gray-500 mt-1">보안 및 데이터 관리</p>
          </div>

          {/* Security Section */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <span className="material-symbols-rounded text-primary">security</span>
              보안 설정
            </h2>
            <div className="mt-4">
              {state.userProfile.password ? (
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-xl border border-green-100">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-rounded text-green-600">lock</span>
                    <span className="text-sm font-bold text-green-700">비밀번호 설정됨</span>
                  </div>
                  <button
                    onClick={handleRemovePassword}
                    className="text-xs font-bold text-red-500 hover:text-red-700 underline"
                  >
                    해제하기
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                   {!isSettingPassword ? (
                     <button
                       onClick={() => setIsSettingPassword(true)}
                       className="w-full py-3 px-4 bg-gray-50 text-gray-700 rounded-xl font-medium hover:bg-gray-100 transition-all border border-gray-200"
                     >
                       비밀번호 설정하기
                     </button>
                   ) : (
                     <div className="bg-gray-50 p-4 rounded-xl space-y-3 animate-fade-in">
                        <input
                          type="password"
                          placeholder="새 비밀번호 (4자리)"
                          maxLength={4}
                          value={passwordInput}
                          onChange={e => setPasswordInput(e.target.value)}
                          className="w-full p-3 bg-white border border-gray-200 rounded-lg text-sm"
                        />
                        <input
                          type="password"
                          placeholder="비밀번호 확인"
                          maxLength={4}
                          value={confirmPasswordInput}
                          onChange={e => setConfirmPasswordInput(e.target.value)}
                          className="w-full p-3 bg-white border border-gray-200 rounded-lg text-sm"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={() => setIsSettingPassword(false)}
                            className="flex-1 py-2 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-500"
                          >
                            취소
                          </button>
                          <button
                            onClick={handleSetPassword}
                            disabled={!passwordInput || passwordInput.length < 4}
                            className="flex-1 py-2 bg-primary text-black rounded-lg text-xs font-bold disabled:opacity-50"
                          >
                            확인
                          </button>
                        </div>
                     </div>
                   )}
                </div>
              )}
            </div>
          </div>

          {/* Data Summary Card */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <span className="material-symbols-rounded text-primary">database</span>
              현재 데이터
            </h2>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <div className="text-2xl font-bold text-primary">{getDataSummary().diaries}</div>
                <div className="text-sm text-gray-500">일기</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <div className="text-2xl font-bold text-blue-500">{getDataSummary().schedules}</div>
                <div className="text-sm text-gray-500">일정</div>
              </div>
              <div className="text-center p-3 bg-gray-50 rounded-xl">
                <div className="text-2xl font-bold text-amber-500">{getDataSummary().notes}</div>
                <div className="text-sm text-gray-500">노트</div>
              </div>
            </div>
          </div>

          {/* Export Section */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <span className="material-symbols-rounded text-primary">cloud_download</span>
              백업 내보내기
            </h2>
            <p className="text-sm text-gray-500 mb-4">
              모든 데이터를 JSON 파일로 다운로드합니다.
            </p>
            <button
              onClick={handleExport}
              className="w-full py-3 px-4 bg-primary text-black rounded-xl font-medium hover:bg-green-400 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
              <span className="material-symbols-rounded">download</span>
              백업 파일 다운로드
            </button>
          </div>

          {/* Import Section */}
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
            <h2 className="text-lg font-semibold text-gray-800 mb-2 flex items-center gap-2">
              <span className="material-symbols-rounded text-blue-500">cloud_upload</span>
              백업 불러오기
            </h2>
            <p className="text-sm text-gray-500 mb-4">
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

          {/* App Info */}
          <div className="bg-gray-50 rounded-2xl p-5">
            <div className="text-center text-gray-400 text-sm">
              <div className="flex items-center justify-center gap-2 mb-2">
                <span className="text-2xl">🌿</span>
                <span className="font-semibold text-gray-600">GreenDay Diary</span>
              </div>
              <p>버전 1.0.0</p>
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
                <div className={`size-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 ${isSelected ? 'bg-primary ring-4 ring-white shadow-primary/30' : 'bg-white border border-gray-100'}`}>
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
        <div className="relative group cursor-pointer active:scale-[0.99] transition-transform">
           <input 
              type="file" 
              accept="image/*" 
              multiple
              onChange={handleImageUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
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
            <div className="w-full aspect-[4/3] rounded-[2rem] bg-white border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-3 hover:border-primary hover:bg-green-50/30 transition-all duration-300">
              <div className="size-14 rounded-full bg-green-50 flex items-center justify-center text-primary">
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
          <h2 className="text-lg font-bold text-text-main">Daily Diary</h2>
        </div>
        <div className="relative rounded-[2rem] bg-white shadow-soft p-1 transition-shadow hover:shadow-md h-[250px] mb-4 overflow-hidden">
          <textarea
            value={text}
            onFocus={scrollToInput}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-full bg-transparent border-none p-6 text-base leading-relaxed text-text-main placeholder:text-gray-400 focus:ring-0 resize-none rounded-[2rem] overflow-y-auto"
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
             <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 items-center">
                {images.map((img, idx) => {
                  const isMain = idx === 0;
                  return (
                   <div
                      key={idx}
                      className={`relative shrink-0 w-24 h-24 rounded-2xl overflow-hidden shadow-sm group transition-all duration-300 ${isMain ? 'ring-4 ring-green-400 scale-105 z-10' : ''}`}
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
                          className="absolute bottom-1 right-1 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity z-20 hover:bg-yellow-400 hover:text-white"
                        >
                           <span className="material-symbols-rounded text-sm">star</span>
                        </button>
                      )}

                      {isMain && (
                         <div className="absolute top-0 left-0 bg-green-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-br-lg z-20">
                            Main
                         </div>
                      )}
                   </div>
                )})}
                {/* Add Button for Small Images */}
                 <div className="shrink-0 w-24 h-24 rounded-2xl bg-white border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 relative">
                    <input 
                      type="file" 
                      accept="image/*" 
                      multiple
                      onChange={handleImageUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <span className="material-symbols-rounded">add</span>
                 </div>
             </div>
          </div>
        )}
      </div>
        </>
      )}

      {/* Image Viewer */}
      <ImageViewerModal
        isOpen={!!viewImage}
        onClose={() => setViewImage(null)}
        imageUrl={viewImage || ''}
      />
    </div>
  );
};

export default DiaryScreen;