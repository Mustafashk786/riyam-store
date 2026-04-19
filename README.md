<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/2721d5cc-53f0-4316-92b8-df015d97bee8

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Firebase Role Model

Signup now always creates a user profile with role `user`.

Example user document in `users/{uid}`:

```json
{
   "name": "Riya",
   "email": "riya@example.com",
   "role": "user",
   "createdAt": "2026-04-19T09:30:00.000Z"
}
```

### Role assignment rules

- New signups can only create `role: "user"`
- Only existing `superAdmin` can update user roles in-app
- Admin panel access is restricted to `admin` and `superAdmin`

### Manual admin/superAdmin assignment

Use Firebase Console for manual promotion:

1. Open Firestore `users` collection
2. Open the target user document
3. Set `role` to `admin` or `superAdmin`

### Optional first-user bootstrap (recommended backend-only)

If you want first-user auto-bootstrap, do it on backend (Cloud Function/Admin SDK), not client code.

Suggested logic:

1. Trigger on user creation
2. Check if `users` collection is empty
3. If empty and email matches a hardcoded owner email, set role to `superAdmin`
4. Otherwise set role to `user`

## One-time role cleanup (keep only one superAdmin)

Install deps first:

```bash
npm install
```

Run migration script with env vars:

```bash
KEEP_SUPERADMIN_EMAIL=owner@example.com FIREBASE_SERVICE_ACCOUNT_PATH=./service-account.json npm run roles:fix
```

PowerShell example:

```powershell
$env:KEEP_SUPERADMIN_EMAIL="owner@example.com"
$env:FIREBASE_SERVICE_ACCOUNT_PATH="./service-account.json"
npm run roles:fix
```

What it does:

- Keeps `KEEP_SUPERADMIN_EMAIL` as `superAdmin`
- Converts extra `superAdmin` users to `user`
- Preserves existing `admin`, `editor`, and `user` roles
