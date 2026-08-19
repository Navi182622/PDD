package com.navi.smartai.expensetracker.data.model

enum class AppThemeMode {
    LIGHT,
    DARK,
    SYSTEM
}

data class UserProfile(
    val name: String = "Padmini",
    val email: String = "padmini@example.com",
    val phoneNumber: String = "+91 9876543210",
    val avatarUrl: String? = null,
    val currency: String = "INR (₹)",
    val notificationsEnabled: Boolean = true,
    val themeMode: AppThemeMode = AppThemeMode.SYSTEM
)
