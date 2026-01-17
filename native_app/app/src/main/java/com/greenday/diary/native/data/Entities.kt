package com.greenday.diary.native.data

import androidx.room.Entity
import androidx.room.PrimaryKey
import androidx.room.TypeConverter
import androidx.room.TypeConverters
import com.google.gson.Gson
import com.google.gson.reflect.TypeToken

/**
 * Replaces Dexie 'diaryEntries' table
 */
@Entity(tableName = "diary_entries")
data class DiaryEntry(
    @PrimaryKey val id: String,
    val date: String, // ISO date string
    val content: String,
    val images: List<String> = emptyList(), // JSON stored as string
    val title: String? = null,
    val mood: String? = null,
    val weather: String? = null,
    val font: String? = null,
    val thumbnail: String? = null,
    val location: String? = null
)

/**
 * Replaces Dexie 'scheduleEvents' table
 */
@Entity(tableName = "schedule_events")
data class ScheduleEvent(
    @PrimaryKey val id: String,
    val date: String,
    val title: String,
    val type: String, // "holiday", "anniversary", "custom"
    val isRecurring: Boolean = false
)

/**
 * Replaces Dexie 'notes' table
 */
@Entity(tableName = "notes")
data class Note(
    @PrimaryKey val id: String,
    val content: String,
    val createdAt: Long,
    val updatedAt: Long,
    val font: String? = null
)

/**
 * Replaces Dexie 'userProfile' table
 * Since Dexie used a singleton pattern with ID "", we can do the same or just use a Key-Value store.
 * For Room consistency, we'll keep it as a table.
 */
@Entity(tableName = "user_profile")
data class UserProfile(
    @PrimaryKey val id: String = "current_user",
    val onboardingCompleted: Boolean = false,
    val theme: String = "green",
    val compressImages: Boolean = true,
    val language: String = "ko",
    val passwordHash: String? = null,
    val passwordHint: String? = null
)

class StringListConverter {
    @TypeConverter
    fun fromString(value: String): List<String> {
        val listType = object : TypeToken<List<String>>() {}.type
        return Gson().fromJson(value, listType)
    }

    @TypeConverter
    fun fromList(list: List<String>): String {
        return Gson().toJson(list)
    }
}
