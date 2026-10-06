package com.navi.smartai.expensetracker.data.model

enum class AppThemeMode {
    LIGHT,
    DARK,
    SYSTEM
}

data class UserProfile(
    val name: String = "",
    val email: String = "",
    val phoneNumber: String = "",
    val avatarUrl: String? = null,
    val currency: String = "INR",
    val notificationsEnabled: Boolean = true,
    val themeMode: AppThemeMode = AppThemeMode.SYSTEM
)
