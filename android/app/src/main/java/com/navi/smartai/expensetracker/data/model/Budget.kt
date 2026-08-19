package com.navi.smartai.expensetracker.data.model

data class BudgetSummary(
    val totalBalance: Double = 48250.0,
    val totalIncome: Double = 65000.0,
    val totalExpenses: Double = 16750.0,
    val budgetLimit: Double = 20000.0
) {
    val budgetProgress: Float
        get() = if (budgetLimit > 0) (totalExpenses / budgetLimit).toFloat().coerceIn(0f, 1f) else 0f
    
    val savings: Double
        get() = totalIncome - totalExpenses
}

data class CategoryBreakdown(
    val category: ExpenseCategory,
    val amount: Double,
    val percentage: Float
)

data class AIInsight(
    val id: String,
    val title: String = "AI Insight",
    val message: String,
    val timestamp: String = "Just now"
)
