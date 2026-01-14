import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Modal,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { useApp } from '../context/AppContext';
import { formatDateKey, getFullDateString } from '../utils/dateUtils';

const moods = [
  { icon: 'emoticon-happy-outline', label: 'Happy' },
  { icon: 'party-popper', label: 'Excited' },
  { icon: 'heart', label: 'Love' },
  { icon: 'spa', label: 'Calm' },
  { icon: 'head-cog-outline', label: 'Thoughtful' },
  { icon: 'emoticon-neutral-outline', label: 'Indifferent' },
  { icon: 'emoticon-sad-outline', label: 'Sad' },
];

const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const CalendarScreen: React.FC = () => {
  const { state, addDiaryEntry, deleteDiaryEntry } = useApp();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editMood, setEditMood] = useState('Happy');
  const [editText, setEditText] = useState('');
  const [editImages, setEditImages] = useState<string[]>([]);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();

    const days: (Date | null)[] = [];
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
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1)
    );
  };

  const dateKey = formatDateKey(selectedDate);
  const selectedEntry = state.diaryEntries.find((e) => e.date === dateKey);
  const selectedDateEvents = state.scheduleEvents.filter(
    (e) => e.date === dateKey
  );
  const hasData = !!selectedEntry || selectedDateEvents.length > 0;

  const openEditor = () => {
    const key = formatDateKey(selectedDate);
    const entry = state.diaryEntries.find((e) => e.date === key);

    setEditMood(entry?.mood || 'Happy');
    setEditText(entry?.content || '');
    setEditImages(entry?.images || []);
    setIsModalOpen(true);
  };

  const saveEntry = () => {
    const key = formatDateKey(selectedDate);
    addDiaryEntry({
      id: key,
      date: key,
      mood: editMood,
      content: editText,
      images: editImages,
    });
    setIsModalOpen(false);
  };

  const handleDeleteEntry = () => {
    const key = formatDateKey(selectedDate);
    deleteDiaryEntry(key);
    setIsModalOpen(false);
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
      setEditImages((prev) => [...prev, base64Image]);
    }
  };

  const removeImage = (index: number) => {
    setEditImages((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Calendar Header */}
      <View style={styles.calendarHeader}>
        <View style={styles.monthNav}>
          <TouchableOpacity
            onPress={() => changeMonth(-1)}
            style={styles.navButton}
          >
            <MaterialCommunityIcons name="chevron-left" size={28} color="#1a1a1a" />
          </TouchableOpacity>
          <Text style={styles.monthTitle}>
            {currentDate.toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
            })}
          </Text>
          <TouchableOpacity
            onPress={() => changeMonth(1)}
            style={styles.navButton}
          >
            <MaterialCommunityIcons name="chevron-right" size={28} color="#1a1a1a" />
          </TouchableOpacity>
        </View>

        {/* Week Days */}
        <View style={styles.weekDaysRow}>
          {weekDays.map((d, i) => (
            <Text key={i} style={styles.weekDayText}>
              {d}
            </Text>
          ))}
        </View>

        {/* Calendar Grid */}
        <View style={styles.calendarGrid}>
          {days.map((d, i) => {
            if (!d) return <View key={`empty-${i}`} style={styles.dayCell} />;

            const isSelected =
              d.getDate() === selectedDate.getDate() &&
              d.getMonth() === selectedDate.getMonth() &&
              d.getFullYear() === selectedDate.getFullYear();

            const dKey = formatDateKey(d);
            const entry = state.diaryEntries.find((e) => e.date === dKey);
            const hasEntry = !!entry;

            return (
              <TouchableOpacity
                key={i}
                onPress={() => setSelectedDate(d)}
                style={styles.dayCell}
              >
                <View
                  style={[
                    styles.dayNumber,
                    isSelected && styles.dayNumberSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.dayText,
                      isSelected && styles.dayTextSelected,
                      hasEntry && styles.dayTextHasEntry,
                    ]}
                  >
                    {d.getDate()}
                  </Text>
                </View>
                {hasEntry && !isSelected && (
                  <View style={styles.entryDot} />
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.contentContainer}
        contentContainerStyle={styles.contentScroll}
        showsVerticalScrollIndicator={false}
      >
        {!hasData ? (
          <TouchableOpacity onPress={openEditor} style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <MaterialCommunityIcons
                name="notebook-edit-outline"
                size={64}
                color="rgba(43, 238, 43, 0.4)"
              />
            </View>
            <Text style={styles.emptyTitle}>No diary for this day</Text>
            <Text style={styles.emptySubtitle}>Tap to write your story.</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.entryContent}>
            <View style={styles.entryHeader}>
              <Text style={styles.entryDate}>
                {selectedDate.getDate()}{' '}
                {selectedDate.toLocaleDateString('en-US', { weekday: 'long' })}
              </Text>
              <TouchableOpacity onPress={openEditor}>
                <MaterialCommunityIcons name="pencil" size={24} color="#9ca3af" />
              </TouchableOpacity>
            </View>

            {selectedEntry && (
              <>
                <View style={styles.moodBadge}>
                  <MaterialCommunityIcons
                    name="emoticon-happy-outline"
                    size={20}
                    color="#15803d"
                  />
                  <Text style={styles.moodBadgeText}>{selectedEntry.mood}</Text>
                </View>

                {selectedEntry.images && selectedEntry.images.length > 0 && (
                  <View style={styles.entryImageContainer}>
                    <Image
                      source={{ uri: selectedEntry.images[0] }}
                      style={styles.entryImage}
                    />
                    {selectedEntry.images.length > 1 && (
                      <View style={styles.moreImagesBadge}>
                        <Text style={styles.moreImagesText}>
                          +{selectedEntry.images.length - 1}
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                <View style={styles.entryTextContainer}>
                  <Text style={styles.entryText}>{selectedEntry.content}</Text>
                </View>
              </>
            )}

            {selectedDateEvents.length > 0 && (
              <View style={styles.eventsSection}>
                <Text style={styles.eventsSectionTitle}>Events on this day</Text>
                {selectedDateEvents.map((evt) => (
                  <View key={evt.id} style={styles.eventCard}>
                    <View style={styles.eventDateBox}>
                      <Text style={styles.eventMonth}>
                        {selectedDate
                          .toLocaleDateString('en-US', { month: 'short' })
                          .toUpperCase()}
                      </Text>
                      <Text style={styles.eventDay}>{selectedDate.getDate()}</Text>
                    </View>
                    <View style={styles.eventDetails}>
                      <Text
                        style={[
                          styles.eventTitle,
                          evt.completed && styles.eventTitleCompleted,
                        ]}
                      >
                        {evt.title}
                      </Text>
                      <View style={styles.eventTimeRow}>
                        <MaterialCommunityIcons
                          name="clock-outline"
                          size={14}
                          color="#6b7280"
                        />
                        <Text style={styles.eventTime}>{evt.time}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Diary Editor Modal */}
      <Modal
        visible={isModalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>Diary Entry</Text>
              <Text style={styles.modalSubtitle}>
                {getFullDateString(selectedDate)}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setIsModalOpen(false)}
              style={styles.modalCloseButton}
            >
              <MaterialCommunityIcons name="close" size={24} color="#1a1a1a" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.modalContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Mood Selector */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Mood</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.moodSelector}
              >
                {moods.map((m) => {
                  const isSelected = editMood === m.label;
                  return (
                    <TouchableOpacity
                      key={m.label}
                      onPress={() => setEditMood(m.label)}
                      style={[
                        styles.moodOption,
                        isSelected && styles.moodOptionSelected,
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={m.icon as any}
                        size={24}
                        color={isSelected ? '#15803d' : '#9ca3af'}
                      />
                      <Text
                        style={[
                          styles.moodOptionLabel,
                          isSelected && styles.moodOptionLabelSelected,
                        ]}
                      >
                        {m.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            {/* Photos */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Photos</Text>
              {editImages.length === 0 ? (
                <TouchableOpacity onPress={pickImage} style={styles.addPhotoButton}>
                  <MaterialCommunityIcons
                    name="image-plus"
                    size={32}
                    color="#d1d5db"
                  />
                  <Text style={styles.addPhotoText}>Add Cover Photo</Text>
                </TouchableOpacity>
              ) : (
                <View>
                  <View style={styles.coverPhotoContainer}>
                    <Image
                      source={{ uri: editImages[0] }}
                      style={styles.coverPhoto}
                    />
                    <TouchableOpacity
                      style={styles.removeCoverButton}
                      onPress={() => removeImage(0)}
                    >
                      <MaterialCommunityIcons name="close" size={14} color="#fff" />
                    </TouchableOpacity>
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.thumbnailRow}
                  >
                    {editImages.slice(1).map((img, idx) => (
                      <View key={idx + 1} style={styles.editThumbnail}>
                        <Image
                          source={{ uri: img }}
                          style={styles.editThumbnailImage}
                        />
                        <TouchableOpacity
                          style={styles.editThumbnailRemove}
                          onPress={() => removeImage(idx + 1)}
                        >
                          <MaterialCommunityIcons name="close" size={10} color="#fff" />
                        </TouchableOpacity>
                      </View>
                    ))}
                    <TouchableOpacity
                      style={styles.addThumbnailButton}
                      onPress={pickImage}
                    >
                      <MaterialCommunityIcons name="plus" size={20} color="#9ca3af" />
                    </TouchableOpacity>
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Content */}
            <View style={styles.modalSection}>
              <Text style={styles.modalSectionTitle}>Content</Text>
              <TextInput
                value={editText}
                onChangeText={setEditText}
                placeholder="What happened today?"
                placeholderTextColor="#9ca3af"
                multiline
                style={styles.contentInput}
                textAlignVertical="top"
              />
            </View>
          </ScrollView>

          {/* Footer Buttons */}
          <View style={styles.modalFooter}>
            {selectedEntry && (
              <TouchableOpacity
                onPress={handleDeleteEntry}
                style={styles.deleteButton}
              >
                <MaterialCommunityIcons name="delete" size={24} color="#ef4444" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => setIsModalOpen(false)}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={saveEntry} style={styles.saveModalButton}>
              <Text style={styles.saveModalButtonText}>Save Diary</Text>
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
    backgroundColor: '#f8faf8',
  },
  calendarHeader: {
    backgroundColor: '#fff',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  navButton: {
    padding: 8,
    borderRadius: 20,
  },
  monthTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  weekDaysRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekDayText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumber: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumberSelected: {
    backgroundColor: '#2BEE2B',
    shadowColor: '#2BEE2B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 2,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  dayTextSelected: {
    color: '#000',
    fontWeight: '700',
  },
  dayTextHasEntry: {
    fontWeight: '700',
    color: '#1a1a1a',
  },
  entryDot: {
    position: 'absolute',
    bottom: 2,
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#2BEE2B',
  },
  contentContainer: {
    flex: 1,
  },
  contentScroll: {
    padding: 24,
    paddingBottom: 100,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    backgroundColor: '#fff',
    borderRadius: 24,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#ecfdf5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9ca3af',
  },
  entryContent: {
    gap: 16,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  entryDate: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  moodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  moodBadgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  entryImageContainer: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  entryImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  moreImagesbage: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  moreImagesText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
  },
  moreImagesBadge: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  entryTextContainer: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#f3f4f6',
  },
  entryText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#4b5563',
    fontWeight: '500',
  },
  eventsSection: {
    marginTop: 8,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 12,
  },
  eventsSectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#f3f4f6',
    gap: 16,
  },
  eventDateBox: {
    width: 48,
    height: 48,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventMonth: {
    fontSize: 10,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  eventDay: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  eventDetails: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  eventTitleCompleted: {
    textDecorationLine: 'line-through',
    color: '#9ca3af',
  },
  eventTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  eventTime: {
    fontSize: 13,
    color: '#6b7280',
  },
  // Modal Styles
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
  modalSubtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 2,
  },
  modalCloseButton: {
    padding: 8,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 24,
  },
  modalSection: {
    marginTop: 24,
  },
  modalSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },
  moodSelector: {
    gap: 8,
  },
  moodOption: {
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#f9fafb',
    borderWidth: 1,
    borderColor: 'transparent',
    minWidth: 60,
  },
  moodOptionSelected: {
    backgroundColor: 'rgba(43, 238, 43, 0.1)',
    borderColor: '#2BEE2B',
  },
  moodOptionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#9ca3af',
    marginTop: 4,
  },
  moodOptionLabelSelected: {
    color: '#15803d',
  },
  addPhotoButton: {
    width: '100%',
    aspectRatio: 21 / 9,
    borderRadius: 16,
    backgroundColor: '#f9fafb',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addPhotoText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9ca3af',
  },
  coverPhotoContainer: {
    width: '100%',
    aspectRatio: 21 / 9,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  coverPhoto: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  removeCoverButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbnailRow: {
    marginTop: 12,
    gap: 8,
  },
  editThumbnail: {
    width: 64,
    height: 64,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  editThumbnailImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  editThumbnailRemove: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addThumbnailButton: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#f9fafb',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#e5e7eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentInput: {
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    padding: 16,
    fontSize: 16,
    lineHeight: 24,
    color: '#1a1a1a',
    minHeight: 200,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 24,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  deleteButton: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#fef2f2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6b7280',
  },
  saveModalButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#2BEE2B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2BEE2B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveModalButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
});

export default CalendarScreen;
