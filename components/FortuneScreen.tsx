import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { useApp } from '../context/AppContext';
import { getFullDateString } from '../utils/dateUtils';
import { fortuneTexts } from '../utils/fortuneTexts';

// Generate years from 1900 to current year
const currentYear = new Date().getFullYear();
const years = Array.from({ length: currentYear - 1900 + 1 }, (_, i) => 1900 + i);
const months = Array.from({ length: 12 }, (_, i) => i + 1);

const getDaysInMonth = (year: number, month: number) => {
  return new Date(year, month, 0).getDate();
};

interface WheelPickerProps {
  data: number[];
  selectedValue: number;
  onValueChange: (value: number) => void;
  formatValue?: (value: number) => string;
}

const WheelPicker: React.FC<WheelPickerProps> = ({
  data,
  selectedValue,
  onValueChange,
  formatValue,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemHeight = 44;
  const visibleItems = 5;
  const paddingItems = Math.floor(visibleItems / 2);

  useEffect(() => {
    const index = data.indexOf(selectedValue);
    if (scrollRef.current && index >= 0) {
      scrollRef.current.scrollTop = index * itemHeight;
    }
  }, [selectedValue, data]);

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const scrollTop = scrollRef.current.scrollTop;
    const index = Math.round(scrollTop / itemHeight);
    const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
    
    if (data[clampedIndex] !== selectedValue) {
      onValueChange(data[clampedIndex]);
    }
  }, [data, selectedValue, onValueChange]);

  return (
    <div className="wheel-picker">
      <div
        className="wheel-picker-highlight"
        style={{
          background: 'transparent',
          borderTop: '1px solid rgba(0,0,0,0.05)',
          borderBottom: '1px solid rgba(0,0,0,0.05)',
          zIndex: 10,
          pointerEvents: 'none'
        }}
      />
      <div
        ref={scrollRef}
        className="wheel-picker-scroll"
        onScroll={handleScroll}
        style={{ scrollSnapType: 'y mandatory' }}
      >
        {/* Padding items at top */}
        {Array.from({ length: paddingItems }).map((_, i) => (
          <div key={`top-${i}`} className="wheel-picker-item" />
        ))}
        
        {data.map((item) => {
          const isSelected = item === selectedValue;
          const displayValue = formatValue ? formatValue(item) : String(item);
          return (
            <div
              key={item}
              className={`wheel-picker-item ${isSelected ? 'selected' : ''}`}
            >
              {displayValue}
            </div>
          );
        })}
        
        {/* Padding items at bottom */}
        {Array.from({ length: paddingItems }).map((_, i) => (
          <div key={`bottom-${i}`} className="wheel-picker-item" />
        ))}
      </div>
    </div>
  );
};

interface DatePickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (date: string) => void;
  initialDate: string;
}

