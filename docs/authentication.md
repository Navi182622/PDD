# Supabase Authentication Configuration Guide

To enable Google OAuth and Real SMS OTP for Smart AI Expense Tracker, manual configuration is required in the Supabase Dashboard.

## 1. Google OAuth Setup
> [!IMPORTANT]
> **Prerequisite:** Google Cloud now enforces 2-Step Verification (MFA) for all users. You must enable MFA in your Google Account Security settings before you can access the Cloud Console to create credentials.

1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one.
3. Navigate to **APIs & Services > Credentials**.
4. Click **Create Credentials** -> **OAuth client ID**.
5. Application type: `Web application`.
6. Add Authorized Redirect URIs:
   - `http://localhost:3000/auth/callback` (Local Development)
   - `https://your-production-url.com/auth/callback` (Production)
7. Save the **Client ID** and **Client Secret**.
8. Go to your **Supabase Dashboard** -> **Authentication** -> **Providers**.
9. Enable **Google**, paste the Client ID and Client Secret, and click Save.

## 2. Phone SMS Provider (e.g., Twilio) Setup
By default, Supabase requires a third-party SMS provider to send real OTPs.
1. Create a [Twilio Account](https://www.twilio.com/).
2. Get your `Account SID`, `Auth Token`, and a `Twilio Phone Number` (or Messaging Service SID).
3. Go to your **Supabase Dashboard** -> **Authentication** -> **Providers** -> **Phone**.
4. Enable Phone login.
5. In the SMS provider dropdown, select **Twilio**.
6. Enter the `Account SID`, `Auth Token`, and `Message Service SID` (or sender number).
7. Save changes.

*Note: Without completing step 2, the `signInWithOtp({ phone })` method will fail in the application.*
