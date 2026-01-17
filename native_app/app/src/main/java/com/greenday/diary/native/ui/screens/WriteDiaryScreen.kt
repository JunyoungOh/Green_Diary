package com.greenday.diary.native.ui.screens

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.greenday.diary.native.utils.FileUtils
import com.greenday.diary.native.viewmodel.DiaryViewModel
import java.io.File
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun WriteDiaryScreen(
    viewModel: DiaryViewModel,
    entryId: String? = null,
    onNavigateBack: () -> Unit
) {
    val entries by viewModel.allEntries.collectAsState()
    val existingEntry = remember(entries, entryId) { entries.find { it.id == entryId } }

    var content by remember { mutableStateOf("") }
    var selectedImageUri by remember { mutableStateOf<Uri?>(null) }
    var savedImagePath by remember { mutableStateOf<String?>(null) }
    var dateStr by remember { mutableStateOf("") }

    val context = LocalContext.current

    // Initialize state if editing
    LaunchedEffect(existingEntry) {
        if (existingEntry != null) {
            content = existingEntry.content
            if (existingEntry.images.isNotEmpty()) {
                savedImagePath = existingEntry.images.first()
            }
            dateStr = existingEntry.date
        } else {
            // New Entry default
            if (dateStr.isEmpty()) {
                dateStr = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date())
            }
        }
    }

    // Image Picker Launcher
    val pickMedia = rememberLauncherForActivityResult(
        ActivityResultContracts.PickVisualMedia()
    ) { uri ->
        if (uri != null) {
            selectedImageUri = uri
            val path = FileUtils.saveImageToInternalStorage(context, uri)
            savedImagePath = path
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(if (entryId == null) "Write Diary" else "Edit Diary") },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                },
                actions = {
                    if (entryId != null && existingEntry != null) {
                         IconButton(
                            onClick = {
                                viewModel.deleteEntry(existingEntry)
                                onNavigateBack()
                            }
                        ) {
                            Icon(Icons.Default.Delete, contentDescription = "Delete", tint = MaterialTheme.colorScheme.error)
                        }
                    }
                    IconButton(
                        onClick = {
                            val finalDate = if (dateStr.isNotEmpty()) dateStr else SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).format(Date())
                            val images = if (savedImagePath != null) listOf(savedImagePath!!) else emptyList()
                            viewModel.addOrUpdateEntry(
                                date = finalDate,
                                content = content,
                                images = images,
                                existingId = entryId
                            )
                            onNavigateBack()
                        }
                    ) {
                        Icon(Icons.Default.Check, contentDescription = "Save")
                    }
                }
            )
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .padding(16.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            // Date Display
            Text(
                text = dateStr, // Could format nicely
                style = MaterialTheme.typography.titleMedium
            )

            // Content Input
            OutlinedTextField(
                value = content,
                onValueChange = { content = it },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(200.dp),
                placeholder = { Text("How was your day?") }
            )

            // Image Selection
            Button(
                onClick = {
                    pickMedia.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                }
            ) {
                Icon(Icons.Default.Add, contentDescription = null)
                Spacer(Modifier.width(8.dp))
                Text("Add/Change Photo")
            }

            // Image Preview
            if (selectedImageUri != null || savedImagePath != null) {
                val model = selectedImageUri ?: (if (savedImagePath != null) File(savedImagePath) else null)
                AsyncImage(
                    model = model,
                    contentDescription = "Selected Image",
                    modifier = Modifier
                        .fillMaxWidth()
                        .aspectRatio(1f)
                        .clip(RoundedCornerShape(8.dp)),
                    contentScale = ContentScale.Crop
                )
            }
        }
    }
}
