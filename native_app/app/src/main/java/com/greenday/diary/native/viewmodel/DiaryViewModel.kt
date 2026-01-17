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

        initializeUserProfile()
    }

    private fun initializeUserProfile() {
        viewModelScope.launch {
            // Check if profile exists (by collecting one value from flow or simple check if DAO supported it)
            // Since we observe the flow, if it remains null for a bit, we can try to insert default.
            // Better approach: DAO query to get one-shot. But here we can just try insert 'ON CONFLICT IGNORE' if we had that,
            // or just check the flow.
            // Let's rely on repository to do a safe check/insert.
            // For simplicity in this structure:
            repository.getUserProfile().collect { profile ->
                if (profile == null) {
                    repository.saveUserProfile(UserProfile()) // Default ID is "current_user"
                }
                // Cancel collection after first check to avoid loop if we insert?
                // No, collect is infinite. We need take(1) or similar, but we are inside launch.
                // Actually, just checking once is enough.
                throw kotlinx.coroutines.CancellationException("Profile check done")
            }
        }
    }

    fun addOrUpdateEntry(
        date: String,
        content: String,
        images: List<String>,
        existingId: String? = null
    ) {
        viewModelScope.launch {
            val id = existingId ?: UUID.randomUUID().toString()

            val entryToSave = if (existingId != null) {
                // Fetch existing to preserve other fields
                val existing = _currentEntry.value ?: allEntries.value.find { it.id == existingId }

                if (existing != null) {
                     existing.copy(
                        date = date,
                        content = content,
                        images = images,
                        thumbnail = images.firstOrNull()
                    )
                } else {
                     // Fallback if not found (should rarely happen if ID passed)
                     DiaryEntry(
                        id = id,
                        date = date,
                        content = content,
                        images = images,
                        thumbnail = images.firstOrNull()
                    )
                }
            } else {
                // New Entry
                DiaryEntry(
                    id = id,
                    date = date,
                    content = content,
                    images = images,
                    thumbnail = images.firstOrNull()
                )
            }
            repository.insertEntry(entryToSave)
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

    // Security
    private val _isLocked = MutableStateFlow(true) // Default to locked until profile loaded
    val isLocked: StateFlow<Boolean> = _isLocked

    fun unlock() {
        _isLocked.value = false
    }

    fun lock() {
        _isLocked.value = true
    }

    fun checkPassword(input: String): Boolean {
        val profile = userProfile.value ?: return false
        val storedHash = profile.passwordHash ?: return true // No password = valid
        return com.greenday.diary.native.utils.SecurityUtils.verifyPassword(input, storedHash)
    }

    fun setPassword(input: String?) {
        val currentProfile = userProfile.value ?: UserProfile()
        viewModelScope.launch {
            val newHash = if (input == null) null else com.greenday.diary.native.utils.SecurityUtils.hashPassword(input)
            val updatedProfile = currentProfile.copy(passwordHash = newHash)
            repository.saveUserProfile(updatedProfile)
        }
    }
}
