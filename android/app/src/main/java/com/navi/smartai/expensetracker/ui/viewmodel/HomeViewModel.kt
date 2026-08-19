package com.navi.smartai.expensetracker.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.navi.smartai.expensetracker.data.model.AIInsight
import com.navi.smartai.expensetracker.data.model.BudgetSummary
import com.navi.smartai.expensetracker.data.model.Transaction
import com.navi.smartai.expensetracker.data.repository.ExpenseRepository
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn

data class HomeUiState(
    val greeting: String = "Good morning 👋",
    val budgetSummary: BudgetSummary = BudgetSummary(),
    val recentTransactions: List<Transaction> = emptyList(),
    val aiInsights: List<AIInsight> = emptyList()
)

class HomeViewModel(
    private val repository: ExpenseRepository = ExpenseRepository.getInstance()
) : ViewModel() {

    val uiState: StateFlow<HomeUiState> = combine(
        repository.budgetSummary,
        repository.transactions,
        repository.aiInsights
    ) { budget, transactions, insights ->
        HomeUiState(
            greeting = "Good morning 👋",
            budgetSummary = budget,
            recentTransactions = transactions.take(4),
            aiInsights = insights
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = HomeUiState()
    )
}
