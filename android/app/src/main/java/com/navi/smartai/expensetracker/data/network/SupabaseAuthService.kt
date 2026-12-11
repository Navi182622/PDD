package com.navi.smartai.expensetracker.data.network

import com.google.gson.annotations.SerializedName
import okhttp3.OkHttpClient
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.Header
import retrofit2.http.POST

data class OtpRequest(
    @SerializedName("phone") val phone: String,
    @SerializedName("channel") val channel: String = "sms",
    @SerializedName("create_user") val createUser: Boolean = true
)

data class VerifyOtpRequest(
    @SerializedName("type") val type: String = "sms",
    @SerializedName("phone") val phone: String,
    @SerializedName("token") val token: String
)

data class RefreshTokenRequest(
    @SerializedName("refresh_token") val refreshToken: String
)

data class EmailAuthRequest(
    @SerializedName("email") val email: String,
    @SerializedName("password") val password: String
)

data class RegisterRequest(
    @SerializedName("email") val email: String,
    @SerializedName("password") val password: String,
    @SerializedName("first_name") val firstName: String = "",
    @SerializedName("last_name") val lastName: String = "",
    @SerializedName("phone") val phone: String = ""
)

data class SupabaseUser(
    @SerializedName("id") val id: String,
    @SerializedName("email") val email: String?,
    @SerializedName("phone") val phone: String?,
    @SerializedName("user_metadata") val userMetadata: Map<String, Any>?,
    @SerializedName("app_metadata") val appMetadata: Map<String, Any>?,
    @SerializedName("created_at") val createdAt: String?
)

data class AuthSessionResponse(
    @SerializedName("access_token") val accessToken: String? = null,
    @SerializedName("refresh_token") val refreshToken: String? = null,
    @SerializedName("token_type") val tokenType: String? = null,
    @SerializedName("expires_in") val expiresIn: Long? = null,
    @SerializedName("expires_at") val expiresAt: Long? = null,
    @SerializedName("user") val user: SupabaseUser? = null
)

interface SupabaseAuthService {

    @POST("otp")
    suspend fun sendOtp(
        @Header("apikey") apiKey: String = SUPABASE_ANON_KEY,
        @Body request: OtpRequest
    ): Response<Unit>

    @POST("verify")
    suspend fun verifyOtp(
        @Header("apikey") apiKey: String = SUPABASE_ANON_KEY,
        @Body request: VerifyOtpRequest
    ): Response<AuthSessionResponse>

    @POST("token?grant_type=password")
    suspend fun signInWithEmail(
        @Header("apikey") apiKey: String = SUPABASE_ANON_KEY,
        @Body request: EmailAuthRequest
    ): Response<AuthSessionResponse>

    @POST("signup")
    suspend fun signUpWithEmail(
        @Header("apikey") apiKey: String = SUPABASE_ANON_KEY,
        @Body request: EmailAuthRequest
    ): Response<AuthSessionResponse>

    @POST("token?grant_type=refresh_token")
    suspend fun refreshToken(
        @Header("apikey") apiKey: String = SUPABASE_ANON_KEY,
        @Body request: RefreshTokenRequest
    ): Response<AuthSessionResponse>

    @POST("logout")
    suspend fun logout(
        @Header("apikey") apiKey: String = SUPABASE_ANON_KEY,
        @Header("Authorization") bearerToken: String
    ): Response<Unit>

    @GET("user")
    suspend fun getUser(
        @Header("apikey") apiKey: String = SUPABASE_ANON_KEY,
        @Header("Authorization") bearerToken: String
    ): Response<SupabaseUser>

    companion object {
        const val SUPABASE_URL = "https://kjcjjgsqarjavsccnzlr.supabase.co"
        const val SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtqY2pqZ3NxYXJqYXZzY2NuemxyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODcwNzA4NDUsImV4cCI6MjEwMjY0Njg0NX0.70oQrA2PvzUz7nZkNVBEJNMjrGBr4h4CUocQ4gvOS5U"
        const val AUTH_BASE_URL = "$SUPABASE_URL/auth/v1/"

        fun create(): SupabaseAuthService {
            val client = OkHttpClient.Builder().build()
            return Retrofit.Builder()
                .baseUrl(AUTH_BASE_URL)
                .client(client)
                .addConverterFactory(GsonConverterFactory.create())
                .build()
                .create(SupabaseAuthService::class.java)
        }
    }
}
