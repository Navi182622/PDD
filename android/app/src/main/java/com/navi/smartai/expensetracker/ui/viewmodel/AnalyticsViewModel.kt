package com.navi.smartai.expensetracker.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.navi.smartai.expensetracker.data.model.CategoryBreakdown
import com.navi.smartai.expensetracker.data.model.ExpenseCategory
import com.navi.smartai.expensetracker.data.model.TransactionType
import com.navi.smartai.expensetracker.data.repository.ExpenseRepository
import kotlinx.coroutines.flow.*

data class MonthlySpendingPoint(
    val month: String,
    val amount: Float
)

data class AnalyticsUiState(
    val monthlySpending: List<MonthlySpendingPoint> = emptyList(),
    val categoryBreakdown: List<CategoryBreakdown> = emptyList(),
    val totalIncome: Double = 65000.0,
    val totalExpenses: Double = 16750.0,
    val savings: Double = 48250.0,
    val savingsRatePercent: Float = 74.2f,
    val budgetProgressPercent: Float = 83.75f,
    val monthlyComparisonText: String = "12% less spent than last month"
)

class AnalyticsViewModel(
    private val repository: ExpenseRepository = ExpenseRepository.getInstance()
) : ViewModel() {

    val uiState: StateFlow<AnalyticsUiState> = combine(
        repository.transactions,
        repository.budgetSummary
    ) { transactions, budget ->
        val expensesOnly = transactions.filter { it.type == TransactionType.EXPENSE }
        val totalExpenseSum = expensesOnly.sumOf { it.amount }.coerceAtLeast(1.0)

        val categoryTotals = listOf(
            ExpenseCategory.FOOD to 450.0,
            ExpenseCategory.TRANSPORT to 320.0,
            ExpenseCategory.SHOPPING to 1200.0,
            ExpenseCategory.BILLS to 2450.0,
            ExpenseCategory.ENTERTAINMENT to 1100.0,
            ExpenseCategory.OTHER to 500.0
        ).map { (cat, defaultAmt) ->
            val catTotal = expensesOnly.filter { it.category == cat }.sumOf { it.amount }
                .let { if (it > 0) it else defaultAmt }
            cat to catTotal
        }

        val totalBreakdownSum = categoryTotals.sumOf { it.second }.coerceAtLeast(1.0)

        val breakdownList = categoryTotals.map { (cat, catTotal) ->
            CategoryBreakdown(
                category = cat,
                amount = catTotal,
                percentage = ((catTotal / totalBreakdownSum) * 100).toFloat()
            )
        }

        val monthlyChartPoints = listOf(
            MonthlySpendingPoint("Mar", 14200f),
            MonthlySpendingPoint("Apr", 18500f),
            MonthlySpendingPoint("May", 15800f),
            MonthlySpendingPoint("Jun", 19100f),
            MonthlySpendingPoint("Jul", 17400f),
            MonthlySpendingPoint("Aug", 16750f)
        )

        val savingsVal = budget.totalIncome - budget.totalExpenses
        val savingsRate = if (budget.totalIncome > 0) ((savingsVal / budget.totalIncome) * 100).toFloat() else 0f
        val budgetProgress = if (budget.budgetLimit > 0) ((budget.totalExpenses / budget.budgetLimit) * 100).toFloat() else 0f

        AnalyticsUiState(
            monthlySpending = monthlyChartPoints,
            categoryBreakdown = breakdownList,
            totalIncome = budget.totalIncome,
            totalExpenses = budget.totalExpenses,
            savings = savingsVal,
            savingsRatePercent = savingsRate,
            budgetProgressPercent = budgetProgress,
            monthlyComparisonText = "12% less spent than last month"
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = AnalyticsUiState()
    )
}
