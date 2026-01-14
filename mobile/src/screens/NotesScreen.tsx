import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import { Note } from '../types';

const { width } = Dimensions.get('window');
const cardWidth = (width - 24 * 2 - 16) / 2;

const NotesScreen: React.FC = () => {
  const { state, addNote, updateNote, deleteNote, togglePinNote } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);

  // Note Editor State
  const [editId, setEditId] = useState<string | null>(null);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNotePinned, setNewNotePinned] = useState(false);
  const [newNoteCreatedAt, setNewNoteCreatedAt] = useState<number>(Date.now());

  const filteredNotes = state.notes.filter(
    (note) =>
      note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const resetForm = () => {
    setEditId(null);
    setNewNoteTitle('');
    setNewNoteContent('');
    setNewNotePinned(false);
    setNewNoteCreatedAt(Date.now());
  };

  const handleOpenNew = () => {
    resetForm();
    setShowModal(true);
  };

  const handleOpenEdit = (note: Note) => {
    setEditId(note.id);
    setNewNoteTitle(note.title);
    setNewNoteContent(note.content);
    setNewNotePinned(note.pinned || false);
    setNewNoteCreatedAt(note.createdAt);
    setShowModal(true);
  };

  const handleSaveNote = () => {
    if (!newNoteTitle && !newNoteContent) return;

    const noteData: Note = {
      id: editId || Date.now().toString(),
      title: newNoteTitle || 'Untitled',
      content: newNoteContent,
      createdAt: editId ? newNoteCreatedAt : Date.now(),
      color: 'bg-white',
      pinned: newNotePinned,
    };

    if (editId) {
      updateNote(noteData);
    } else {
      addNote(noteData);
    }

    setShowModal(false);
    resetForm();
  };

  const handleDeleteFromModal = () => {
    if (editId) {
      deleteNote(editId);
      setShowModal(false);
      resetForm();
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notes</Text>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <MaterialCommunityIcons name="magnify" size={20} color="#9ca3af" />
          <TextInput
            value={searchTerm}
            onChangeText={setSearchTerm}
            placeholder="Search notes..."
            placeholderTextColor="#9ca3af"
            style={styles.searchInput}
          />
        </View>
      </View>

      {/* Grid */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.gridContainer}
        showsVerticalScrollIndicator={false}
      >
        {filteredNotes.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No notes found. Create one!</Text>
          </View>
        )}
        <View style={styles.grid}>
          {filteredNotes.map((note) => (
            <TouchableOpacity
              key={note.id}
              onPress={() => handleOpenEdit(note)}
              style={[styles.noteCard, note.pinned && styles.noteCardPinned]}
              activeOpacity={0.8}
            >
              {note.pinned && <View style={styles.pinnedGlow} />}
              <View style={styles.noteHeader}>
                <Text style={styles.noteTitle} numberOfLines={1}>
                  {note.title}
                </Text>
                <TouchableOpacity
                  onPress={() => togglePinNote(note.id)}
                  style={styles.pinButton}
                >
                  <MaterialCommunityIcons
                    name="pin"
                    size={18}
                    color={note.pinned ? '#2BEE2B' : '#d1d5db'}
                  />
                </TouchableOpacity>
              </View>
              <Text style={styles.noteContent} numberOfLines={3}>
                {note.content}
              </Text>
              <View style={styles.noteFooter}>
                <Text
                  style={[styles.noteDate, note.pinned && styles.noteDatePinned]}
                >
                  {new Date(note.createdAt).toLocaleDateString()}
                </Text>
                <TouchableOpacity
                  onPress={() => deleteNote(note.id)}
                  style={styles.deleteNoteButton}
                >
                  <MaterialCommunityIcons name="delete-outline" size={16} color="#d1d5db" />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        onPress={handleOpenNew}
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
              {editId ? 'Edit Note' : 'New Note'}
            </Text>
            <TouchableOpacity onPress={() => setShowModal(false)}>
              <MaterialCommunityIcons name="close" size={24} color="#1a1a1a" />
            </TouchableOpacity>
          </View>

          <View style={styles.modalContent}>
            <TextInput
              placeholder="Title"
              placeholderTextColor="#9ca3af"
              value={newNoteTitle}
              onChangeText={setNewNoteTitle}
              style={styles.titleInput}
            />
            <TextInput
              placeholder="Write something..."
              placeholderTextColor="#9ca3af"
              value={newNoteContent}
              onChangeText={setNewNoteContent}
              multiline
              style={styles.contentInput}
              textAlignVertical="top"
            />
          </View>

          <View style={styles.modalFooter}>
            {editId && (
              <TouchableOpacity
                onPress={handleDeleteFromModal}
                style={styles.deleteModalButton}
              >
                <MaterialCommunityIcons name="delete" size={24} color="#ef4444" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              onPress={() => setShowModal(false)}
              style={styles.cancelButton}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSaveNote} style={styles.saveButton}>
              <Text style={styles.saveButtonText}>
                {editId ? 'Save Changes' : 'Save Note'}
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
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1a1a1a',
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#1a1a1a',
  },
  scrollView: {
    flex: 1,
  },
  gridContainer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  emptyState: {
    paddingVertical: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  noteCard: {
    width: cardWidth,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    height: 176,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  noteCardPinned: {
    borderWidth: 1,
    borderColor: 'rgba(43, 238, 43, 0.2)',
  },
  pinnedGlow: {
    position: 'absolute',
    top: -32,
    right: -32,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(43, 238, 43, 0.2)',
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1a1a1a',
    flex: 1,
    marginRight: 8,
  },
  pinButton: {
    padding: 4,
  },
  noteContent: {
    fontSize: 13,
    color: '#6b7280',
    lineHeight: 20,
    flex: 1,
  },
  noteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  noteDate: {
    fontSize: 11,
    fontWeight: '700',
    color: '#9ca3af',
  },
  noteDatePinned: {
    color: '#2BEE2B',
  },
  deleteNoteButton: {
    padding: 4,
  },
  fab: {
    position: 'absolute',
    bottom: 100,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2BEE2B',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2BEE2B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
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
    fontSize: 18,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 16,
  },
  contentInput: {
    flex: 1,
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    lineHeight: 24,
    color: '#1a1a1a',
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 24,
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  deleteModalButton: {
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
  saveButton: {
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
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#000',
  },
});

export default NotesScreen;
