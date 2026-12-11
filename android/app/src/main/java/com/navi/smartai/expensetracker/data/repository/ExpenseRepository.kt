package com.navi.smartai.expensetracker.data.repository

import com.navi.smartai.expensetracker.data.model.*
import com.navi.smartai.expensetracker.data.network.ApiService
import com.navi.smartai.expensetracker.data.network.CreateTransactionPayload
import com.navi.smartai.expensetracker.data.network.UpdateTransactionPayload
import com.navi.smartai.expensetracker.data.network.NetworkCategory
import com.navi.smartai.expensetracker.data.network.NetworkTransaction
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import java.util.UUID

class ExpenseRepository private constructor() {

    private val apiService = ApiService.create()
    private val scope = CoroutineScope(Dispatchers.IO)

    private val _transactions = MutableStateFlow<List<Transaction>>(emptyList())
    val transactions: StateFlow<List<Transaction>> = _transactions.asStateFlow()

    private val _budgetSummary = MutableStateFlow(
        BudgetSummary(
            totalBalance = 0.0,
            totalIncome = 0.0,
            totalExpenses = 0.0,
            budgetLimit = 20000.0
        )
    )
    val budgetSummary: StateFlow<BudgetSummary> = _budgetSummary.asStateFlow()

    private val _aiInsights = MutableStateFlow(
        listOf(
            AIInsight(
                id = "1",
                title = "AI Insight",
                message = "You spent 40% of your budget on Food & Dining this month.",
                timestamp = "Today, 10:30 AM"
            )
        )
    )
    val aiInsights: StateFlow<List<AIInsight>> = _aiInsights.asStateFlow()

    private val _userProfile = MutableStateFlow(UserProfile())
    val userProfile: StateFlow<UserProfile> = _userProfile.asStateFlow()

    // Dynamic categories fetched from backend — exposed so AddTransactionViewModel can read them
    private val _apiCategories = MutableStateFlow<List<NetworkCategory>>(emptyList())
    val apiCategories: StateFlow<List<NetworkCategory>> = _apiCategories.asStateFlow()

    // Notifications from backend
    private val _notifications = MutableStateFlow<List<com.navi.smartai.expensetracker.data.network.NetworkNotification>>(emptyList())
    val notifications: StateFlow<List<com.navi.smartai.expensetracker.data.network.NetworkNotification>> = _notifications.asStateFlow()

    init {
        refreshFromNetwork()
        startPeriodicSync()
    }

    private fun startPeriodicSync() {
        scope.launch {
            while (isActive) {
                delay(15_000L)
                if (com.navi.smartai.expensetracker.data.network.SessionManager.get()?.getAccessTokenSync() != null) {
                    refreshFromNetwork()
                }
            }
        }
    }

    fun refreshFromNetwork() {
        scope.launch {
            try {
                // 1. Dashboard data
                val dashboardRes = apiService.getDashboard()
                if (dashboardRes.isSuccessful && dashboardRes.body()?.success == true) {
                    val data = dashboardRes.body()?.data
                    if (data != null) {
                        _budgetSummary.update {
                            it.copy(
                                totalBalance = data.totalBalance,
                                totalIncome = data.monthlyIncome,
                                totalExpenses = data.monthlyExpense,
                                budgetLimit = if (data.totalBudget > 0) data.totalBudget else it.budgetLimit
                            )
                        }
                    }
                }

                // 2. All transactions
                val txRes = apiService.getTransactions()
                if (txRes.isSuccessful && txRes.body()?.success == true) {
                    val networkList = txRes.body()?.data ?: emptyList()
                    val mappedList = networkList.map { mapNetworkToUi(it) }
                    _transactions.value = mappedList
                }

                // 3. Profile
                val profileRes = apiService.getProfile()
                if (profileRes.isSuccessful && profileRes.body()?.success == true) {
                    val p = profileRes.body()?.data
                    if (p != null) {
                        _userProfile.update {
                            it.copy(
                                name = p.fullName ?: it.name,
                                email = p.email ?: it.email,
                                phoneNumber = p.phone ?: it.phoneNumber,
                                currency = p.currency ?: it.currency
                            )
                        }
                    }
                }

                // 4. AI insights
                val aiRes = apiService.getAiInsights()
                if (aiRes.isSuccessful && aiRes.body()?.success == true) {
                    val aiList = aiRes.body()?.data ?: emptyList()
                    if (aiList.isNotEmpty()) {
                        _aiInsights.value = aiList.map {
                            AIInsight(
                                id = it.id,
                                title = it.title,
                                message = it.message,
                                timestamp = it.timestamp ?: "Just now"
                            )
                        }
                    }
                }

                // 5. Categories from backend (replaces hardcoded enums in UI)
                val catRes = apiService.getCategories()
                if (catRes.isSuccessful && catRes.body()?.success == true) {
                    val cats = catRes.body()?.data ?: emptyList()
                    if (cats.isNotEmpty()) {
                        _apiCategories.value = cats
                    }
                }

                // 6. Notifications
                val notifRes = apiService.getNotifications()
                if (notifRes.isSuccessful && notifRes.body()?.success == true) {
                    _notifications.value = notifRes.body()?.data ?: emptyList()
                }

            } catch (e: Exception) {
                // Fallback to sample data if offline
                if (_transactions.value.isEmpty()) {
                    _transactions.value = getSampleTransactions()
                    recalculateTotals()
                }
            }
        }
    }

