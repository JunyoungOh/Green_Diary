package com.greenday.diary.native

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.greenday.diary.native.ui.GreenDayNativeTheme
import com.greenday.diary.native.ui.screens.EntryDetailScreen
import com.greenday.diary.native.ui.screens.LockMode
import com.greenday.diary.native.ui.screens.LockScreen
import com.greenday.diary.native.ui.screens.MainScreen
import com.greenday.diary.native.ui.screens.SettingsScreen
import com.greenday.diary.native.ui.screens.WriteDiaryScreen
import com.greenday.diary.native.utils.NotificationUtils
import com.greenday.diary.native.utils.PrivacyUtils
import com.greenday.diary.native.viewmodel.DiaryViewModel

class MainActivity : ComponentActivity() {

    private val viewModel: DiaryViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Initialize Notification Channel
        NotificationUtils.createNotificationChannel(this)

        // Default to not secure, can be toggled via PrivacyUtils
        PrivacyUtils.enable(window)

        setContent {
            GreenDayNativeTheme {
                val navController = rememberNavController()
                val isLocked by viewModel.isLocked.collectAsState()
                val userProfile by viewModel.userProfile.collectAsState()

                // Wait for profile to load to prevent "flash of content"
                // userProfile StateFlow starts as null.
                if (userProfile == null) {
                    // Loading State (Splash)
                    Surface(color = MaterialTheme.colorScheme.background) {
                        // Empty or a logo could go here
                    }
                } else {
                    val hasPassword = userProfile!!.passwordHash != null
                    val showLockScreen = hasPassword && isLocked

                    Surface(
                        modifier = Modifier.fillMaxSize(),
                        color = MaterialTheme.colorScheme.background
                    ) {
                        if (showLockScreen) {
                            LockScreen(
                                viewModel = viewModel,
                                mode = LockMode.UNLOCK,
                                onSuccess = { viewModel.unlock() },
                                onCancel = { finish() }
                            )
                        } else {
                        NavHost(navController = navController, startDestination = "main") {
                            composable("main") {
                                MainScreen(
                                    viewModel = viewModel,
                                    navController = navController,
                                    onNavigateToWrite = { navController.navigate("write") },
                                    onNavigateToSettings = { navController.navigate("settings") },
                                    onNavigateToDetail = { id -> navController.navigate("detail/$id") }
                                )
                            }
                        composable("write") {
                            WriteDiaryScreen(
                                viewModel = viewModel,
                                onNavigateBack = { navController.popBackStack() }
                            )
                        }
                        composable(
                            "write/{entryId}",
                            arguments = listOf(navArgument("entryId") { type = NavType.StringType })
                        ) { backStackEntry ->
                            WriteDiaryScreen(
                                viewModel = viewModel,
                                entryId = backStackEntry.arguments?.getString("entryId"),
                                onNavigateBack = { navController.popBackStack() }
                            )
                        }
                        composable(
                            "detail/{entryId}",
                            arguments = listOf(navArgument("entryId") { type = NavType.StringType })
                        ) { backStackEntry ->
                            EntryDetailScreen(
                                viewModel = viewModel,
                                entryId = backStackEntry.arguments?.getString("entryId") ?: "",
                                onNavigateBack = { navController.popBackStack() },
                                onNavigateToEdit = { id -> navController.navigate("write/$id") }
                            )
                        }
                        composable("settings") {
                            SettingsScreen(
                                viewModel = viewModel,
                                onNavigateBack = { navController.popBackStack() },
                                onNavigateToLockSetup = { navController.navigate("lock/setup") },
                                onNavigateToLockRemove = { navController.navigate("lock/remove") }
                            )
                        }
                        composable("lock/setup") {
                            LockScreen(
                                viewModel = viewModel,
                                mode = LockMode.SETUP,
                                onSuccess = { navController.popBackStack() },
                                onCancel = { navController.popBackStack() }
                            )
                        }
                        composable("lock/remove") {
                            LockScreen(
                                viewModel = viewModel,
                                mode = LockMode.REMOVE,
                                onSuccess = { navController.popBackStack() },
                                onCancel = { navController.popBackStack() }
                            )
                        }
                    }
                }
            }
        }
    }
}
