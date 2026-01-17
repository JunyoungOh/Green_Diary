package com.greenday.diary.native.ui.screens

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.greenday.diary.native.ui.components.CalendarView
import com.greenday.diary.native.viewmodel.DiaryViewModel
import java.time.LocalDate
import java.time.YearMonth

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CalendarScreen(
    viewModel: DiaryViewModel,
    onNavigateToDetail: (String) -> Unit,
    onNavigateToWrite: (String) -> Unit
) {
    val entries by viewModel.allEntries.collectAsState()

    // Calendar State
    var currentMonth by remember { mutableStateOf(YearMonth.now()) }
    var selectedDate by remember { mutableStateOf<LocalDate?>(null) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Calendar") }
            )
        },
        floatingActionButton = {
            FloatingActionButton(
                onClick = {
                    // Navigate to write with pre-selected date if possible, but currently WriteScreen logic is simple.
                    // If a date is selected, we could pass it to WriteScreen, but for now just general Add.
                    // Let's assume standard behavior: Add new entry.
                    onNavigateToWrite("")
                },
                containerColor = MaterialTheme.colorScheme.primary
            ) {
                Icon(Icons.Default.Add, contentDescription = "Add Entry")
            }
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .verticalScroll(rememberScrollState())
        ) {
            CalendarView(
                currentMonth = currentMonth,
                onMonthChange = { currentMonth = it },
                selectedDate = selectedDate,
                onDateSelected = { date ->
                    // Toggle selection
                    selectedDate = if (selectedDate == date) null else date
                },
                entries = entries
            )

            // Selected Date Entries
            if (selectedDate != null) {
                Text(
                    text = "Entries for $selectedDate",
                    style = MaterialTheme.typography.titleMedium,
                    modifier = Modifier.padding(16.dp)
                )

                val dateStr = selectedDate.toString() // "yyyy-MM-dd"
                val filteredEntries = entries.filter { it.date.startsWith(dateStr) }

                if (filteredEntries.isEmpty()) {
                     Text(
                        text = "No entries for this day.",
                        modifier = Modifier.padding(horizontal = 16.dp),
                        color = Color.Gray
                    )
                } else {
                    Column(
                        verticalArrangement = Arrangement.spacedBy(12.dp),
                        modifier = Modifier.padding(16.dp)
                    ) {
                        filteredEntries.forEach { entry ->
                            DiaryItem(entry = entry, onClick = { onNavigateToDetail(entry.id) })
                        }
                    }
                }
            }
        }
    }
}
