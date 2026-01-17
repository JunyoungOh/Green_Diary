package com.greenday.diary.native.utils

import java.io.BufferedInputStream
import java.io.BufferedOutputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipInputStream
import java.util.zip.ZipOutputStream

object ZipUtils {
    /**
     * Replaces @capgo/capacitor-zip
     * Zips a list of files into a destination zip file
     */
    fun zipFiles(files: List<File>, zipFile: File) {
        ZipOutputStream(BufferedOutputStream(FileOutputStream(zipFile))).use { out ->
            for (file in files) {
                FileInputStream(file).use { fi ->
                    BufferedInputStream(fi).use { origin ->
                        val entry = ZipEntry(file.name)
                        out.putNextEntry(entry)
                        origin.copyTo(out)
                    }
                }
            }
        }
    }

    /**
     * Unzips a zip file to a destination directory
     */
    fun unzip(zipFile: File, targetDirectory: File) {
        ZipInputStream(BufferedInputStream(FileInputStream(zipFile))).use { zipInputStream ->
            var entry: ZipEntry?
            while (zipInputStream.nextEntry.also { entry = it } != null) {
                val file = File(targetDirectory, entry!!.name)
                val dir = if (entry!!.isDirectory) file else file.parentFile
                if (!dir.isDirectory && !dir.mkdirs()) {
                    throw java.io.IOException("Failed to create directory " + dir)
                }
                if (entry!!.isDirectory) continue

                FileOutputStream(file).use { out ->
                    zipInputStream.copyTo(out)
                }
            }
        }
    }
}
