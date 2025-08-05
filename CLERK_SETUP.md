# Clerk Authentication Setup Guide

This project uses Clerk for authentication with support for email/password, OAuth (Google, Facebook), and magic links.

## Prerequisites

1. Create a Clerk account at [clerk.com](https://clerk.com)
2. Create a new application in your Clerk dashboard

## Environment Variables

Create a `.env` file in the root directory with your Clerk publishable key:

```env
EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_publishable_key_here
```

## OAuth Configuration

### Google OAuth
1. In your Clerk dashboard, go to "User & Authentication" > "Social Connections"
2. Enable Google OAuth
3. Configure your Google OAuth credentials in the Google Cloud Console
4. Add the redirect URLs provided by Clerk to your Google OAuth configuration

### Facebook OAuth
1. In your Clerk dashboard, go to "User & Authentication" > "Social Connections"
2. Enable Facebook OAuth
3. Configure your Facebook App credentials
4. Add the redirect URLs provided by Clerk to your Facebook App configuration

## Deep Linking Configuration

The app is configured to handle OAuth callbacks through deep links. Make sure your Clerk application has the correct redirect URLs configured:

- For development: `exp://localhost:8081/--/*`
- For production: `your-app-scheme://*`

## Features Implemented

### Email/Password Authentication
- **Smart Sign In/Sign Up**: Automatically detects if an email exists and handles sign in or sign up accordingly
- **Email Verification**: Sends verification codes for new accounts
- **Password Reset**: Allows users to reset their password via email

### OAuth Authentication
- **Google OAuth**: Sign in with Google account
- **Facebook OAuth**: Sign in with Facebook account
- **Magic Links**: Passwordless authentication via email

### Mobile-Specific Features
- **Cross-Platform Support**: Works on both iOS and Android
- **Deep Link Handling**: Properly handles OAuth callbacks
- **Responsive Design**: Adapts to different screen sizes
- **Error Handling**: Comprehensive error messages and validation

## How It Works

1. **Email/Password Flow**:
   - User enters email and password
   - System first tries to sign in
   - If user doesn't exist, automatically creates account
   - If email verification is required, shows verification screen

2. **OAuth Flow**:
   - User taps OAuth button (Google/Facebook)
   - Opens OAuth provider in browser
   - Handles callback via deep link
   - Creates session automatically

3. **Password Reset Flow**:
   - User requests password reset
   - Receives reset code via email
   - Enters code and new password
   - Account is updated and user is signed in

## Testing

1. Test email/password authentication with new and existing emails
2. Test OAuth flows on both iOS and Android
3. Test password reset functionality
4. Verify deep linking works correctly

## Troubleshooting

- **OAuth not working**: Check redirect URLs in Clerk dashboard and OAuth provider settings
- **Deep links not working**: Verify app scheme configuration in `app.config.ts`
- **Email verification issues**: Check email templates in Clerk dashboard 