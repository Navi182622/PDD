package com.navi.smartai.expensetracker.ui.viewmodel

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.navi.smartai.expensetracker.data.network.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class AuthUiState(
    val isLoggedIn: Boolean = false,
    val useEmailAuth: Boolean = true,
    val isSignUp: Boolean = false,
    val firstName: String = "",
    val lastName: String = "",
    val signupPhone: String = "",
    val email: String = "",
    val password: String = "",
    val countryCode: String = "+91",
    val phoneNumber: String = "",
    val otpCode: String = "",
    val showOtpScreen: Boolean = false,
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val successMessage: String? = null,
    val userEmail: String? = null,
    val userName: String? = null
)

class AuthViewModel(
    private val sessionManager: SessionManager? = SessionManager.get(),
    private val authService: SupabaseAuthService = SupabaseAuthService.create()
) : ViewModel() {

    private val _uiState = MutableStateFlow(AuthUiState())
    val uiState: StateFlow<AuthUiState> = _uiState.asStateFlow()

    init {
        sessionManager?.let { sm ->
            viewModelScope.launch {
                sm.authState.collect { authState ->
                    _uiState.update { current ->
                        current.copy(
                            isLoggedIn = authState.isLoggedIn,
                            userEmail = authState.email,
                            userName = authState.fullName
                        )
                    }
                }
            }
        }
    }

    fun onFirstNameChange(value: String) {
        _uiState.update { it.copy(firstName = value, errorMessage = null, successMessage = null) }
    }

    fun onLastNameChange(value: String) {
        _uiState.update { it.copy(lastName = value, errorMessage = null, successMessage = null) }
    }

    fun onSignupPhoneChange(value: String) {
        _uiState.update { it.copy(signupPhone = value, errorMessage = null, successMessage = null) }
    }

    fun onEmailChange(email: String) {
        _uiState.update { it.copy(email = email, errorMessage = null, successMessage = null) }
    }

    fun onPasswordChange(password: String) {
        _uiState.update { it.copy(password = password, errorMessage = null, successMessage = null) }
    }

    fun setAuthMode(useEmail: Boolean) {
        _uiState.update { it.copy(useEmailAuth = useEmail, errorMessage = null, successMessage = null) }
    }

    fun toggleSignUpMode() {
        _uiState.update { it.copy(isSignUp = !it.isSignUp, errorMessage = null, successMessage = null) }
    }

    private fun extractSupabaseError(rawBody: String?, fallback: String): String {
        if (rawBody.isNullOrBlank()) return fallback
        return try {
            val json = org.json.JSONObject(rawBody)
            json.optString("msg")
                .ifBlank { json.optString("error_description") }
                .ifBlank { json.optString("message") }
                .ifBlank { fallback }
        } catch (_: Exception) {
            fallback
        }
    }

    fun submitEmailAuth() {
        val email = _uiState.value.email.trim()
        val password = _uiState.value.password
        val firstName = _uiState.value.firstName.trim()
        val lastName = _uiState.value.lastName.trim()
        val signupPhone = _uiState.value.signupPhone.trim()
        if (_uiState.value.isSignUp && firstName.isBlank()) {
            _uiState.update { it.copy(errorMessage = "Please enter your first name") }
            return
        }
        if (email.isBlank() || !email.contains("@") || password.length < 6) {
            _uiState.update { it.copy(errorMessage = "Enter a valid email and password (min 6 chars)") }
            return
        }

        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, successMessage = null) }
            try {
                val request = EmailAuthRequest(email = email, password = password)
                if (_uiState.value.isSignUp) {
                    val regRequest = RegisterRequest(
                        email = email,
                        password = password,
                        firstName = firstName,
                        lastName = lastName,
                        phone = signupPhone
                    )
                    val regResponse = ApiService.create(sessionManager).registerWithEmail(regRequest)
                    if (!regResponse.isSuccessful || regResponse.body()?.success != true) {
                        val rawErr = regResponse.errorBody()?.string()
                        val msg = extractSupabaseError(rawErr, regResponse.body()?.message ?: "Registration failed")
                        _uiState.update { it.copy(isLoading = false, errorMessage = msg) }
                        return@launch
                    }
                }

                val response = authService.signInWithEmail(request = request)

                if (response.isSuccessful && response.body() != null) {
                    val sessionResponse = response.body()!!
                    val token = sessionResponse.accessToken
                    if (!token.isNullOrBlank()) {
                        sessionManager?.saveSession(sessionResponse)
                        com.navi.smartai.expensetracker.data.repository.ExpenseRepository.getInstance().refreshFromNetwork()
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                isLoggedIn = true,
                                errorMessage = null
                            )
                        }
                    } else {
                        _uiState.update {
                            it.copy(
                                isLoading = false,
                                isSignUp = false,
                                successMessage = "Account created! Check your email to confirm, then sign in."
                            )
                        }
                    }
                } else {
                    val rawErr = response.errorBody()?.string()
                    val msg = extractSupabaseError(rawErr, "Authentication failed")
                    _uiState.update { it.copy(isLoading = false, errorMessage = msg) }
                }
            } catch (e: Exception) {
                val errMsg = if (e is java.net.ConnectException || e is java.net.SocketTimeoutException) {
                    "Cannot reach server at ${ApiConfig.baseUrl}. Connect phone to the same Wi-Fi/hotspot as your PC and allow port 5001."
                } else {
                    e.localizedMessage ?: "Authentication failed"
                }
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        errorMessage = errMsg
                    )
                }
            }
        }
    }

    fun onCountryCodeChange(code: String) {
        _uiState.update { it.copy(countryCode = code) }
    }

    fun onPhoneNumberChange(phone: String) {
        _uiState.update { it.copy(phoneNumber = phone, errorMessage = null, successMessage = null) }
    }

    fun onOtpCodeChange(otp: String) {
        val cleanOtp = otp.filter { it.isDigit() }
        if (cleanOtp.length <= 6) {
            _uiState.update { it.copy(otpCode = cleanOtp, errorMessage = null) }
        }
    }

    private fun getFormattedPhoneNumber(): String {
        val raw = _uiState.value.phoneNumber.trim().filter { it.isDigit() }
        val code = _uiState.value.countryCode.trim()
        return "$code$raw"
    }

    fun sendOtp() {
        val cleanPhone = _uiState.value.phoneNumber.trim().filter { it.isDigit() }
        if (cleanPhone.length < 7) {
            _uiState.update { it.copy(errorMessage = "Please enter a valid phone number") }
            return
        }

        val fullPhone = getFormattedPhoneNumber()

        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null, successMessage = null) }
            try {
                val response = authService.sendOtp(
                    apiKey = SupabaseAuthService.SUPABASE_ANON_KEY,
                    request = OtpRequest(phone = fullPhone, channel = "sms", createUser = true)
                )

                if (response.isSuccessful) {
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            showOtpScreen = true,
                            successMessage = "OTP dispatched to $fullPhone",
                            errorMessage = null
                        )
                    }
                } else {
                    val errorBody = response.errorBody()?.string() ?: "Failed to send SMS OTP"
                    val userMsg = if (errorBody.contains("No Twilio trial phone number") || errorBody.contains("verified recipient")) {
                        "SMS Provider Notice: Trial Twilio numbers only deliver to verified numbers."
                    } else if (errorBody.contains("over_sms_send_rate_limit")) {
                        "Rate limit reached. Please wait a minute before requesting another OTP."
                    } else {
                        "Failed to send SMS OTP: ${response.message()}"
                    }
                    _uiState.update { it.copy(isLoading = false, errorMessage = userMsg) }
                }
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        errorMessage = e.localizedMessage ?: "Network error connecting to auth server"
                    )
                }
            }
        }
    }

    fun verifyOtp() {
        val otp = _uiState.value.otpCode.trim()
        if (otp.length < 6) {
            _uiState.update { it.copy(errorMessage = "Please enter the complete 6-digit OTP code") }
            return
        }

        val fullPhone = getFormattedPhoneNumber()

        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            try {
                val response = authService.verifyOtp(
                    apiKey = SupabaseAuthService.SUPABASE_ANON_KEY,
                    request = VerifyOtpRequest(type = "sms", phone = fullPhone, token = otp)
                )

                if (response.isSuccessful && response.body() != null) {
                    val sessionResponse = response.body()!!
                    sessionManager?.saveSession(sessionResponse)
                    com.navi.smartai.expensetracker.data.repository.ExpenseRepository.getInstance().refreshFromNetwork()
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            isLoggedIn = true,
                            showOtpScreen = false,
                            errorMessage = null
                        )
                    }
                } else {
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            errorMessage = "Invalid verification code. Please check and try again."
                        )
                    }
                }
            } catch (e: Exception) {
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        errorMessage = e.localizedMessage ?: "Failed to verify OTP"
                    )
                }
            }
        }
    }

    fun startGoogleOAuth(context: Context) {
        val redirectUri = "expensetracker://auth/callback"
        val oauthUrl = "${SupabaseAuthService.AUTH_BASE_URL}authorize?provider=google&redirect_to=${Uri.encode(redirectUri)}"
        
        try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(oauthUrl)).apply {
                flags = Intent.FLAG_ACTIVITY_NEW_TASK
            }
            context.startActivity(intent)
        } catch (e: Exception) {
            _uiState.update { it.copy(errorMessage = "Unable to launch browser for Google sign in") }
        }
    }

    fun handleOAuthCallback(uri: Uri) {
        viewModelScope.launch {
            try {
                // Parse access_token and refresh_token from fragment or query
                val fragment = uri.fragment
                var accessToken: String? = null
                var refreshToken: String? = null
                var expiresIn: Long? = null

                if (!fragment.isNullOrBlank()) {
                    val params = fragment.split("&").associate {
                        val parts = it.split("=")
                        if (parts.size == 2) parts[0] to Uri.decode(parts[1]) else "" to ""
                    }
                    accessToken = params["access_token"]
                    refreshToken = params["refresh_token"]
                    expiresIn = params["expires_in"]?.toLongOrNull()
                } else {
                    accessToken = uri.getQueryParameter("access_token")
                    refreshToken = uri.getQueryParameter("refresh_token")
                }

                if (!accessToken.isNullOrBlank()) {
                    // Fetch user info from Supabase
                    val userRes = authService.getUser(
                        apiKey = SupabaseAuthService.SUPABASE_ANON_KEY,
                        bearerToken = "Bearer $accessToken"
                    )
                    val user = if (userRes.isSuccessful) userRes.body() else null

                    val sessionResponse = AuthSessionResponse(
                        accessToken = accessToken,
                        refreshToken = refreshToken,
                        tokenType = "bearer",
                        expiresIn = expiresIn,
                        expiresAt = expiresIn?.let { (System.currentTimeMillis() / 1000) + it },
                        user = user
                    )

                    sessionManager?.saveSession(sessionResponse)
                    com.navi.smartai.expensetracker.data.repository.ExpenseRepository.getInstance().refreshFromNetwork()
                    _uiState.update {
                        it.copy(
                            isLoggedIn = true,
                            userEmail = user?.email,
                            userName = (user?.userMetadata?.get("full_name") as? String) ?: user?.email
                        )
                    }
                }
            } catch (e: Exception) {
                _uiState.update { it.copy(errorMessage = "Failed to process OAuth login") }
            }
        }
    }

    fun backToPhoneInput() {
        _uiState.update { it.copy(showOtpScreen = false, otpCode = "", errorMessage = null, successMessage = null) }
    }

    fun logout() {
        viewModelScope.launch {
            val token = sessionManager?.getAccessTokenSync()
            if (!token.isNullOrBlank()) {
                try {
                    authService.logout(
                        apiKey = SupabaseAuthService.SUPABASE_ANON_KEY,
                        bearerToken = "Bearer $token"
                    )
                } catch (_: Exception) {
                    // Best effort
                }
            }
            sessionManager?.clearSession()
            _uiState.update { AuthUiState() }
        }
    }
}

