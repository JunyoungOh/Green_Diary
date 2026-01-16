import React, { useState } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { useApp } from '../context/AppContext';
import { Note } from '../types';
import FontPicker from './FontPicker';

const NotesScreen: React.FC = () => {
  const { state, addNote, updateNote, deleteNote, togglePinNote, isKeyboardOpen, setIsModalOpen: setGlobalModalOpen } = useApp();
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);

  React.useEffect(() => {
    setGlobalModalOpen(showModal);

    let backListener: Promise<any>;
    if (showModal) {
      backListener = CapacitorApp.addListener('backButton', () => {
        setShowModal(false);
      });
    }

    return () => {
      if (backListener) {
        backListener.then(h => h.remove());
      }
    };
  }, [showModal, setGlobalModalOpen]);
  
  // Note Editor State
  const [editId, setEditId] = useState<string | null>(null);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [newNotePinned, setNewNotePinned] = useState(false);
  const [newNoteFont, setNewNoteFont] = useState('Pretendard');
  const [newNoteCreatedAt, setNewNoteCreatedAt] = useState<number>(Date.now());

  const filteredNotes = state.notes.filter(note => 
    note.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
    note.content.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const resetForm = () => {
    setEditId(null);
    setNewNoteTitle('');
    setNewNoteContent('');
    setNewNotePinned(false);
    setNewNoteFont('Pretendard');
    setNewNoteCreatedAt(Date.now());
  };

  const handleOpenNew = async () => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Light });
    }
    resetForm();
    setShowModal(true);
  };

  const handleOpenEdit = (note: Note) => {
    setEditId(note.id);
    setNewNoteTitle(note.title);
    setNewNoteContent(note.content);
    setNewNotePinned(note.pinned || false);
    setNewNoteFont(note.font || 'Pretendard');
    setNewNoteCreatedAt(note.createdAt);
    setShowModal(true);
  };

  const handleSaveNote = async () => {
    if (Capacitor.isNativePlatform()) {
      await Haptics.impact({ style: ImpactStyle.Medium });
    }
    if (!newNoteTitle && !newNoteContent) return;
    
    const noteData: Note = {
      id: editId || Date.now().toString(),
      title: newNoteTitle || 'Untitled',
      content: newNoteContent,
      createdAt: editId ? newNoteCreatedAt : Date.now(),
      color: 'bg-white',
      pinned: newNotePinned,
      font: newNoteFont
    };

    if (editId) {
      updateNote(noteData);
    } else {
      addNote(noteData);
    }
    
    setShowModal(false);
    resetForm();
  };

  const handleDeleteFromModal = async () => {
    if (Capacitor.isNativePlatform()) {
        await Haptics.impact({ style: ImpactStyle.Medium });
    }
    if (editId) {
        deleteNote(editId);
        setShowModal(false);
        resetForm();
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface overflow-hidden relative">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-surface/95 backdrop-blur-md px-5 pt-8 pb-4">
        <div className="flex items-center justify-between mb-4">
            <h1 className="text-3xl font-bold tracking-tight text-text-main">Notes</h1>
        </div>
        
        {/* Search */}
        <div className="relative w-full group">
            <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <span className="material-symbols-rounded text-gray-400 group-focus-within:text-primary transition-colors">search</span>
            </div>
            <input 
                type="text" 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="block w-full p-3 pl-10 text-sm text-text-main border-none rounded-2xl bg-white placeholder-gray-400 focus:ring-2 focus:ring-primary/50 shadow-sm transition-all" 
                placeholder="Search notes..." 
            />
        </div>
      </header>

      {/* Grid */}
      <main className="flex-1 px-5 overflow-y-auto no-scrollbar pb-nav-safe">
        <div className="grid grid-cols-2 gap-4">
            {filteredNotes.length === 0 && (
                <div className="col-span-2 text-center py-10 text-gray-400">
                    No notes found. Create one!
                </div>
            )}
            {filteredNotes.map(note => (
                <div 
                    key={note.id} 
                    onClick={() => handleOpenEdit(note)}
                    className={`${note.color} rounded-[1.25rem] p-5 shadow-soft hover:shadow-lg transition-all duration-300 flex flex-col h-44 active:scale-[0.98] cursor-pointer relative overflow-hidden border border-transparent ${note.pinned ? 'border-primary/20' : ''}`}
                >
                    {note.pinned && (
                         <div className="absolute -right-4 -top-4 w-16 h-16 bg-primary/20 rounded-full blur-xl"></div>
                    )}
                    <div className="flex justify-between items-start mb-2">
                         <h3 className="font-bold text-lg leading-tight text-gray-900 truncate flex-1 mr-2">{note.title}</h3>
                         <button 
                            onClick={async (e) => {
                                e.stopPropagation();
                                if (Capacitor.isNativePlatform()) await Haptics.impact({ style: ImpactStyle.Light });
                                togglePinNote(note.id);
                            }}
                            className={`p-1 rounded-full hover:bg-black/5 ${note.pinned ? 'text-primary' : 'text-gray-300'}`}
                         >
                             <span className="material-symbols-rounded text-[20px] icon-filled">push_pin</span>
                         </button>
                    </div>
                    
                    <p
                        className="text-sm text-gray-500 font-medium leading-relaxed line-clamp-3 overflow-hidden flex-1"
                        style={{ fontFamily: note.font === 'Pretendard' ? 'Pretendard, "Plus Jakarta Sans", sans-serif' : note.font === 'Dahyun' ? 'Dahyun, Pretendard, sans-serif' : 'Peace, Pretendard, sans-serif' }}
                    >
                        {note.content}
                    </p>
                    <div className="mt-auto pt-2 flex items-center justify-between">
                        <span className={`text-xs font-bold ${note.pinned ? 'text-primary' : 'text-gray-400'}`}>
                             {new Date(note.createdAt).toLocaleDateString()}
                        </span>
                        <button 
                            onClick={async (e) => {
                                e.stopPropagation();
                                if (Capacitor.isNativePlatform()) await Haptics.impact({ style: ImpactStyle.Medium });
                                deleteNote(note.id);
                            }}
                            className="p-1 text-gray-300 hover:text-red-400 transition-colors"
                        >
                             <span className="material-symbols-rounded text-[18px]">delete</span>
                        </button>
                    </div>
                </div>
            ))}
        </div>
      </main>

      {/* FAB */}
      <div className="absolute bottom-28 right-6 z-30">
        <button 
            onClick={handleOpenNew}
            className="flex items-center justify-center size-14 rounded-full bg-primary text-black shadow-lg shadow-primary/30 hover:bg-[#25cc25] active:scale-95 transition-all duration-200"
        >
             <span className="material-symbols-rounded text-3xl">add</span>
        </button>
      </div>

       {/* Add/Edit Modal */}
       {showModal && (
        <div className="absolute inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-[2rem] sm:rounded-[2rem] p-6 pb-safe animate-slide-up shadow-2xl flex flex-col h-[90%] sm:h-[85%] relative">
             <div className="flex items-center justify-between mb-4">
                 <h3 className="text-xl font-bold text-gray-900">{editId ? 'Edit Note' : 'New Note'}</h3>
                 <button onClick={() => setShowModal(false)} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
                    <span className="material-symbols-rounded text-gray-500">close</span>
                 </button>
             </div>
             
             <div className="flex gap-2 mb-4">
               <input
                 type="text"
                 placeholder="Title"
                 className="flex-1 p-4 bg-gray-50 rounded-xl border-none focus:ring-2 focus:ring-primary font-bold text-lg text-gray-900 placeholder-gray-400"
                 value={newNoteTitle}
                 onChange={e => setNewNoteTitle(e.target.value)}
               />
               <FontPicker
                 currentFont={newNoteFont}
                 onFontSelect={setNewNoteFont}
                 className="mt-2"
               />
             </div>

             <textarea 
               placeholder="Write something..." 
               className="flex-1 w-full p-4 bg-gray-50 rounded-xl border-none mb-4 focus:ring-2 focus:ring-primary resize-none text-base leading-relaxed text-gray-900 placeholder-gray-400"
               style={{ fontFamily: newNoteFont === 'Pretendard' ? 'Pretendard, "Plus Jakarta Sans", sans-serif' : newNoteFont === 'Dahyun' ? 'Dahyun, Pretendard, sans-serif' : 'Peace, Pretendard, sans-serif' }}
               value={newNoteContent}
               onChange={e => setNewNoteContent(e.target.value)}
             />
             
             {!isKeyboardOpen && (
               <div className="flex gap-4 pt-2">
                  {editId && (
                      <button
                         onClick={handleDeleteFromModal}
                         className="p-4 rounded-xl font-bold bg-red-50 text-red-500 hover:bg-red-100 transition-colors flex items-center justify-center"
                      >
                          <span className="material-symbols-rounded">delete</span>
                      </button>
                  )}

                  <button
                     onClick={() => setShowModal(false)}
                     className="flex-1 py-4 rounded-xl font-bold text-gray-500 hover:bg-gray-100 transition-colors"
                  >
                      Cancel
                  </button>
                  <button
                     onClick={handleSaveNote}
                     className="flex-1 py-4 rounded-xl font-bold bg-primary text-black shadow-lg shadow-primary/30"
                  >
                      {editId ? 'Save Changes' : 'Save Note'}
                  </button>
               </div>
             )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotesScreen;