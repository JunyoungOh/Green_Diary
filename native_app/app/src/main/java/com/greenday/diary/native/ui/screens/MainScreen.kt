package com.greenday.diary.native.ui.screens

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.List
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationBarItemDefaults
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.NavController
import com.greenday.diary.native.viewmodel.DiaryViewModel

@Composable
fun MainScreen(
    viewModel: DiaryViewModel,
    navController: NavController,
    onNavigateToWrite: () -> Unit,
    onNavigateToSettings: () -> Unit,
    onNavigateToDetail: (String) -> Unit
) {
    var selectedTab by remember { mutableIntStateOf(0) }

    Scaffold(
        bottomBar = {
            NavigationBar(
                containerColor = MaterialTheme.colorScheme.surface,
                contentColor = MaterialTheme.colorScheme.onSurface
            ) {
                val items = listOf(
                    BottomNavItem("Diary", Icons.Default.Edit),
                    BottomNavItem("Calendar", Icons.Default.DateRange),
                    BottomNavItem("Schedule", Icons.Default.List),
                    BottomNavItem("Notes", Icons.Default.Home), // Placeholder icon
                    BottomNavItem("Fortune", Icons.Default.Star)
                )

                items.forEachIndexed { index, item ->
                    NavigationBarItem(
                        icon = { Icon(item.icon, contentDescription = item.label) },
                        label = { Text(item.label) },
                        selected = selectedTab == index,
                        onClick = { selectedTab = index },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = MaterialTheme.colorScheme.primary,
                            selectedTextColor = MaterialTheme.colorScheme.primary,
                            indicatorColor = MaterialTheme.colorScheme.surface
                        )
                    )
                }
            }
        }
    ) { paddingValues ->
        Box(modifier = Modifier.padding(paddingValues)) {
            when (selectedTab) {
                0 -> DiaryListScreen(
                    viewModel = viewModel,
                    onNavigateToWrite = onNavigateToWrite,
                    onNavigateToSettings = onNavigateToSettings,
                    onNavigateToDetail = onNavigateToDetail
                )
                1 -> CalendarScreen(
                    viewModel = viewModel,
                    onNavigateToDetail = onNavigateToDetail,
                    onNavigateToWrite = onNavigateToWrite // Used for "Edit" button logic on selected date
                )
                2 -> ScheduleScreen()
                3 -> NotesScreen()
                4 -> FortuneScreen()
            }
        }
    }
}

data class BottomNavItem(val label: String, val icon: ImageVector)
