package com.greenday.diary.native.utils

import android.view.Window
import android.view.WindowManager

object PrivacyUtils {
    /**
     * Replaces @capacitor-community/privacy-screen
     * Enables or disables the FLAG_SECURE on the window.
     */
    fun enable(window: Window) {
        window.setFlags(
            WindowManager.LayoutParams.FLAG_SECURE,
            WindowManager.LayoutParams.FLAG_SECURE
        )
    }

    fun disable(window: Window) {
        window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }
}
