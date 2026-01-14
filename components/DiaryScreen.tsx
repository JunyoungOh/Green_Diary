import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { formatDateKey, getDayName, getMonthName } from '../utils/dateUtils';

const DiaryScreen: React.FC = () => {
  const { getDiaryEntry, addDiaryEntry } = useApp();
  const today = new Date();
  const dateKey = formatDateKey(today);

  const [mood, setMood] = useState('Happy');
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isSaved, setIsSaved] = useState(false);

  // Load existing entry
  useEffect(() => {
    const entry = getDiaryEntry(dateKey);
    if (entry) {
      setMood(entry.mood);
      setText(entry.content);
      setImages(entry.images || []);
    }
  }, [dateKey, getDiaryEntry]);

  const handleSave = () => {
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

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      // Process only first file for simplicity in this demo, but could loop
      const file = files[0]; 
      const reader = new FileReader();
      reader.onloadend = () => {
        if (reader.result) {
          setImages(prev => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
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
    <div className="flex flex-col h-full bg-surface pb-24 overflow-y-auto no-scrollbar">
      {/* Header */}
      <header className="flex items-center justify-between p-6 pb-2 sticky top-0 z-10 bg-surface/95 backdrop-blur-sm">
        <button className="flex size-10 items-center justify-center rounded-full hover:bg-black/5 transition-colors text-text-main opacity-0 pointer-events-none">
          <span className="material-symbols-rounded text-[28px]">arrow_back</span>
        </button>
        {/* Placeholder for layout balance */}
        <div className="size-10"></div>
      </header>

      {/* Date */}
      <div className="px-6 pt-0 pb-2 text-center animate-fade-in">
        <p className="text-text-muted text-xs font-bold uppercase tracking-widest mb-2">Daily Entry</p>
        <h1 className="font-serif text-[40px] leading-tight font-medium text-text-main tracking-tight">
          {getDayName(today)},<br />
          <span className="italic text-text-muted">{getMonthName(today)} {today.getDate()}</span>
        </h1>
      </div>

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
                onClick={() => setMood(m.label)}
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
              onChange={handleImageUpload}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
            />
          {images.length > 0 ? (
            <div className="w-full aspect-[4/3] rounded-[2rem] overflow-hidden shadow-md relative">
              <img src={images[0]} alt="Main memory" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/20 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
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
      <div className="px-6 flex-1 flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-text-main">Daily Diary</h2>
        </div>
        <div className="relative rounded-[2rem] bg-white shadow-soft p-1 transition-shadow hover:shadow-md h-[250px] mb-4 overflow-hidden">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full h-full bg-transparent border-none p-6 text-base leading-relaxed text-text-main placeholder:text-gray-400 focus:ring-0 resize-none rounded-[2rem] overflow-y-auto"
            placeholder="Write about your day... What made you feel Happy today?"
          ></textarea>
        </div>

        {/* Save Button (Moved from Header) */}
        <button 
          onClick={handleSave}
          className={`w-full py-4 rounded-xl font-bold text-black shadow-lg shadow-primary/30 active:scale-95 transition-all duration-300 mb-8 ${isSaved ? 'bg-black text-white' : 'bg-primary'}`}
        >
          {isSaved ? 'Entry Saved!' : 'Save Entry'}
        </button>

        {/* Thumbnail Gallery (Subsequent Images) */}
        {images.length > 0 && (
          <div className="mb-6">
             <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">More Memories</h3>
             </div>
             <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2">
                {images.slice(1).map((img, idx) => (
                   <div key={idx + 1} className="relative shrink-0 w-24 h-24 rounded-2xl overflow-hidden shadow-sm group">
                      <img src={img} alt={`Memory ${idx + 2}`} className="w-full h-full object-cover" />
                      <button 
                        onClick={() => removeImage(idx + 1)}
                        className="absolute top-1 right-1 p-1 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                         <span className="material-symbols-rounded text-sm">close</span>
                      </button>
                   </div>
                ))}
                {/* Add Button for Small Images */}
                 <div className="shrink-0 w-24 h-24 rounded-2xl bg-white border-2 border-dashed border-gray-200 flex items-center justify-center text-gray-400 relative">
                    <input 
                      type="file" 
                      accept="image/*" 
                      onChange={handleImageUpload}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                    <span className="material-symbols-rounded">add</span>
                 </div>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DiaryScreen;