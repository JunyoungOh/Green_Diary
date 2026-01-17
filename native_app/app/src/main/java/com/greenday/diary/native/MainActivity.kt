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
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import com.greenday.diary.native.ui.GreenDayNativeTheme
import com.greenday.diary.native.ui.screens.DiaryListScreen
import com.greenday.diary.native.ui.screens.SettingsScreen
import com.greenday.diary.native.ui.screens.WriteDiaryScreen
import com.greenday.diary.native.utils.PrivacyUtils
import com.greenday.diary.native.viewmodel.DiaryViewModel

class MainActivity : ComponentActivity() {

    private val viewModel: DiaryViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Default to not secure, can be toggled via PrivacyUtils
        PrivacyUtils.enable(window)

        setContent {
            GreenDayNativeTheme {
                val navController = rememberNavController()

                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    NavHost(navController = navController, startDestination = "home") {
                        composable("home") {
                            DiaryListScreen(
                                viewModel = viewModel,
                                onNavigateToWrite = { navController.navigate("write") },
                                onNavigateToSettings = { navController.navigate("settings") }
                            )
                        }
                        composable("write") {
                            WriteDiaryScreen(
                                viewModel = viewModel,
                                onNavigateBack = { navController.popBackStack() }
                            )
                        }
                        composable("settings") {
                            SettingsScreen(
                                viewModel = viewModel,
                                onNavigateBack = { navController.popBackStack() }
                            )
                        }
                    }
                }
            }
        }
    }
}
