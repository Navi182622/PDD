package com.navi.smartai.expensetracker.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.NavHostController
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import com.navi.smartai.expensetracker.ui.components.BottomNavItem
import com.navi.smartai.expensetracker.ui.screens.*
import com.navi.smartai.expensetracker.ui.viewmodel.*

@Composable
fun NavGraph(
    navController: NavHostController,
    authViewModel: AuthViewModel,
    profileViewModel: ProfileViewModel,
    modifier: Modifier = Modifier
) {
    val homeViewModel: HomeViewModel = viewModel()
    val transactionsViewModel: TransactionsViewModel = viewModel()
    val addTransactionViewModel: AddTransactionViewModel = viewModel()
    val analyticsViewModel: AnalyticsViewModel = viewModel()

    NavHost(
        navController = navController,
        startDestination = "login",
        modifier = modifier
    ) {
        composable("login") {
            LoginScreen(
                authViewModel = authViewModel,
                onLoginSuccess = {
                    navController.navigate(BottomNavItem.Home.route) {
                        popUpTo("login") { inclusive = true }
                    }
                }
            )
        }

        composable(BottomNavItem.Home.route) {
            HomeScreen(
                homeViewModel = homeViewModel,
                onSeeAllClick = {
                    navController.navigate(BottomNavItem.Transactions.route) {
                        launchSingleTop = true
                    }
                },
                onNavigateFeature = { route ->
                    navController.navigate(route) {
                        launchSingleTop = true
                    }
                }
            )
        }

        composable(BottomNavItem.Transactions.route) {
            TransactionsScreen(
                transactionsViewModel = transactionsViewModel
            )
        }

        composable(BottomNavItem.Add.route) {
            AddTransactionScreen(
                addViewModel = addTransactionViewModel,
                onSaveSuccess = {
                    navController.navigate(BottomNavItem.Transactions.route) {
                        launchSingleTop = true
                    }
                }
            )
        }

        composable(BottomNavItem.Analytics.route) {
            AnalyticsScreen(
                analyticsViewModel = analyticsViewModel
            )
        }

        composable(BottomNavItem.Profile.route) {
            ProfileScreen(
                profileViewModel = profileViewModel,
                onLogoutClick = {
                    // Reset repository singleton to clear all cached user data on logout
                    com.navi.smartai.expensetracker.data.repository.ExpenseRepository.resetInstance()
                    authViewModel.logout()
                    navController.navigate("login") {
                        popUpTo(0) { inclusive = true }
                    }
                }
            )
        }

        composable("ai_coach") {
            AiCoachScreen(onBack = { navController.popBackStack() })
        }

        composable("budgets") {
            val currency = profileViewModel.uiState.value.userProfile.currency
            BudgetsScreen(currency = currency, onBack = { navController.popBackStack() })
        }

        composable("goals") {
            val currency = profileViewModel.uiState.value.userProfile.currency
            GoalsScreen(currency = currency, onBack = { navController.popBackStack() })
        }

        composable("subscriptions") {
            val currency = profileViewModel.uiState.value.userProfile.currency
            SubscriptionsScreen(currency = currency, onBack = { navController.popBackStack() })
        }

        composable("financial_health") {
            FinancialHealthScreen(onBack = { navController.popBackStack() })
        }

        composable("whatif") {
            val currency = profileViewModel.uiState.value.userProfile.currency
            WhatIfScreen(currency = currency, onBack = { navController.popBackStack() })
        }
    }
}
