package com.greenday.diary.native.utils

import android.content.Context
import android.net.Uri
import com.google.gson.Gson
import com.greenday.diary.native.data.AppDatabase
import com.greenday.diary.native.data.DiaryEntry
import com.greenday.diary.native.data.Note
import com.greenday.diary.native.data.ScheduleEvent
import com.greenday.diary.native.data.UserProfile
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream

data class BackupData(
    val diaryEntries: List<DiaryEntry>,
    val scheduleEvents: List<ScheduleEvent>,
    val notes: List<Note>,
    val userProfile: UserProfile?
)

object BackupManager {

    private val gson = Gson()

    suspend fun createBackup(context: Context, db: AppDatabase, outputUri: Uri): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            // 1. Fetch Data
            val entries = db.diaryDao().getAllEntries().first()
            val events = db.scheduleDao().getAllEvents().first()
            val notes = db.noteDao().getAllNotes().first()
            val profile = db.userDao().getUserProfile().first()

            val backupData = BackupData(entries, events, notes, profile)
            val jsonString = gson.toJson(backupData)

            // 2. Prepare Staging Directory
            val stagingDir = File(context.cacheDir, "backup_staging")
            if (stagingDir.exists()) stagingDir.deleteRecursively()
            stagingDir.mkdirs()

            // 3. Write data.json
            File(stagingDir, "data.json").writeText(jsonString)

            // 4. Copy Images
            entries.forEach { entry ->
                entry.images.forEach { imagePath ->
                    val sourceFile = File(imagePath)
                    if (sourceFile.exists()) {
                        sourceFile.copyTo(File(stagingDir, sourceFile.name), overwrite = true)
                    }
                }
            }

            // 5. Zip to Output URI
            val zipFile = File(context.cacheDir, "temp_backup.zip")
            if (zipFile.exists()) zipFile.delete()

            // Zip the *contents* of stagingDir
            val filesToZip = stagingDir.listFiles()?.toList() ?: emptyList()
            ZipUtils.zipFiles(filesToZip, zipFile)

            // 6. Copy Zip to user selected URI
            context.contentResolver.openOutputStream(outputUri)?.use { outputStream ->
                zipFile.inputStream().use { inputStream ->
                    inputStream.copyTo(outputStream)
                }
            }

            // Cleanup
            stagingDir.deleteRecursively()
            zipFile.delete()

            Result.success(Unit)
        } catch (e: Exception) {
            e.printStackTrace()
            Result.failure(e)
        }
    }

    suspend fun restoreBackup(context: Context, db: AppDatabase, zipUri: Uri): Result<Unit> = withContext(Dispatchers.IO) {
        try {
            // 1. Prepare Temp Directory
            val extractDir = File(context.cacheDir, "restore_staging")
            if (extractDir.exists()) extractDir.deleteRecursively()
            extractDir.mkdirs()

            // 2. Copy Zip from URI to Temp File
            val tempZip = File(context.cacheDir, "temp_restore.zip")
            context.contentResolver.openInputStream(zipUri)?.use { input ->
                FileOutputStream(tempZip).use { output ->
                    input.copyTo(output)
                }
            }

            // 3. Unzip
            ZipUtils.unzip(tempZip, extractDir)

            // 4. Find and Parse data.json
            // Handle nested folders if necessary (recursive search)
            val dataFile = findDataJson(extractDir) ?: throw Exception("data.json not found in backup")
            val jsonString = dataFile.readText()
            val backupData = gson.fromJson(jsonString, BackupData::class.java)

            // 5. Restore Data to DB & Images
            // Restore Profile
            backupData.userProfile?.let { db.userDao().insert(it) }

            // Restore Schedule
            backupData.scheduleEvents.forEach { db.scheduleDao().insert(it) }

            // Restore Notes
            backupData.notes.forEach { db.noteDao().insert(it) }

            // Restore Diary Entries & Move Images
            backupData.diaryEntries.forEach { entry ->
                val newImagePaths = entry.images.map { oldPath ->
                    val fileName = File(oldPath).name
                    // Find image in extractDir (could be flat or nested)
                    val extractedImage = findFile(extractDir, fileName)

                    if (extractedImage != null) {
                        // Move to internal storage
                        val destFile = File(context.filesDir, fileName)
                        extractedImage.copyTo(destFile, overwrite = true)
                        destFile.absolutePath
                    } else {
                        // Image missing in backup, keep old path or null?
                        // Strategy: Keep old path string, it might still exist locally if not deleted.
                        oldPath
                    }
                }

                // Remove thumbnail to force regeneration (as per requirements/memory)
                val entryToSave = entry.copy(
                    images = newImagePaths,
                    thumbnail = null
                )
                db.diaryDao().insert(entryToSave)
            }

            // Cleanup
            extractDir.deleteRecursively()
            tempZip.delete()

            Result.success(Unit)
        } catch (e: Exception) {
            e.printStackTrace()
            Result.failure(e)
        }
    }

    private fun findDataJson(dir: File): File? {
        val file = File(dir, "data.json")
        if (file.exists()) return file

        // Search deeper
        dir.listFiles()?.forEach {
            if (it.isDirectory) {
                val found = findDataJson(it)
                if (found != null) return found
            }
        }
        return null
    }

    private fun findFile(dir: File, name: String): File? {
        val file = File(dir, name)
        if (file.exists()) return file

        dir.listFiles()?.forEach {
            if (it.isDirectory) {
                val found = findFile(it, name)
                if (found != null) return found
            }
        }
        return null
    }
}
