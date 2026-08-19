package com.navi.smartai.expensetracker.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class AuthUiState(
    val isLoggedIn: Boolean = false,
    val phoneNumber: String = "",
    val otpCode: String = "",
    val showOtpScreen: Boolean = false,
    val isLoading: Boolean = false,
    val errorMessage: String? = null
)

class AuthViewModel : ViewModel() {

    private val _uiState = MutableStateFlow(AuthUiState())
    val uiState: StateFlow<AuthUiState> = _uiState.asStateFlow()

    fun onPhoneNumberChange(phone: String) {
        _uiState.update { it.copy(phoneNumber = phone, errorMessage = null) }
    }

    fun onOtpCodeChange(otp: String) {
        if (otp.length <= 6) {
            _uiState.update { it.copy(otpCode = otp, errorMessage = null) }
        }
    }

    fun sendOtp() {
        val phone = _uiState.value.phoneNumber.trim()
        if (phone.length < 10) {
            _uiState.update { it.copy(errorMessage = "Please enter a valid 10-digit mobile number") }
            return
        }
        // UI only step - prepare OTP screen state
        _uiState.update { it.copy(showOtpScreen = true, errorMessage = null) }
    }

    fun verifyOtp() {
        val otp = _uiState.value.otpCode.trim()
        if (otp.length < 4) {
            _uiState.update { it.copy(errorMessage = "Please enter the complete verification code") }
            return
        }
        // UI navigation step - set logged in state
        _uiState.update { it.copy(isLoggedIn = true, showOtpScreen = false) }
    }

    fun loginWithGoogle() {
        // UI trigger for Google Auth
        _uiState.update { it.copy(isLoggedIn = true) }
    }

    fun backToPhoneInput() {
        _uiState.update { it.copy(showOtpScreen = false, otpCode = "") }
    }

    fun logout() {
        _uiState.update { AuthUiState() }
    }
}
