import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { ScheduleEvent } from '../types';
import { formatDateKey } from '../utils/dateUtils';

const colors = [
  { name: 'bg-red-400', value: '#f87171' },
  { name: 'bg-orange-400', value: '#fb923c' },
  { name: 'bg-amber-400', value: '#fbbf24' },
  { name: 'bg-green-400', value: '#4ade80' },
  { name: 'bg-blue-400', value: '#60a5fa' },
  { name: 'bg-purple-400', value: '#c084fc' },
];

const weekDays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const ScheduleScreen: React.FC = () => {
  const {
    state,
    addScheduleEvent,
    updateScheduleEvent,
    toggleScheduleEvent,
    deleteScheduleEvent,
  } = useApp();

  const [activeView, setActiveView] = useState<'List' | 'Calendar'>('List');
  const [showModal, setShowModal] = useState(false);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  // Event State
  const [editId, setEditId] = useState<string | null>(null);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDate, setNewEventDate] = useState(formatDateKey(new Date()));
  const [newEventTime, setNewEventTime] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState('bg-green-400');
  
  // Alarm State
  const [alarmOffset, setAlarmOffset] = useState<number>(10);
  const [alarmType, setAlarmType] = useState<'sound' | 'vibrate'>('sound');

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

  const calendarDays = getDaysInMonth(currentDate);

  const changeMonth = (delta: number) => {
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1)
    );
  };

  const upcomingEvents = state.scheduleEvents
    .filter((e) => !e.completed)
    .sort((a, b) => (a.date > b.date ? 1 : -1));

  const pastEvents = state.scheduleEvents
    .filter((e) => e.completed)
    .sort((a, b) => (a.date > b.date ? -1 : 1));

  const selectedDateEvents = state.scheduleEvents.filter(
    (e) => e.date === formatDateKey(selectedDate)
  );

  const resetForm = () => {
    setNewEventTitle('');
    setNewEventDate(formatDateKey(new Date()));
    setNewEventTime('');
    setSelectedColor('bg-green-400');
    setAlarmOffset(10);
    setAlarmType('sound');
    setEditId(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    setNewEventDate(formatDateKey(selectedDate));
    setShowModal(true);
  };

  const handleOpenEdit = (evt: ScheduleEvent) => {
    setEditId(evt.id);
    setNewEventTitle(evt.title);
    setNewEventDate(evt.date);
    setNewEventTime(evt.time || '');
    setSelectedColor(evt.color);
    if (evt.alarm) {
      setAlarmOffset(evt.alarm.offset);
      setAlarmType(evt.alarm.type);
    } else {
      setAlarmOffset(10);
      setAlarmType('sound');
    }
    setShowModal(true);
  };

  const handleSaveEvent = () => {
    if (!newEventTitle) return;

    const alarmData = newEventTime ? {
      offset: alarmOffset,
      type: alarmType
    } : undefined;

    const eventData: ScheduleEvent = {
      id: editId || Date.now().toString(),
      title: newEventTitle,
      date: newEventDate,
      time: newEventTime || undefined,
      color: selectedColor,
      completed: false,
      alarm: alarmData,
    };

    if (editId) {
      updateScheduleEvent(eventData);
    } else {
      addScheduleEvent(eventData);
    }

    setShowModal(false);
    resetForm();
  };

  const getColorValue = (colorName: string) => {
    const color = colors.find((c) => c.name === colorName);
    return color?.value || '#4ade80';
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Schedule</Text>
        <TouchableOpacity style={styles.filterButton}>
          <MaterialCommunityIcons name="filter-variant" size={24} color="#1a1a1a" />
        </TouchableOpacity>
      </View>

      {/* Toggle */}
      <View style={styles.toggleContainer}>
        <View style={styles.toggle}>
          <TouchableOpacity
            onPress={() => setActiveView('List')}
            style={[
              styles.toggleButton,
              activeView === 'List' && styles.toggleButtonActive,
            ]}
          >
            <Text
              style={[
                styles.toggleText,
                activeView === 'List' && styles.toggleTextActive,
              ]}
            >
              List
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveView('Calendar')}
            style={[
              styles.toggleButton,
              activeView === 'Calendar' && styles.toggleButtonActive,
            ]}
          >
            <Text
              style={[
                styles.toggleText,
                activeView === 'Calendar' && styles.toggleTextActive,
              ]}
            >
              Calendar
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {activeView === 'List' ? (
        <ScrollView
          style={styles.listContainer}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Upcoming */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{upcomingEvents.length}</Text>
              </View>
            </View>
            {upcomingEvents.length === 0 && (
              <Text style={styles.emptyText}>No upcoming events.</Text>
            )}
            {upcomingEvents.map((evt) => (
              <TouchableOpacity
                key={evt.id}
                onPress={() => handleOpenEdit(evt)}
                style={styles.eventCard}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.colorBar,
                    { backgroundColor: getColorValue(evt.color) },
                  ]}
                />
                <View style={styles.eventContent}>
                  <Text style={styles.eventTitle}>{evt.title}</Text>
                  <Text style={styles.eventDate}>
                    {evt.date}
                    {evt.time ? ` • ${evt.time}` : ''}
                  </Text>
                </View>
                <View style={styles.eventActions}>
                  <TouchableOpacity
                    onPress={() => toggleScheduleEvent(evt.id)}
                    style={[
                      styles.checkbox,
                      evt.completed && styles.checkboxChecked,
                    ]}
                  >
                    {evt.completed && (
                      <MaterialCommunityIcons name="check" size={16} color="#fff" />
                    )}
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => deleteScheduleEvent(evt.id)}
                    style={styles.deleteButton}
                  >
                    <MaterialCommunityIcons name="delete-outline" size={20} color="#d1d5db" />
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Completed */}
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: '#6b7280' }]}>
              Completed
            </Text>
            {pastEvents.map((evt) => (
              <View key={evt.id} style={[styles.eventCard, styles.eventCardCompleted]}>
                <View
                  style={[
                    styles.colorBar,
                    { backgroundColor: getColorValue(evt.color), opacity: 0.5 },
                  ]}
                />
                <View style={[styles.eventContent, { opacity: 0.6 }]}>
                  <Text style={[styles.eventTitle, styles.eventTitleCompleted]}>
                    {evt.title}
                  </Text>
                  <Text style={styles.eventDate}>
                    {evt.date}
                    {evt.time ? ` • ${evt.time}` : ''}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => toggleScheduleEvent(evt.id)}
                  style={[styles.checkbox, styles.checkboxChecked]}
                >
                  <MaterialCommunityIcons name="check" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.listContainer}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Calendar Grid */}
          <View style={styles.calendarContainer}>
            <View style={styles.monthNav}>
              <TouchableOpacity onPress={() => changeMonth(-1)}>
                <MaterialCommunityIcons name="chevron-left" size={24} color="#1a1a1a" />
              </TouchableOpacity>
              <Text style={styles.monthText}>
                {currentDate.toLocaleDateString('en-US', {
                  month: 'long',
                  year: 'numeric',
                })}
              </Text>
              <TouchableOpacity onPress={() => changeMonth(1)}>
                <MaterialCommunityIcons name="chevron-right" size={24} color="#1a1a1a" />
              </TouchableOpacity>
            </View>

            <View style={styles.weekDaysRow}>
              {weekDays.map((d, i) => (
                <Text key={i} style={styles.weekDayText}>
                  {d}
                </Text>
              ))}
            </View>

            <View style={styles.calendarGrid}>
              {calendarDays.map((d, i) => {
                if (!d) return <View key={i} style={styles.calendarCell} />;

                const isSelected =
                  d.getDate() === selectedDate.getDate() &&
                  d.getMonth() === selectedDate.getMonth();
                const dayEvents = state.scheduleEvents.filter(
                  (e) => e.date === formatDateKey(d) && !e.completed
                );

                return (
                  <TouchableOpacity
                    key={i}
                    onPress={() => setSelectedDate(d)}
                    style={[
                      styles.calendarCell,
                      isSelected && styles.calendarCellSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.calendarDayText,
                        isSelected && styles.calendarDayTextSelected,
                      ]}
                    >
                      {d.getDate()}
                    </Text>
                    <View style={styles.eventDots}>
                      {dayEvents.slice(0, 3).map((e, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.eventDot,
                            { backgroundColor: getColorValue(e.color) },
                          ]}
                        />
                      ))}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Events for Selected Date */}
          <View style={styles.selectedDateEvents}>
            <Text style={styles.selectedDateTitle}>
              {selectedDate.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
            {selectedDateEvents.length === 0 ? (
              <View style={styles.noEvents}>
                <MaterialCommunityIcons
                  name="calendar-check"
                  size={40}
                  color="#d1d5db"
                />
                <Text style={styles.noEventsText}>No events scheduled</Text>
              </View>
            ) : (
              selectedDateEvents.map((evt) => (
                <TouchableOpacity
                  key={evt.id}
                  onPress={() => handleOpenEdit(evt)}
                  style={styles.calendarEventCard}
                >
                  <View
                    style={[
                      styles.calendarColorBar,
                      { backgroundColor: getColorValue(evt.color) },
                    ]}
                  />
                  <View style={styles.calendarEventContent}>
                    <Text
                      style={[
                        styles.calendarEventTitle,
                        evt.completed && styles.eventTitleCompleted,
                      ]}
                    >
                      {evt.title}
                    </Text>
                    <Text style={styles.calendarEventTime}>
                      {evt.time || 'All Day'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => toggleScheduleEvent(evt.id)}
                    style={[
                      styles.checkbox,
                      evt.completed && styles.checkboxChecked,
                    ]}
                  >
                    {evt.completed && (
                      <MaterialCommunityIcons name="check" size={16} color="#fff" />
                    )}
                  </TouchableOpacity>
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      )}

      {/* FAB */}
      <TouchableOpacity
        onPress={handleOpenAdd}
        style={styles.fab}
        activeOpacity={0.8}
      >
        <MaterialCommunityIcons name="plus" size={28} color="#000" />
      </TouchableOpacity>

      {/* Add/Edit Modal */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {editId ? 'Edit Event' : 'New Event'}
            </Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#1a1a1a" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <TextInput
              placeholder="Event Title"
              placeholderTextColor="#9ca3af"
              value={newEventTitle}
              onChangeText={setNewEventTitle}
              style={styles.titleInput}
            />

            <View style={styles.dateTimeRow}>
              <View style={styles.dateInput}>
                <MaterialCommunityIcons name="calendar" size={20} color="#6b7280" />
                <Text style={styles.dateText}>{newEventDate}</Text>
              </View>
              <View style={styles.timeInput}>
                <MaterialCommunityIcons name="clock-outline" size={20} color="#6b7280" />
                <TextInput
                  placeholder="Time"
                  placeholderTextColor="#9ca3af"
                  value={newEventTime}
                  onChangeText={setNewEventTime}
                  style={styles.timeTextInput}
                />
              </View>
            </View>

            {/* Alarm Settings (Conditional) */}
            {newEventTime ? (
              <View style={styles.alarmSection}>
                <View style={styles.alarmHeader}>
                  <MaterialCommunityIcons name="bell-ring" size={18} color="#1a1a1a" />
                  <Text style={styles.alarmTitle}>알림 설정</Text>
                </View>
                
                {/* Offset Selection */}
                <View style={styles.alarmOffsetGrid}>
                  {[
                    { label: '정시', val: 0 },
                    { label: '10분 전', val: 10 },
                    { label: '30분 전', val: 30 },
                    { label: '1시간 전', val: 60 },
                  ].map((opt) => (
                    <TouchableOpacity
                      key={opt.val}
                      onPress={() => setAlarmOffset(opt.val)}
                      style={[
                        styles.alarmOffsetButton,
                        alarmOffset === opt.val && styles.alarmOffsetButtonActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.alarmOffsetText,
                          alarmOffset === opt.val && styles.alarmOffsetTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Type Selection */}
                <View style={styles.alarmTypeContainer}>
                  <TouchableOpacity
                    onPress={() => setAlarmType('sound')}
                    style={[
                      styles.alarmTypeButton,
                      alarmType === 'sound' && styles.alarmTypeButtonActiveSound,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="volume-high"
                      size={16}
                      color={alarmType === 'sound' ? '#15803d' : '#9ca3af'}
                    />
                    <Text
                      style={[
                        styles.alarmTypeText,
                        alarmType === 'sound' && styles.alarmTypeTextActiveSound,
                      ]}
                    >
                      소리
                    </Text>
                  </TouchableOpacity>
                  <View style={styles.alarmTypeDivider} />
                  <TouchableOpacity
                    onPress={() => setAlarmType('vibrate')}
                    style={[
                      styles.alarmTypeButton,
                      alarmType === 'vibrate' && styles.alarmTypeButtonActiveVibrate,
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="vibrate"
                      size={16}
                      color={alarmType === 'vibrate' ? '#ea580c' : '#9ca3af'}
                    />
                    <Text
                      style={[
                        styles.alarmTypeText,
                        alarmType === 'vibrate' && styles.alarmTypeTextActiveVibrate,
                      ]}
                    >
                      진동
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}

            <View style={styles.colorSection}>
              <Text style={styles.colorSectionTitle}>Color Code</Text>
              <View style={styles.colorOptions}>
                {colors.map((color) => (
                  <TouchableOpacity
                    key={color.name}
                    onPress={() => setSelectedColor(color.name)}
                    style={[
                      styles.colorOption,
                      { backgroundColor: color.value },
                      selectedColor === color.name && styles.colorOptionSelected,
                    ]}
                  >
                    {selectedColor === color.name && (
                      <MaterialCommunityIcons name="check" size={20} color="#fff" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              onPress={() => setShowModal(false)}
              style={styles.cancelModalButton}
            >
              <Text style={styles.cancelModalText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSaveEvent}
              style={styles.saveModalButton}
            >
              <Text style={styles.saveModalText}>
                {editId ? 'Save Changes' : 'Add Event'}
              </Text>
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
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  filterButton: {
    padding: 8,
    borderRadius: 20,
  },
  toggleContainer: {
    paddingHorizontal: 24,
    marginBottom: 16,
  },
  toggle: {
    flexDirection: 'row',
    backgroundColor: '#e7f3e7',
    borderRadius: 24,
    padding: 4,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 20,
  },
  toggleButtonActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  toggleTextActive: {
    color: '#1a1a1a',
  },
  listContainer: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 100,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  badge: {
    backgroundColor: '#2BEE2B',
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#000',
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  eventCardCompleted: {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  colorBar: {
    width: 6,
    height: 48,
    borderRadius: 3,
    marginRight: 16,
  },
  eventContent: {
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
  eventDate: {
    fontSize: 14,
    color: '#6b7280',
  },
  eventActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#d1d5db',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#2BEE2B',
    borderColor: '#2BEE2B',
  },
  deleteButton: {
    padding: 4,
  },
  calendarContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  monthNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  monthText: {
    fontSize: 16,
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
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarCell: {
    width: '14.28%',
    height: 48,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 8,
    borderRadius: 8,
  },
  calendarCellSelected: {
    backgroundColor: 'rgba(43, 238, 43, 0.2)',
  },
  calendarDayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  calendarDayTextSelected: {
    fontWeight: '700',
    color: '#1a1a1a',
  },
  eventDots: {
    flexDirection: 'row',
    marginTop: 4,
    gap: 2,
  },
  eventDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  selectedDateEvents: {
    backgroundColor: '#fff',
    borderRadius: 24,
    padding: 24,
    minHeight: 200,
  },
  selectedDateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  noEvents: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  noEventsText: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
  },
  calendarEventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f6f8f6',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  calendarColorBar: {
    width: 4,
    height: 40,
    borderRadius: 2,
    marginRight: 16,
  },
  calendarEventContent: {
    flex: 1,
  },
  calendarEventTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  calendarEventTime: {
    fontSize: 12,
    color: '#6b7280',
  },
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2BEE2B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 4,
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
  titleInput: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  dateTimeRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  dateInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  timeInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    gap: 8,
  },
  timeTextInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  alarmSection: {
    backgroundColor: '#f8fcf8',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.2)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  alarmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  alarmTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  alarmOffsetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  alarmOffsetButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 10,
  },
  alarmOffsetButtonActive: {
    backgroundColor: '#2BEE2B',
    borderColor: '#2BEE2B',
  },
  alarmOffsetText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6b7280',
  },
  alarmOffsetTextActive: {
    color: '#000',
  },
  alarmTypeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 4,
  },
  alarmTypeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 10,
    borderRadius: 8,
  },
  alarmTypeButtonActiveSound: {
    backgroundColor: '#f0fdf4',
  },
  alarmTypeButtonActiveVibrate: {
    backgroundColor: '#fff7ed',
  },
  alarmTypeDivider: {
    width: 1,
    height: 16,
    backgroundColor: '#e5e7eb',
    marginHorizontal: 4,
  },
  alarmTypeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9ca3af',
  },
  alarmTypeTextActiveSound: {
    color: '#15803d',
  },
  alarmTypeTextActiveVibrate: {
    color: '#ea580c',
  },
  colorSection: {
    marginBottom: 24,
  },
  colorSectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9ca3af',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 16,
  },
  colorOptions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  colorOption: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorOptionSelected: {
    transform: [{ scale: 1.1 }],
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 24,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  cancelModalButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelModalText: {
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
    shadowColor: '#2BEE2B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveModalText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
});

export default ScheduleScreen;
