package com.navi.smartai.expensetracker.data.network

import com.google.gson.annotations.SerializedName
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.*

data class ApiResponse<T>(
    @SerializedName("success") val success: Boolean,
    @SerializedName("data") val data: T?,
    @SerializedName("message") val message: String?
)

data class NetworkTransaction(
    @SerializedName("id") val id: String,
    @SerializedName("user_id") val userId: String?,
    @SerializedName("amount") val amount: Double,
    @SerializedName("type") val type: String,
    @SerializedName("description") val description: String?,
    @SerializedName("merchant") val merchant: String?,
    @SerializedName("date") val date: String?,
    @SerializedName("transaction_date") val transactionDate: String?,
    @SerializedName("category") val category: NetworkCategory?
)

data class NetworkCategory(
    @SerializedName("id") val id: String?,
    @SerializedName("name") val name: String?,
    @SerializedName("type") val type: String?,
    @SerializedName("icon") val icon: String?
)

data class NetworkDashboardData(
    @SerializedName("totalBalance") val totalBalance: Double,
    @SerializedName("monthlyIncome") val monthlyIncome: Double,
    @SerializedName("monthlyExpense") val monthlyExpense: Double,
    @SerializedName("activeBudgetsCount") val activeBudgetsCount: Int,
    @SerializedName("recentTransactions") val recentTransactions: List<NetworkTransaction>?
)

data class NetworkProfile(
    @SerializedName("id") val id: String,
    @SerializedName("email") val email: String?,
    @SerializedName("full_name") val fullName: String?,
    @SerializedName("phone") val phone: String?,
    @SerializedName("currency") val currency: String?
)

data class NetworkAiInsight(
    @SerializedName("id") val id: String,
    @SerializedName("title") val title: String,
    @SerializedName("message") val message: String,
    @SerializedName("timestamp") val timestamp: String?
)

data class NetworkOcrResult(
    @SerializedName("amount") val amount: Double?,
    @SerializedName("merchant") val merchant: String?,
    @SerializedName("date") val date: String?,
    @SerializedName("suggested_category") val suggestedCategory: String?
)

data class CreateTransactionPayload(
    @SerializedName("amount") val amount: Double,
    @SerializedName("type") val type: String,
    @SerializedName("description") val description: String,
    @SerializedName("merchant") val merchant: String,
    @SerializedName("date") val date: String
)

interface ApiService {
    @GET("health")
    suspend fun getHealth(): Response<ApiResponse<Map<String, String>>>

    @GET("dashboard")
    suspend fun getDashboard(): Response<ApiResponse<NetworkDashboardData>>

    @GET("transactions")
    suspend fun getTransactions(): Response<ApiResponse<List<NetworkTransaction>>>

    @POST("transactions")
    suspend fun createTransaction(@Body payload: CreateTransactionPayload): Response<ApiResponse<NetworkTransaction>>

    @DELETE("transactions/{id}")
    suspend fun deleteTransaction(@Path("id") id: String): Response<ApiResponse<Unit>>

    @GET("profile")
    suspend fun getProfile(): Response<ApiResponse<NetworkProfile>>

    @PUT("profile")
    suspend fun updateProfile(@Body updates: Map<String, String>): Response<ApiResponse<NetworkProfile>>

    @GET("ai/insights")
    suspend fun getAiInsights(): Response<ApiResponse<List<NetworkAiInsight>>>

    @Multipart
    @POST("ocr/process")
    suspend fun processReceipt(
        @Part receipt: MultipartBody.Part
    ): Response<ApiResponse<NetworkOcrResult>>

    companion object {
        private const val BASE_URL = "http://10.0.2.2:5000/api/v1/"

        fun create(sessionManager: SessionManager? = null): ApiService {
            val sm = sessionManager ?: SessionManager.get()
            val okHttpClientBuilder = OkHttpClient.Builder()

            if (sm != null) {
                okHttpClientBuilder.addInterceptor(AuthInterceptor(sm))
                okHttpClientBuilder.authenticator(TokenAuthenticator(sm))
            }

            return Retrofit.Builder()
                .baseUrl(BASE_URL)
                .client(okHttpClientBuilder.build())
                .addConverterFactory(GsonConverterFactory.create())
                .build()
                .create(ApiService::class.java)
        }
    }
}

