package com.navi.smartai.expensetracker.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.navi.smartai.expensetracker.data.model.AppThemeMode
import com.navi.smartai.expensetracker.data.model.UserProfile
import com.navi.smartai.expensetracker.data.repository.ExpenseRepository
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch

data class ProfileUiState(
    val userProfile: UserProfile = UserProfile()
)

class ProfileViewModel(
    private val repository: ExpenseRepository = ExpenseRepository.getInstance()
) : ViewModel() {

    val uiState: StateFlow<ProfileUiState> = repository.userProfile
        .map { ProfileUiState(userProfile = it) }
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5000),
            initialValue = ProfileUiState()
        )

    fun onThemeModeSelect(mode: AppThemeMode) {
        repository.updateThemeMode(mode)
    }

    fun onNotificationsToggle(enabled: Boolean) {
        repository.updateNotifications(enabled)
    }

    fun onCurrencyChange(currency: String) {
        repository.updateCurrency(currency)
    }

    fun updateProfile(name: String, phone: String) {
        viewModelScope.launch {
            repository.updateProfileDetails(name = name, phone = phone)
        }
    }
}
