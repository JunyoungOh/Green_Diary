package com.greenday.diary.native.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.greenday.diary.native.data.AppDatabase
import com.greenday.diary.native.data.DiaryEntry
import com.greenday.diary.native.data.DiaryRepository
import com.greenday.diary.native.data.UserProfile
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.util.UUID

class DiaryViewModel(application: Application) : AndroidViewModel(application) {

    private val repository: DiaryRepository

    val allEntries: StateFlow<List<DiaryEntry>>
    val userProfile: StateFlow<UserProfile?>

    // Editing State
    private val _currentEntry = MutableStateFlow<DiaryEntry?>(null)
    val currentEntry: StateFlow<DiaryEntry?> = _currentEntry

    init {
        val db = AppDatabase.getDatabase(application)
        repository = DiaryRepository(db)

        allEntries = repository.getAllEntries()
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

        userProfile = repository.getUserProfile()
            .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), null)
    }

    fun addOrUpdateEntry(
        date: String,
        content: String,
        images: List<String>,
        existingId: String? = null
    ) {
        viewModelScope.launch {
            val id = existingId ?: UUID.randomUUID().toString()
            val entry = DiaryEntry(
                id = id,
                date = date,
                content = content,
                images = images,
                // Create thumbnail logic could be added here or in Repository
                // For now, use the first image as thumbnail if available
                thumbnail = images.firstOrNull()
            )
            repository.insertEntry(entry)
        }
    }

    fun deleteEntry(entry: DiaryEntry) {
        viewModelScope.launch {
            repository.deleteEntry(entry)
        }
    }

    fun selectEntry(entry: DiaryEntry?) {
        _currentEntry.value = entry
    }

    // Backup
    private val _backupStatus = MutableStateFlow<Result<Unit>?>(null)
    val backupStatus: StateFlow<Result<Unit>?> = _backupStatus

    fun performBackup(context: android.content.Context, uri: android.net.Uri) {
        viewModelScope.launch {
            _backupStatus.value = null // Reset
            val db = AppDatabase.getDatabase(context)
            val result = com.greenday.diary.native.utils.BackupManager.createBackup(context, db, uri)
            _backupStatus.value = result
        }
    }

    fun performRestore(context: android.content.Context, uri: android.net.Uri) {
        viewModelScope.launch {
            _backupStatus.value = null // Reset
            val db = AppDatabase.getDatabase(context)
            val result = com.greenday.diary.native.utils.BackupManager.restoreBackup(context, db, uri)
            _backupStatus.value = result
            // Refresh flows will happen automatically as they are observing DB
        }
    }

    fun clearBackupStatus() {
        _backupStatus.value = null
    }
}
