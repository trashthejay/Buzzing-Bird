# Buzzing Bird

Buzzing Bird is a church career mentorship web app for Greenrain members and mentors.

It uses:

- Next.js 14 App Router
- TypeScript
- Tailwind CSS
- Firebase Auth, Firestore, Storage, and Hosting
- EmailJS for browser-based notification emails

The app is designed for Firebase's low-cost/free-tier path: static hosting, no Firebase Functions, and no paid backend server.

## What Is Built

- Public-style directory for approved church members
- Keyword search and Greenrain/Mentor tabs
- Three-step onboarding wizard
- Pending approval holding page
- Dashboard for profile visibility and connection requests
- Profile detail pages with contact details hidden until an accepted connection
- Admin approval queue
- Firestore and Storage security rules
- Firebase and EmailJS environment templates

## Current Deployment

Hosting and Firestore rules are deployed to Firebase project `buzzing-bird`.

Live site:

```text
https://buzzing-bird.web.app
```

Storage still needs to be created once in Firebase Console before Storage rules can be deployed.

## Local Setup

1. Install Node.js 20 or newer.

2. Install project dependencies:

```bash
npm install
```

3. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/).

4. In Firebase, add a Web App and copy the config values into `.env.local`.

`.env.local` is intentionally ignored by git so real Firebase and EmailJS keys do not get committed.

5. Enable Firebase Auth:

- Go to **Build > Authentication > Sign-in method**
- Enable **Google**
- Add your support email

6. Create Firestore:

- Go to **Build > Firestore Database**
- Create database
- Start in production mode
- Choose the region closest to your church/community

7. Create Storage:

- Go to **Build > Storage**
- Create the default bucket

8. Start the app locally:

```bash
npm run dev
```

9. Open [http://localhost:3000](http://localhost:3000).

## First Admin Setup

Because this app has no paid backend server, the first admin must be created manually once.

1. Sign in to the app with your Google account.
2. Go to Firebase Console > Firestore Database.
3. Open `users/{your_uid}`.
4. Change `role` from `pending` to `admin`.
5. Refresh the app.
6. You should now see the Admin link in the navigation.

After that, the admin panel can approve Greenrain members and mentors.

## Deploy Without Paying Much

This project is configured for static Firebase Hosting.

1. Install Firebase CLI:

```bash
npm install -g firebase-tools
```

2. Log in:

```bash
firebase login
```

3. Connect this folder to your Firebase project:

```bash
firebase use --add
```

4. Build the static site:

```bash
npm run build
```

5. Deploy hosting and rules:

```bash
npm run deploy
```

Firebase's free Spark plan is usually enough for early church/community use. Costs can appear if traffic, file downloads, or storage usage exceed free limits. Avoid Firebase Functions for now because this project is intentionally built without them.

## EmailJS Setup

EmailJS is used because it can send emails from the browser without Firebase Functions.

1. Create an account at [EmailJS](https://www.emailjs.com/).
2. Create an email service.
3. Create templates for approval, rejection, connection notifications, and new signup admin alerts.
4. Copy the service ID, public key, template IDs, and admin notification email into `.env.local`.

Recommended new signup template variables:

```text
to_email
user_name
user_email
requested_role
dashboard_url
```

Important: browser email is convenient but not as secure as a backend email service. Do not put private secrets in EmailJS template variables.

## Project Memory

Use [docs/HANDOFF_SUMMARY.md](/Users/jaehochung/Desktop/Coding%20Project/Buzzing-Bird/docs/HANDOFF_SUMMARY.md) if you start a new Codex workspace. It summarizes the product, architecture, files, and next steps.
