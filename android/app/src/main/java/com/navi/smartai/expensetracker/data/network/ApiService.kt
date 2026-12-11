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
    @SerializedName("payment_method") val paymentMethod: String?,
    @SerializedName("date") val date: String?,
    @SerializedName("transaction_date") val transactionDate: String?,
    @SerializedName("category") val category: NetworkCategory?,
    @SerializedName("category_id") val categoryId: String?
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
    @SerializedName("totalBudget") val totalBudget: Double = 0.0,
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

data class NetworkVoiceResult(
    @SerializedName("amount") val amount: Double?,
    @SerializedName("type") val type: String?,
    @SerializedName("category") val category: String?,
    @SerializedName("merchant") val merchant: String?,
    @SerializedName("description") val description: String?,
    @SerializedName("confidence") val confidence: Double?
)

data class NetworkNotification(
    @SerializedName("id") val id: String,
    @SerializedName("type") val type: String,
    @SerializedName("title") val title: String,
    @SerializedName("message") val message: String,
    @SerializedName("is_read") val isRead: Boolean,
    @SerializedName("created_at") val createdAt: String?
)

data class NetworkNotificationPrefs(
    @SerializedName("email_notifications") val emailNotifications: Boolean,
    @SerializedName("push_notifications") val pushNotifications: Boolean,
    @SerializedName("budget_alerts") val budgetAlerts: Boolean,
    @SerializedName("theme") val theme: String?
)

data class CreateTransactionPayload(
    @SerializedName("amount") val amount: Double,
    @SerializedName("type") val type: String,
    @SerializedName("description") val description: String,
    @SerializedName("merchant") val merchant: String,
    @SerializedName("date") val date: String,
    @SerializedName("category_id") val categoryId: String? = null,
    @SerializedName("payment_method") val paymentMethod: String? = null
)

data class UpdateTransactionPayload(
    @SerializedName("amount") val amount: Double? = null,
    @SerializedName("type") val type: String? = null,
    @SerializedName("description") val description: String? = null,
    @SerializedName("merchant") val merchant: String? = null,
    @SerializedName("date") val date: String? = null,
    @SerializedName("category_id") val categoryId: String? = null,
    @SerializedName("payment_method") val paymentMethod: String? = null
)

data class NetworkBudget(
    @SerializedName("id") val id: String,
    @SerializedName("category_id") val categoryId: String?,
    @SerializedName("amount") val amount: Double,
    @SerializedName("month") val month: Int,
    @SerializedName("year") val year: Int,
    @SerializedName("categories") val categories: NetworkCategory? = null
)

data class NetworkGoal(
    @SerializedName("id") val id: String,
    @SerializedName("name") val name: String,
    @SerializedName("description") val description: String? = null,
    @SerializedName("target_amount") val targetAmount: Double,
    @SerializedName("current_amount") val currentAmount: Double = 0.0,
    @SerializedName("deadline") val deadline: String? = null,
    @SerializedName("icon") val icon: String? = "🎯",
    @SerializedName("color") val color: String? = "#6366f1",
    @SerializedName("is_completed") val isCompleted: Boolean = false
)

data class NetworkSubscription(
    @SerializedName("id") val id: String,
    @SerializedName("name") val name: String,
    @SerializedName("amount") val amount: Double,
    @SerializedName("billing_cycle") val billingCycle: String = "monthly",
    @SerializedName("next_billing_date") val nextBillingDate: String,
    @SerializedName("category") val category: String? = null,
    @SerializedName("is_active") val isActive: Boolean = true
)

data class NetworkHealthData(
    @SerializedName("score") val score: Int = 0,
    @SerializedName("grade") val grade: String? = null,
    @SerializedName("summary") val summary: String? = null,
    @SerializedName("breakdown") val breakdown: Map<String, Any>? = null,
    @SerializedName("recommendations") val recommendations: List<String>? = null
)

data class NetworkAiChatResponse(
    @SerializedName("reply") val reply: String? = null,
    @SerializedName("response") val response: String? = null,
    @SerializedName("message") val message: String? = null
)

data class NetworkWhatIfProjection(
    @SerializedName("monthlyIncome") val monthlyIncome: Double = 0.0,
    @SerializedName("monthlyExpense") val monthlyExpense: Double = 0.0,
    @SerializedName("monthlySavings") val monthlySavings: Double = 0.0,
    @SerializedName("projectedSavings") val projectedSavings: Double = 0.0
)

data class NetworkGoalImpact(
    @SerializedName("goal_name") val goalName: String = "",
    @SerializedName("current_months_to_complete") val currentMonths: Int? = null,
    @SerializedName("projected_months_to_complete") val projectedMonths: Int? = null,
    @SerializedName("months_saved") val monthsSaved: Int = 0,
    @SerializedName("months_delayed") val monthsDelayed: Int = 0
)

data class NetworkWhatIfResponse(
    @SerializedName("scenario") val scenario: String? = null,
    @SerializedName("description") val description: String? = null,
    @SerializedName("duration_months") val durationMonths: Int = 12,
    @SerializedName("current") val current: NetworkWhatIfProjection? = null,
    @SerializedName("projected") val projected: NetworkWhatIfProjection? = null,
    @SerializedName("difference") val difference: NetworkWhatIfProjection? = null,
    @SerializedName("goal_impacts") val goalImpacts: List<NetworkGoalImpact>? = null
)

