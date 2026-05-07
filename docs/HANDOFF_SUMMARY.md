# Buzzing Bird Handoff Summary

Use this file when continuing the project in a new Codex workspace.

## Current State

This workspace contains the foundation for **Buzzing Bird**, a church career mentorship app.

Hosting and Firestore rules have been deployed to Firebase project `buzzing-bird`.

Live URL: `https://buzzing-bird.web.app`

The stack is:

- Next.js 14 App Router
- TypeScript
- Tailwind CSS
- Firebase modular SDK
- Firebase Auth, Firestore, Storage, Hosting
- EmailJS for browser-triggered emails

The app is built for static Firebase Hosting with `next.config.js` using `output: "export"`.

## Product Scope

Buzzing Bird connects:

- Greenrain members seeking mentorship
- Church mentors offering career help
- Admins approving new signups

All new users start with `role: "pending"`. Admins approve them as `greenrain` or `mentor`. Profiles stay private during onboarding and become public when an admin approves them.

## Important Files

- `src/lib/firebase.ts`: Firebase browser SDK setup with placeholder env variables.
- `src/lib/types.ts`: TypeScript interfaces matching the data model.
- `src/lib/firestore.ts`: Reusable Firestore helpers requested by the user.
- `src/lib/auth.tsx`: Google Auth context and pending user creation.
- `firestore.rules`: Role, profile, and connection access rules.
- `storage.rules`: User-folder upload rules.
- `src/app/page.tsx`: Main directory.
- `src/app/onboarding/page.tsx`: Three-step signup wizard.
- `src/app/dashboard/page.tsx`: User profile and connection dashboard.
- `src/app/profile/[id]/profile-client.tsx`: Full profile detail and connection request UI.
- `src/app/admin/page.tsx`: Admin approval/rejection queue.

## Security Notes

- Non-admin users cannot change `role`, `approvedAt`, or `approvedBy`.
- New signups can create their own user doc only as `pending`.
- Profile public reads require `isPublic == true` and an approved profile owner role.
- Pending users can draft their own profile.
- Connection doc IDs are deterministic: `greenrainId_mentorId`.
- Accepted connection partners can read each other's `users/{uid}` contact preference fields.
- Storage lets authenticated users upload only under `users/{uid}/`.

## Known Limitations

- There is no file upload UI yet for resumes or profile images.
- EmailJS is configured as a helper, but connection emails are limited because there is no backend function to safely look up another user's email before acceptance.
- Signup admin notification hooks exist through EmailJS using `NEXT_PUBLIC_EMAILJS_SIGNUP_TEMPLATE_ID` and `NEXT_PUBLIC_ADMIN_NOTIFICATION_EMAIL`, but no email will send until those values are configured.
- First admin setup must be done manually in Firestore.
- Rejecting a pending user deletes the Firestore user/profile draft, but does not delete the Firebase Auth account.
- The app has not yet been connected to a real Firebase project in this workspace.
- Next.js 14 static export needs one placeholder generated profile route, so `src/app/profile/[id]/page.tsx` returns `__profile__` from `generateStaticParams`. `firebase.json` rewrites `/profile/**` to that generated page, and real profile data loads client-side from Firebase.
- `npm audit --omit=dev` reports remaining Next 14 advisories whose automatic fix is Next 16. This project keeps Next 14 because that was the requested stack and Firebase Hosting is static-exported.

## Next Best Steps

1. In Firebase Console, enable Google Authentication if it is not enabled yet.
2. Sign in once at `https://buzzing-bird.web.app`.
3. Manually set your Firestore `users/{uid}.role` to `admin`.
4. Complete onboarding with test Greenrain and Mentor accounts.
5. Test admin approval.
6. Test connection request and acceptance.
7. In Firebase Console, create Storage by clicking Build > Storage > Get started.
8. Deploy Storage rules after Storage exists: `firebase deploy --only storage`.

## Product Enhancements To Consider Later

- Resume/profile image upload UI using Firebase Storage.
- More precise admin rejection reasons.
- Better contact fields for KakaoTalk and LinkedIn.
- Admin email notification when a new signup appears.
- CSV export for church admins.
- Accessibility QA and mobile browser QA.
