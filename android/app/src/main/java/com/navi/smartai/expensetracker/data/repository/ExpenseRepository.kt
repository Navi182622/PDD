package com.navi.smartai.expensetracker.data.repository

import com.navi.smartai.expensetracker.data.model.*
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.util.UUID

/**
 * Repository serving sample UI data for visual development.
 * Clearly separated from future backend API and database integration.
 */
class ExpenseRepository private constructor() {

    private val _transactions = MutableStateFlow(getSampleTransactions())
    val transactions: StateFlow<List<Transaction>> = _transactions.asStateFlow()

    private val _budgetSummary = MutableStateFlow(
        BudgetSummary(
            totalBalance = 48250.0,
            totalIncome = 65000.0,
            totalExpenses = 16750.0,
            budgetLimit = 20000.0
        )
    )
    val budgetSummary: StateFlow<BudgetSummary> = _budgetSummary.asStateFlow()

    private val _aiInsights = MutableStateFlow(
        listOf(
            AIInsight(
                id = "1",
                title = "AI Insight",
                message = "You spent more on Food this month compared with last month.",
                timestamp = "Today, 10:30 AM"
            )
        )
    )
    val aiInsights: StateFlow<List<AIInsight>> = _aiInsights.asStateFlow()

    private val _userProfile = MutableStateFlow(UserProfile())
    val userProfile: StateFlow<UserProfile> = _userProfile.asStateFlow()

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

    fun deleteTransaction(id: String) {
        _transactions.update { current -> current.filterNot { it.id == id } }
        recalculateTotals()
    }

    fun updateThemeMode(themeMode: AppThemeMode) {
        _userProfile.update { it.copy(themeMode = themeMode) }
    }

    fun updateNotifications(enabled: Boolean) {
        _userProfile.update { it.copy(notificationsEnabled = enabled) }
    }

    private fun recalculateTotals() {
        val list = _transactions.value
        val income = list.filter { it.type == TransactionType.INCOME }.sumOf { it.amount }
        val expense = list.filter { it.type == TransactionType.EXPENSE }.sumOf { it.amount }
        _budgetSummary.update {
            it.copy(
                totalIncome = income,
                totalExpenses = expense,
                totalBalance = 48250.0 + (income - 65000.0) - (expense - 16750.0)
            )
        }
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
                    title = "Food",
                    merchant = "Swiggy / Restaurant",
                    amount = 450.0,
                    type = TransactionType.EXPENSE,
                    category = ExpenseCategory.FOOD,
                    paymentMethod = PaymentMethod.UPI,
                    date = "Today, 1:15 PM",
                    description = "Lunch with team"
                ),
                Transaction(
                    id = "2",
                    title = "Transport",
                    merchant = "Uber / Metro",
                    amount = 320.0,
                    type = TransactionType.EXPENSE,
                    category = ExpenseCategory.TRANSPORT,
                    paymentMethod = PaymentMethod.CARD,
                    date = "Today, 9:00 AM",
                    description = "Office commute"
                ),
                Transaction(
                    id = "3",
                    title = "Salary",
                    merchant = "Acme Corp Tech",
                    amount = 50000.0,
                    type = TransactionType.INCOME,
                    category = ExpenseCategory.SALARY,
                    paymentMethod = PaymentMethod.BANK_TRANSFER,
                    date = "Yesterday",
                    description = "Monthly Salary Credit"
                ),
                Transaction(
                    id = "4",
                    title = "Shopping",
                    merchant = "Amazon India",
                    amount = 1200.0,
                    type = TransactionType.EXPENSE,
                    category = ExpenseCategory.SHOPPING,
                    paymentMethod = PaymentMethod.UPI,
                    date = "18 Aug 2026",
                    description = "Wireless Earbuds"
                ),
                Transaction(
                    id = "5",
                    title = "Electricity Bill",
                    merchant = "BESCOM",
                    amount = 2450.0,
                    type = TransactionType.EXPENSE,
                    category = ExpenseCategory.BILLS,
                    paymentMethod = PaymentMethod.UPI,
                    date = "15 Aug 2026",
                    description = "Monthly Electricity Utility"
                ),
                Transaction(
                    id = "6",
                    title = "Cinema & Snacks",
                    merchant = "PVR Cinemas",
                    amount = 1100.0,
                    type = TransactionType.EXPENSE,
                    category = ExpenseCategory.ENTERTAINMENT,
                    paymentMethod = PaymentMethod.CARD,
                    date = "12 Aug 2026",
                    description = "Weekend Movie"
                )
            )
        }
    }
}
