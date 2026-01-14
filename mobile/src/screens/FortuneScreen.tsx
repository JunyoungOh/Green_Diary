import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
  FlatList,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { getFullDateString } from '../utils/dateUtils';

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 5;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;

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
  const flatListRef = useRef<FlatList>(null);
  const [isScrolling, setIsScrolling] = useState(false);

  const selectedIndex = data.indexOf(selectedValue);

  useEffect(() => {
    if (!isScrolling && flatListRef.current && selectedIndex >= 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index: selectedIndex,
          animated: false,
          viewPosition: 0.5,
        });
      }, 100);
    }
  }, [selectedValue, selectedIndex, data]);

  const handleScrollEnd = (event: any) => {
    const offsetY = event.nativeEvent.contentOffset.y;
    const index = Math.round(offsetY / ITEM_HEIGHT);
    const clampedIndex = Math.max(0, Math.min(index, data.length - 1));
    
    if (data[clampedIndex] !== selectedValue) {
      onValueChange(data[clampedIndex]);
    }
    setIsScrolling(false);
  };

  const renderItem = ({ item, index }: { item: number; index: number }) => {
    const isSelected = item === selectedValue;
    const displayValue = formatValue ? formatValue(item) : String(item);

    return (
      <View style={styles.wheelItem}>
        <Text
          style={[
            styles.wheelItemText,
            isSelected && styles.wheelItemTextSelected,
          ]}
        >
          {displayValue}
        </Text>
      </View>
    );
  };

  const getItemLayout = (_: any, index: number) => ({
    length: ITEM_HEIGHT,
    offset: ITEM_HEIGHT * index,
    index,
  });

  return (
    <View style={styles.wheelContainer}>
      <View style={styles.wheelHighlight} />
      <FlatList
        ref={flatListRef}
        data={data}
        renderItem={renderItem}
        keyExtractor={(item) => String(item)}
        showsVerticalScrollIndicator={false}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate="fast"
        onScrollBeginDrag={() => setIsScrolling(true)}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={(e) => {
          // Handle case where user lifts finger without momentum
          if (e.nativeEvent.velocity?.y === 0) {
            handleScrollEnd(e);
          }
        }}
        getItemLayout={getItemLayout}
        contentContainerStyle={{
          paddingVertical: ITEM_HEIGHT * 2,
        }}
        initialScrollIndex={selectedIndex >= 0 ? selectedIndex : 0}
        onScrollToIndexFailed={() => {}}
      />
    </View>
  );
};

interface DatePickerModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (date: string) => void;
  initialDate: string;
}

const DatePickerModal: React.FC<DatePickerModalProps> = ({
  visible,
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
    if (visible) {
      const parsed = parseDate(initialDate);
      setSelectedYear(parsed.year);
      setSelectedMonth(parsed.month);
      setSelectedDay(parsed.day);
    }
  }, [visible, initialDate]);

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

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.datePickerOverlay}>
        <View style={styles.datePickerContainer}>
          <View style={styles.datePickerHeader}>
            <Text style={styles.datePickerTitle}>생년월일 선택</Text>
            <TouchableOpacity onPress={onClose}>
              <MaterialCommunityIcons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          <View style={styles.datePickerContent}>
            <View style={styles.pickerColumn}>
              <Text style={styles.pickerLabel}>년</Text>
              <WheelPicker
                data={years}
                selectedValue={selectedYear}
                onValueChange={setSelectedYear}
              />
            </View>
            <View style={styles.pickerColumn}>
              <Text style={styles.pickerLabel}>월</Text>
              <WheelPicker
                data={months}
                selectedValue={selectedMonth}
                onValueChange={setSelectedMonth}
                formatValue={(v) => String(v).padStart(2, '0')}
              />
            </View>
            <View style={styles.pickerColumn}>
              <Text style={styles.pickerLabel}>일</Text>
              <WheelPicker
                data={days}
                selectedValue={selectedDay}
                onValueChange={setSelectedDay}
                formatValue={(v) => String(v).padStart(2, '0')}
              />
            </View>
          </View>

          <View style={styles.datePickerFooter}>
            <TouchableOpacity
              style={styles.datePickerCancelBtn}
              onPress={onClose}
            >
              <Text style={styles.datePickerCancelText}>취소</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.datePickerConfirmBtn}
              onPress={handleConfirm}
            >
              <Text style={styles.datePickerConfirmText}>확인</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Simple seeded random to keep fortune consistent per day