interface ApiService {
    @GET("health")
    suspend fun getHealth(): Response<ApiResponse<Map<String, String>>>

    @POST("auth/register")
    suspend fun registerWithEmail(@Body request: RegisterRequest): Response<ApiResponse<Map<String, Any>>>

    @GET("dashboard")
    suspend fun getDashboard(): Response<ApiResponse<NetworkDashboardData>>

    @GET("transactions")
    suspend fun getTransactions(): Response<ApiResponse<List<NetworkTransaction>>>

    @POST("transactions")
    suspend fun createTransaction(@Body payload: CreateTransactionPayload): Response<ApiResponse<NetworkTransaction>>

    @PUT("transactions/{id}")
    suspend fun updateTransaction(
        @Path("id") id: String,
        @Body payload: UpdateTransactionPayload
    ): Response<ApiResponse<NetworkTransaction>>

    @DELETE("transactions/{id}")
    suspend fun deleteTransaction(@Path("id") id: String): Response<ApiResponse<Unit>>

    @GET("categories")
    suspend fun getCategories(): Response<ApiResponse<List<NetworkCategory>>>

    @GET("profile")
    suspend fun getProfile(): Response<ApiResponse<NetworkProfile>>

    @PUT("profile")
    suspend fun updateProfile(@Body updates: Map<String, String>): Response<ApiResponse<NetworkProfile>>

    @GET("ai/insights")
    suspend fun getAiInsights(): Response<ApiResponse<List<NetworkAiInsight>>>

    @GET("notifications")
    suspend fun getNotifications(): Response<ApiResponse<List<NetworkNotification>>>

    @PUT("notifications/{id}/read")
    suspend fun markNotificationRead(@Path("id") id: String): Response<ApiResponse<Unit>>

    @PUT("notifications/mark-all-read")
    suspend fun markAllNotificationsRead(): Response<ApiResponse<Unit>>

    @DELETE("notifications/{id}")
    suspend fun deleteNotification(@Path("id") id: String): Response<ApiResponse<Unit>>

    @GET("notifications/preferences")
    suspend fun getNotificationPreferences(): Response<ApiResponse<NetworkNotificationPrefs>>

    @PUT("notifications/preferences")
    suspend fun updateNotificationPreferences(@Body prefs: Map<String, Any>): Response<ApiResponse<NetworkNotificationPrefs>>

    @Multipart
    @POST("ocr/process")
    suspend fun processReceipt(
        @Part receipt: MultipartBody.Part
    ): Response<ApiResponse<NetworkOcrResult>>

    @POST("voice/parse")
    suspend fun parseVoice(@Body body: Map<String, String>): Response<ApiResponse<NetworkVoiceResult>>

    @GET("budgets")
    suspend fun getBudgets(): Response<ApiResponse<List<NetworkBudget>>>

    @POST("budgets")
    suspend fun createBudget(@Body body: Map<String, Any>): Response<ApiResponse<NetworkBudget>>

    @DELETE("budgets/{id}")
    suspend fun deleteBudget(@Path("id") id: String): Response<ApiResponse<Unit>>

    @GET("goals")
    suspend fun getGoals(): Response<ApiResponse<List<NetworkGoal>>>

    @POST("goals")
    suspend fun createGoal(@Body body: Map<String, Any>): Response<ApiResponse<NetworkGoal>>

    @PUT("goals/{id}")
    suspend fun updateGoal(@Path("id") id: String, @Body body: Map<String, Any>): Response<ApiResponse<NetworkGoal>>

    @DELETE("goals/{id}")
    suspend fun deleteGoal(@Path("id") id: String): Response<ApiResponse<Unit>>

    @GET("subscriptions")
    suspend fun getSubscriptions(): Response<ApiResponse<List<NetworkSubscription>>>

    @POST("subscriptions")
    suspend fun createSubscription(@Body body: Map<String, Any>): Response<ApiResponse<NetworkSubscription>>

    @DELETE("subscriptions/{id}")
    suspend fun deleteSubscription(@Path("id") id: String): Response<ApiResponse<Unit>>

    @GET("financial-health")
    suspend fun getFinancialHealth(): Response<ApiResponse<NetworkHealthData>>

    @POST("ai/chat")
    suspend fun chatWithAi(@Body body: Map<String, String>): Response<ApiResponse<NetworkAiChatResponse>>

    @POST("whatif")
    suspend fun runWhatIf(@Body body: Map<String, Any>): Response<ApiResponse<NetworkWhatIfResponse>>

    companion object {

        fun create(sessionManager: SessionManager? = null): ApiService {
            val sm = sessionManager ?: SessionManager.get()
            val okHttpClientBuilder = OkHttpClient.Builder()

            if (sm != null) {
                okHttpClientBuilder.addInterceptor(AuthInterceptor(sm))
                okHttpClientBuilder.authenticator(TokenAuthenticator(sm))
            }

            return Retrofit.Builder()
                .baseUrl(ApiConfig.baseUrl)
                .client(okHttpClientBuilder.build())
                .addConverterFactory(GsonConverterFactory.create())
                .build()
                .create(ApiService::class.java)
        }
    }
}

