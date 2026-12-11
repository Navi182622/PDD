package com.navi.smartai.expensetracker.data.network

import kotlinx.coroutines.runBlocking
import okhttp3.Authenticator
import okhttp3.Request
import okhttp3.Response
import okhttp3.Route

class TokenAuthenticator(
    private val sessionManager: SessionManager,
    private val authService: SupabaseAuthService = SupabaseAuthService.create()
) : Authenticator {

    override fun authenticate(route: Route?, response: Response): Request? {
        // Prevent infinite loops on multiple 401s
        if (responseCount(response) >= 3) {
            return null
        }

        synchronized(this) {
            val currentToken = sessionManager.getAccessTokenSync()
            val requestToken = response.request.header("Authorization")?.removePrefix("Bearer ")?.trim()

            // If another thread already refreshed the token, retry with the fresh token immediately
            if (!currentToken.isNullOrBlank() && currentToken != requestToken) {
                return response.request.newBuilder()
                    .header("Authorization", "Bearer $currentToken")
                    .build()
            }

            val refreshToken = sessionManager.getRefreshTokenSync()
            if (refreshToken.isNullOrBlank()) {
                runBlocking { sessionManager.clearSession() }
                return null
            }

            // Perform synchronous token refresh against Supabase Auth
            val refreshResult = runBlocking {
                try {
                    val res = authService.refreshToken(
                        apiKey = SupabaseAuthService.SUPABASE_ANON_KEY,
                        request = RefreshTokenRequest(refreshToken = refreshToken)
                    )
                    if (res.isSuccessful && res.body() != null) {
                        res.body()
                    } else {
                        null
                    }
                } catch (e: Exception) {
                    null
                }
            }

            val newToken = refreshResult?.accessToken
            return if (refreshResult != null && !newToken.isNullOrBlank()) {
                runBlocking {
                    sessionManager.updateTokens(
                        accessToken = newToken,
                        refreshToken = refreshResult.refreshToken ?: refreshToken,
                        expiresAt = refreshResult.expiresAt
                    )
                }

                response.request.newBuilder()
                    .header("Authorization", "Bearer $newToken")
                    .build()
            } else {
                runBlocking { sessionManager.clearSession() }
                null
            }
        }
    }

    private fun responseCount(response: Response): Int {
        var count = 1
        var priorResponse = response.priorResponse
        while (priorResponse != null) {
            count++
            priorResponse = priorResponse.priorResponse
        }
        return count
    }
}
