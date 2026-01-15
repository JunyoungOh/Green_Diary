import Dexie, { Table } from 'dexie';
import { DiaryEntry, ScheduleEvent, Note, UserProfile, AppState } from './types';

export class GreendayDB extends Dexie {
  diaryEntries!: Table<DiaryEntry, string>; // id is primary key
  scheduleEvents!: Table<ScheduleEvent, string>;
  notes!: Table<Note, string>;
  userProfile!: Table<UserProfile, string>; // We'll use a fixed key like 'current'

  constructor() {
    super('GreenDayDB');
    this.version(1).stores({
      diaryEntries: 'id, date', // Primary key: id, Index: date
      scheduleEvents: 'id, date',
      notes: 'id',
      userProfile: 'name' // We won't really query by name, but we need a PK. We'll manually manage the PK.
    });
  }
}

export const db = new GreendayDB();

// Helper to save the single user profile
export const saveUserProfile = async (profile: UserProfile) => {
  // We store it with a fixed key to simulate a singleton
  await db.userProfile.put({ ...profile }, 'current_user');
};

export const getUserProfile = async (): Promise<UserProfile | undefined> => {
  return await db.userProfile.get('current_user');
};

// Migration logic
export const migrateFromLocalStorage = async (): Promise<boolean> => {
  const localData = localStorage.getItem('greenDayData');
  if (!localData) return false;

  try {
    const parsed: AppState = JSON.parse(localData);

    await db.transaction('rw', db.diaryEntries, db.scheduleEvents, db.notes, db.userProfile, async () => {
      // Clear existing DB data just in case? Or merge?
      // Assuming migration runs only once when DB is empty-ish or explicit.
      // Let's iterate and put.

      if (parsed.diaryEntries && parsed.diaryEntries.length > 0) {
        await db.diaryEntries.bulkPut(parsed.diaryEntries);
      }

      if (parsed.scheduleEvents && parsed.scheduleEvents.length > 0) {
        await db.scheduleEvents.bulkPut(parsed.scheduleEvents);
      }

      if (parsed.notes && parsed.notes.length > 0) {
        await db.notes.bulkPut(parsed.notes);
      }

      if (parsed.userProfile) {
        await db.userProfile.put(parsed.userProfile, 'current_user');
      }
    });

    console.log('Migration from localStorage successful');
    // Clear localStorage to prevent double migration,
    // BUT keep it for safety until we are sure.
    // Let's rename the key to indicate it's migrated.
    localStorage.setItem('greenDayData_backup', localData);
    localStorage.removeItem('greenDayData');
    return true;
  } catch (error) {
    console.error('Migration failed:', error);
    return false;
  }
};
