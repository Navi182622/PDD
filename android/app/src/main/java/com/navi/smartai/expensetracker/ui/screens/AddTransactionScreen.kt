package com.navi.smartai.expensetracker.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AttachFile
import androidx.compose.material.icons.filled.CalendarToday
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.CurrencyRupee
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.navi.smartai.expensetracker.data.model.ExpenseCategory
import com.navi.smartai.expensetracker.data.model.IncomeSource
import com.navi.smartai.expensetracker.data.model.PaymentMethod
import com.navi.smartai.expensetracker.data.model.TransactionType
import com.navi.smartai.expensetracker.ui.theme.ExpenseRed
import com.navi.smartai.expensetracker.ui.theme.IncomeGreen
import com.navi.smartai.expensetracker.ui.theme.IndigoPrimary
import com.navi.smartai.expensetracker.ui.viewmodel.AddTransactionViewModel

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddTransactionScreen(
    addViewModel: AddTransactionViewModel,
    onSaveSuccess: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val uiState by addViewModel.uiState.collectAsState()
    val scrollState = rememberScrollState()
    val snackbarHostState = remember { SnackbarHostState() }

    LaunchedEffect(uiState.isSavedSuccess) {
        if (uiState.isSavedSuccess) {
            snackbarHostState.showSnackbar("Transaction saved successfully!")
            addViewModel.resetSavedSuccess()
            onSaveSuccess()
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(snackbarHostState) },
        modifier = modifier.fillMaxSize()
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(MaterialTheme.colorScheme.background)
                .padding(horizontal = 20.dp)
                .verticalScroll(scrollState)
        ) {
            Spacer(modifier = Modifier.height(16.dp))

            Text(
                text = "Add Transaction",
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.onBackground
            )

            Spacer(modifier = Modifier.height(20.dp))

            // Top Toggle: Expense | Income
            SingleChoiceSegmentedButtonRow(
                modifier = Modifier.fillMaxWidth()
            ) {
                SegmentedButton(
                    selected = uiState.selectedType == TransactionType.EXPENSE,
                    onClick = { addViewModel.onTypeChange(TransactionType.EXPENSE) },
                    shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                    colors = SegmentedButtonDefaults.colors(
                        activeContainerColor = ExpenseRed,
                        activeContentColor = Color.White
                    )
                ) {
                    Text("Expense", fontWeight = FontWeight.Bold)
                }

                SegmentedButton(
                    selected = uiState.selectedType == TransactionType.INCOME,
                    onClick = { addViewModel.onTypeChange(TransactionType.INCOME) },
                    shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                    colors = SegmentedButtonDefaults.colors(
                        activeContainerColor = IncomeGreen,
                        activeContentColor = Color.White
                    )
                ) {
                    Text("Income", fontWeight = FontWeight.Bold)
                }
            }

            Spacer(modifier = Modifier.height(24.dp))

            // Amount Input Field
            OutlinedTextField(
                value = uiState.amount,
                onValueChange = { addViewModel.onAmountChange(it) },
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(16.dp),
                label = { Text("Amount") },
                prefix = {
                    Icon(
                        imageVector = Icons.Default.CurrencyRupee,
                        contentDescription = "Rupee",
                        tint = IndigoPrimary
                    )
                },
                singleLine = true,
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                isError = uiState.errorMessage != null
            )

            uiState.errorMessage?.let { err ->
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = err,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error
                )
            }

            Spacer(modifier = Modifier.height(16.dp))

            if (uiState.selectedType == TransactionType.EXPENSE) {
                // EXPENSE SPECIFIC FIELDS

                // Category Selection Chips
                Text(
                    text = "Category",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(8.dp))
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    items(ExpenseCategory.entries.filterNot {
                        it == ExpenseCategory.SALARY || it == ExpenseCategory.FREELANCE || it == ExpenseCategory.INVESTMENT
                    }) { cat ->
                        FilterChip(
                            selected = uiState.category == cat,
                            onClick = { addViewModel.onCategoryChange(cat) },
                            label = { Text(cat.displayName) },
                            leadingIcon = if (uiState.category == cat) {
                                { Icon(Icons.Default.Check, contentDescription = null) }
                            } else null
                        )
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Merchant
                OutlinedTextField(
                    value = uiState.merchant,
                    onValueChange = { addViewModel.onMerchantChange(it) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp),
                    label = { Text("Merchant / Payee") },
                    placeholder = { Text("e.g. Swiggy, Uber, Amazon") },
                    singleLine = true
                )

                Spacer(modifier = Modifier.height(16.dp))

                // Payment Method Chips (UPI, Cash, Card, Bank Transfer)
                Text(
                    text = "Payment Method",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(8.dp))
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    PaymentMethod.entries.forEach { method ->
                        FilterChip(
                            selected = uiState.paymentMethod == method,
                            onClick = { addViewModel.onPaymentMethodChange(method) },
                            label = { Text(method.displayName) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Description
                OutlinedTextField(
                    value = uiState.description,
                    onValueChange = { addViewModel.onDescriptionChange(it) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp),
                    label = { Text("Description (Optional)") },
                    singleLine = false,
                    maxLines = 3
                )

                Spacer(modifier = Modifier.height(16.dp))

                // AI OCR Scan & Voice Assist Quick Actions
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    OutlinedButton(
                        onClick = { 
                            addViewModel.onReceiptSelected("scanned_receipt.jpg")
                            addViewModel.onOcrAutofill(
                                scannedAmount = 45.99,
                                scannedMerchant = "Supermarket",
                                scannedDate = "Today",
                                suggestedCat = "Food & Dining"
                            )
                        },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(16.dp)
                    ) {
                        Icon(Icons.Default.AttachFile, contentDescription = null)
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("AI OCR Scan", maxLines = 1)
                    }

                    OutlinedButton(
                        onClick = {
                            addViewModel.onVoiceAutofill(
                                voiceAmount = 250.0,
                                voiceDesc = "Coffee with team",
                                voiceMerchant = "Cafe Coffee Day",
                                voiceType = TransactionType.EXPENSE
                            )
                        },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(16.dp)
                    ) {
                        Icon(Icons.Default.CalendarToday, contentDescription = null)
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Voice Assist", maxLines = 1)
                    }
                }

                Spacer(modifier = Modifier.height(28.dp))

                // Save Transaction Button
                Button(
                    onClick = { addViewModel.saveTransaction() },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(56.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary)
                ) {
                    Text(
                        text = "Save Transaction",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }

            } else {
                // INCOME SPECIFIC FIELDS

                // Income Source Chips
                Text(
                    text = "Source",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(8.dp))
                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    items(IncomeSource.entries) { src ->
                        FilterChip(
                            selected = uiState.incomeSource == src,
                            onClick = { addViewModel.onIncomeSourceChange(src) },
                            label = { Text(src.displayName) },
                            leadingIcon = if (uiState.incomeSource == src) {
                                { Icon(Icons.Default.Check, contentDescription = null) }
                            } else null
                        )
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Description
                OutlinedTextField(
                    value = uiState.description,
                    onValueChange = { addViewModel.onDescriptionChange(it) },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp),
                    label = { Text("Description / Note") },
                    placeholder = { Text("e.g. Monthly salary from company") },
                    singleLine = false,
                    maxLines = 3
                )

                Spacer(modifier = Modifier.height(16.dp))

                // Date
                OutlinedButton(
                    onClick = { /* Pick date */ },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Icon(Icons.Default.CalendarToday, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(uiState.date)
                }

                Spacer(modifier = Modifier.height(28.dp))

                // Save Income Button
                Button(
                    onClick = { addViewModel.saveTransaction() },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(56.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = IncomeGreen)
                ) {
                    Text(
                        text = "Save Income",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }
            }

            Spacer(modifier = Modifier.height(32.dp))
        }
    }
}
