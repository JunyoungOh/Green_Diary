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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { useApp } from '../context/AppContext';
import { formatDateKey, getDayName, getMonthName } from '../utils/dateUtils';

const moods = [
  { icon: 'emoticon-happy-outline', label: 'Happy' },
  { icon: 'party-popper', label: 'Excited' },
  { icon: 'heart', label: 'Love' },
  { icon: 'spa', label: 'Calm' },
  { icon: 'head-cog-outline', label: 'Thoughtful' },
  { icon: 'emoticon-neutral-outline', label: 'Indifferent' },
  { icon: 'emoticon-sad-outline', label: 'Sad' },
];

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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Date */}
        <View style={styles.dateContainer}>
          <Text style={styles.dateLabel}>Daily Entry</Text>
          <Text style={styles.dateTitle}>{getDayName(today)},</Text>
          <Text style={styles.dateSubtitle}>
            {getMonthName(today)} {today.getDate()}
          </Text>
        </View>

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
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8faf8',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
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
