package com.navi.smartai.expensetracker.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.automirrored.filled.Send
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.navi.smartai.expensetracker.data.network.*
import com.navi.smartai.expensetracker.ui.theme.*
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.util.Calendar
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun FeatureScaffold(
    title: String,
    subtitle: String,
    onBack: () -> Unit,
    floatingActionButton: @Composable () -> Unit = {},
    content: @Composable (PaddingValues) -> Unit
) {
    Scaffold(
        containerColor = MaterialTheme.colorScheme.background,
        topBar = {
            TopAppBar(
                colors = TopAppBarDefaults.topAppBarColors(
                    containerColor = MaterialTheme.colorScheme.background,
                    titleContentColor = MaterialTheme.colorScheme.onBackground
                ),
                navigationIcon = {
                    IconButton(onClick = onBack) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                            contentDescription = "Back"
                        )
                    }
                },
                title = {
                    Column {
                        Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                        Text(subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            )
        },
        floatingActionButton = floatingActionButton,
        content = content
    )
}

@Composable
private fun FeatureCard(
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit
) {
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(18.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline)
    ) {
        Column(modifier = Modifier.padding(16.dp), content = content)
    }
}

private fun currencySymbolFor(code: String): String = when (code.uppercase()) {
    "INR" -> "₹"
    "USD" -> "$"
    "EUR" -> "€"
    "GBP" -> "£"
    "JPY" -> "¥"
    else -> code
}

// ==========================================
// 1. AI COACH CHAT SCREEN
// ==========================================
@Composable
fun AiCoachScreen(onBack: () -> Unit) {
    val apiService = remember { ApiService.create() }
    val scope = rememberCoroutineScope()
    var input by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    val messages = remember {
        mutableStateListOf(
            "assistant" to "Hi! I'm your Smart AI Financial Coach. Ask me about your spending, budgets, or how to save more this month."
        )
    }

    fun send(text: String) {
        val clean = text.trim()
        if (clean.isBlank() || loading) return
        messages.add("user" to clean)
        input = ""
        loading = true
        scope.launch {
            val reply = withContext(Dispatchers.IO) {
                try {
                    val res = apiService.chatWithAi(mapOf("message" to clean))
                    val body = res.body()?.data
                    body?.reply ?: body?.response ?: body?.message ?: "I analyzed your recent activity—keep tracking consistently!"
                } catch (e: Exception) {
                    "Could not reach AI Coach: ${e.localizedMessage ?: "Network error"}"
                }
            }
            messages.add("assistant" to reply)
            loading = false
        }
    }

    FeatureScaffold(
        title = "AI Coach",
        subtitle = "Personalized financial assistant",
        onBack = onBack
    ) { padding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .padding(horizontal = 16.dp, vertical = 8.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                SuggestionChip(
                    onClick = { send("How much did I spend this month?") },
                    label = { Text("Monthly spend", maxLines = 1) }
                )
                SuggestionChip(
                    onClick = { send("Where can I save more money?") },
                    label = { Text("Saving tips", maxLines = 1) }
                )
            }

            Spacer(modifier = Modifier.height(8.dp))

            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                items(messages) { (role, text) ->
                    val isUser = role == "user"
                    Box(
                        modifier = Modifier.fillMaxWidth(),
                        contentAlignment = if (isUser) Alignment.CenterEnd else Alignment.CenterStart
                    ) {
                        Surface(
                            shape = RoundedCornerShape(16.dp),
                            color = if (isUser) IndigoSecondary else MaterialTheme.colorScheme.surface,
                            border = if (isUser) null else BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                            modifier = Modifier.widthIn(max = 300.dp)
                        ) {
                            Text(
                                text = text,
                                style = MaterialTheme.typography.bodyMedium,
                                color = if (isUser) Color.White else MaterialTheme.colorScheme.onSurface,
                                modifier = Modifier.padding(14.dp)
                            )
                        }
                    }
                }
                if (loading) {
                    item {
                        Text(
                            text = "Thinking...",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.padding(4.dp)
                        )
                    }
                }
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                OutlinedTextField(
                    value = input,
                    onValueChange = { input = it },
                    modifier = Modifier.weight(1f),
                    shape = RoundedCornerShape(14.dp),
                    placeholder = { Text("Ask AI Coach...") },
                    singleLine = true
                )
                IconButton(
                    onClick = { send(input) },
                    modifier = Modifier
                        .size(48.dp)
                        .clip(RoundedCornerShape(14.dp))
                        .background(IndigoSecondary)
                ) {
                    Icon(Icons.AutoMirrored.Filled.Send, contentDescription = "Send", tint = Color.White)
                }
            }
        }
    }
}

// ==========================================
// 2. BUDGETS SCREEN
// ==========================================
@Composable
fun BudgetsScreen(currency: String, onBack: () -> Unit) {
    val apiService = remember { ApiService.create() }
    val scope = rememberCoroutineScope()
    val symbol = currencySymbolFor(currency)
    var budgets by remember { mutableStateOf<List<NetworkBudget>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var showAdd by remember { mutableStateOf(false) }
    var amountInput by remember { mutableStateOf("") }

    fun load() {
        scope.launch {
            loading = true
            error = null
            withContext(Dispatchers.IO) {
                try {
                    val res = apiService.getBudgets()
                    if (res.isSuccessful && res.body()?.success == true) {
                        budgets = res.body()?.data ?: emptyList()
                    } else {
                        error = "Could not load budgets"
                    }
                } catch (e: Exception) {
                    error = e.localizedMessage ?: "Network error"
                }
            }
            loading = false
        }
    }

    LaunchedEffect(Unit) { load() }

    if (showAdd) {
        AlertDialog(
            onDismissRequest = { showAdd = false },
            title = { Text("Set Monthly Budget") },
            text = {
                OutlinedTextField(
                    value = amountInput,
                    onValueChange = { amountInput = it },
                    label = { Text("Budget Amount ($symbol)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    singleLine = true
                )
            },
            confirmButton = {
                Button(onClick = {
                    val amt = amountInput.toDoubleOrNull() ?: return@Button
                    val cal = Calendar.getInstance()
                    scope.launch {
                        withContext(Dispatchers.IO) {
                            apiService.createBudget(
                                mapOf(
                                    "amount" to amt,
                                    "month" to (cal.get(Calendar.MONTH) + 1),
                                    "year" to cal.get(Calendar.YEAR)
                                )
                            )
                        }
                        showAdd = false
                        amountInput = ""
                        load()
                    }
                }) { Text("Save") }
            },
            dismissButton = { TextButton(onClick = { showAdd = false }) { Text("Cancel") } }
        )
    }

    FeatureScaffold(
        title = "Budgets",
        subtitle = "Monthly spending limits",
        onBack = onBack,
        floatingActionButton = {
            FloatingActionButton(onClick = { showAdd = true }, containerColor = IndigoSecondary) {
                Icon(Icons.Default.Add, contentDescription = "Add Budget", tint = Color.White)
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(vertical = 12.dp)
        ) {
            if (loading) {
                item { CircularProgressIndicator() }
            } else if (error != null) {
                item { FeatureCard { Text(error!!, color = ExpenseRed) } }
            } else if (budgets.isEmpty()) {
                item { FeatureCard { Text("No budgets set for this month. Tap + to create one.", color = MaterialTheme.colorScheme.onSurfaceVariant) } }
            } else {
                items(budgets) { b ->
                    FeatureCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Column {
                                Text(
                                    text = b.categories?.name ?: "Overall Monthly Budget",
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold
                                )
                                Text(
                                    text = "$symbol${String.format(Locale.getDefault(), "%,.0f", b.amount)} • ${b.month}/${b.year}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                            IconButton(onClick = {
                                scope.launch {
                                    withContext(Dispatchers.IO) { apiService.deleteBudget(b.id) }
                                    load()
                                }
                            }) {
                                Icon(Icons.Default.Delete, contentDescription = "Delete", tint = ExpenseRed)
                            }
                        }
                    }
                }
            }
        }
    }
}

// ==========================================
// 3. GOALS SCREEN (Matched to Web)
// ==========================================
private val GOAL_ICONS = listOf("🎯", "🏠", "✈️", "🚗", "💻", "📱", "💍", "🎓", "💰", "🏖️")
private val GOAL_COLORS = listOf(
    "#6366f1" to Color(0xFF6366F1),
    "#8b5cf6" to Color(0xFF8B5CF6),
    "#ec4899" to Color(0xFFEC4899),
    "#f43f5e" to Color(0xFFF43F5E),
    "#f59e0b" to Color(0xFFF59E0B),
    "#10b981" to Color(0xFF10B981),
    "#3b82f6" to Color(0xFF3B82F6),
    "#06b6d4" to Color(0xFF06B6D4)
)

@Composable
fun GoalsScreen(currency: String, onBack: () -> Unit) {
    val apiService = remember { ApiService.create() }
    val scope = rememberCoroutineScope()
    val symbol = currencySymbolFor(currency)
    var goals by remember { mutableStateOf<List<NetworkGoal>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var showModal by remember { mutableStateOf(false) }
    var editingGoal by remember { mutableStateOf<NetworkGoal?>(null) }

    var nameInput by remember { mutableStateOf("") }
    var targetInput by remember { mutableStateOf("") }
    var currentInput by remember { mutableStateOf("0") }
    var deadlineInput by remember { mutableStateOf("") }
    var selectedIcon by remember { mutableStateOf("🎯") }
    var selectedColor by remember { mutableStateOf("#6366f1") }

    fun load() {
        scope.launch {
            loading = true
            error = null
            withContext(Dispatchers.IO) {
                try {
                    val res = apiService.getGoals()
                    if (res.isSuccessful && res.body()?.success == true) {
                        goals = res.body()?.data ?: emptyList()
                    } else {
                        error = "Could not load goals"
                    }
                } catch (e: Exception) {
                    error = e.localizedMessage ?: "Network error"
                }
            }
            loading = false
        }
    }

    fun openCreate() {
        editingGoal = null
        nameInput = ""
        targetInput = ""
        currentInput = "0"
        deadlineInput = ""
        selectedIcon = "🎯"
        selectedColor = "#6366f1"
        showModal = true
    }

    fun openEdit(goal: NetworkGoal) {
        editingGoal = goal
        nameInput = goal.name
        targetInput = goal.targetAmount.toInt().toString()
        currentInput = goal.currentAmount.toInt().toString()
        deadlineInput = goal.deadline ?: ""
        selectedIcon = goal.icon ?: "🎯"
        selectedColor = goal.color ?: "#6366f1"
        showModal = true
    }

    LaunchedEffect(Unit) { load() }

    if (showModal) {
        AlertDialog(
            onDismissRequest = { showModal = false },
            containerColor = MaterialTheme.colorScheme.surface,
            title = { Text(if (editingGoal != null) "Edit Goal" else "New Goal", fontWeight = FontWeight.Bold) },
            text = {
                Column(
                    modifier = Modifier.verticalScroll(rememberScrollState()),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    OutlinedTextField(
                        value = nameInput,
                        onValueChange = { nameInput = it },
                        label = { Text("Goal Name *") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedTextField(
                            value = targetInput,
                            onValueChange = { targetInput = it },
                            label = { Text("Target ($symbol) *") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                        OutlinedTextField(
                            value = currentInput,
                            onValueChange = { currentInput = it },
                            label = { Text("Saved ($symbol)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            singleLine = true,
                            modifier = Modifier.weight(1f)
                        )
                    }
                    OutlinedTextField(
                        value = deadlineInput,
                        onValueChange = { deadlineInput = it },
                        label = { Text("Deadline (YYYY-MM-DD, optional)") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    Text("Icon", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        GOAL_ICONS.forEach { ic ->
                            Surface(
                                modifier = Modifier.size(38.dp).clickable { selectedIcon = ic },
                                shape = RoundedCornerShape(10.dp),
                                color = if (selectedIcon == ic) IndigoSecondary.copy(alpha = 0.2f) else MaterialTheme.colorScheme.surfaceVariant,
                                border = if (selectedIcon == ic) BorderStroke(1.5.dp, IndigoSecondary) else null
                            ) {
                                Box(contentAlignment = Alignment.Center) { Text(ic) }
                            }
                        }
                    }
                    Text("Color", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        GOAL_COLORS.forEach { (hex, clr) ->
                            Box(
                                modifier = Modifier
                                    .size(28.dp)
                                    .clip(CircleShape)
                                    .background(clr)
                                    .border(
                                        width = if (selectedColor == hex) 2.5.dp else 0.dp,
                                        color = if (selectedColor == hex) Color.White else Color.Transparent,
                                        shape = CircleShape
                                    )
                                    .clickable { selectedColor = hex }
                            )
                        }
                    }
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val target = targetInput.toDoubleOrNull() ?: return@Button
                        if (nameInput.isBlank()) return@Button
                        val current = currentInput.toDoubleOrNull() ?: 0.0
                        scope.launch {
                            var errMsg: String? = null
                            withContext(Dispatchers.IO) {
                                val payload = mutableMapOf<String, Any>(
                                    "name" to nameInput.trim(),
                                    "target_amount" to target,
                                    "current_amount" to current,
                                    "icon" to selectedIcon,
                                    "color" to selectedColor
                                )
                                if (deadlineInput.isNotBlank()) payload["deadline"] = deadlineInput.trim()
                                val res = if (editingGoal != null) {
                                    apiService.updateGoal(editingGoal!!.id, payload)
                                } else {
                                    apiService.createGoal(payload)
                                }
                                if (!res.isSuccessful || res.body()?.success != true) {
                                    errMsg = "Goals table is not created in Supabase yet. Run the SQL migration in Supabase Dashboard."
                                }
                            }
                            showModal = false
                            if (errMsg != null) error = errMsg else load()
                        }
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = IndigoSecondary)
                ) { Text(if (editingGoal != null) "Save" else "Create Goal", color = Color.White) }
            },
            dismissButton = { TextButton(onClick = { showModal = false }) { Text("Cancel") } }
        )
    }

    FeatureScaffold(
        title = "Financial Goals",
        subtitle = "Track progress toward milestones",
        onBack = onBack,
        floatingActionButton = {
            FloatingActionButton(onClick = { openCreate() }, containerColor = IndigoSecondary) {
                Icon(Icons.Default.Add, contentDescription = "New Goal", tint = Color.White)
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(vertical = 12.dp)
        ) {
            if (loading) {
                item { CircularProgressIndicator() }
            } else if (error != null) {
                item { FeatureCard { Text(error!!, color = ExpenseRed) } }
            } else if (goals.isEmpty()) {
                item { FeatureCard { Text("No goals yet. Tap + to create your first goal.", color = MaterialTheme.colorScheme.onSurfaceVariant) } }
            } else {
                items(goals) { g ->
                    val progress = if (g.targetAmount > 0) (g.currentAmount / g.targetAmount).toFloat().coerceIn(0f, 1f) else 0f
                    val accent = GOAL_COLORS.firstOrNull { it.first == g.color }?.second ?: IndigoSecondary
                    FeatureCard {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.weight(1f)) {
                                Text(g.icon ?: "🎯", style = MaterialTheme.typography.titleLarge)
                                Column {
                                    Text(g.name, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                    g.deadline?.let { Text("Due: $it", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                                }
                            }
                            Row {
                                IconButton(onClick = { openEdit(g) }) {
                                    Icon(Icons.Default.Edit, contentDescription = "Edit", tint = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.size(18.dp))
                                }
                                IconButton(onClick = {
                                    scope.launch {
                                        withContext(Dispatchers.IO) { apiService.deleteGoal(g.id) }
                                        load()
                                    }
                                }) {
                                    Icon(Icons.Default.Delete, contentDescription = "Delete", tint = ExpenseRed, modifier = Modifier.size(18.dp))
                                }
                            }
                        }
                        Spacer(modifier = Modifier.height(8.dp))
                        LinearProgressIndicator(
                            progress = { progress },
                            modifier = Modifier.fillMaxWidth().height(8.dp).clip(RoundedCornerShape(4.dp)),
                            color = accent,
                            trackColor = MaterialTheme.colorScheme.surfaceVariant
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text(
                                text = "$symbol${String.format(Locale.getDefault(), "%,.0f", g.currentAmount)} / $symbol${String.format(Locale.getDefault(), "%,.0f", g.targetAmount)}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant
                            )
                            Text("${(progress * 100).toInt()}%", color = accent, fontWeight = FontWeight.Bold, style = MaterialTheme.typography.bodySmall)
                        }
                    }
                }
            }
        }
    }
}

// ==========================================
// 4. SUBSCRIPTIONS SCREEN
// ==========================================
@Composable
fun SubscriptionsScreen(currency: String, onBack: () -> Unit) {
    val apiService = remember { ApiService.create() }
    val scope = rememberCoroutineScope()
    val symbol = currencySymbolFor(currency)
    var subs by remember { mutableStateOf<List<NetworkSubscription>>(emptyList()) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }
    var showAdd by remember { mutableStateOf(false) }
    var nameInput by remember { mutableStateOf("") }
    var amountInput by remember { mutableStateOf("") }
    var dateInput by remember {
        val cal = Calendar.getInstance()
        cal.add(Calendar.MONTH, 1)
        mutableStateOf(
            String.format(
                Locale.US,
                "%04d-%02d-%02d",
                cal.get(Calendar.YEAR),
                cal.get(Calendar.MONTH) + 1,
                cal.get(Calendar.DAY_OF_MONTH)
            )
        )
    }

    fun load() {
        scope.launch {
            loading = true
            error = null
            withContext(Dispatchers.IO) {
                try {
                    val res = apiService.getSubscriptions()
                    if (res.isSuccessful && res.body()?.success == true) {
                        subs = res.body()?.data ?: emptyList()
                    } else {
                        error = "Could not load subscriptions"
                    }
                } catch (e: Exception) {
                    error = e.localizedMessage ?: "Network error"
                }
            }
            loading = false
        }
    }

    LaunchedEffect(Unit) { load() }

    if (showAdd) {
        AlertDialog(
            onDismissRequest = { showAdd = false },
            title = { Text("Add Subscription") },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(value = nameInput, onValueChange = { nameInput = it }, label = { Text("Name (e.g. Netflix)") }, singleLine = true)
                    OutlinedTextField(
                        value = amountInput,
                        onValueChange = { amountInput = it },
                        label = { Text("Amount ($symbol)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true
                    )
                    OutlinedTextField(value = dateInput, onValueChange = { dateInput = it }, label = { Text("Next Billing (YYYY-MM-DD)") }, singleLine = true)
                }
            },
            confirmButton = {
                Button(onClick = {
                    val amt = amountInput.toDoubleOrNull() ?: return@Button
                    if (nameInput.isBlank() || dateInput.isBlank()) return@Button
                    scope.launch {
                        var errMsg: String? = null
                        withContext(Dispatchers.IO) {
                            val res = apiService.createSubscription(
                                mapOf(
                                    "name" to nameInput.trim(),
                                    "amount" to amt,
                                    "billing_cycle" to "monthly",
                                    "next_billing_date" to dateInput.trim()
                                )
                            )
                            if (!res.isSuccessful || res.body()?.success != true) {
                                errMsg = "Run Supabase SQL migrations (002 & 003) in Supabase SQL Editor first."
                            }
                        }
                        showAdd = false
                        nameInput = ""
                        amountInput = ""
                        if (errMsg != null) error = errMsg else load()
                    }
                }) { Text("Add") }
            },
            dismissButton = { TextButton(onClick = { showAdd = false }) { Text("Cancel") } }
        )
    }

    FeatureScaffold(
        title = "Subscriptions",
        subtitle = "Recurring bills & renewals",
        onBack = onBack,
        floatingActionButton = {
            FloatingActionButton(onClick = { showAdd = true }, containerColor = IndigoSecondary) {
                Icon(Icons.Default.Add, contentDescription = "Add Subscription", tint = Color.White)
            }
        }
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(vertical = 12.dp)
        ) {
            if (loading) {
                item { CircularProgressIndicator() }
            } else if (error != null) {
                item { FeatureCard { Text(error!!, color = ExpenseRed) } }
            } else if (subs.isEmpty()) {
                item { FeatureCard { Text("No subscriptions yet. Tap + to add one.", color = MaterialTheme.colorScheme.onSurfaceVariant) } }
            } else {
                items(subs) { s ->
                    FeatureCard {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(s.name, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                                Text("${s.billingCycle} • Next: ${s.nextBillingDate}", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                            Text("$symbol${String.format(Locale.getDefault(), "%,.0f", s.amount)}", fontWeight = FontWeight.Bold, color = IndigoSecondary)
                            IconButton(onClick = {
                                scope.launch {
                                    withContext(Dispatchers.IO) { apiService.deleteSubscription(s.id) }
                                    load()
                                }
                            }) {
                                Icon(Icons.Default.Delete, contentDescription = "Delete", tint = ExpenseRed)
                            }
                        }
                    }
                }
            }
        }
    }
}

// ==========================================
// 5. FINANCIAL HEALTH SCREEN
// ==========================================
@Composable
fun FinancialHealthScreen(onBack: () -> Unit) {
    val apiService = remember { ApiService.create() }
    val scope = rememberCoroutineScope()
    var health by remember { mutableStateOf<NetworkHealthData?>(null) }
    var loading by remember { mutableStateOf(true) }
    var error by remember { mutableStateOf<String?>(null) }

    LaunchedEffect(Unit) {
        scope.launch {
            withContext(Dispatchers.IO) {
                try {
                    val res = apiService.getFinancialHealth()
                    if (res.isSuccessful && res.body()?.success == true) {
                        health = res.body()?.data
                    } else {
                        error = "Could not load financial health score"
                    }
                } catch (e: Exception) {
                    error = e.localizedMessage ?: "Network error"
                }
            }
            loading = false
        }
    }

    FeatureScaffold(
        title = "Financial Health",
        subtitle = "Real-time 0–100 wellness score",
        onBack = onBack
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(vertical = 12.dp)
        ) {
            if (loading) {
                item { CircularProgressIndicator() }
            } else if (error != null) {
                item { FeatureCard { Text(error!!, color = ExpenseRed) } }
            } else if (health != null) {
                val h = health!!
                item {
                    FeatureCard {
                        Text("Health Score", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        Spacer(modifier = Modifier.height(6.dp))
                        Row(verticalAlignment = Alignment.Bottom, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text("${h.score}/100", style = MaterialTheme.typography.headlineLarge, fontWeight = FontWeight.ExtraBold, color = IndigoSecondary)
                            h.grade?.let {
                                Text("Grade $it", style = MaterialTheme.typography.titleMedium, color = IncomeGreen, fontWeight = FontWeight.Bold)
                            }
                        }
                        h.summary?.let {
                            Spacer(modifier = Modifier.height(8.dp))
                            Text(it, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                    }
                }
                val recs = h.recommendations ?: emptyList()
                if (recs.isNotEmpty()) {
                    item {
                        FeatureCard {
                            Text("Recommendations", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                            Spacer(modifier = Modifier.height(8.dp))
                            recs.forEach { r ->
                                Text("• $r", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant, modifier = Modifier.padding(vertical = 2.dp))
                            }
                        }
                    }
                }
            }
        }
    }
}

// ==========================================
// 6. WHAT-IF PLANNER SCREEN (Matched to Web)
// ==========================================
private data class WhatIfScenarioOption(
    val id: String,
    val label: String,
    val icon: String,
    val amountLabel: String,
    val isPercent: Boolean,
    val presets: List<Int>,
    val showCategory: Boolean = false
)

private val WHATIF_SCENARIOS = listOf(
    WhatIfScenarioOption("save_more", "Save More Monthly", "💰", "Monthly Reduction", false, listOf(1000, 2500, 5000, 10000)),
    WhatIfScenarioOption("reduce_category", "Cut Category", "✂️", "Cut Percentage (%)", true, listOf(10, 20, 30, 50), showCategory = true),
    WhatIfScenarioOption("big_purchase", "Big Purchase", "🛒", "Purchase Amount", false, listOf(15000, 50000, 100000, 250000)),
    WhatIfScenarioOption("income_increase", "Income Increase", "📈", "Increase (%)", true, listOf(5, 10, 15, 25)),
    WhatIfScenarioOption("income_drop", "Income Drop", "📉", "Drop (%)", true, listOf(10, 20, 30, 50)),
    WhatIfScenarioOption("expense_increase", "Expense Increase", "🏠", "Extra Monthly Cost", false, listOf(1500, 3000, 6000, 12000))
)

@Composable
fun WhatIfScreen(currency: String, onBack: () -> Unit) {
    val apiService = remember { ApiService.create() }
    val scope = rememberCoroutineScope()
    val symbol = currencySymbolFor(currency)
    var selectedScenario by remember { mutableStateOf(WHATIF_SCENARIOS.first()) }
    var amountInput by remember { mutableStateOf("5000") }
    var durationMonths by remember { mutableStateOf(12) }
    var categoryInput by remember { mutableStateOf("Food & Dining") }
    var result by remember { mutableStateOf<NetworkWhatIfResponse?>(null) }
    var loading by remember { mutableStateOf(false) }

    fun simulate() {
        val amt = amountInput.toDoubleOrNull() ?: return
        loading = true
        scope.launch {
            withContext(Dispatchers.IO) {
                try {
                    val payload = mutableMapOf<String, Any>(
                        "scenario" to selectedScenario.id,
                        "amount" to amt,
                        "duration_months" to durationMonths
                    )
                    if (selectedScenario.showCategory) payload["category"] = categoryInput
                    val res = apiService.runWhatIf(payload)
                    if (res.isSuccessful && res.body()?.success == true) {
                        result = res.body()?.data
                    }
                } catch (_: Exception) { }
            }
            loading = false
        }
    }

    FeatureScaffold(
        title = "What-If Simulator",
        subtitle = "Test financial scenarios before acting",
        onBack = onBack
    ) { padding ->
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(vertical = 12.dp)
        ) {
            item {
                FeatureCard {
                    Text("Scenario", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                    Spacer(modifier = Modifier.height(8.dp))
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        WHATIF_SCENARIOS.forEach { sc ->
                            FilterChip(
                                selected = selectedScenario.id == sc.id,
                                onClick = {
                                    selectedScenario = sc
                                    amountInput = sc.presets.first().toString()
                                },
                                label = { Text("${sc.icon} ${sc.label}", maxLines = 1) }
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(10.dp))

                    OutlinedTextField(
                        value = amountInput,
                        onValueChange = { amountInput = it },
                        label = {
                            Text(
                                if (selectedScenario.isPercent) selectedScenario.amountLabel
                                else "${selectedScenario.amountLabel} ($symbol)"
                            )
                        },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true
                    )

                    Spacer(modifier = Modifier.height(8.dp))

                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(6.dp)
                    ) {
                        selectedScenario.presets.forEach { p ->
                            SuggestionChip(
                                onClick = { amountInput = p.toString() },
                                label = { Text(if (selectedScenario.isPercent) "$p%" else "$symbol$p", maxLines = 1) }
                            )
                        }
                    }

                    if (selectedScenario.showCategory) {
                        Spacer(modifier = Modifier.height(8.dp))
                        OutlinedTextField(
                            value = categoryInput,
                            onValueChange = { categoryInput = it },
                            label = { Text("Category") },
                            modifier = Modifier.fillMaxWidth(),
                            singleLine = true
                        )
                    }

                    Spacer(modifier = Modifier.height(10.dp))
                    Text("Duration", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf(3, 6, 12, 24).forEach { m ->
                            FilterChip(
                                selected = durationMonths == m,
                                onClick = { durationMonths = m },
                                label = { Text("${m}m", maxLines = 1) }
                            )
                        }
                    }

                    Spacer(modifier = Modifier.height(12.dp))
                    Button(
                        onClick = { simulate() },
                        enabled = !loading,
                        modifier = Modifier.fillMaxWidth().height(48.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = IndigoSecondary)
                    ) {
                        Text(
                            if (loading) "Simulating..." else "Run $durationMonths-Month Simulation",
                            color = Color.White,
                            fontWeight = FontWeight.Bold
                        )
                    }
                }
            }

            result?.let { r ->
                item {
                    FeatureCard {
                        Text(r.scenario ?: "Projection", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
                        r.description?.let {
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(it, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        Spacer(modifier = Modifier.height(12.dp))
                        val curSav = r.current?.projectedSavings ?: 0.0
                        val projSav = r.projected?.projectedSavings ?: 0.0
                        val diffSav = r.difference?.projectedSavings ?: (projSav - curSav)
                        Text(
                            "Current ${r.durationMonths}-mo Savings: $symbol${String.format(Locale.getDefault(), "%,.0f", curSav)}",
                            style = MaterialTheme.typography.bodyMedium
                        )
                        Text(
                            "Projected ${r.durationMonths}-mo Savings: $symbol${String.format(Locale.getDefault(), "%,.0f", projSav)}",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                            color = if (projSav >= curSav) IncomeGreen else ExpenseRed
                        )
                        Text(
                            "Net Difference: ${if (diffSav >= 0) "+" else ""}$symbol${String.format(Locale.getDefault(), "%,.0f", diffSav)}",
                            style = MaterialTheme.typography.bodySmall,
                            color = if (diffSav >= 0) IncomeGreen else ExpenseRed
                        )
                    }
                }
            }
        }
    }
}
