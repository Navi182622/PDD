package com.navi.smartai.expensetracker.ui.screens

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.speech.RecognizerIntent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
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
import androidx.compose.material.icons.filled.Mic
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.navi.smartai.expensetracker.data.model.ExpenseCategory
import com.navi.smartai.expensetracker.data.model.IncomeSource
import com.navi.smartai.expensetracker.data.model.PaymentMethod
import com.navi.smartai.expensetracker.data.model.TransactionType
import com.navi.smartai.expensetracker.data.network.ApiService
import com.navi.smartai.expensetracker.data.network.NetworkCategory
import com.navi.smartai.expensetracker.data.network.SessionManager
import com.navi.smartai.expensetracker.ui.theme.ExpenseRed
import com.navi.smartai.expensetracker.ui.theme.IncomeGreen
import com.navi.smartai.expensetracker.ui.theme.IndigoPrimary
import com.navi.smartai.expensetracker.ui.viewmodel.AddTransactionViewModel
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import okhttp3.MediaType.Companion.toMediaTypeOrNull
import okhttp3.MultipartBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AddTransactionScreen(
    addViewModel: AddTransactionViewModel,
    onSaveSuccess: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val uiState by addViewModel.uiState.collectAsState()
    val apiCategories by addViewModel.apiCategories.collectAsState()
    val scrollState = rememberScrollState()
    val snackbarHostState = remember { SnackbarHostState() }
    val context = LocalContext.current
    val coroutineScope = rememberCoroutineScope()

    // Separate expense and income categories from backend
    val expenseCategories = apiCategories.filter { it.type == "expense" || it.type == null }
    val incomeCategories = apiCategories.filter { it.type == "income" }

    LaunchedEffect(uiState.isSavedSuccess) {
        if (uiState.isSavedSuccess) {
            snackbarHostState.showSnackbar("Transaction saved successfully!")
            addViewModel.resetSavedSuccess()
            onSaveSuccess()
        }
    }

    // Image picker for OCR
    val imagePickerLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.GetContent()
    ) { uri: Uri? ->
        if (uri != null) {
            addViewModel.setOcrLoading(true)
            coroutineScope.launch(Dispatchers.IO) {
                try {
                    val inputStream = context.contentResolver.openInputStream(uri)
                    val bytes = inputStream?.readBytes() ?: return@launch
                    inputStream.close()
                    val mimeType = context.contentResolver.getType(uri) ?: "image/jpeg"
                    val requestBody = bytes.toRequestBody(mimeType.toMediaTypeOrNull())
                    val part = MultipartBody.Part.createFormData("receipt", "receipt.jpg", requestBody)
                    val apiService = ApiService.create(SessionManager.get())
                    val res = apiService.processReceipt(part)
                    if (res.isSuccessful && res.body()?.success == true) {
                        val data = res.body()?.data
                        addViewModel.onOcrAutofill(
                            scannedAmount = data?.amount,
                            scannedMerchant = data?.merchant,
                            scannedDate = data?.date,
                            suggestedCat = data?.suggestedCategory
                        )
                        launch(Dispatchers.Main) {
                            snackbarHostState.showSnackbar("Receipt scanned successfully!")
                        }
                    } else {
                        addViewModel.setOcrLoading(false)
                        launch(Dispatchers.Main) {
                            snackbarHostState.showSnackbar("Could not read receipt. Please fill manually.")
                        }
                    }
                } catch (e: Exception) {
                    addViewModel.setOcrLoading(false)
                    launch(Dispatchers.Main) {
                        snackbarHostState.showSnackbar("OCR failed: ${e.localizedMessage ?: "Unknown error"}")
                    }
                }
            }
        }
    }

    // Voice recognition launcher
    val voiceLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val results = result.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
        val transcript = results?.firstOrNull()
        if (!transcript.isNullOrBlank()) {
            addViewModel.setVoiceLoading(true)
            coroutineScope.launch(Dispatchers.IO) {
                try {
                    val apiService = ApiService.create(SessionManager.get())
                    val res = apiService.parseVoice(mapOf("transcript" to transcript))
                    if (res.isSuccessful && res.body()?.success == true) {
                        val data = res.body()?.data
                        val voiceType = when (data?.type?.lowercase(Locale.ROOT)) {
                            "income" -> TransactionType.INCOME
                            else -> TransactionType.EXPENSE
                        }
                        addViewModel.onVoiceAutofill(
                            voiceAmount = data?.amount,
                            voiceDesc = data?.description ?: transcript,
                            voiceMerchant = data?.merchant,
                            voiceType = voiceType,
                            voiceCategory = data?.category
                        )
                        launch(Dispatchers.Main) {
                            snackbarHostState.showSnackbar("Voice input processed!")
                        }
                    } else {
                        addViewModel.setVoiceLoading(false)
                        launch(Dispatchers.Main) {
                            snackbarHostState.showSnackbar("Voice parsing failed. Please fill manually.")
                        }
                    }
                } catch (e: Exception) {
                    addViewModel.setVoiceLoading(false)
                    launch(Dispatchers.Main) {
                        snackbarHostState.showSnackbar("Voice error: ${e.localizedMessage ?: "Unknown error"}")
                    }
                }
            }
        }
    }

    // Permission launcher for microphone
    val micPermissionLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { isGranted ->
        if (isGranted) {
            val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
                putExtra(RecognizerIntent.EXTRA_PROMPT, "Say your transaction (e.g. \"Paid 250 for coffee at Starbucks\")")
            }
            voiceLauncher.launch(intent)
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
            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                SegmentedButton(
                    selected = uiState.selectedType == TransactionType.EXPENSE,
                    onClick = { addViewModel.onTypeChange(TransactionType.EXPENSE) },
                    shape = SegmentedButtonDefaults.itemShape(index = 0, count = 2),
                    colors = SegmentedButtonDefaults.colors(
                        activeContainerColor = ExpenseRed,
                        activeContentColor = Color.White
                    )
                ) { Text("Expense", fontWeight = FontWeight.Bold) }

                SegmentedButton(
                    selected = uiState.selectedType == TransactionType.INCOME,
                    onClick = { addViewModel.onTypeChange(TransactionType.INCOME) },
                    shape = SegmentedButtonDefaults.itemShape(index = 1, count = 2),
                    colors = SegmentedButtonDefaults.colors(
                        activeContainerColor = IncomeGreen,
                        activeContentColor = Color.White
                    )
                ) { Text("Income", fontWeight = FontWeight.Bold) }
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
                        contentDescription = "Currency",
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
                // --- EXPENSE FIELDS ---

                // Category chips: prefer dynamic API categories, fallback to local enums
                Text(
                    text = "Category",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(8.dp))

                if (expenseCategories.isNotEmpty()) {
                    // Dynamic categories from backend
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        items(expenseCategories) { cat ->
                            val isSelected = uiState.selectedCategoryId == cat.id ||
                                (uiState.selectedCategoryId == null && uiState.selectedApiCategoryName == cat.name)
                            FilterChip(
                                selected = isSelected,
                                onClick = { addViewModel.onApiCategorySelect(cat) },
                                label = { Text(cat.name ?: "Other") },
                                leadingIcon = if (isSelected) {
                                    { Icon(Icons.Default.Check, contentDescription = null) }
                                } else null
                            )
                        }
                    }
                } else {
                    // Fallback: local enum categories
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        items(ExpenseCategory.entries.filterNot {
                            it == ExpenseCategory.SALARY || it == ExpenseCategory.FREELANCE || it == ExpenseCategory.INVESTMENT
                        }) { cat ->
                            FilterChip(
                                selected = uiState.category == cat && uiState.selectedCategoryId == null,
                                onClick = { addViewModel.onCategoryChange(cat) },
                                label = { Text(cat.displayName) },
                                leadingIcon = if (uiState.category == cat && uiState.selectedCategoryId == null) {
                                    { Icon(Icons.Default.Check, contentDescription = null) }
                                } else null
                            )
                        }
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

                // Payment Method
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

                // AI OCR Scan & Voice Assist — now call real backend APIs
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    OutlinedButton(
                        onClick = { imagePickerLauncher.launch("image/*") },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(16.dp),
                        enabled = !uiState.isOcrLoading
                    ) {
                        if (uiState.isOcrLoading) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(16.dp),
                                strokeWidth = 2.dp,
                                color = IndigoPrimary
                            )
                        } else {
                            Icon(Icons.Default.AttachFile, contentDescription = null)
                        }
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Scan Receipt", maxLines = 1)
                    }

                    OutlinedButton(
                        onClick = {
                            val hasMicPerm = ContextCompat.checkSelfPermission(
                                context, Manifest.permission.RECORD_AUDIO
                            ) == PackageManager.PERMISSION_GRANTED
                            if (hasMicPerm) {
                                val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
                                    putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
                                    putExtra(RecognizerIntent.EXTRA_LANGUAGE, Locale.getDefault())
                                    putExtra(RecognizerIntent.EXTRA_PROMPT, "Say your transaction (e.g. \"Paid 250 for coffee\")")
                                }
                                voiceLauncher.launch(intent)
                            } else {
                                micPermissionLauncher.launch(Manifest.permission.RECORD_AUDIO)
                            }
                        },
                        modifier = Modifier.weight(1f),
                        shape = RoundedCornerShape(16.dp),
                        enabled = !uiState.isVoiceLoading
                    ) {
                        if (uiState.isVoiceLoading) {
                            CircularProgressIndicator(
                                modifier = Modifier.size(16.dp),
                                strokeWidth = 2.dp,
                                color = IndigoPrimary
                            )
                        } else {
                            Icon(Icons.Default.Mic, contentDescription = null)
                        }
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Voice Input", maxLines = 1)
                    }
                }

                Spacer(modifier = Modifier.height(28.dp))

                Button(
                    onClick = { addViewModel.saveTransaction() },
                    modifier = Modifier.fillMaxWidth().height(56.dp),
                    shape = RoundedCornerShape(16.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = IndigoPrimary)
                ) {
                    Text(
                        text = "Save Expense",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }

            } else {
                // --- INCOME FIELDS ---

                Text(
                    text = "Source",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(8.dp))

                if (incomeCategories.isNotEmpty()) {
                    LazyRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        items(incomeCategories) { cat ->
                            val isSelected = uiState.selectedCategoryId == cat.id
                            FilterChip(
                                selected = isSelected,
                                onClick = { addViewModel.onApiCategorySelect(cat) },
                                label = { Text(cat.name ?: "Other") },
                                leadingIcon = if (isSelected) {
                                    { Icon(Icons.Default.Check, contentDescription = null) }
                                } else null
                            )
                        }
                    }
                } else {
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
                }

                Spacer(modifier = Modifier.height(16.dp))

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

                OutlinedButton(
                    onClick = { /* Date picker */ },
                    modifier = Modifier.fillMaxWidth(),
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Icon(Icons.Default.CalendarToday, contentDescription = null)
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(uiState.date)
                }

                Spacer(modifier = Modifier.height(28.dp))

                Button(
                    onClick = { addViewModel.saveTransaction() },
                    modifier = Modifier.fillMaxWidth().height(56.dp),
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
