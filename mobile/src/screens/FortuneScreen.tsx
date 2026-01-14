import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { getFullDateString } from '../utils/dateUtils';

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

const FortuneScreen: React.FC = () => {
  const { state, updateUserProfile } = useApp();
  const [activeTab, setActiveTab] = useState<'today' | 'tomorrow'>('today');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Settings Form State
  const [name, setName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [language, setLanguage] = useState<'en' | 'ko'>('ko');

  // Load existing profile into form when settings open
  useEffect(() => {
    if (isSettingsOpen) {
      setName(state.userProfile.name || '');
      setBirthDate(state.userProfile.birthDate || '');
      setLanguage(state.userProfile.language || 'ko');
    }
  }, [isSettingsOpen, state.userProfile]);

  const targetDate = useMemo(() => {
    const d = new Date();
    if (activeTab === 'tomorrow') {
      d.setDate(d.getDate() + 1);
    }
    return d;
  }, [activeTab]);

  const fortuneData = useMemo(() => {
    const { name, birthDate, language } = state.userProfile;

    const seedString = `${targetDate.toDateString()}-${name}-${birthDate}`;
    const rng = seededRandom(seedString);

    const items = ['Mirror', 'Pen', 'Coin', 'Ring', 'Book', 'Key', 'Watch', 'Crystal'];
    const colors = ['Green', 'Blue', 'Red', 'Gold', 'Silver', 'White', 'Purple', 'Teal'];
    const numbers = ['One', 'Three', 'Seven', 'Nine', 'Eleven', 'Twenty', 'Five'];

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

    return {
      overall: Math.floor(rng() * 3) + 3,
      text: selectedTexts[Math.floor(rng() * selectedTexts.length)],
      item: items[Math.floor(rng() * items.length)],
      color: colors[Math.floor(rng() * colors.length)],
      number: numbers[Math.floor(rng() * numbers.length)],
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
    { icon: 'diamond-stone', label: 'Item', val: fortuneData.item, color: '#3b82f6', bg: '#eff6ff' },
    { icon: 'palette', label: 'Color', val: fortuneData.color, color: '#16a34a', bg: '#f0fdf4' },
    { icon: 'numeric', label: 'Number', val: fortuneData.number, color: '#f59e0b', bg: '#fffbeb' },
  ];

  const details = [
    { label: 'Wealth', icon: 'cash', score: fortuneData.wealth, color: '#4b5563', bg: '#f3f4f6' },
    { label: 'Love', icon: 'heart', score: fortuneData.love, color: '#ec4899', bg: '#fdf2f8' },
    { label: 'Health', icon: 'shield-check', score: fortuneData.health, color: '#14b8a6', bg: '#f0fdfa' },
    { label: 'Career', icon: 'briefcase', score: fortuneData.career, color: '#8b5cf6', bg: '#faf5ff' },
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
              Today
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
              Tomorrow
            </Text>
          </TouchableOpacity>
        </View>

        {!hasProfile ? (
          <View style={styles.setupCard}>
            <View style={styles.setupIcon}>
              <MaterialCommunityIcons name="account-plus" size={40} color="#15803d" />
            </View>
            <Text style={styles.setupTitle}>Setup Your Profile</Text>
            <Text style={styles.setupSubtitle}>
              Please enter your Name and Birthday to see your personalized fortune.
            </Text>
            <TouchableOpacity
              onPress={() => setIsSettingsOpen(true)}
              style={styles.setupButton}
            >
              <Text style={styles.setupButtonText}>Configure Profile</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Disclaimer */}
            <View style={styles.disclaimerContainer}>
              <View style={styles.disclaimer}>
                <MaterialCommunityIcons name="auto-fix" size={16} color="#15803d" />
                <Text style={styles.disclaimerText}>
                  Fortune for {state.userProfile.name}
                </Text>
              </View>
            </View>

            {/* Main Fortune Card */}
            <View style={styles.fortuneCard}>
              <View style={styles.fortuneGlow} />
              <View style={styles.fortuneHeader}>
                <Text style={styles.fortuneTitle}>Overall</Text>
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
              <Text style={styles.sectionTitle}>Lucky Charms</Text>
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
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Details</Text>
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
            <Text style={styles.modalTitle}>Fortune Settings</Text>
            <TouchableOpacity onPress={() => setIsSettingsOpen(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#1a1a1a" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            {/* Language */}
            <View style={styles.settingSection}>
              <Text style={styles.settingLabel}>Language</Text>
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
              <Text style={styles.settingLabel}>Your Name</Text>
              <TextInput
                placeholder="Enter your name"
                placeholderTextColor="#d1d5db"
                value={name}
                onChangeText={setName}
                style={styles.settingInput}
              />
            </View>

            {/* Birth Date */}
            <View style={styles.settingSection}>
              <Text style={styles.settingLabel}>Date of Birth</Text>
              <TextInput
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#d1d5db"
                value={birthDate}
                onChangeText={setBirthDate}
                style={styles.settingInput}
              />
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              onPress={handleSaveSettings}
              style={[
                styles.saveProfileButton,
                (!name || !birthDate) && styles.saveProfileButtonDisabled,
              ]}
              disabled={!name || !birthDate}
            >
              <Text style={styles.saveProfileText}>Save Profile</Text>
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
    paddingBottom: 100,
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
