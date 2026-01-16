export enum Tab {
  Diary = 'diary',
  Calendar = 'calendar',
  Schedule = 'schedule',
  Notes = 'notes',
  Fortune = 'fortune'
}

export interface DiaryEntry {
  id: string;
  date: string; // ISO string YYYY-MM-DD
  mood: string;
  content: string;
  images: string[]; // Array of Base64 strings, first is main
  thumbnail?: string; // Optimized thumbnail for the main image (native URI)
  font?: string;
}

export interface ScheduleEvent {
  id: string;
  title: string;
  date: string; // ISO string YYYY-MM-DD (Start Date)
  endDate?: string; // ISO string YYYY-MM-DD (End Date)
  time?: string; // Optional
  color: string;
  completed: boolean;
  alarm?: {
    duration: number; // minutes duration
    type: 'sound' | 'vibrate' | 'both';
  };
}

export interface Note {
  id: string;
  title: string;
  content: string;
  createdAt: number; // Timestamp
  pinned?: boolean;
  color: string;
  font?: string;
}

export interface UserProfile {
  name: string;
  birthDate: string; // YYYY-MM-DD
  language: 'en' | 'ko';
  password?: string | null;
  compressImages?: boolean;
  theme?: 'green' | 'yellow' | 'pink';
  biometricEnabled?: boolean;
  passwordHint?: string | null;
}

export interface AppState {
  diaryEntries: DiaryEntry[];
  scheduleEvents: ScheduleEvent[];
  notes: Note[];
  userProfile: UserProfile;
}

export interface BackupData {
  version: string;
  exportedAt: string;
  data: AppState;
}

export type AppContextType = {
  state: AppState;
  isKeyboardOpen: boolean;
  isModalOpen: boolean;
  setIsModalOpen: (isOpen: boolean) => void;
  addDiaryEntry: (entry: DiaryEntry) => void;
  getDiaryEntry: (date: string) => DiaryEntry | undefined;
  deleteDiaryEntry: (date: string) => void;
  addScheduleEvent: (event: ScheduleEvent) => void;
  updateScheduleEvent: (event: ScheduleEvent) => void;
  toggleScheduleEvent: (id: string) => void;
  deleteScheduleEvent: (id: string) => void;
  addNote: (note: Note) => void;
  updateNote: (note: Note) => void;
  deleteNote: (id: string) => void;
  togglePinNote: (id: string) => void;
  updateUserProfile: (profile: UserProfile) => void;
  lockApp: () => void;
  unlockApp: () => void;
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
  selectedEventId: string | null;
  setSelectedEventId: (id: string | null) => void;
  exportData: () => Promise<BackupData>;
  importData: (backup: BackupData) => Promise<{ success: boolean; message: string }>;
};
