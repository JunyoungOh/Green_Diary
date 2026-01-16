import React, { useState, useEffect } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useApp } from '../context/AppContext';
import { formatDateKey, getFullDateString } from '../utils/dateUtils';
import { DiaryEntry } from '../types';
import { saveImageToFilesystem, getImageSrc, createThumbnail, takePhoto, pickImages, compressImage } from '../utils/imageUtils';
import ImageViewerModal from './ImageViewerModal';
import CalendarDay from './CalendarDay';
import FontPicker from './FontPicker';

const CalendarScreen: React.FC = () => {
  const { state, addDiaryEntry, deleteDiaryEntry, isKeyboardOpen, setIsModalOpen: setGlobalModalOpen } = useApp();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewImage, setViewImage] = useState<string | null>(null);
  const [showImageSourceModal, setShowImageSourceModal] = useState(false);

  useEffect(() => {
    setGlobalModalOpen(isModalOpen);

    let backListener: Promise<any>;
    if (isModalOpen) {
      backListener = CapacitorApp.addListener('backButton', () => {
        setIsModalOpen(false);
      });
    }

    return () => {
      if (backListener) {
        backListener.then(h => h.remove());
      }
    };
  }, [isModalOpen, setGlobalModalOpen]);
  const [editMood, setEditMood] = useState('Happy');
  const [editText, setEditText] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editFont, setEditFont] = useState('Pretendard');
  
  const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  // Calculate days in current month
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    
    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  const days = getDaysInMonth(currentDate);

  const changeMonth = (delta: number) => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1));
  };

  const dateKey = formatDateKey(selectedDate);
  const selectedEntry = state.diaryEntries.find(e => e.date === dateKey);
  const selectedDateEvents = state.scheduleEvents.filter(e => e.date === dateKey);
  
  // Show detail view if there is a diary entry OR if there are events
  const hasData = !!selectedEntry || selectedDateEvents.length > 0;

  // Open Modal logic
  const openEditor = () => {
    const key = formatDateKey(selectedDate);
    const entry = state.diaryEntries.find(e => e.date === key);
    
    setEditMood(entry?.mood || 'Happy');
    setEditText(entry?.content || '');
    setEditImages(entry?.images || []);
    setEditFont(entry?.font || 'Pretendard');
    setIsModalOpen(true);
  };

  const saveEntry = async () => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Medium });
    }
    const key = formatDateKey(selectedDate);

    // Generate thumbnail for the first image if it exists
    let thumbnail: string | undefined = undefined;
    if (editImages.length > 0) {
      thumbnail = await createThumbnail(editImages[0]);
    }

    addDiaryEntry({
      id: key,
      date: key,
      mood: editMood,
      content: editText,
      images: editImages,
      thumbnail,
      font: editFont
    });
    setIsModalOpen(false);
  };

  const handleDeleteEntry = async () => {
      if (Capacitor.isNativePlatform()) {
        await Haptics.impact({ style: ImpactStyle.Medium });
      }
      const key = formatDateKey(selectedDate);
      deleteDiaryEntry(key);
      setIsModalOpen(false);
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
        setEditImages(prev => [...prev, ...newImages]);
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

  const removeImage = (index: number) => {
    setEditImages(prev => prev.filter((_, i) => i !== index));
  };

  const setMainImage = async (index: number) => {
    if (Capacitor.isNativePlatform()) {
        await Haptics.impact({ style: ImpactStyle.Light });
    }
    if (index === 0) return; // Already main
    const newImages = [...editImages];
    const [selected] = newImages.splice(index, 1);
    newImages.unshift(selected);
    setEditImages(newImages);
  };

  const handleSetMainImageImmediate = async (entry: DiaryEntry, index: number) => {
    if (Capacitor.isNativePlatform()) {
        await Haptics.impact({ style: ImpactStyle.Light });
    }
    if (index === 0) return;

    const newImages = [...entry.images];
    const [selected] = newImages.splice(index, 1);
    newImages.unshift(selected);

    // Generate new thumbnail for the new main image
    const thumbnail = await createThumbnail(selected);

    addDiaryEntry({
        ...entry,
        images: newImages,
        thumbnail
    });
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

  return (
    <div className="flex flex-col h-full bg-surface pb-nav-safe overflow-y-auto no-scrollbar relative">
      {/* Header */}
      <div className="px-4 pt-6 pb-2 bg-white z-10 shadow-sm transition-all">
        <div className="flex items-center justify-between mb-6 px-2">
          <button onClick={() => changeMonth(-1)} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
            <span className="material-symbols-rounded text-2xl text-text-main">chevron_left</span>
          </button>
          <h2 className="text-xl font-bold text-text-main">
            {currentDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}
          </h2>
          <button onClick={() => changeMonth(1)} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
            <span className="material-symbols-rounded text-2xl text-text-main">chevron_right</span>
          </button>
        </div>
        
        <div className="grid grid-cols-7 mb-2">
          {weekDays.map((d, i) => (
            <div key={i} className="text-center text-xs font-bold text-gray-400 uppercase tracking-wider">{d}</div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-y-1">
          {days.map((d, i) => {
            if (!d) return <div key={`empty-${i}`} className="h-10 w-full"></div>;
            
            const isSelected = d.getDate() === selectedDate.getDate() && 
                             d.getMonth() === selectedDate.getMonth() &&
                             d.getFullYear() === selectedDate.getFullYear();
            
            const dKey = formatDateKey(d);
            const entry = state.diaryEntries.find(e => e.date === dKey);

            return (
              <CalendarDay
                key={dKey}
                day={d}
                isSelected={isSelected}
                entry={entry}
                onClick={setSelectedDate}
              />
            );
          })}
        </div>
      </div>

      {!hasData ? (
        <div className="flex-1 flex flex-col animate-fade-in">
            <div className="px-6 py-4 border-b border-gray-100 bg-white">
                <div className="flex flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-[#f8fcf8] border border-green-100/50">
                    <div>
                        <span className="block text-xs text-gray-400 font-bold uppercase tracking-wider mb-1">Selected Date</span>
                        <p className="text-lg font-bold text-text-main">{getFullDateString(selectedDate)}</p>
                    </div>
                    <button 
                        onClick={openEditor}
                        className="flex items-center justify-center size-12 rounded-full bg-primary text-black shadow-sm shadow-green-200 hover:scale-105 active:scale-95 transition-all"
                    >
                        <span className="material-symbols-rounded text-2xl">edit_square</span>
                    </button>
                </div>
            </div>
            <div onClick={openEditor} className="flex-1 flex flex-col items-center justify-center p-8 bg-surface min-h-[300px] cursor-pointer group hover:bg-gray-50 transition-colors">
                <div className="w-full max-w-[200px] aspect-square mb-6 flex items-center justify-center bg-green-50 rounded-full group-hover:scale-105 transition-transform duration-500">
                    <span className="material-symbols-rounded text-[80px] text-primary/40 rotate-12">history_edu</span>
                </div>
                <h3 className="text-xl font-bold text-text-main mb-2 text-center">No diary for this day</h3>
                <p className="text-gray-400 text-center text-sm max-w-[200px] leading-relaxed">
                    Tap to write your story.
                </p>
            </div>
        </div>
      ) : (
        <div className="px-6 pt-6 pb-24 flex flex-col gap-6 animate-slide-up" onClick={openEditor}>
           <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-text-main">
                    {selectedDate.getDate()} {selectedDate.toLocaleDateString('en-US', { weekday: 'long' })}
                </h2>
                <button 
                  onClick={(e) => { e.stopPropagation(); openEditor(); }} 
                  className="p-2 text-gray-400 hover:text-primary transition-colors"
                >
                    <span className="material-symbols-rounded">edit</span>
                </button>
            </div>
            
            {selectedEntry ? (
                <>
                    <div className="flex">
                        <div className="inline-flex items-center gap-2 bg-white border border-gray-100 pl-2 pr-4 py-1.5 rounded-full shadow-sm">
                        <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-green-700">
                            <span className="material-symbols-rounded icon-filled" style={{ fontSize: '20px' }}>sentiment_satisfied</span>
                        </div>
                        <span className="text-sm font-semibold text-text-main">{selectedEntry.mood}</span>
                        </div>
                    </div>

                    {selectedEntry.images && selectedEntry.images.length > 0 && (
                        <div className="relative w-full aspect-[4/3] rounded-[2rem] overflow-hidden shadow-soft group cursor-pointer">
                            <img 
                                src={getImageSrc(selectedEntry.images[0])}
                                alt="Daily" 
                                className="w-full h-full object-cover transform transition-transform duration-700 group-hover:scale-105"
                                onClick={(e) => { e.stopPropagation(); setViewImage(getImageSrc(selectedEntry.images[0])); }}
                            />
                            {selectedEntry.images.length > 1 && (
                                <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs font-bold px-3 py-1 rounded-full">
                                    +{selectedEntry.images.length - 1}
                                </div>
                            )}
                        </div>
                    )}

                    <article className="prose prose-sm text-gray-600 font-medium leading-relaxed bg-white p-6 rounded-3xl shadow-sm border border-gray-50">
                        <p style={{ fontFamily: (selectedEntry.font || 'Pretendard') === 'Pretendard' ? 'Pretendard, "Plus Jakarta Sans", sans-serif' : (selectedEntry.font || 'Pretendard') === 'Dahyun' ? 'Dahyun, Pretendard, sans-serif' : 'Peace, Pretendard, sans-serif' }}>
                            {selectedEntry.content}
                        </p>
                    </article>

                    {/* Thumbnail Gallery Row (if more than 1 image) */}
                    {selectedEntry.images && selectedEntry.images.length > 1 && (
                        <div
                           className="flex gap-3 overflow-x-auto no-scrollbar pb-2"
                           onClick={(e) => e.stopPropagation()} /* Fix: Prevent click propagation to parent */
                        >
                            {selectedEntry.images.slice(1).map((img, idx) => (
                                <div key={idx} className="relative shrink-0 w-20 h-20 rounded-2xl overflow-hidden shadow-sm group">
                                    <img
                                        src={getImageSrc(img)}
                                        className="w-full h-full object-cover"
                                        alt=""
                                        onClick={(e) => { e.stopPropagation(); setViewImage(getImageSrc(img)); }}
                                    />
                                    <button
                                        onClick={(e) => { e.stopPropagation(); handleSetMainImageImmediate(selectedEntry, idx + 1); }}
                                        className="absolute bottom-1 right-1 p-1 bg-black/50 text-white rounded-full hover:bg-yellow-400 hover:text-white transition-colors"
                                    >
                                        <span className="material-symbols-rounded text-sm">star</span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </>
            ) : (
                <div className="flex flex-col items-center justify-center py-6 rounded-3xl bg-white border-2 border-dashed border-gray-200 text-center cursor-pointer hover:bg-gray-50 transition-colors group">
                    <span className="material-symbols-rounded text-3xl text-gray-300 group-hover:text-primary mb-2 transition-colors">history_edu</span>
                    <p className="text-sm font-bold text-gray-400 group-hover:text-gray-600">Tap to write your diary</p>
                </div>
            )}

            {selectedDateEvents.length > 0 && (
                <div className="flex flex-col gap-3 pt-4 border-t border-gray-100">
                    <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Events on this day</h3>
                    {selectedDateEvents.map(evt => (
                        <div key={evt.id} className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
                            <div className="flex flex-col items-center justify-center w-12 h-12 bg-gray-50 rounded-xl text-text-main shrink-0">
                                <span className="text-[10px] font-bold uppercase">{selectedDate.toLocaleDateString('en-US', {month: 'short'})}</span>
                                <span className="text-lg font-bold leading-none">{selectedDate.getDate()}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <h4 className={`text-base font-bold truncate ${evt.completed ? 'line-through text-gray-400' : 'text-text-main'}`}>{evt.title}</h4>
                                <p className="text-sm text-gray-500 truncate flex items-center gap-1">
                                    <span className="material-symbols-rounded text-[16px]">schedule</span>
                                    {evt.time}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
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

      {/* Diary Editor Modal */}
      {isModalOpen && (
        <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0">
          <div className="bg-white w-full max-w-md rounded-t-[2rem] sm:rounded-[2rem] p-6 pb-safe animate-slide-up shadow-2xl flex flex-col h-[90%] sm:h-[85%] relative">
             
             {/* Modal Handle/Header */}
             <div className="flex items-center justify-between mb-4 shrink-0">
                <div>
                   <h3 className="text-xl font-bold text-text-main">Diary Entry</h3>
                   <p className="text-sm text-gray-400 font-bold">{getFullDateString(selectedDate)}</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                   <span className="material-symbols-rounded">close</span>
                </button>
             </div>

             {/* Content */}
             <div className="flex-1 overflow-y-auto no-scrollbar -mx-6 px-6 pb-4">
                 {/* Mood Selector */}
                <div className="mb-6">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Mood</h4>
                    <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                        {moods.map((m) => {
                            const isSelected = editMood === m.label;
                            return (
                            <button
                                key={m.label}
                                onClick={() => setEditMood(m.label)}
                                className={`group relative flex flex-col items-center justify-center gap-2 min-w-[60px] p-2 rounded-xl transition-all duration-200 border ${isSelected ? 'bg-primary/10 border-primary' : 'bg-gray-50 border-transparent hover:border-gray-200'}`}
                            >
                                <span className={`material-symbols-rounded text-[28px] ${isSelected ? 'icon-filled text-primary-dark' : 'text-gray-400'}`}>
                                    {m.icon}
                                </span>
                                <span className={`text-[10px] font-bold ${isSelected ? 'text-primary-dark' : 'text-gray-400'}`}>
                                {m.label}
                                </span>
                            </button>
                            );
                        })}
                    </div>
                </div>

                 {/* Image Capture */}
                <div className="mb-6">
                    <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">Photos</h4>
                    
                    {/* Main Image */}
                    {editImages.length === 0 ? (
                        <div
                            onClick={openImagePicker}
                            className="relative w-full aspect-[21/9] rounded-2xl bg-gray-50 border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-2 hover:border-primary hover:bg-green-50/30 transition-all cursor-pointer"
                        >
                            <span className="material-symbols-rounded text-3xl text-gray-300">add_photo_alternate</span>
                            <span className="text-xs font-bold text-gray-400">Add Cover Photo</span>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-3">
                             <div className="relative w-full aspect-[21/9] rounded-2xl overflow-hidden group">
                                <img src={getImageSrc(editImages[0])} className="w-full h-full object-cover" alt="Main" />
                                <button 
                                    onClick={() => removeImage(0)}
                                    className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full hover:bg-red-500 transition-colors"
                                >
                                    <span className="material-symbols-rounded text-sm">close</span>
                                </button>
                             </div>
                             
                             {/* Thumbnails */}
                             <div className="flex gap-2 overflow-x-auto no-scrollbar">
                                {editImages.slice(1).map((img, idx) => (
                                    <div key={idx + 1} className="relative shrink-0 w-16 h-16 rounded-xl overflow-hidden group">
                                        <img src={getImageSrc(img)} className="w-full h-full object-cover" alt="" />
                                        <button 
                                            onClick={() => removeImage(idx + 1)}
                                            className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full hover:bg-red-500"
                                        >
                                            <span className="material-symbols-rounded text-[10px]">close</span>
                                        </button>
                                        <button
                                            onClick={(e) => { e.preventDefault(); setMainImage(idx + 1); }}
                                            className="absolute bottom-1 right-1 p-1 bg-black/50 text-white rounded-full hover:bg-yellow-400 hover:text-white transition-colors"
                                        >
                                            <span className="material-symbols-rounded text-[10px]">star</span>
                                        </button>
                                    </div>
                                ))}
                                <div
                                    onClick={openImagePicker}
                                    className="shrink-0 w-16 h-16 rounded-xl bg-gray-50 border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 relative hover:border-primary cursor-pointer active:scale-95 transition-transform"
                                >
                                    <span className="material-symbols-rounded text-xl">add</span>
                                </div>
                             </div>
                        </div>
                    )}
                </div>

                {/* Text Area */}
                <div className="flex-1 min-h-[200px]">
                    <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Content</h4>
                        <FontPicker currentFont={editFont} onFontSelect={setEditFont} />
                    </div>
                    <textarea
                        value={editText}
                        onChange={(e) => setEditText(e.target.value)}
                        className="w-full h-full min-h-[200px] bg-gray-50 rounded-2xl border-none p-4 text-base leading-relaxed text-text-main placeholder:text-gray-400 focus:ring-2 focus:ring-primary/50 resize-none"
                        style={{ fontFamily: editFont === 'Pretendard' ? 'Pretendard, "Plus Jakarta Sans", sans-serif' : editFont === 'Dahyun' ? 'Dahyun, Pretendard, sans-serif' : 'Peace, Pretendard, sans-serif' }}
                        placeholder="What happened today?"
                    ></textarea>
                </div>
             </div>

             {/* Footer Buttons */}
             {!isKeyboardOpen && (
               <div className="flex gap-4 pt-4 mt-auto border-t border-gray-100">
                  {selectedEntry && (
                      <button
                         onClick={handleDeleteEntry}
                         className="p-4 rounded-xl font-bold bg-red-50 text-red-500 hover:bg-red-100 transition-colors flex items-center justify-center"
                      >
                          <span className="material-symbols-rounded">delete</span>
                      </button>
                  )}
                  <button
                     onClick={() => setIsModalOpen(false)}
                     className="flex-1 py-4 rounded-xl font-bold text-gray-500 hover:bg-gray-100 transition-colors"
                  >
                      Cancel
                  </button>
                  <button
                     onClick={saveEntry}
                     className="flex-1 py-4 rounded-xl font-bold bg-primary text-black shadow-lg shadow-primary/30 active:scale-95 transition-transform"
                  >
                      Save Diary
                  </button>
               </div>
             )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarScreen;