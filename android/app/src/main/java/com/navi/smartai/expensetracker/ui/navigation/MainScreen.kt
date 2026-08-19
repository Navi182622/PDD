package com.navi.smartai.expensetracker.ui.navigation

import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Scaffold
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.rememberNavController
import com.navi.smartai.expensetracker.ui.components.AppBottomNavBar
import com.navi.smartai.expensetracker.ui.theme.SmartAIExpenseTrackerTheme
import com.navi.smartai.expensetracker.ui.viewmodel.AuthViewModel
import com.navi.smartai.expensetracker.ui.viewmodel.ProfileViewModel

@Composable
fun MainAppScreen() {
    val navController = rememberNavController()
    val authViewModel: AuthViewModel = viewModel()
    val profileViewModel: ProfileViewModel = viewModel()

    val profileUiState by profileViewModel.uiState.collectAsState()
    val currentThemeMode = profileUiState.userProfile.themeMode

    SmartAIExpenseTrackerTheme(themeMode = currentThemeMode) {
        Scaffold(
            bottomBar = {
                AppBottomNavBar(navController = navController)
            }
        ) { innerPadding ->
            NavGraph(
                navController = navController,
                authViewModel = authViewModel,
                profileViewModel = profileViewModel,
                modifier = Modifier.padding(innerPadding)
            )
        }
    }
}
