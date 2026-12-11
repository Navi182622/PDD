package com.navi.smartai.expensetracker.data.network

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "auth_session")

data class AuthState(
    val isLoggedIn: Boolean = false,
    val accessToken: String? = null,
    val refreshToken: String? = null,
    val userId: String? = null,
    val email: String? = null,
    val phone: String? = null,
    val fullName: String? = null,
    val avatarUrl: String? = null
)

class SessionManager private constructor(private val context: Context) {

    private val scope = CoroutineScope(Dispatchers.IO)

    private val _authState = MutableStateFlow(AuthState())
    val authState: StateFlow<AuthState> = _authState.asStateFlow()

    init {
        scope.launch {
            context.dataStore.data.map { preferences ->
                val token = preferences[KEY_ACCESS_TOKEN]
                val refreshToken = preferences[KEY_REFRESH_TOKEN]
                val userId = preferences[KEY_USER_ID]
                val email = preferences[KEY_USER_EMAIL]
                val phone = preferences[KEY_USER_PHONE]
                val fullName = preferences[KEY_USER_NAME]
                val avatarUrl = preferences[KEY_USER_AVATAR]

                AuthState(
                    isLoggedIn = !token.isNullOrBlank() && !userId.isNullOrBlank(),
                    accessToken = token,
                    refreshToken = refreshToken,
                    userId = userId,
                    email = email,
                    phone = phone,
                    fullName = fullName,
                    avatarUrl = avatarUrl
                )
            }.collect { state ->
                _authState.value = state
            }
        }
    }

    suspend fun saveSession(response: AuthSessionResponse) {
        val user = response.user
        val metaName = user?.userMetadata?.get("full_name") as? String 
            ?: user?.userMetadata?.get("name") as? String
        val metaAvatar = user?.userMetadata?.get("avatar_url") as? String 
            ?: user?.userMetadata?.get("picture") as? String

        context.dataStore.edit { preferences ->
            response.accessToken?.let { preferences[KEY_ACCESS_TOKEN] = it }
            response.refreshToken?.let { preferences[KEY_REFRESH_TOKEN] = it }
            response.expiresAt?.let { preferences[KEY_EXPIRES_AT] = it }
            user?.id?.let { preferences[KEY_USER_ID] = it }
            user?.email?.let { preferences[KEY_USER_EMAIL] = it }
            user?.phone?.let { preferences[KEY_USER_PHONE] = it }
            metaName?.let { preferences[KEY_USER_NAME] = it }
            metaAvatar?.let { preferences[KEY_USER_AVATAR] = it }
        }
    }

    suspend fun updateTokens(accessToken: String, refreshToken: String?, expiresAt: Long?) {
        context.dataStore.edit { preferences ->
            preferences[KEY_ACCESS_TOKEN] = accessToken
            refreshToken?.let { preferences[KEY_REFRESH_TOKEN] = it }
            expiresAt?.let { preferences[KEY_EXPIRES_AT] = it }
        }
    }

    suspend fun updateProfile(name: String?, email: String?, phone: String?) {
        context.dataStore.edit { preferences ->
            name?.let { preferences[KEY_USER_NAME] = it }
            email?.let { preferences[KEY_USER_EMAIL] = it }
            phone?.let { preferences[KEY_USER_PHONE] = it }
        }
    }

    suspend fun clearSession() {
        context.dataStore.edit { preferences ->
            preferences.clear()
        }
        _authState.value = AuthState()
    }

    fun getAccessTokenSync(): String? {
        return _authState.value.accessToken ?: runBlocking {
            context.dataStore.data.first()[KEY_ACCESS_TOKEN]
        }
    }

    fun getRefreshTokenSync(): String? {
        return _authState.value.refreshToken ?: runBlocking {
            context.dataStore.data.first()[KEY_REFRESH_TOKEN]
        }
    }

    companion object {
        private val KEY_ACCESS_TOKEN = stringPreferencesKey("access_token")
        private val KEY_REFRESH_TOKEN = stringPreferencesKey("refresh_token")
        private val KEY_EXPIRES_AT = longPreferencesKey("expires_at")
        private val KEY_USER_ID = stringPreferencesKey("user_id")
        private val KEY_USER_EMAIL = stringPreferencesKey("user_email")
        private val KEY_USER_PHONE = stringPreferencesKey("user_phone")
        private val KEY_USER_NAME = stringPreferencesKey("user_name")
        private val KEY_USER_AVATAR = stringPreferencesKey("user_avatar")

        @Volatile
        private var instance: SessionManager? = null

        fun getInstance(context: Context): SessionManager {
            return instance ?: synchronized(this) {
                instance ?: SessionManager(context.applicationContext).also { instance = it }
            }
        }

        fun get(): SessionManager? = instance
    }
}
