package com.greenday.diary.native.data

import kotlinx.coroutines.flow.Flow

class DiaryRepository(private val db: AppDatabase) {

    // Diary Entries
    fun getAllEntries(): Flow<List<DiaryEntry>> = db.diaryDao().getAllEntries()

    fun getEntriesByDate(date: String): Flow<List<DiaryEntry>> = db.diaryDao().getEntriesByDate(date)

    suspend fun insertEntry(entry: DiaryEntry) = db.diaryDao().insert(entry)

    suspend fun deleteEntry(entry: DiaryEntry) = db.diaryDao().delete(entry)

    // User Profile
    fun getUserProfile(): Flow<UserProfile?> = db.userDao().getUserProfile()

    suspend fun saveUserProfile(profile: UserProfile) = db.userDao().insert(profile)
}
