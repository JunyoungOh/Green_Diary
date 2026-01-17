package com.greenday.diary.native.ui.screens

import android.app.Activity
import android.content.Intent
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import com.greenday.diary.native.viewmodel.DiaryViewModel
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(
    viewModel: DiaryViewModel,
    onNavigateBack: () -> Unit,
    onNavigateToLockSetup: () -> Unit,
    onNavigateToLockRemove: () -> Unit
) {
    val context = LocalContext.current
    val backupStatus by viewModel.backupStatus.collectAsState()
    val userProfile by viewModel.userProfile.collectAsState()

    // Export Launcher (Create Document)
    val exportLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.CreateDocument("application/zip")
    ) { uri ->
        if (uri != null) {
            viewModel.performBackup(context, uri)
        }
    }

    // Import Launcher (Open Document)
    val importLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.OpenDocument()
    ) { uri ->
        if (uri != null) {
            viewModel.performRestore(context, uri)
        }
    }

    LaunchedEffect(backupStatus) {
        backupStatus?.let { result ->
            if (result.isSuccess) {
                Toast.makeText(context, "Operation Successful", Toast.LENGTH_SHORT).show()
            } else {
                Toast.makeText(context, "Operation Failed: ${result.exceptionOrNull()?.message}", Toast.LENGTH_LONG).show()
            }
            viewModel.clearBackupStatus()
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Settings") },
                navigationIcon = {
                    IconButton(onClick = onNavigateBack) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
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
        ) {
            Text(text = "Data Management", style = androidx.compose.material3.MaterialTheme.typography.titleMedium)
            Spacer(modifier = Modifier.height(16.dp))

            Button(
                onClick = {
                    val dateStr = SimpleDateFormat("yyyyMMdd", Locale.getDefault()).format(Date())
                    exportLauncher.launch("greenday_backup_$dateStr.zip")
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Backup Data (Export)")
            }

            Spacer(modifier = Modifier.height(12.dp))

            Button(
                onClick = {
                    importLauncher.launch(arrayOf("application/zip", "application/x-zip-compressed"))
                },
                modifier = Modifier.fillMaxWidth()
            ) {
                Text("Restore Data (Import)")
            }

            Text(
                text = "* Restoring will overwrite existing entries with the same ID.",
                style = androidx.compose.material3.MaterialTheme.typography.bodySmall,
                color = androidx.compose.ui.graphics.Color.Gray,
                modifier = Modifier.padding(top = 8.dp)
            )

            Spacer(modifier = Modifier.height(32.dp))

            Text(text = "Security", style = androidx.compose.material3.MaterialTheme.typography.titleMedium)
            Spacer(modifier = Modifier.height(16.dp))

            if (userProfile?.passwordHash == null) {
                Button(
                    onClick = onNavigateToLockSetup,
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Set Password")
                }
            } else {
                Button(
                    onClick = onNavigateToLockSetup, // Setup mode also handles 'Change' effectively if logic allows, or just Re-set
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Text("Change Password")
                }

                Spacer(modifier = Modifier.height(12.dp))

                Button(
                    onClick = onNavigateToLockRemove,
                    modifier = Modifier.fillMaxWidth(),
                    colors = androidx.compose.material3.ButtonDefaults.buttonColors(
                        containerColor = androidx.compose.material3.MaterialTheme.colorScheme.error
                    )
                ) {
                    Text("Remove Password")
                }
            }
        }
    }
}
