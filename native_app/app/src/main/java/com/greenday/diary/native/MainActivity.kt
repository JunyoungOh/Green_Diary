package com.greenday.diary.native

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.greenday.diary.native.ui.GreenDayNativeTheme
import com.greenday.diary.native.utils.PrivacyUtils

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Default to not secure, can be toggled via PrivacyUtils
        // To match current app behavior (always enabled if PrivacyScreen.enable() is called):
        // We'll expose a util function to enable/disable it.
        // For now, let's just initialize it.
        PrivacyUtils.enable(window)

        setContent {
            GreenDayNativeTheme {
                // A surface container using the 'background' color from the theme
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    Greeting("Android Native User")
                }
            }
        }
    }
}

@Composable
fun Greeting(name: String, modifier: Modifier = Modifier) {
    Text(
        text = "Hello $name! This is the Kotlin Native base.",
        modifier = modifier
    )
}