const seededRandom = (seed: string) => {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
};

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
    items: { Mirror: '거울', Pen: '펜', Coin: '동전', Ring: '반지', Book: '책', Key: '열쇠', Watch: '시계', Crystal: '수정' } as Record<string, string>,
    colors: { Green: '초록', Blue: '파랑', Red: '빨강', Gold: '금색', Silver: '은색', White: '흰색', Purple: '보라', Teal: '청록' } as Record<string, string>,
    numbers: { One: '1', Three: '3', Seven: '7', Nine: '9', Eleven: '11', Twenty: '20', Five: '5' } as Record<string, string>,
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
    items: { Mirror: 'Mirror', Pen: 'Pen', Coin: 'Coin', Ring: 'Ring', Book: 'Book', Key: 'Key', Watch: 'Watch', Crystal: 'Crystal' } as Record<string, string>,
    colors: { Green: 'Green', Blue: 'Blue', Red: 'Red', Gold: 'Gold', Silver: 'Silver', White: 'White', Purple: 'Purple', Teal: 'Teal' } as Record<string, string>,
    numbers: { One: 'One', Three: 'Three', Seven: 'Seven', Nine: 'Nine', Eleven: 'Eleven', Twenty: 'Twenty', Five: 'Five' } as Record<string, string>,
  }
};

