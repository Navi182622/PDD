package com.navi.smartai.expensetracker

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import com.navi.smartai.expensetracker.data.network.SessionManager
import com.navi.smartai.expensetracker.ui.navigation.MainAppScreen
import com.navi.smartai.expensetracker.ui.viewmodel.AuthViewModel

class MainActivity : ComponentActivity() {

    private val authViewModel: AuthViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        SessionManager.getInstance(applicationContext)
        enableEdgeToEdge()

        handleOAuthIntent(intent)

        setContent {
            MainAppScreen(authViewModel = authViewModel)
        }
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        handleOAuthIntent(intent)
    }

    private fun handleOAuthIntent(intent: Intent?) {
        val data: Uri? = intent?.data
        if (data != null && (data.scheme == "expensetracker" || data.host == "auth" || data.host == "login-callback")) {
            authViewModel.handleOAuthCallback(data)
        }
    }
}