const DatePickerModal: React.FC<DatePickerModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  initialDate,
}) => {
  const parseDate = (dateStr: string) => {
    if (dateStr && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const [y, m, d] = dateStr.split('-').map(Number);
      return { year: y, month: m, day: d };
    }
    return { year: 1990, month: 1, day: 1 };
  };

  const [selectedYear, setSelectedYear] = useState(parseDate(initialDate).year);
  const [selectedMonth, setSelectedMonth] = useState(parseDate(initialDate).month);
  const [selectedDay, setSelectedDay] = useState(parseDate(initialDate).day);

  useEffect(() => {
    if (isOpen) {
      const parsed = parseDate(initialDate);
      setSelectedYear(parsed.year);
      setSelectedMonth(parsed.month);
      setSelectedDay(parsed.day);
    }
  }, [isOpen, initialDate]);

  const days = useMemo(() => {
    const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  }, [selectedYear, selectedMonth]);

  // Adjust day if it exceeds the days in the new month
  useEffect(() => {
    const maxDay = getDaysInMonth(selectedYear, selectedMonth);
    if (selectedDay > maxDay) {
      setSelectedDay(maxDay);
    }
  }, [selectedYear, selectedMonth, selectedDay]);

  const handleConfirm = () => {
    const formattedDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(selectedDay).padStart(2, '0')}`;
    onConfirm(formattedDate);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-5">
      <div className="bg-white w-full max-w-[360px] rounded-[20px] overflow-hidden shadow-2xl animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h3 className="text-lg font-bold text-text-main">생년월일 선택</h3>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-gray-100 transition-colors"
          >
            <span className="material-symbols-rounded text-gray-500">close</span>
          </button>
        </div>

        {/* Pickers */}
        <div className="flex px-4 py-5">
          <div className="flex-1 flex flex-col items-center">
            <span className="text-xs font-semibold text-gray-400 mb-2">년</span>
            <WheelPicker
              data={years}
              selectedValue={selectedYear}
              onValueChange={setSelectedYear}
            />
          </div>
          <div className="flex-1 flex flex-col items-center">
            <span className="text-xs font-semibold text-gray-400 mb-2">월</span>
            <WheelPicker
              data={months}
              selectedValue={selectedMonth}
              onValueChange={setSelectedMonth}
              formatValue={(v) => String(v).padStart(2, '0')}
            />
          </div>
          <div className="flex-1 flex flex-col items-center">
            <span className="text-xs font-semibold text-gray-400 mb-2">일</span>
            <WheelPicker
              data={days}
              selectedValue={selectedDay}
              onValueChange={setSelectedDay}
              formatValue={(v) => String(v).padStart(2, '0')}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-4 border-t border-gray-100">
          <button
            onClick={onClose}
            className="flex-1 py-3.5 rounded-xl font-semibold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleConfirm}
            className="flex-1 py-3.5 rounded-xl font-bold bg-primary text-black shadow-lg shadow-primary/30 hover:brightness-105 transition-all"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
};

// Simple seeded random to keep fortune consistent per day
const seededRandom = (seed: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return function() {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  }
}

// Translation strings
const translations = {
  ko: {
    today: '오늘',
    tomorrow: '내일',
    setupProfile: '프로필 설정',
    setupProfileDesc: '맞춤 운세를 보려면 이름과 생년월일을 입력해주세요.',
    configureProfile: '프로필 설정하기',
    fortuneFor: '운세 대상:',
    overall: '종합 운세',
    luckyCharms: '행운의 아이템',
    details: '세부 운세',
    item: '물건',
    color: '색상',
    number: '숫자',
    wealth: '재물운',
    love: '애정운',
    health: '건강운',
    career: '직장운',
    fortuneSettings: '운세 설정',
    language: '언어',
    yourName: '이름',
    enterName: '이름을 입력하세요',
    dateOfBirth: '생년월일',
    selectBirthDate: '생년월일을 선택하세요',
    saveProfile: '프로필 저장',
    // Lucky items translations
    items: { Mirror: '거울', Pen: '펜', Coin: '동전', Ring: '반지', Book: '책', Key: '열쇠', Watch: '시계', Crystal: '수정' },
    colors: { Green: '초록', Blue: '파랑', Red: '빨강', Gold: '금색', Silver: '은색', White: '흰색', Purple: '보라', Teal: '청록' },
    numbers: { One: '1', Three: '3', Seven: '7', Nine: '9', Eleven: '11', Twenty: '20', Five: '5' },
  },
  en: {
    today: 'Today',
    tomorrow: 'Tomorrow',
    setupProfile: 'Setup Your Profile',
    setupProfileDesc: 'Please enter your Name and Birthday to see your personalized fortune.',
    configureProfile: 'Configure Profile',
    fortuneFor: 'Fortune for',
    overall: 'Overall',
    luckyCharms: 'Lucky Charms',
    details: 'Details',
    item: 'Item',
    color: 'Color',
    number: 'Number',
    wealth: 'Wealth',
    love: 'Love',
    health: 'Health',
    career: 'Career',
    fortuneSettings: 'Fortune Settings',
    language: 'Language',
    yourName: 'Your Name',
    enterName: 'Enter your name',
    dateOfBirth: 'Date of Birth',
    selectBirthDate: 'Select your birth date',
    saveProfile: 'Save Profile',
    items: { Mirror: 'Mirror', Pen: 'Pen', Coin: 'Coin', Ring: 'Ring', Book: 'Book', Key: 'Key', Watch: 'Watch', Crystal: 'Crystal' },
    colors: { Green: 'Green', Blue: 'Blue', Red: 'Red', Gold: 'Gold', Silver: 'Silver', White: 'White', Purple: 'Purple', Teal: 'Teal' },
    numbers: { One: 'One', Three: 'Three', Seven: 'Seven', Nine: 'Nine', Eleven: 'Eleven', Twenty: 'Twenty', Five: 'Five' },
  }
};

const FortuneScreen: React.FC = () => {
  const { state, updateUserProfile, setIsModalOpen: setGlobalModalOpen } = useApp();
  const [activeTab, setActiveTab] = useState<'today' | 'tomorrow'>('today');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [selectedDetail, setSelectedDetail] = useState<{
    label: string;
    score: string;
    text: string;
    icon: string;
    color: string;
    bg: string;
  } | null>(null);

  useEffect(() => {
    const isOpen = isSettingsOpen || isDatePickerOpen || !!selectedDetail;
    setGlobalModalOpen(isOpen);

    let backListener: Promise<any>;
    if (isOpen) {
      backListener = CapacitorApp.addListener('backButton', () => {
        if (isDatePickerOpen) setIsDatePickerOpen(false);
        else if (selectedDetail) setSelectedDetail(null);
        else if (isSettingsOpen) setIsSettingsOpen(false);
      });
    }

    return () => {
      if (backListener) {
        backListener.then(h => h.remove());
      }
    };
  }, [isSettingsOpen, isDatePickerOpen, selectedDetail, setGlobalModalOpen]);
  
  // Settings Form State
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [language, setLanguage] = useState<'en' | 'ko'>('en');
  
  // Get translations based on current language
  const t = translations[state.userProfile.language || 'en'];

  // Load existing profile into form when settings open
  useEffect(() => {
    if (isSettingsOpen) {
      setName(state.userProfile.name || '');
      setBirthDate(state.userProfile.birthDate || '');
      setLanguage(state.userProfile.language || 'en');
    }
  }, [isSettingsOpen, state.userProfile]);

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
    const [year, month, day] = dateStr.split('-');
    return `${year}년 ${parseInt(month)}월 ${parseInt(day)}일`;
  };

  const targetDate = useMemo(() => {
    const d = new Date();
    if (activeTab === 'tomorrow') {
      d.setDate(d.getDate() + 1);
    }
    return d;
  }, [activeTab]);

  const fortuneData = useMemo(() => {
    const { name, birthDate, language } = state.userProfile;
    const currentT = translations[language || 'en'];
    
    // Seed combines Date + Name + BirthDate
    // If name/birthdate is missing, it falls back to just the date (generic fortune)
    const seedString = `${targetDate.toDateString()}-${name}-${birthDate}`;
    const rng = seededRandom(seedString);
    
    const itemKeys = ['Mirror', 'Pen', 'Coin', 'Ring', 'Book', 'Key', 'Watch', 'Crystal'] as const;
    const colorKeys = ['Green', 'Blue', 'Red', 'Gold', 'Silver', 'White', 'Purple', 'Teal'] as const;
    const numberKeys = ['One', 'Three', 'Seven', 'Nine', 'Eleven', 'Twenty', 'Five'] as const;
    
    const selectedItem = itemKeys[Math.floor(rng() * itemKeys.length)];
    const selectedColor = colorKeys[Math.floor(rng() * colorKeys.length)];
    const selectedNumber = numberKeys[Math.floor(rng() * numberKeys.length)];

    // Generate scores based on a base luck factor to ensure consistency
    // baseLuck is between 0.2 and 0.9 to avoid extreme 0 or 1
    const baseLuck = 0.2 + (rng() * 0.7);

    // Generate sub-scores centered around baseLuck with variance
    // Variance +/- 0.2
    const generateScore = () => {
      const variance = (rng() * 0.4) - 0.2;
      const score = Math.max(1, Math.min(5, (baseLuck + variance) * 5));
      return score.toFixed(1);
    };

    const wealthScore = generateScore();
    const loveScore = generateScore();
    const healthScore = generateScore();
    const careerScore = generateScore();

    // Calculate average score
    const avgScore = (parseFloat(wealthScore) + parseFloat(loveScore) + parseFloat(healthScore) + parseFloat(careerScore)) / 4;

    // overallScore based on average (rounded)
    let overallScore = Math.round(avgScore);
    if (overallScore < 3 && rng() > 0.8) overallScore = 3; // soft floor for better UX sometimes
    if (overallScore > 5) overallScore = 5;
    if (overallScore < 1) overallScore = 1;

    // Determine overall tier for text
    let tier: 'high' | 'mid' | 'low' = 'mid';
    if (avgScore >= 4.0) tier = 'high';
    else if (avgScore < 3.0) tier = 'low';

    // Helper to get text based on score
    const getText = (category: keyof typeof fortuneTexts.en, score: number) => {
      const lang = (language === 'ko' ? 'ko' : 'en') as keyof typeof fortuneTexts;
      const texts = fortuneTexts[lang][category];
      if (score >= 4.0) return texts.high[Math.floor(rng() * texts.high.length)];
      if (score >= 3.0) return texts.mid[Math.floor(rng() * texts.mid.length)];
      return texts.low[Math.floor(rng() * texts.low.length)];
    };

    const getOverallText = () => {
      const lang = (language === 'ko' ? 'ko' : 'en') as keyof typeof fortuneTexts;
      const texts = fortuneTexts[lang].general;
      return texts[tier][Math.floor(rng() * texts[tier].length)];
    }

    return {
      overall: overallScore,
      text: getOverallText(),
      item: currentT.items[selectedItem],
      color: currentT.colors[selectedColor],
      number: currentT.numbers[selectedNumber],
      wealth: wealthScore,
      wealthText: getText('wealth', parseFloat(wealthScore)),
      love: loveScore,
      loveText: getText('love', parseFloat(loveScore)),
      health: healthScore,
      healthText: getText('health', parseFloat(healthScore)),
      career: careerScore,
      careerText: getText('career', parseFloat(careerScore)),
    };
  }, [targetDate, state.userProfile]);

  const handleSaveSettings = () => {
    updateUserProfile({ name, birthDate, language });
    setIsSettingsOpen(false);
  };

  const hasProfile = !!state.userProfile.name && !!state.userProfile.birthDate;

  return (
    <div className="flex flex-col h-full bg-[#f6f8f6] pb-nav-safe overflow-y-auto no-scrollbar relative">
       {/* Header */}
       <header className="sticky top-0 z-30 flex items-center justify-between bg-[#f6f8f6]/95 px-4 pb-2 pt-6 backdrop-blur-md">
            <button className="flex size-10 shrink-0 items-center justify-center rounded-full text-text-main transition-colors hover:bg-black/5 opacity-0 pointer-events-none">
                <span className="material-symbols-rounded text-2xl">arrow_back</span>
            </button>
            <h2 className="flex-1 text-center text-lg font-bold leading-tight tracking-tight text-text-main">
                {getFullDateString(targetDate)}
            </h2>
            <button 
                onClick={() => setIsSettingsOpen(true)}
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-text-main transition-colors hover:bg-black/5"
            >
                <span className="material-symbols-rounded text-2xl">settings</span>
            </button>
        </header>

        <main className="flex flex-col gap-6 px-5 py-2 animate-fade-in">
            {/* Toggle */}
            <div className="flex h-12 w-full items-center justify-center rounded-full bg-[#e7f3e7] p-1">
                <button 
                    onClick={() => setActiveTab('today')}
                    className={`flex-1 rounded-full text-sm font-bold h-full transition-all ${activeTab === 'today' ? 'bg-primary text-black shadow-sm' : 'text-text-muted hover:text-text-main'}`}
                >
                    {t.today}
                </button>
                <button 
                     onClick={() => setActiveTab('tomorrow')}
                     className={`flex-1 rounded-full text-sm font-bold h-full transition-all ${activeTab === 'tomorrow' ? 'bg-primary text-black shadow-sm' : 'text-text-muted hover:text-text-main'}`}
                >
                    {t.tomorrow}
                </button>
            </div>

            {!hasProfile ? (
                 <div className="flex flex-col items-center justify-center py-10 rounded-[1.5rem] bg-white shadow-soft px-6 text-center">
                    <div className="size-20 bg-green-50 rounded-full flex items-center justify-center mb-4">
                        <span className="material-symbols-rounded text-4xl text-primary-dark">person_add</span>
                    </div>
                    <h3 className="text-xl font-bold text-text-main mb-2">{t.setupProfile}</h3>
                    <p className="text-gray-500 text-sm mb-6 max-w-[200px]">
                        {t.setupProfileDesc}
                    </p>
                    <button 
                        onClick={() => setIsSettingsOpen(true)}
                        className="w-full py-4 rounded-xl font-bold bg-primary text-black shadow-lg shadow-primary/30 active:scale-95 transition-transform"
                    >
                        {t.configureProfile}
                    </button>
                 </div>
            ) : (
                <>
                {/* Disclaimer */}
                <div className="flex justify-center">
                    <div className="flex items-center gap-2 rounded-full bg-white px-4 py-1.5 shadow-sm ring-1 ring-black/5">
                        <span className="material-symbols-rounded text-base text-primary-dark">auto_awesome</span>
                        <p className="text-xs font-medium text-text-muted">{t.fortuneFor} {state.userProfile.name}</p>
                    </div>
                </div>

                {/* Main Fortune Card */}
                <div className="relative overflow-hidden rounded-[1.5rem] bg-white shadow-soft transition-transform active:scale-[0.99]">
                    <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent opacity-50"></div>
                    <div className="relative p-6">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-xl font-bold tracking-tight text-text-main">{t.overall}</h3>
                            <div className="flex gap-0.5 text-primary">
                                {[1,2,3,4,5].map(i => (
                                    <span key={i} className={`material-symbols-rounded text-[20px] ${i <= fortuneData.overall ? 'icon-filled' : 'opacity-30'}`}>star</span>
                                ))}
                            </div>
                        </div>
                        <p className="text-base font-medium leading-relaxed text-gray-600">
                            {fortuneData.text}
                        </p>
                    </div>
                    {/* Decoration */}
                    <div className="absolute -bottom-10 -right-10 h-32 w-32 rounded-full bg-primary/20 blur-3xl"></div>
                </div>

                {/* Lucky Items Grid */}
                <div className="flex flex-col gap-4">
                    <h3 className="ml-1 text-lg font-bold text-text-main">{t.luckyCharms}</h3>
                    <div className="grid grid-cols-3 gap-3">
                        {[
                            { icon: 'diamond', label: t.item, val: fortuneData.item },
                            { icon: 'palette', label: t.color, val: fortuneData.color },
                            { icon: 'looks_6', label: t.number, val: fortuneData.number }
                        ].map((item, i) => (
                            <div key={i} className="flex flex-col items-center justify-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5">
                                <div className="flex size-14 items-center justify-center rounded-full bg-white shadow-md border border-gray-100">
                                    <span className="material-symbols-rounded text-[28px] text-text-main">{item.icon}</span>
                                </div>
                                <div className="text-center">
                                    <p className="text-[10px] uppercase tracking-wider text-gray-400 font-bold mb-0.5">{item.label}</p>
                                    <p className="font-bold text-text-main text-sm">{item.val}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Details Grid */}
                <div className="flex flex-col gap-4 pb-4">
                    <h3 className="ml-1 text-lg font-bold text-text-main">{t.details}</h3>
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { label: t.wealth, icon: 'monetization_on', score: fortuneData.wealth, text: fortuneData.wealthText },
                            { label: t.love, icon: 'favorite', score: fortuneData.love, text: fortuneData.loveText },
                            { label: t.health, icon: 'health_and_safety', score: fortuneData.health, text: fortuneData.healthText },
                            { label: t.career, icon: 'work', score: fortuneData.career, text: fortuneData.careerText },
                        ].map((item, i) => (
                            <button
                                key={i}
                                onClick={() => setSelectedDetail({...item, color: 'text-text-main', bg: 'bg-white'})}
                                className="flex flex-col justify-between rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/5 hover:bg-gray-50 active:scale-[0.98] transition-all text-left"
                            >
                                <div className="w-full mb-3 flex items-start justify-between">
                                    <div className="flex size-12 items-center justify-center rounded-full bg-white shadow-sm border border-gray-100">
                                        <span className="material-symbols-rounded text-[24px] text-text-main">{item.icon}</span>
                                    </div>
                                    <div className="flex items-center gap-0.5 text-primary">
                                        <span className="text-xs font-bold text-text-main mr-1">{item.score}</span>
                                        <span className="material-symbols-rounded icon-filled text-[14px]">star</span>
                                    </div>
                                </div>
                                <p className="font-bold text-text-main">{item.label}</p>
                            </button>
                        ))}
                    </div>
                </div>
                </>
            )}
        </main>

        {/* Settings Modal */}
        {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-[2rem] sm:rounded-[2rem] p-6 pb-safe animate-slide-up shadow-2xl flex flex-col relative">
             <div className="flex items-center justify-between mb-6">
                 <h3 className="text-xl font-bold text-text-main">{t.fortuneSettings}</h3>
                 <button onClick={() => setIsSettingsOpen(false)} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                    <span className="material-symbols-rounded">close</span>
                 </button>
             </div>
             
             <div className="space-y-6 mb-8">
                 <div>
                    <label className="block text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">{t.language}</label>
                    <div className="flex rounded-xl bg-gray-50 p-1">
                        <button 
                            onClick={() => setLanguage('ko')}
                            className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${language === 'ko' ? 'bg-white shadow-sm text-text-main' : 'text-gray-400'}`}
                        >
                            한국어
                        </button>
                        <button 
                            onClick={() => setLanguage('en')}
                            className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all ${language === 'en' ? 'bg-white shadow-sm text-text-main' : 'text-gray-400'}`}
                        >
                            English
                        </button>
                    </div>
                 </div>

                 <div>
                    <label className="block text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">{t.yourName}</label>
                    <input 
                        type="text" 
                        placeholder={t.enterName}
                        className="w-full p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-primary font-bold text-text-main placeholder-gray-300"
                        value={name}
                        onChange={e => setName(e.target.value)}
                    />
                 </div>
                 
                 <div>
                    <label className="block text-sm font-bold text-gray-500 uppercase tracking-wider mb-2">{t.dateOfBirth}</label>
                    <button
                        type="button"
                        onClick={() => setIsDatePickerOpen(true)}
                        className="w-full p-4 bg-gray-50 rounded-xl border-none text-left flex items-center justify-between hover:bg-gray-100 transition-colors"
                    >
                        <span className={`font-bold ${birthDate ? 'text-text-main' : 'text-gray-300'}`}>
                            {birthDate ? formatDisplayDate(birthDate) : t.selectBirthDate}
                        </span>
                        <span className="material-symbols-rounded text-gray-400">calendar_month</span>
                    </button>
                 </div>
             </div>

             <DatePickerModal
                isOpen={isDatePickerOpen}
                onClose={() => setIsDatePickerOpen(false)}
                onConfirm={(date) => {
                    setBirthDate(date);
                    setIsDatePickerOpen(false);
                }}
                initialDate={birthDate}
             />
             
             <button 
                onClick={handleSaveSettings}
                className="w-full py-4 rounded-xl font-bold bg-primary text-black shadow-lg shadow-primary/30 active:scale-95 transition-transform"
                disabled={!name || !birthDate}
            >
                {t.saveProfile}
            </button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in" onClick={() => setSelectedDetail(null)}>
           <div className="bg-white w-full max-w-sm rounded-[2rem] p-6 shadow-2xl relative" onClick={e => e.stopPropagation()}>
                <button
                    onClick={() => setSelectedDetail(null)}
                    className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors"
                >
                    <span className="material-symbols-rounded text-gray-400">close</span>
                </button>

                <div className="flex flex-col items-center text-center">
                     <div className="flex size-20 items-center justify-center rounded-full bg-white shadow-lg border border-gray-100 mb-6">
                        <span className="material-symbols-rounded text-4xl text-text-main">{selectedDetail.icon}</span>
                     </div>
                     <h3 className="text-xl font-bold text-text-main mb-2">{selectedDetail.label}</h3>

                     <div className="flex items-center gap-1 mb-6 bg-gray-50 px-3 py-1 rounded-full">
                         <span className="text-lg font-bold text-text-main">{selectedDetail.score}</span>
                         <span className="material-symbols-rounded icon-filled text-primary text-xl">star</span>
                     </div>

                     <p className="text-lg font-medium leading-relaxed text-gray-600 mb-4">
                        {selectedDetail.text}
                     </p>

                     <button
                        onClick={() => setSelectedDetail(null)}
                        className="w-full py-3 rounded-xl font-bold bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors mt-2"
                     >
                        Close
                     </button>
                </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default FortuneScreen;