    fun addTransaction(
        title: String,
        merchant: String,
        amount: Double,
        type: TransactionType,
        category: ExpenseCategory,
        paymentMethod: PaymentMethod?,
        date: String,
        description: String,
        categoryId: String? = null
    ) {
        val payloadType = if (type == TransactionType.INCOME) "income" else "expense"
        val payloadDate = if (date.contains("-")) date else java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
        val paymentMethodStr = when (paymentMethod) {
            PaymentMethod.UPI -> "upi"
            PaymentMethod.CASH -> "cash"
            PaymentMethod.CARD -> "card"
            PaymentMethod.BANK_TRANSFER -> "bank_transfer"
            null -> null
        }

        scope.launch {
            try {
                apiService.createTransaction(
                    CreateTransactionPayload(
                        amount = amount,
                        type = payloadType,
                        description = description.ifEmpty { title },
                        merchant = merchant,
                        date = payloadDate,
                        categoryId = categoryId,
                        paymentMethod = paymentMethodStr
                    )
                )
                refreshFromNetwork()
            } catch (e: Exception) {
                val newTx = Transaction(
                    id = UUID.randomUUID().toString(),
                    title = title,
                    merchant = merchant,
                    amount = amount,
                    type = type,
                    category = category,
                    paymentMethod = paymentMethod,
                    date = date,
                    description = description
                )
                _transactions.update { listOf(newTx) + it }
                recalculateTotals()
            }
        }
    }

    fun deleteTransaction(id: String) {
        scope.launch {
            try {
                apiService.deleteTransaction(id)
                refreshFromNetwork()
            } catch (e: Exception) {
                _transactions.update { current -> current.filterNot { it.id == id } }
                recalculateTotals()
            }
        }
    }

    fun editTransaction(
        id: String,
        title: String,
        merchant: String,
        amount: Double,
        type: TransactionType,
        category: ExpenseCategory,
        paymentMethod: PaymentMethod?,
        date: String,
        description: String,
        categoryId: String? = null
    ) {
        val payloadType = if (type == TransactionType.INCOME) "income" else "expense"
        val payloadDate = if (date.contains("-")) date else java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
        val paymentMethodStr = when (paymentMethod) {
            PaymentMethod.UPI -> "upi"
            PaymentMethod.CASH -> "cash"
            PaymentMethod.CARD -> "card"
            PaymentMethod.BANK_TRANSFER -> "bank_transfer"
            null -> null
        }

        scope.launch {
            try {
                apiService.updateTransaction(
                    id,
                    UpdateTransactionPayload(
                        amount = amount,
                        type = payloadType,
                        description = description.ifEmpty { title },
                        merchant = merchant,
                        date = payloadDate,
                        categoryId = categoryId,
                        paymentMethod = paymentMethodStr
                    )
                )
                refreshFromNetwork()
            } catch (e: Exception) {
                // Optimistic local update on network failure
                _transactions.update { current ->
                    current.map { tx ->
                        if (tx.id == id) tx.copy(
                            title = title, merchant = merchant, amount = amount,
                            type = type, category = category,
                            paymentMethod = paymentMethod, date = date, description = description
                        ) else tx
                    }
                }
                recalculateTotals()
            }
        }
    }

    fun markNotificationRead(id: String) {
        scope.launch {
            try {
                apiService.markNotificationRead(id)
                _notifications.update { list -> list.map { if (it.id == id) it.copy(isRead = true) else it } }
            } catch (_: Exception) { }
        }
    }

    fun markAllNotificationsRead() {
        scope.launch {
            try {
                apiService.markAllNotificationsRead()
                _notifications.update { list -> list.map { it.copy(isRead = true) } }
            } catch (_: Exception) {
                // Optimistic local mark-all-read
                _notifications.update { list -> list.map { it.copy(isRead = true) } }
            }
        }
    }

    fun deleteNotification(id: String) {
        scope.launch {
            try {
                apiService.deleteNotification(id)
                _notifications.update { list -> list.filterNot { it.id == id } }
            } catch (_: Exception) {
                _notifications.update { list -> list.filterNot { it.id == id } }
            }
        }
    }

    fun updateThemeMode(themeMode: AppThemeMode) {
        _userProfile.update { it.copy(themeMode = themeMode) }
    }

