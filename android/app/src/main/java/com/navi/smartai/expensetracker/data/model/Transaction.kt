package com.navi.smartai.expensetracker.data.model

enum class TransactionType {
    EXPENSE,
    INCOME
}

enum class ExpenseCategory(val displayName: String, val iconName: String) {
    FOOD("Food", "Fastfood"),
    TRANSPORT("Transport", "DirectionsCar"),
    SHOPPING("Shopping", "ShoppingBag"),
    BILLS("Bills", "ReceiptLong"),
    ENTERTAINMENT("Entertainment", "Movie"),
    SALARY("Salary", "Payments"),
    FREELANCE("Freelance", "Work"),
    INVESTMENT("Investment", "TrendingUp"),
    GIFT("Gift", "CardGiftcard"),
    OTHER("Other", "Category")
}

enum class PaymentMethod(val displayName: String) {
    UPI("UPI"),
    CASH("Cash"),
    CARD("Card"),
    BANK_TRANSFER("Bank Transfer")
}

enum class IncomeSource(val displayName: String) {
    SALARY("Salary"),
    FREELANCE("Freelance"),
    INVESTMENT("Investment"),
    GIFT("Gift"),
    OTHER("Other")
}

data class Transaction(
    val id: String,
    val title: String,
    val merchant: String = "",
    val amount: Double,
    val type: TransactionType,
    val category: ExpenseCategory,
    val paymentMethod: PaymentMethod? = null,
    val date: String,
    val description: String = "",
    val receiptUri: String? = null
)
