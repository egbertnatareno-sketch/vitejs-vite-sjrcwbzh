# Rig Schedule App (Internal)

This is a lightweight internal **multi‑rig schedule web app** backed by **Firebase Firestore**.

✅ **No‑install / company‑laptop friendly:** You can run this **100% in your browser** using StackBlitz (recommended).

---

## Features
- Multi‑rig schedule table (sortable)
- Filters: Rig (multi‑select), Status, Contractor, Engineer, Date range, Search
- Click a row to edit job fields in a side drawer
- Conflict flagging (overlapping date ranges on the same rig)
- Excel importer built‑in (upload .xlsx, preview, import to Firestore)
- Lat/Long is intentionally blank (`null`) in every job document

---

# Option A (Recommended): Run in your browser (NO INSTALLS)

### 1) Open StackBlitz
- Go to StackBlitz and create a **Vite + React + TS** project (or “Import Project”)

### 2) Upload these files into StackBlitz
Upload **everything in this folder**:
- `package.json`
- `vite.config.ts`
- `tsconfig.json`
- `index.html`
- `src/`

### 3) Add your Firebase env variables
Create a file named **`.env`** in the project root and paste:

```env
VITE_FIREBASE_API_KEY=YOUR_KEY
VITE_FIREBASE_AUTH_DOMAIN=YOUR_DOMAIN
VITE_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET=YOUR_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID=YOUR_SENDER_ID
VITE_FIREBASE_APP_ID=YOUR_APP_ID
```

✅ Get these values from **Firebase Console → Project settings → Web app config**

### 4) Firestore rules (temporary for testing)
In **Firestore → Rules**, you can use this during setup/testing:

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

### 5) Import your Excel
Open the app → **Import Excel** tab → upload your rig schedule → **Import to Firestore**  
Then go to **Schedule** tab to see everything.

---

# Option B: Run locally (if you’re allowed)

## 1) Install dependencies
```bash
npm install
```

## 2) Firebase setup
Create a file named `.env.local` in the project root:

```env
VITE_FIREBASE_API_KEY=YOUR_KEY
VITE_FIREBASE_AUTH_DOMAIN=YOUR_DOMAIN
VITE_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET=YOUR_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID=YOUR_SENDER_ID
VITE_FIREBASE_APP_ID=YOUR_APP_ID
```

## 3) Start
```bash
npm run dev
```

Open: http://localhost:5173
