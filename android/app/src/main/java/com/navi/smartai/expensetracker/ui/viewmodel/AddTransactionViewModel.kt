package com.navi.smartai.expensetracker.ui.viewmodel

import androidx.lifecycle.ViewModel
import com.navi.smartai.expensetracker.data.model.*
import com.navi.smartai.expensetracker.data.repository.ExpenseRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class AddTransactionUiState(
    val selectedType: TransactionType = TransactionType.EXPENSE,
    val amount: String = "",
    val category: ExpenseCategory = ExpenseCategory.FOOD,
    val merchant: String = "",
    val description: String = "",
    val paymentMethod: PaymentMethod = PaymentMethod.UPI,
    val incomeSource: IncomeSource = IncomeSource.SALARY,
    val date: String = "Today",
    val receiptUri: String? = null,
    val errorMessage: String? = null,
    val isSavedSuccess: Boolean = false
)

class AddTransactionViewModel(
    private val repository: ExpenseRepository = ExpenseRepository.getInstance()
) : ViewModel() {

    private val _uiState = MutableStateFlow(AddTransactionUiState())
    val uiState: StateFlow<AddTransactionUiState> = _uiState.asStateFlow()

    fun onTypeChange(type: TransactionType) {
        _uiState.update { it.copy(selectedType = type, errorMessage = null) }
    }

    fun onAmountChange(amount: String) {
        if (amount.isEmpty() || amount.matches(Regex("^\\d*\\.?\\d{0,2}$"))) {
            _uiState.update { it.copy(amount = amount, errorMessage = null) }
        }
    }

    fun onCategoryChange(category: ExpenseCategory) {
        _uiState.update { it.copy(category = category) }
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

    fun saveTransaction() {
        val state = _uiState.value
        val amountValue = state.amount.toDoubleOrNull()

        if (amountValue == null || amountValue <= 0) {
            _uiState.update { it.copy(errorMessage = "Please enter a valid amount") }
            return
        }

        if (state.selectedType == TransactionType.EXPENSE) {
            repository.addTransaction(
                title = state.category.displayName,
                merchant = if (state.merchant.isNotBlank()) state.merchant else state.category.displayName,
                amount = amountValue,
                type = TransactionType.EXPENSE,
                category = state.category,
                paymentMethod = state.paymentMethod,
                date = state.date,
                description = state.description
            )
        } else {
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
                description = state.description
            )
        }

        _uiState.update {
            AddTransactionUiState(
                isSavedSuccess = true
            )
        }
    }

    fun onOcrAutofill(scannedAmount: Double?, scannedMerchant: String?, scannedDate: String?, suggestedCat: String?) {
        _uiState.update { current ->
            var updatedCat = current.category
            if (!suggestedCat.isNullOrBlank()) {
                val match = ExpenseCategory.entries.firstOrNull { 
                    it.name.contains(suggestedCat, ignoreCase = true) || it.displayName.contains(suggestedCat, ignoreCase = true)
                }
                if (match != null) updatedCat = match
            }

            current.copy(
                amount = scannedAmount?.toString() ?: current.amount,
                merchant = scannedMerchant ?: current.merchant,
                date = scannedDate ?: current.date,
                category = updatedCat,
                description = if (current.description.isBlank() && !scannedMerchant.isNullOrBlank()) "Receipt from $scannedMerchant" else current.description
            )
        }
    }

    fun onVoiceAutofill(voiceAmount: Double?, voiceDesc: String?, voiceMerchant: String?, voiceType: TransactionType?) {
        _uiState.update { current ->
            current.copy(
                amount = voiceAmount?.toString() ?: current.amount,
                description = voiceDesc ?: current.description,
                merchant = voiceMerchant ?: current.merchant,
                selectedType = voiceType ?: current.selectedType
            )
        }
    }

    fun resetSavedSuccess() {
        _uiState.update { it.copy(isSavedSuccess = false) }
    }
}
