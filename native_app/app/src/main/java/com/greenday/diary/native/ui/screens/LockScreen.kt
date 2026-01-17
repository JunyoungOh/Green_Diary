package com.greenday.diary.native.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ArrowBack
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.greenday.diary.native.utils.SecurityUtils
import com.greenday.diary.native.viewmodel.DiaryViewModel

enum class LockMode {
    UNLOCK, SETUP, REMOVE
}

@Composable
fun LockScreen(
    viewModel: DiaryViewModel,
    mode: LockMode,
    onSuccess: () -> Unit,
    onCancel: () -> Unit
) {
    var password by remember { mutableStateOf("") }
    var confirmPassword by remember { mutableStateOf("") }
    var isConfirming by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf("") }
    var error by remember { mutableStateOf(false) }

    LaunchedEffect(mode) {
        message = when (mode) {
            LockMode.UNLOCK, LockMode.REMOVE -> "Enter Password"
            LockMode.SETUP -> "Set New Password"
        }
    }

    Scaffold(
        topBar = {
            if (mode != LockMode.UNLOCK) {
                Box(modifier = Modifier.fillMaxWidth().padding(16.dp)) {
                    IconButton(onClick = onCancel) {
                        Icon(Icons.Default.ArrowBack, contentDescription = "Back")
                    }
                }
            }
        }
    ) { paddingValues ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(paddingValues)
                .background(MaterialTheme.colorScheme.background),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center
        ) {
            Text(
                text = message,
                style = MaterialTheme.typography.titleLarge,
                color = if (error) MaterialTheme.colorScheme.error else MaterialTheme.colorScheme.onBackground
            )

            Spacer(modifier = Modifier.height(32.dp))

            // Dots Indicator
            Row(
                horizontalArrangement = Arrangement.spacedBy(16.dp),
                modifier = Modifier.height(24.dp)
            ) {
                repeat(4) { index ->
                    Box(
                        modifier = Modifier
                            .size(16.dp)
                            .clip(CircleShape)
                            .background(
                                if (index < password.length) MaterialTheme.colorScheme.primary
                                else MaterialTheme.colorScheme.surfaceVariant
                            )
                    )
                }
            }

            Spacer(modifier = Modifier.height(48.dp))

            // Number Pad
            val numbers = listOf(
                listOf("1", "2", "3"),
                listOf("4", "5", "6"),
                listOf("7", "8", "9"),
                listOf("", "0", "DEL")
            )

            Column(
                verticalArrangement = Arrangement.spacedBy(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                numbers.forEach { row ->
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(32.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        row.forEach { num ->
                            Box(
                                modifier = Modifier
                                    .size(72.dp)
                                    .clip(CircleShape)
                                    .clickable(enabled = num.isNotEmpty()) {
                                        if (num == "DEL") {
                                            if (password.isNotEmpty()) {
                                                password = password.dropLast(1)
                                                error = false
                                            }
                                        } else if (num.isNotEmpty() && password.length < 4) {
                                            password += num
                                            error = false

                                            // Auto-submit when 4 digits reached
                                            if (password.length == 4) {
                                                handleInputComplete(
                                                    mode,
                                                    password,
                                                    isConfirming,
                                                    confirmPassword,
                                                    viewModel,
                                                    onSuccess = onSuccess,
                                                    onStateChange = { newMsg, newIsConfirming, newConfirmPass, newPass ->
                                                        message = newMsg
                                                        isConfirming = newIsConfirming
                                                        confirmPassword = newConfirmPass
                                                        password = newPass
                                                    },
                                                    onError = { msg ->
                                                        message = msg
                                                        error = true
                                                        password = ""
                                                    }
                                                )
                                            }
                                        }
                                    },
                                contentAlignment = Alignment.Center
                            ) {
                                if (num.isNotEmpty()) {
                                    Text(
                                        text = num,
                                        fontSize = 24.sp,
                                        fontWeight = FontWeight.Bold
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

private fun handleInputComplete(
    mode: LockMode,
    input: String,
    isConfirming: Boolean,
    storedConfirmPass: String,
    viewModel: DiaryViewModel,
    onSuccess: () -> Unit,
    onStateChange: (String, Boolean, String, String) -> Unit,
    onError: (String) -> Unit
) {
    when (mode) {
        LockMode.UNLOCK, LockMode.REMOVE -> {
            // Verify against ViewModel/DB
            // Since verifying is async/suspend in a real app, we might need a coroutine here.
            // But for simplicity, we assume we can check against a cached value in ViewModel or fire-and-forget.
            // Let's modify ViewModel to have a check function.
             if (viewModel.checkPassword(input)) {
                 if (mode == LockMode.REMOVE) {
                     viewModel.setPassword(null)
                 }
                 onSuccess()
             } else {
                 onError("Wrong Password")
             }
        }
        LockMode.SETUP -> {
            if (!isConfirming) {
                // First entry done, switch to confirm
                onStateChange("Confirm Password", true, input, "")
            } else {
                // Second entry done, match
                if (input == storedConfirmPass) {
                    viewModel.setPassword(input)
                    onSuccess()
                } else {
                    onStateChange("Mismatch. Set Password", false, "", "")
                    onError("Passwords did not match")
                }
            }
        }
    }
}
