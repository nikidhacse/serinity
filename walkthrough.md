# Serenity AI - Setup Walkthrough

To enable all features of Serenity AI, please follow these steps in your Firebase Console.

## 1. Enable Anonymous Authentication
This allows users to "Continue as Guest" and explore the app before signing in with Google.

1.  Go to the [Firebase Console](https://console.firebase.google.com/).
2.  Select your **Serenity AI** project.
3.  In the left sidebar, go to **Build** > **Authentication**.
4.  Click on the **Sign-in method** tab.
5.  Click **Add new provider** and select **Anonymous**.
6.  Toggle the **Enable** switch and click **Save**.

## 2. Enable Google Authentication
This allows users to securely save their progress across devices.

1.  In the same **Sign-in method** tab, click **Add new provider**.
2.  Select **Google**.
3.  Toggle the **Enable** switch.
4.  Enter a **Project support email** (usually your own email).
5.  Click **Save**.

## 3. Firestore Database
The app uses Firestore to store chat history, mood logs, and meditation progress.

1.  In the left sidebar, go to **Build** > **Firestore Database**.
2.  Ensure your database is created (it should be if you used the setup tool).
3.  The security rules have already been deployed to protect user data.

---
*Your Serenity journey starts here. Thank you for choosing peace.*