    fun updateNotifications(enabled: Boolean) {
        _userProfile.update { it.copy(notificationsEnabled = enabled) }
        // Persist to backend
        scope.launch {
            try {
                apiService.updateNotificationPreferences(
                    mapOf("push_notifications" to enabled, "budget_alerts" to enabled)
                )
            } catch (_: Exception) { }
        }
    }

    fun updateCurrency(currency: String) {
        _userProfile.update { it.copy(currency = currency) }
        // Persist currency to backend profile
        scope.launch {
            try {
                apiService.updateProfile(mapOf("currency" to currency))
            } catch (_: Exception) { }
        }
    }

    suspend fun updateProfileDetails(name: String, phone: String) {
        val updates = buildMap<String, String> {
            if (name.isNotBlank()) put("full_name", name)
            if (phone.isNotBlank()) put("phone", phone)
        }
        if (updates.isEmpty()) return
        try {
            val res = apiService.updateProfile(updates)
            if (res.isSuccessful && res.body()?.success == true) {
                val p = res.body()?.data
                if (p != null) {
                    _userProfile.update {
                        it.copy(
                            name = p.fullName ?: it.name,
                            phoneNumber = p.phone ?: it.phoneNumber
                        )
                    }
                }
            }
        } catch (_: Exception) {
            // Optimistic local update
            _userProfile.update {
                it.copy(
                    name = name.ifBlank { it.name },
                    phoneNumber = phone.ifBlank { it.phoneNumber }
                )
            }
        }
    }

    private fun recalculateTotals() {
        val list = _transactions.value
        val income = list.filter { it.type == TransactionType.INCOME }.sumOf { it.amount }
        val expense = list.filter { it.type == TransactionType.EXPENSE }.sumOf { it.amount }
        _budgetSummary.update {
            it.copy(
                totalIncome = income,
                totalExpenses = expense,
                totalBalance = income - expense
            )
        }
    }

    private fun mapNetworkToUi(n: NetworkTransaction): Transaction {
        val uiType = if (n.type.lowercase(java.util.Locale.ROOT) == "income") TransactionType.INCOME else TransactionType.EXPENSE
        val catName = n.category?.name?.lowercase(java.util.Locale.ROOT) ?: ""
        val uiCat = when {
            catName.contains("food") || catName.contains("dining") || catName.contains("restaurant") -> ExpenseCategory.FOOD
            catName.contains("transport") || catName.contains("travel") || catName.contains("uber") || catName.contains("cab") -> ExpenseCategory.TRANSPORT
            catName.contains("shopping") || catName.contains("amazon") || catName.contains("fashion") -> ExpenseCategory.SHOPPING
            catName.contains("bill") || catName.contains("utility") || catName.contains("electric") -> ExpenseCategory.BILLS
            catName.contains("movie") || catName.contains("entertainment") || catName.contains("streaming") -> ExpenseCategory.ENTERTAINMENT
            catName.contains("salary") -> ExpenseCategory.SALARY
            catName.contains("freelance") -> ExpenseCategory.FREELANCE
            catName.contains("investment") || catName.contains("stocks") -> ExpenseCategory.INVESTMENT
            catName.contains("gift") -> ExpenseCategory.GIFT
            else -> ExpenseCategory.OTHER
        }

        // Map payment_method string from backend to PaymentMethod enum
        val uiPayment = when (n.paymentMethod?.lowercase(java.util.Locale.ROOT)) {
            "upi" -> PaymentMethod.UPI
            "cash" -> PaymentMethod.CASH
            "card", "credit_card", "debit_card" -> PaymentMethod.CARD
            "bank_transfer", "neft", "rtgs", "imps" -> PaymentMethod.BANK_TRANSFER
            else -> PaymentMethod.UPI  // default
        }

        return Transaction(
            id = n.id,
            title = n.description ?: n.merchant ?: "Transaction",
            merchant = n.merchant ?: "",
            amount = n.amount,
            type = uiType,
            category = uiCat,
            paymentMethod = uiPayment,
            date = n.transactionDate ?: n.date ?: "Today",
            description = n.description ?: ""
        )
    }

    companion object {
        @Volatile
        private var instance: ExpenseRepository? = null

        fun getInstance(): ExpenseRepository {
            return instance ?: synchronized(this) {
                instance ?: ExpenseRepository().also { instance = it }
            }
        }

        /**
         * Reset the singleton — call on user logout to clear all cached data.
         */
        fun resetInstance() {
            synchronized(this) {
                instance = null
            }
        }

        private fun getSampleTransactions(): List<Transaction> {
            return listOf(
                Transaction(
                    id = "1",
                    title = "Food & Dining",
                    merchant = "Swiggy / Restaurant",
                    amount = 450.0,
                    type = TransactionType.EXPENSE,
                    category = ExpenseCategory.FOOD,
                    paymentMethod = PaymentMethod.UPI,
                    date = "Today, 1:15 PM",
                    description = "Lunch with team"
                )
            )
        }
    }
}
