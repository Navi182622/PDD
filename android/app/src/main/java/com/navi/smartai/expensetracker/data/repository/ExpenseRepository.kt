package com.navi.smartai.expensetracker.data.repository

import com.navi.smartai.expensetracker.data.model.*
import com.navi.smartai.expensetracker.data.network.ApiService
import com.navi.smartai.expensetracker.data.network.CreateTransactionPayload
import com.navi.smartai.expensetracker.data.network.NetworkTransaction
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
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

    init {
        refreshFromNetwork()
    }

    fun refreshFromNetwork() {
        scope.launch {
            try {
                val dashboardRes = apiService.getDashboard()
                if (dashboardRes.isSuccessful && dashboardRes.body()?.success == true) {
                    val data = dashboardRes.body()?.data
                    if (data != null) {
                        _budgetSummary.update {
                            it.copy(
                                totalBalance = data.totalBalance,
                                totalIncome = data.monthlyIncome,
                                totalExpenses = data.monthlyExpense
                            )
                        }
                    }
                }

                val txRes = apiService.getTransactions()
                if (txRes.isSuccessful && txRes.body()?.success == true) {
                    val networkList = txRes.body()?.data ?: emptyList()
                    val mappedList = networkList.map { mapNetworkToUi(it) }
                    _transactions.value = mappedList
                }

                val profileRes = apiService.getProfile()
                if (profileRes.isSuccessful && profileRes.body()?.success == true) {
                    val p = profileRes.body()?.data
                    if (p != null) {
                        _userProfile.update {
                            it.copy(
                                name = p.fullName ?: it.name,
                                email = p.email ?: it.email,
                                phoneNumber = p.phone ?: it.phoneNumber
                            )
                        }
                    }
                }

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
        description: String
    ) {
        val payloadType = if (type == TransactionType.INCOME) "income" else "expense"
        val payloadDate = if (date.contains("-")) date else java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date())
        
        scope.launch {
            try {
                apiService.createTransaction(
                    CreateTransactionPayload(
                        amount = amount,
                        type = payloadType,
                        description = description.ifEmpty { title },
                        merchant = merchant,
                        date = payloadDate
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

    fun updateThemeMode(themeMode: AppThemeMode) {
        _userProfile.update { it.copy(themeMode = themeMode) }
    }

    fun updateNotifications(enabled: Boolean) {
        _userProfile.update { it.copy(notificationsEnabled = enabled) }
    }

    fun updateCurrency(currency: String) {
        _userProfile.update { it.copy(currency = currency) }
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
            catName.contains("food") -> ExpenseCategory.FOOD
            catName.contains("transport") -> ExpenseCategory.TRANSPORT
            catName.contains("shopping") -> ExpenseCategory.SHOPPING
            catName.contains("bill") || catName.contains("utility") -> ExpenseCategory.BILLS
            catName.contains("movie") || catName.contains("entertainment") -> ExpenseCategory.ENTERTAINMENT
            catName.contains("salary") -> ExpenseCategory.SALARY
            catName.contains("freelance") -> ExpenseCategory.FREELANCE
            else -> ExpenseCategory.OTHER
        }

        return Transaction(
            id = n.id,
            title = n.description ?: n.merchant ?: "Transaction",
            merchant = n.merchant ?: "",
            amount = n.amount,
            type = uiType,
            category = uiCat,
            paymentMethod = PaymentMethod.UPI,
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
