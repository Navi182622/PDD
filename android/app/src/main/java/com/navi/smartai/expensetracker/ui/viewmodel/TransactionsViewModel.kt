package com.navi.smartai.expensetracker.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.navi.smartai.expensetracker.data.model.ExpenseCategory
import com.navi.smartai.expensetracker.data.model.Transaction
import com.navi.smartai.expensetracker.data.model.TransactionType
import com.navi.smartai.expensetracker.data.repository.ExpenseRepository
import kotlinx.coroutines.flow.*

enum class TransactionFilterTab {
    ALL,
    INCOME,
    EXPENSES
}

data class TransactionsUiState(
    val searchQuery: String = "",
    val selectedTab: TransactionFilterTab = TransactionFilterTab.ALL,
    val selectedCategory: ExpenseCategory? = null,
    val transactions: List<Transaction> = emptyList(),
    val filteredTransactions: List<Transaction> = emptyList()
)

class TransactionsViewModel(
    private val repository: ExpenseRepository = ExpenseRepository.getInstance()
) : ViewModel() {

    private val _searchQuery = MutableStateFlow("")
    private val _selectedTab = MutableStateFlow(TransactionFilterTab.ALL)
    private val _selectedCategory = MutableStateFlow<ExpenseCategory?>(null)

    val uiState: StateFlow<TransactionsUiState> = combine(
        repository.transactions,
        _searchQuery,
        _selectedTab,
        _selectedCategory
    ) { transactions, query, tab, category ->
        val filtered = transactions.filter { tx ->
            // Search query filter
            val matchesQuery = query.isBlank() ||
                    tx.title.contains(query, ignoreCase = true) ||
                    tx.merchant.contains(query, ignoreCase = true) ||
                    tx.description.contains(query, ignoreCase = true)

            // Tab filter
            val matchesTab = when (tab) {
                TransactionFilterTab.ALL -> true
                TransactionFilterTab.INCOME -> tx.type == TransactionType.INCOME
                TransactionFilterTab.EXPENSES -> tx.type == TransactionType.EXPENSE
            }

            // Category filter
            val matchesCategory = category == null || tx.category == category

            matchesQuery && matchesTab && matchesCategory
        }

        TransactionsUiState(
            searchQuery = query,
            selectedTab = tab,
            selectedCategory = category,
            transactions = transactions,
            filteredTransactions = filtered
        )
    }.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = TransactionsUiState()
    )

    fun onSearchQueryChange(query: String) {
        _searchQuery.value = query
    }

    fun onTabSelect(tab: TransactionFilterTab) {
        _selectedTab.value = tab
    }

    fun onCategorySelect(category: ExpenseCategory?) {
        _selectedCategory.value = if (_selectedCategory.value == category) null else category
    }

    fun deleteTransaction(id: String) {
        repository.deleteTransaction(id)
    }

    fun editTransaction(
        id: String,
        title: String,
        merchant: String,
        amount: Double,
        type: com.navi.smartai.expensetracker.data.model.TransactionType,
        category: ExpenseCategory,
        paymentMethod: com.navi.smartai.expensetracker.data.model.PaymentMethod?,
        date: String,
        description: String,
        categoryId: String? = null
    ) {
        repository.editTransaction(
            id = id, title = title, merchant = merchant, amount = amount,
            type = type, category = category, paymentMethod = paymentMethod,
            date = date, description = description, categoryId = categoryId
        )
    }

    fun refreshTransactions() {
        repository.refreshFromNetwork()
    }
}
