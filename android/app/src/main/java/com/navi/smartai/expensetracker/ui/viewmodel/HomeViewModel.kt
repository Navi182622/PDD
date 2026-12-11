package com.navi.smartai.expensetracker.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.navi.smartai.expensetracker.data.model.AIInsight
import com.navi.smartai.expensetracker.data.model.BudgetSummary
import com.navi.smartai.expensetracker.data.model.Transaction
import com.navi.smartai.expensetracker.data.network.NetworkNotification
import com.navi.smartai.expensetracker.data.repository.ExpenseRepository
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import java.util.Calendar

data class HomeUiState(
    val greeting: String = "Good morning \uD83D\uDC4B",
    val userName: String = "",
    val currency: String = "INR",
    val budgetSummary: BudgetSummary = BudgetSummary(),
    val recentTransactions: List<Transaction> = emptyList(),
    val aiInsights: List<AIInsight> = emptyList(),
    val notifications: List<NetworkNotification> = emptyList(),
    val unreadNotificationCount: Int = 0
)

class HomeViewModel(
    private val repository: ExpenseRepository = ExpenseRepository.getInstance()
) : ViewModel() {

    val uiState: StateFlow<HomeUiState> = combine(
        repository.budgetSummary,
        repository.transactions,
        repository.aiInsights,
        repository.userProfile,
        repository.notifications
    ) { budget, transactions, insights, profile, notifications ->
        HomeUiState(
            greeting = getTimeBasedGreeting(),
            userName = profile.name.ifBlank { profile.email.substringBefore("@") },
            currency = profile.currency.ifBlank { "INR" },
            budgetSummary = budget,
            recentTransactions = transactions.take(4),
            aiInsights = insights,
            notifications = notifications,
            unreadNotificationCount = notifications.count { !it.isRead }
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = HomeUiState()
    )

    fun markNotificationRead(id: String) {
        repository.markNotificationRead(id)
    }

    fun markAllNotificationsRead() {
        repository.markAllNotificationsRead()
    }

    fun deleteNotification(id: String) {
        repository.deleteNotification(id)
    }

    fun refreshData() {
        repository.refreshFromNetwork()
    }

    private fun getTimeBasedGreeting(): String {
        return when (Calendar.getInstance().get(Calendar.HOUR_OF_DAY)) {
            in 5..11 -> "Good morning \uD83C\uDF1E"
            in 12..16 -> "Good afternoon \uD83D\uDC4B"
            in 17..20 -> "Good evening \uD83C\uDF07"
            else -> "Good night \uD83C\uDF19"
        }
    }
}
