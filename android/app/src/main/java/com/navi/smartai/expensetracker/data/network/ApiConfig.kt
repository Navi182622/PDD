package com.navi.smartai.expensetracker.data.network

import android.os.Build

/**
 * Centralized API Base URL Configuration for Smart AI Expense Tracker Android client.
 *
 * Automatically chooses:
 * - Android Emulator: http://10.0.2.2:5001/api/v1/
 * - Physical Android Device: http://10.255.0.114:5001/api/v1/ (host LAN IP)
 */
object ApiConfig {

    const val EMULATOR_BASE_URL = "http://10.0.2.2:5001/api/v1/"
    const val PHYSICAL_DEVICE_LAN_BASE_URL = "http://10.255.0.114:5001/api/v1/"

    @Volatile
    private var customBaseUrl: String? = null

    private fun isEmulator(): Boolean {
        return Build.FINGERPRINT.startsWith("generic") ||
            Build.FINGERPRINT.startsWith("unknown") ||
            Build.MODEL.contains("google_sdk") ||
            Build.MODEL.contains("Emulator") ||
            Build.MODEL.contains("Android SDK built for x86") ||
            Build.MANUFACTURER.contains("Genymotion") ||
            (Build.BRAND.startsWith("generic") && Build.DEVICE.startsWith("generic")) ||
            Build.PRODUCT.contains("sdk")
    }

    /**
     * Returns the active base URL, ensuring trailing slash for Retrofit.
     */
    val baseUrl: String
        get() {
            val url = customBaseUrl ?: if (isEmulator()) EMULATOR_BASE_URL else PHYSICAL_DEVICE_LAN_BASE_URL
            return if (url.endsWith("/")) url else "$url/"
        }

    fun setBaseUrl(url: String) {
        customBaseUrl = if (url.endsWith("/")) url else "$url/"
    }

    fun usePhysicalDeviceLan(lanIp: String = "10.255.0.114", port: Int = 5001) {
        setBaseUrl("http://$lanIp:$port/api/v1/")
    }

    fun useEmulator() {
        customBaseUrl = null
    }
}
