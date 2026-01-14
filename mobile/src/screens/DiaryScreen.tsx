import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';

import { useApp } from '../context/AppContext';
import { formatDateKey, getDayName, getMonthName } from '../utils/dateUtils';
import { BackupData } from '../types';

const moods = [
  { icon: 'emoticon-happy-outline', label: 'Happy' },
  { icon: 'party-popper', label: 'Excited' },
  { icon: 'heart', label: 'Love' },
  { icon: 'spa', label: 'Calm' },
  { icon: 'head-cog-outline', label: 'Thoughtful' },
  { icon: 'emoticon-neutral-outline', label: 'Indifferent' },
  { icon: 'emoticon-sad-outline', label: 'Sad' },
];

const PRIMARY_COLOR = '#2BEE2B';

const DiaryScreen: React.FC = () => {
  const { getDiaryEntry, addDiaryEntry, state, exportData, importData } = useApp();
  const today = new Date();
  const dateKey = formatDateKey(today);

  const [mood, setMood] = useState('Happy');
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isSaved, setIsSaved] = useState(false);
  const [showBackup, setShowBackup] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Load existing entry
  useEffect(() => {
    const entry = getDiaryEntry(dateKey);
    if (entry) {
      setMood(entry.mood);
      setText(entry.content);
      setImages(entry.images || []);
    }
  }, [dateKey]);

  const handleSave = () => {
    addDiaryEntry({
      id: dateKey,
      date: dateKey,
      mood,
      content: text,
      images,
    });
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const base64Image = `data:image/jpeg;base64,${result.assets[0].base64}`;
      setImages((prev) => [...prev, base64Image]);
    }
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Backup functions
  const handleExport = async () => {
    setIsExporting(true);
    try {
      const backup = exportData();
      const jsonString = JSON.stringify(backup, null, 2);
      
      const date = new Date().toISOString().split('T')[0];
      const filename = `greenday_backup_${date}.json`;
      
      // Save to Documents directory which persists after app deletion
      const docDir = FileSystem.documentDirectory;
      const fileUri = docDir + filename;
      
      await FileSystem.writeAsStringAsync(fileUri, jsonString, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      
      const isSharingAvailable = await Sharing.isAvailableAsync();
      
      if (isSharingAvailable) {
        // Open share sheet to let user save the file to a permanent location
        await Sharing.shareAsync(fileUri, {
          mimeType: 'application/json',
          dialogTitle: '백업 파일 저장',
          UTI: 'public.json',
        });
        
        Alert.alert(
          '백업 완료',
          `백업 파일이 생성되었습니다.\n\n파일명: ${filename}\n\n공유 옵션에서 "파일에 저장" 또는 클라우드 서비스를 선택하여 안전한 위치에 저장해주세요.`,
          [{ text: '확인', style: 'default' }]
        );
      } else {
        Alert.alert(
          '백업 완료',
          `백업 파일이 생성되었습니다.\n\n저장 위치: ${fileUri}`,
          [{ text: '확인', style: 'default' }]
        );
      }
    } catch (error) {
      console.error('Export error:', error);
      Alert.alert('오류', '백업 파일 생성에 실패했습니다.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async () => {
    setIsImporting(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      
      if (result.canceled) {
        setIsImporting(false);
        return;
      }
      
      const file = result.assets[0];
      
      if (!file.name.endsWith('.json')) {
        Alert.alert('오류', 'JSON 파일만 선택할 수 있습니다.');
        setIsImporting(false);
        return;
      }
      
      const content = await FileSystem.readAsStringAsync(file.uri, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      
      const backup: BackupData = JSON.parse(content);
      
      Alert.alert(
        '백업 불러오기',
        '현재 데이터가 백업 데이터로 교체됩니다. 계속하시겠습니까?',
        [
          { text: '취소', style: 'cancel' },
          {
            text: '불러오기',
            onPress: () => {
              const importResult = importData(backup);
              if (importResult.success) {
                Alert.alert('완료', importResult.message);
              } else {
                Alert.alert('오류', importResult.message);
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('Import error:', error);
      Alert.alert('오류', '백업 파일을 읽는 중 오류가 발생했습니다.');
    } finally {
      setIsImporting(false);
    }
  };

  const getDataSummary = () => ({
    diaries: state.diaryEntries.length,
    schedules: state.scheduleEvents.length,
    notes: state.notes.length,
  });

  // Backup Screen Render
  const renderBackupScreen = () => {
    const summary = getDataSummary();
    return (
      <ScrollView style={styles.scrollView} contentContainerStyle={{ padding: 24, paddingBottom: 100 }}>
        {/* Header */}
        <View style={{ alignItems: 'center', paddingBottom: 16 }}>
          <Text style={{ fontSize: 24, fontWeight: 'bold', color: '#1f2937' }}>데이터 백업</Text>
          <Text style={{ color: '#6b7280', marginTop: 4 }}>내보내기 및 복원</Text>
        </View>

        {/* Data Summary */}
        <View style={styles.backupCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 16 }}>
            <MaterialCommunityIcons name="database" size={24} color={PRIMARY_COLOR} />
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#1f2937', marginLeft: 8 }}>현재 데이터</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNumber, { color: PRIMARY_COLOR }]}>{summary.diaries}</Text>
              <Text style={styles.summaryLabel}>일기</Text>
            </View>
            <View style={[styles.summaryItem, { marginHorizontal: 8 }]}>
              <Text style={[styles.summaryNumber, { color: '#3b82f6' }]}>{summary.schedules}</Text>
              <Text style={styles.summaryLabel}>일정</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={[styles.summaryNumber, { color: '#f59e0b' }]}>{summary.notes}</Text>
              <Text style={styles.summaryLabel}>노트</Text>
            </View>
          </View>
        </View>

        {/* Export */}
        <View style={styles.backupCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <MaterialCommunityIcons name="cloud-download" size={24} color={PRIMARY_COLOR} />
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#1f2937', marginLeft: 8 }}>백업 내보내기</Text>
          </View>
          <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 16 }}>
            모든 데이터를 JSON 파일로 내보냅니다.
          </Text>
          <TouchableOpacity
            onPress={handleExport}
            disabled={isExporting}
            style={[styles.backupButton, { backgroundColor: PRIMARY_COLOR, opacity: isExporting ? 0.7 : 1 }]}
          >
            {isExporting ? (
              <ActivityIndicator color="#000" size="small" />
            ) : (
              <>
                <MaterialCommunityIcons name="download" size={20} color="#000" />
                <Text style={{ color: '#000', fontWeight: '600', marginLeft: 8 }}>백업 파일 내보내기</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Import */}
        <View style={styles.backupCard}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <MaterialCommunityIcons name="cloud-upload" size={24} color="#3b82f6" />
            <Text style={{ fontSize: 18, fontWeight: '600', color: '#1f2937', marginLeft: 8 }}>백업 불러오기</Text>
          </View>
          <Text style={{ fontSize: 14, color: '#6b7280', marginBottom: 12 }}>
            이전에 내보낸 백업 파일을 선택하여 복원합니다.
          </Text>
          <View style={styles.warningBox}>
            <MaterialCommunityIcons name="alert" size={20} color="#f59e0b" />
            <Text style={{ flex: 1, fontSize: 13, color: '#92400e', marginLeft: 8 }}>
              주의: 불러오기를 하면 현재 데이터가 모두 교체됩니다.
            </Text>
          </View>
          <TouchableOpacity
            onPress={handleImport}
            disabled={isImporting}
            style={[styles.backupButton, { backgroundColor: '#3b82f6', opacity: isImporting ? 0.7 : 1 }]}
          >
            {isImporting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <MaterialCommunityIcons name="upload" size={20} color="#fff" />
                <Text style={{ color: '#fff', fontWeight: '600', marginLeft: 8 }}>백업 파일 선택</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* App Info */}
        <View style={{ backgroundColor: '#f3f4f6', borderRadius: 16, padding: 20, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
            <Text style={{ fontSize: 24 }}>🌿</Text>
            <Text style={{ fontSize: 16, fontWeight: '600', color: '#4b5563', marginLeft: 8 }}>GreenDay Diary</Text>
          </View>
          <Text style={{ fontSize: 14, color: '#9ca3af' }}>버전 1.0.0</Text>
        </View>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Sticky Header with date section */}
      <View style={styles.stickyHeader}>
        {/* Header with keyhole button */}
        <View style={styles.header}>
          {showBackup ? (
            <TouchableOpacity onPress={() => setShowBackup(false)} style={styles.headerButton}>
              <MaterialCommunityIcons name="arrow-left" size={24} color="#1a1a1a" />
            </TouchableOpacity>
          ) : (
            <View style={styles.headerButton} />
          )}
          <TouchableOpacity
            onPress={() => setShowBackup(!showBackup)}
            style={[styles.headerButton, showBackup && styles.headerButtonActive]}
          >
            <MaterialCommunityIcons name="lock" size={22} color={showBackup ? '#000' : '#6b7280'} />
          </TouchableOpacity>
        </View>

        {/* Date section - also sticky */}
        {!showBackup && (
          <View style={styles.dateContainer}>
            <Text style={styles.dateLabel}>Daily Entry</Text>
            <Text style={styles.dateTitle}>{getDayName(today)},</Text>
            <Text style={styles.dateSubtitle}>
              {getMonthName(today)} {today.getDate()}
            </Text>
          </View>
        )}
      </View>

      {showBackup ? (
        renderBackupScreen()
      ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
        {/* Mood Selector */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>How are you feeling?</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.moodContainer}
          >
            {moods.map((m) => {
              const isSelected = mood === m.label;
              return (
                <TouchableOpacity
                  key={m.label}
                  onPress={() => setMood(m.label)}
                  style={[
                    styles.moodButton,
                    isSelected && styles.moodButtonSelected,
                  ]}
                >
                  <View
                    style={[
                      styles.moodIcon,
                      isSelected && styles.moodIconSelected,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={m.icon as any}
                      size={28}
                      color={isSelected ? '#000' : '#374151'}
                    />
                  </View>
                  <Text
                    style={[
                      styles.moodLabel,
                      isSelected && styles.moodLabelSelected,
                    ]}
                  >
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.divider} />

        {/* Image Capture */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Image of the Day</Text>
          <TouchableOpacity onPress={pickImage} style={styles.imageContainer}>
            {images.length > 0 ? (
              <View style={styles.mainImageWrapper}>
                <Image source={{ uri: images[0] }} style={styles.mainImage} />
                <TouchableOpacity
                  style={styles.removeImageButton}
                  onPress={() => removeImage(0)}
                >
                  <MaterialCommunityIcons name="close" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.imagePlaceholder}>
                <View style={styles.imagePlaceholderIcon}>
                  <MaterialCommunityIcons
                    name="camera-plus"
                    size={32}
                    color="#2BEE2B"
                  />
                </View>
                <Text style={styles.imagePlaceholderText}>
                  Tap to capture a memory
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Text Area */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Daily Diary</Text>
          <View style={styles.textInputContainer}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={`Write about your day... What made you feel ${mood} today?`}
              placeholderTextColor="#9ca3af"
              multiline
              style={styles.textInput}
              textAlignVertical="top"
            />
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          onPress={handleSave}
          style={[styles.saveButton, isSaved && styles.saveButtonSaved]}
          activeOpacity={0.8}
        >
          <Text style={[styles.saveButtonText, isSaved && styles.saveButtonTextSaved]}>
            {isSaved ? 'Entry Saved!' : 'Save Entry'}
          </Text>
        </TouchableOpacity>

        {/* Thumbnail Gallery */}
        {images.length > 1 && (
          <View style={styles.section}>
            <Text style={styles.galleryTitle}>More Memories</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.galleryContainer}
            >
              {images.slice(1).map((img, idx) => (
                <View key={idx + 1} style={styles.thumbnailWrapper}>
                  <Image source={{ uri: img }} style={styles.thumbnail} />
                  <TouchableOpacity
                    style={styles.thumbnailRemove}
                    onPress={() => removeImage(idx + 1)}
                  >
                    <MaterialCommunityIcons name="close" size={12} color="#fff" />
                  </TouchableOpacity>
                </View>
              ))}
              <TouchableOpacity style={styles.addThumbnail} onPress={pickImage}>
                <MaterialCommunityIcons name="plus" size={24} color="#9ca3af" />
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8faf8',
  },
  stickyHeader: {
    backgroundColor: '#f8faf8',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  headerButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonActive: {
    backgroundColor: PRIMARY_COLOR,
    shadowColor: PRIMARY_COLOR,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  backupCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
  },
  summaryNumber: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#6b7280',
  },
  backupButton: {
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningBox: {
    backgroundColor: '#fef3c7',
    borderWidth: 1,
    borderColor: '#fcd34d',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dateContainer: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  dateLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 8,
  },
  dateTitle: {
    fontSize: 36,
    fontWeight: '500',
    color: '#1a1a1a',
  },
  dateSubtitle: {
    fontSize: 36,
    fontWeight: '500',
    fontStyle: 'italic',
    color: '#6b7280',
  },
  section: {
    marginTop: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  moodContainer: {
    paddingRight: 24,
    gap: 16,
  },
  moodButton: {
    alignItems: 'center',
    opacity: 0.6,
  },
  moodButtonSelected: {
    opacity: 1,
    transform: [{ scale: 1.05 }],
  },
  moodIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  moodIconSelected: {
    backgroundColor: '#2BEE2B',
    borderColor: '#2BEE2B',
    shadowColor: '#2BEE2B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  moodLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9ca3af',
  },
  moodLabelSelected: {
    color: '#1a1a1a',
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    marginTop: 32,
  },
  imageContainer: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 24,
    overflow: 'hidden',
  },
  mainImageWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  mainImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeImageButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#fff',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#e5e7eb',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  imagePlaceholderText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  textInputContainer: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    height: 200,
  },
  textInput: {
    flex: 1,
    padding: 20,
    fontSize: 16,
    lineHeight: 24,
    color: '#1a1a1a',
  },
  saveButton: {
    backgroundColor: '#2BEE2B',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
    shadowColor: '#2BEE2B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonSaved: {
    backgroundColor: '#1a1a1a',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
  saveButtonTextSaved: {
    color: '#fff',
  },
  galleryTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  galleryContainer: {
    gap: 12,
  },
  thumbnailWrapper: {
    width: 96,
    height: 96,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  thumbnailRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addThumbnail: {
    width: 96,
    height: 96,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default DiaryScreen;
