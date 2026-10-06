package com.navi.smartai.expensetracker.ui.viewmodel

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.navi.smartai.expensetracker.data.model.*
import com.navi.smartai.expensetracker.data.network.NetworkCategory
import com.navi.smartai.expensetracker.data.repository.ExpenseRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update

data class AddTransactionUiState(
    val selectedType: TransactionType = TransactionType.EXPENSE,
    val amount: String = "",
    val category: ExpenseCategory = ExpenseCategory.FOOD,
    val selectedCategoryId: String? = null,
    val selectedApiCategoryName: String? = null,
    val merchant: String = "",
    val description: String = "",
    val paymentMethod: PaymentMethod = PaymentMethod.UPI,
    val incomeSource: IncomeSource = IncomeSource.SALARY,
    val date: String = java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(java.util.Date()),
    val receiptUri: String? = null,
    val errorMessage: String? = null,
    val isSavedSuccess: Boolean = false,
    val isOcrLoading: Boolean = false,
    val isVoiceLoading: Boolean = false
)

class AddTransactionViewModel(
    private val repository: ExpenseRepository = ExpenseRepository.getInstance()
) : ViewModel() {

    private val _uiState = MutableStateFlow(AddTransactionUiState())
    val uiState: StateFlow<AddTransactionUiState> = _uiState.asStateFlow()

    // Expose backend-fetched categories for the UI to display
    val apiCategories: StateFlow<List<NetworkCategory>> = repository.apiCategories.stateIn(
        scope = viewModelScope,
        started = SharingStarted.WhileSubscribed(5000),
        initialValue = emptyList()
    )

    fun onTypeChange(type: TransactionType) {
        _uiState.update { it.copy(selectedType = type, errorMessage = null, selectedCategoryId = null, selectedApiCategoryName = null) }
    }

    fun onAmountChange(amount: String) {
        if (amount.isEmpty() || amount.matches(Regex("^\\d*\\.?\\d{0,2}$"))) {
            _uiState.update { it.copy(amount = amount, errorMessage = null) }
        }
    }

    fun onCategoryChange(category: ExpenseCategory) {
        _uiState.update { it.copy(category = category, selectedCategoryId = null, selectedApiCategoryName = null) }
    }

    /**
     * Called when user selects a dynamic API category chip.
     * Stores both the backend category ID (for API call) and display name.
     */
    fun onApiCategorySelect(cat: NetworkCategory) {
        // Also map to the closest local enum for icon display
        val localCat = when {
            cat.name?.contains("food", ignoreCase = true) == true ||
            cat.name?.contains("dining", ignoreCase = true) == true -> ExpenseCategory.FOOD
            cat.name?.contains("transport", ignoreCase = true) == true ||
            cat.name?.contains("travel", ignoreCase = true) == true -> ExpenseCategory.TRANSPORT
            cat.name?.contains("shopping", ignoreCase = true) == true -> ExpenseCategory.SHOPPING
            cat.name?.contains("bill", ignoreCase = true) == true ||
            cat.name?.contains("utility", ignoreCase = true) == true -> ExpenseCategory.BILLS
            cat.name?.contains("entertainment", ignoreCase = true) == true ||
            cat.name?.contains("movie", ignoreCase = true) == true -> ExpenseCategory.ENTERTAINMENT
            cat.name?.contains("salary", ignoreCase = true) == true -> ExpenseCategory.SALARY
            cat.name?.contains("freelance", ignoreCase = true) == true -> ExpenseCategory.FREELANCE
            cat.name?.contains("investment", ignoreCase = true) == true -> ExpenseCategory.INVESTMENT
            cat.name?.contains("gift", ignoreCase = true) == true -> ExpenseCategory.GIFT
            else -> ExpenseCategory.OTHER
        }
        _uiState.update {
            it.copy(
                category = localCat,
                selectedCategoryId = cat.id,
                selectedApiCategoryName = cat.name
            )
        }
    }

    fun onMerchantChange(merchant: String) {
        _uiState.update { it.copy(merchant = merchant) }
    }

    fun onDescriptionChange(description: String) {
        _uiState.update { it.copy(description = description) }
    }

    fun onPaymentMethodChange(method: PaymentMethod) {
        _uiState.update { it.copy(paymentMethod = method) }
    }

    fun onIncomeSourceChange(source: IncomeSource) {
        _uiState.update { it.copy(incomeSource = source) }
    }

    fun onDateChange(date: String) {
        _uiState.update { it.copy(date = date) }
    }

    fun onReceiptSelected(uri: String?) {
        _uiState.update { it.copy(receiptUri = uri) }
    }

    fun setOcrLoading(loading: Boolean) {
        _uiState.update { it.copy(isOcrLoading = loading) }
    }

    fun setVoiceLoading(loading: Boolean) {
        _uiState.update { it.copy(isVoiceLoading = loading) }
    }

    fun saveTransaction() {
        val state = _uiState.value
        val amountValue = state.amount.toDoubleOrNull()

        if (amountValue == null || amountValue <= 0) {
            _uiState.update { it.copy(errorMessage = "Please enter a valid amount") }
            return
        }

        if (state.selectedType == TransactionType.EXPENSE) {
            repository.addTransaction(
                title = state.selectedApiCategoryName ?: state.category.displayName,
                merchant = if (state.merchant.isNotBlank()) state.merchant else (state.selectedApiCategoryName ?: state.category.displayName),
                amount = amountValue,
                type = TransactionType.EXPENSE,
                category = state.category,
                paymentMethod = state.paymentMethod,
                date = state.date,
                description = state.description,
                categoryId = state.selectedCategoryId
            )
        } else {
            val incomeCategoryId = apiCategories.value.firstOrNull {
                it.type == "income" && (
                    it.name?.contains(state.incomeSource.displayName, ignoreCase = true) == true ||
                    it.name?.contains(state.incomeSource.name, ignoreCase = true) == true
                )
            }?.id

            repository.addTransaction(
                title = state.incomeSource.displayName,
                merchant = if (state.merchant.isNotBlank()) state.merchant else "Source: ${state.incomeSource.displayName}",
                amount = amountValue,
                type = TransactionType.INCOME,
                category = when (state.incomeSource) {
                    IncomeSource.SALARY -> ExpenseCategory.SALARY
                    IncomeSource.FREELANCE -> ExpenseCategory.FREELANCE
                    IncomeSource.INVESTMENT -> ExpenseCategory.INVESTMENT
                    IncomeSource.GIFT -> ExpenseCategory.GIFT
                    IncomeSource.OTHER -> ExpenseCategory.OTHER
                },
                paymentMethod = PaymentMethod.BANK_TRANSFER,
                date = state.date,
                description = state.description,
                categoryId = incomeCategoryId ?: state.selectedCategoryId
            )
        }

        _uiState.update {
            AddTransactionUiState(isSavedSuccess = true)
        }
    }

    fun onOcrAutofill(scannedAmount: Double?, scannedMerchant: String?, scannedDate: String?, suggestedCat: String?) {
        _uiState.update { current ->
            var updatedCat = current.category
            var updatedCategoryId: String? = current.selectedCategoryId
            var updatedCategoryName: String? = current.selectedApiCategoryName

            if (!suggestedCat.isNullOrBlank()) {
                // Try to match against backend categories first
                val apiMatch = apiCategories.value.firstOrNull {
                    it.name?.contains(suggestedCat, ignoreCase = true) == true
                }
                if (apiMatch != null) {
                    updatedCategoryId = apiMatch.id
                    updatedCategoryName = apiMatch.name
                }
                // Also map to local enum for display
                val enumMatch = ExpenseCategory.entries.firstOrNull {
                    it.name.contains(suggestedCat, ignoreCase = true) || it.displayName.contains(suggestedCat, ignoreCase = true)
                }
                if (enumMatch != null) updatedCat = enumMatch
            }

            current.copy(
                amount = scannedAmount?.toString() ?: current.amount,
                merchant = scannedMerchant ?: current.merchant,
                date = scannedDate ?: current.date,
                category = updatedCat,
                selectedCategoryId = updatedCategoryId,
                selectedApiCategoryName = updatedCategoryName,
                description = if (current.description.isBlank() && !scannedMerchant.isNullOrBlank()) "Receipt from $scannedMerchant" else current.description,
                isOcrLoading = false
            )
        }
    }

    fun onVoiceAutofill(voiceAmount: Double?, voiceDesc: String?, voiceMerchant: String?, voiceType: TransactionType?, voiceCategory: String? = null) {
        _uiState.update { current ->
            var updatedCategoryId: String? = current.selectedCategoryId
            var updatedCategoryName: String? = current.selectedApiCategoryName
            var updatedCat = current.category

            if (!voiceCategory.isNullOrBlank()) {
                val apiMatch = apiCategories.value.firstOrNull {
                    it.name?.contains(voiceCategory, ignoreCase = true) == true
                }
                if (apiMatch != null) {
                    updatedCategoryId = apiMatch.id
                    updatedCategoryName = apiMatch.name
                }
            }

            current.copy(
                amount = voiceAmount?.toString() ?: current.amount,
                description = voiceDesc ?: current.description,
                merchant = voiceMerchant ?: current.merchant,
                selectedType = voiceType ?: current.selectedType,
                category = updatedCat,
                selectedCategoryId = updatedCategoryId,
                selectedApiCategoryName = updatedCategoryName,
                isVoiceLoading = false
            )
        }
    }

    fun resetSavedSuccess() {
        _uiState.update { it.copy(isSavedSuccess = false) }
    }
}