const FortuneScreen: React.FC = () => {
  const { state, updateUserProfile } = useApp();
  const [activeTab, setActiveTab] = useState<'today' | 'tomorrow'>('today');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);

  // Settings Form State
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [language, setLanguage] = useState<'en' | 'ko'>('ko');

  // Get translations based on current language
  const t = translations[state.userProfile.language || 'ko'];

  // Load existing profile into form when settings open
  useEffect(() => {
    if (isSettingsOpen) {
      setName(state.userProfile.name || '');
      setBirthDate(state.userProfile.birthDate || '');
      setLanguage(state.userProfile.language || 'ko');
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
    const currentT = translations[language || 'ko'];

    const seedString = `${targetDate.toDateString()}-${name}-${birthDate}`;
    const rng = seededRandom(seedString);

    const itemKeys = ['Mirror', 'Pen', 'Coin', 'Ring', 'Book', 'Key', 'Watch', 'Crystal'];
    const colorKeys = ['Green', 'Blue', 'Red', 'Gold', 'Silver', 'White', 'Purple', 'Teal'];
    const numberKeys = ['One', 'Three', 'Seven', 'Nine', 'Eleven', 'Twenty', 'Five'];

    const textsEN = [
      'Great things are coming your way. Be prepared for a pleasant surprise.',
      'Take it slow today. Consistency is key to your long term success.',
      "A friend might need your help today. Reaching out will bring good luck.",
      "Your creative energy is high. Use it to solve a problem that's been bugging you.",
      'Patience is a virtue. Wait for the right moment to act.',
      'An unexpected opportunity will arise. Keep your eyes open.',
      'Trust your intuition today; it will lead you to the right path.',
      'Small acts of kindness will return to you tenfold today.',
    ];

    const textsKO = [
      '좋은 일들이 다가오고 있습니다. 기분 좋은 놀라움을 준비하세요.',
      '오늘은 천천히 가세요. 꾸준함이 장기적인 성공의 열쇠입니다.',
      '친구가 당신의 도움을 필요로 할 수 있습니다. 먼저 손을 내밀면 행운이 따릅니다.',
      '창의적인 에너지가 넘칩니다. 그동안 당신을 괴롭히던 문제를 해결하는 데 사용하세요.',
      '인내는 미덕입니다. 행동하기에 적절한 순간을 기다리세요.',
      '뜻밖의 기회가 찾아올 것입니다. 눈을 크게 뜨고 살펴보세요.',
      '오늘 당신의 직감을 믿으세요. 올바른 길로 안내해 줄 것입니다.',
      '작은 친절이 오늘 당신에게 열 배로 돌아올 것입니다.',
    ];

    const selectedTexts = language === 'ko' ? textsKO : textsEN;
    
    const selectedItem = itemKeys[Math.floor(rng() * itemKeys.length)];
    const selectedColor = colorKeys[Math.floor(rng() * colorKeys.length)];
    const selectedNumber = numberKeys[Math.floor(rng() * numberKeys.length)];

    return {
      overall: Math.floor(rng() * 3) + 3,
      text: selectedTexts[Math.floor(rng() * selectedTexts.length)],
      item: currentT.items[selectedItem],
      color: currentT.colors[selectedColor],
      number: currentT.numbers[selectedNumber],
      wealth: (rng() * 2 + 3).toFixed(1),
      love: (rng() * 2 + 3).toFixed(1),
      health: (rng() * 2 + 3).toFixed(1),
      career: (rng() * 2 + 3).toFixed(1),
    };
  }, [targetDate, state.userProfile]);

  const handleSaveSettings = () => {
    updateUserProfile({ name, birthDate, language });
    setIsSettingsOpen(false);
  };

  const hasProfile = !!state.userProfile.name && !!state.userProfile.birthDate;

  const luckyCharms = [
    { icon: 'diamond-stone', label: t.item, val: fortuneData.item, color: '#3b82f6', bg: '#eff6ff' },
    { icon: 'palette', label: t.color, val: fortuneData.color, color: '#16a34a', bg: '#f0fdf4' },
    { icon: 'numeric', label: t.number, val: fortuneData.number, color: '#f59e0b', bg: '#fffbeb' },
  ];

  const details = [
    { label: t.wealth, icon: 'cash', score: fortuneData.wealth, color: '#4b5563', bg: '#f3f4f6' },
    { label: t.love, icon: 'heart', score: fortuneData.love, color: '#ec4899', bg: '#fdf2f8' },
    { label: t.health, icon: 'shield-check', score: fortuneData.health, color: '#14b8a6', bg: '#f0fdfa' },
    { label: t.career, icon: 'briefcase', score: fortuneData.career, color: '#8b5cf6', bg: '#faf5ff' },
  ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerSpacer} />
        <Text style={styles.headerTitle}>{getFullDateString(targetDate)}</Text>
        <TouchableOpacity
          onPress={() => setIsSettingsOpen(true)}
          style={styles.settingsButton}
        >
          <MaterialCommunityIcons name="cog" size={24} color="#1a1a1a" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Toggle */}
        <View style={styles.toggleContainer}>
          <TouchableOpacity
            onPress={() => setActiveTab('today')}
            style={[
              styles.toggleButton,
              activeTab === 'today' && styles.toggleButtonActive,
            ]}
          >
            <Text
              style={[
                styles.toggleText,
                activeTab === 'today' && styles.toggleTextActive,
              ]}
            >
              {t.today}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('tomorrow')}
            style={[
              styles.toggleButton,
              activeTab === 'tomorrow' && styles.toggleButtonActive,
            ]}
          >
            <Text
              style={[
                styles.toggleText,
                activeTab === 'tomorrow' && styles.toggleTextActive,
              ]}
            >
              {t.tomorrow}
            </Text>
          </TouchableOpacity>
        </View>

        {!hasProfile ? (
          <View style={styles.setupCard}>
            <View style={styles.setupIcon}>
              <MaterialCommunityIcons name="account-plus" size={40} color="#15803d" />
            </View>
            <Text style={styles.setupTitle}>{t.setupProfile}</Text>
            <Text style={styles.setupSubtitle}>
              {t.setupProfileDesc}
            </Text>
            <TouchableOpacity
              onPress={() => setIsSettingsOpen(true)}
              style={styles.setupButton}
            >
              <Text style={styles.setupButtonText}>{t.configureProfile}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Disclaimer */}
            <View style={styles.disclaimerContainer}>
              <View style={styles.disclaimer}>
                <MaterialCommunityIcons name="auto-fix" size={16} color="#15803d" />
                <Text style={styles.disclaimerText}>
                  {t.fortuneFor} {state.userProfile.name}
                </Text>
              </View>
            </View>

            {/* Main Fortune Card */}
            <View style={styles.fortuneCard}>
              <View style={styles.fortuneGlow} />
              <View style={styles.fortuneHeader}>
                <Text style={styles.fortuneTitle}>{t.overall}</Text>
                <View style={styles.starsContainer}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <MaterialCommunityIcons
                      key={i}
                      name="star"
                      size={18}
                      color={i <= fortuneData.overall ? '#2BEE2B' : 'rgba(43, 238, 43, 0.3)'}
                    />
                  ))}
                </View>
              </View>
              <Text style={styles.fortuneText}>{fortuneData.text}</Text>
              <View style={styles.fortuneDecoration} />
            </View>

            {/* Lucky Items Grid */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t.luckyCharms}</Text>
              <View style={styles.charmsGrid}>
                {luckyCharms.map((item, i) => (
                  <View key={i} style={styles.charmCard}>
                    <View style={[styles.charmIcon, { backgroundColor: item.bg }]}>
                      <MaterialCommunityIcons
                        name={item.icon as any}
                        size={22}
                        color={item.color}
                      />
                    </View>
                    <Text style={styles.charmLabel}>{item.label}</Text>
                    <Text style={styles.charmValue}>{item.val}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Details Grid */}
            <View style={[styles.section, { paddingBottom: 20 }]}>
              <Text style={styles.sectionTitle}>{t.details}</Text>
              <View style={styles.detailsGrid}>
                {details.map((item, i) => (
                  <View key={i} style={styles.detailCard}>
                    <View style={styles.detailHeader}>
                      <View style={[styles.detailIcon, { backgroundColor: item.bg }]}>
                        <MaterialCommunityIcons
                          name={item.icon as any}
                          size={18}
                          color={item.color}
                        />
                      </View>
                      <View style={styles.detailScore}>
                        <Text style={styles.detailScoreText}>{item.score}</Text>
                        <MaterialCommunityIcons name="star" size={12} color="#2BEE2B" />
                      </View>
                    </View>
                    <Text style={styles.detailLabel}>{item.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      {/* Settings Modal */}
      <Modal
        visible={isSettingsOpen}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t.fortuneSettings}</Text>
            <TouchableOpacity onPress={() => setIsSettingsOpen(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#1a1a1a" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Language */}
            <View style={styles.settingSection}>
              <Text style={styles.settingLabel}>{t.language}</Text>
              <View style={styles.languageToggle}>
                <TouchableOpacity
                  onPress={() => setLanguage('ko')}
                  style={[
                    styles.languageOption,
                    language === 'ko' && styles.languageOptionActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.languageText,
                      language === 'ko' && styles.languageTextActive,
                    ]}
                  >
                    한국어
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setLanguage('en')}
                  style={[
                    styles.languageOption,
                    language === 'en' && styles.languageOptionActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.languageText,
                      language === 'en' && styles.languageTextActive,
                    ]}
                  >
                    English
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Name */}
            <View style={styles.settingSection}>
              <Text style={styles.settingLabel}>{t.yourName}</Text>
              <TextInput
                placeholder={t.enterName}
                placeholderTextColor="#d1d5db"
                value={name}
                onChangeText={setName}
                style={styles.settingInput}
              />
            </View>

            {/* Birth Date */}
            <View style={styles.settingSection}>
              <Text style={styles.settingLabel}>{t.dateOfBirth}</Text>
              <TouchableOpacity
                onPress={() => setIsDatePickerOpen(true)}
                style={styles.datePickerButton}
              >
                <Text
                  style={[
                    styles.datePickerButtonText,
                    !birthDate && styles.datePickerButtonPlaceholder,
                  ]}
                >
                  {birthDate ? formatDisplayDate(birthDate) : t.selectBirthDate}
                </Text>
                <MaterialCommunityIcons
                  name="calendar"
                  size={20}
                  color="#6b7280"
                />
              </TouchableOpacity>
            </View>
          </ScrollView>

          <DatePickerModal
            visible={isDatePickerOpen}
            onClose={() => setIsDatePickerOpen(false)}
            onConfirm={(date) => {
              setBirthDate(date);
              setIsDatePickerOpen(false);
            }}
            initialDate={birthDate}
          />

          <View style={styles.modalFooter}>
            <TouchableOpacity
              onPress={handleSaveSettings}
              style={[
                styles.saveProfileButton,
                (!name || !birthDate) && styles.saveProfileButtonDisabled,
              ]}
              disabled={!name || !birthDate}
            >
              <Text style={styles.saveProfileText}>{t.saveProfile}</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f6f8f6',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  headerSpacer: {
    width: 40,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    textAlign: 'center',
    flex: 1,
  },
  settingsButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 140,
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#e7f3e7',
    borderRadius: 24,
    padding: 4,
    marginBottom: 24,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 20,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: '#2BEE2B',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6b7280',
  },
  toggleTextActive: {
    color: '#000',
  },
  setupCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  setupIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  setupTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  setupSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    maxWidth: 200,
    lineHeight: 20,
  },
  setupButton: {
    width: '100%',
    backgroundColor: '#2BEE2B',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#2BEE2B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  setupButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  disclaimerContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  disclaimerText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6b7280',
  },
  fortuneCard: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  fortuneGlow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 100,
    backgroundColor: 'rgba(43, 238, 43, 0.1)',
    opacity: 0.5,
  },
  fortuneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  fortuneTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 2,
  },
  fortuneText: {
    fontSize: 16,
    fontWeight: '500',
    lineHeight: 26,
    color: '#4b5563',
  },
  fortuneDecoration: {
    position: 'absolute',
    bottom: -40,
    right: -40,
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: 'rgba(43, 238, 43, 0.2)',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
    marginLeft: 4,
  },
  charmsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  charmCard: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  charmIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  charmLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  charmValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailCard: {
    width: '48%',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  detailScoreText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  detailLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  modalContent: {
    flex: 1,
    padding: 24,
  },
  settingSection: {
    marginBottom: 24,
  },
  settingLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  languageToggle: {
    flexDirection: 'row',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 4,
  },
  languageOption: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  languageOptionActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  languageText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#9ca3af',
  },
  languageTextActive: {
    color: '#1a1a1a',
  },
  settingInput: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  datePickerButton: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  datePickerButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  datePickerButtonPlaceholder: {
    color: '#d1d5db',
    fontWeight: '500',
  },
  // Date Picker Modal Styles
  datePickerOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  datePickerContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    width: '100%',
    maxWidth: 360,
    overflow: 'hidden',
  },
  datePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  datePickerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  datePickerContent: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  pickerColumn: {
    flex: 1,
    alignItems: 'center',
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9ca3af',
    marginBottom: 8,
  },
  wheelContainer: {
    height: PICKER_HEIGHT,
    overflow: 'hidden',
    position: 'relative',
  },
  wheelHighlight: {
    position: 'absolute',
    top: ITEM_HEIGHT * 2,
    left: 4,
    right: 4,
    height: ITEM_HEIGHT,
    backgroundColor: '#e7f3e7',
    borderRadius: 8,
    zIndex: -1,
  },
  wheelItem: {
    height: ITEM_HEIGHT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wheelItemText: {
    fontSize: 18,
    color: '#9ca3af',
    fontWeight: '500',
  },
  wheelItemTextSelected: {
    fontSize: 20,
    color: '#1a1a1a',
    fontWeight: '700',
  },
  datePickerFooter: {
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  datePickerCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  datePickerCancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  datePickerConfirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: '#2BEE2B',
    alignItems: 'center',
  },
  datePickerConfirmText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  modalFooter: {
    padding: 24,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  saveProfileButton: {
    width: '100%',
    backgroundColor: '#2BEE2B',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#2BEE2B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveProfileButtonDisabled: {
    backgroundColor: '#d1d5db',
    shadowOpacity: 0,
  },
  saveProfileText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
});

export default FortuneScreen;
