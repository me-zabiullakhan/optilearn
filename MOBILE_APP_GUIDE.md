# OptiLearn Android App Guide

This guide is based on the source you shared in `optilearn---institute-management (1).zip`.

Your current web app is:

- React + TypeScript
- Firebase Auth + Firestore + Storage
- Admin, staff, student, and super-admin roles
- Module-heavy: batches, students, attendance, fees, exams, enquiry, study material, homework, quizzes, leave, notice board, transport, staff attendance, reports, subscription

The best Android path is:

1. Build a real React Native app with Expo Router.
2. Reuse the same TypeScript domain models.
3. Move shared business logic into services.
4. Rebuild each screen natively instead of trying to wrap the web UI.

## 1. What I extracted from your web app

Main entities from your `types.ts`:

- `Academy`
- `Batch`
- `Student`
- `Staff`
- `FeeCollection`
- `Exam`
- `StudyMaterial`
- `Homework`
- `Quiz`
- `LeaveRequest`
- `Task`
- `Notice`
- `TransportRoute`
- `StaffAttendance`

Main role flows from your components:

- Admin: dashboard, batches, students, fees, attendance, staff, settings, reports, transport, exams, enquiry, study material, homework, quiz, leave, notice board
- Student: dashboard, fee status, attendance, study material, homework, quizzes, notices, transport, leave
- Staff: dashboard, schedule, notices, attendance, batch access
- Super admin: academy management and subscriptions

## 2. Recommended mobile architecture

Create the app with this structure:

```text
optilearn-mobile/
  app/
    _layout.tsx
    index.tsx
    login.tsx
    attendance.tsx
    students/
      [id].tsx
    (tabs)/
      _layout.tsx
      index.tsx
      students.tsx
      fees.tsx
      more.tsx
  src/
    components/
    context/
    data/
    services/
    types/
```

Why this works well:

- `app/` handles routing
- `src/types/` keeps your web and mobile models aligned
- `src/services/` will hold Firebase code
- `src/components/` keeps reusable mobile widgets clean

## 3. Step-by-step setup in VS Code

### Step 1: Create the project

```bash
npx create-expo-app@latest optilearn-mobile -t tabs
cd optilearn-mobile
```

### Step 2: Install the packages you will need

```bash
npm install firebase @react-native-async-storage/async-storage react-hook-form zod
```

Optional but recommended later:

```bash
npm install @tanstack/react-query zustand
```

### Step 3: Run the app

```bash
npx expo start
```

In VS Code terminal:

- Press `a` to open Android
- Or scan with Expo Go on Android

### Step 4: Copy the scaffold files

I already created a starter mobile scaffold in:

- [app/_layout.tsx](C:/Users/Lenovo/Desktop/OPTILEARN/optilearn/app/_layout.tsx)
- [app/login.tsx](C:/Users/Lenovo/Desktop/OPTILEARN/optilearn/app/login.tsx)
- [app/(tabs)/index.tsx](C:/Users/Lenovo/Desktop/OPTILEARN/optilearn/app/(tabs)/index.tsx)
- [app/attendance.tsx](C:/Users/Lenovo/Desktop/OPTILEARN/optilearn/app/attendance.tsx)
- [src/types/domain.ts](C:/Users/Lenovo/Desktop/OPTILEARN/optilearn/src/types/domain.ts)
- [src/context/auth-context.tsx](C:/Users/Lenovo/Desktop/OPTILEARN/optilearn/src/context/auth-context.tsx)
- [src/data/mock-data.ts](C:/Users/Lenovo/Desktop/OPTILEARN/optilearn/src/data/mock-data.ts)

Use these as your starting point.

## 4. Firebase setup for mobile

Your web app uses Firebase project `class-captain-01`.

Create `src/services/firebase.ts` like this:

```ts
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  getReactNativePersistence,
} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: 'YOUR_API_KEY',
  authDomain: 'class-captain-01.firebaseapp.com',
  projectId: 'class-captain-01',
  storageBucket: 'class-captain-01.firebasestorage.app',
  messagingSenderId: '877432208495',
  appId: 'YOUR_APP_ID',
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth =
  getApps().length > 0
    ? getAuth(app)
    : initializeAuth(app, {
        persistence: getReactNativePersistence(AsyncStorage),
      });

export const db = getFirestore(app);
export const storage = getStorage(app);
```

Then replace the mock auth logic in [src/context/auth-context.tsx](C:/Users/Lenovo/Desktop/OPTILEARN/optilearn/src/context/auth-context.tsx) with Firebase login and role lookup from Firestore.

## 5. How to map the web app to native screens

Convert in this order:

1. Login and role resolution
2. Dashboard
3. Batches
4. Students
5. Attendance
6. Fees
7. Notices
8. Homework
9. Study material
10. Exams and quizzes
11. Transport
12. Reports
13. Staff attendance
14. Super admin panel

Reason:

- Login, students, attendance, fees are your highest-value daily flows
- Reports and super-admin can come later

## 6. Example service pattern

Create one service per module.

Example: `src/services/student-service.ts`

```ts
import { collection, getDocs, query } from 'firebase/firestore';
import { db } from './firebase';
import type { Student } from '../types/domain';

export async function getStudentsByAcademy(academyId: string): Promise<Student[]> {
  const q = query(collection(db, 'academies', academyId, 'students'));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  })) as Student[];
}
```

Do the same for:

- `batch-service.ts`
- `attendance-service.ts`
- `fee-service.ts`
- `exam-service.ts`
- `homework-service.ts`
- `notice-service.ts`

## 7. Example screen migration method

For each web component:

1. Keep the data type the same.
2. Move Firestore reads and writes into a service.
3. Replace web-only UI with React Native UI.
4. Keep validation rules identical.
5. Test that mobile reads and writes the same documents.

Example mappings from your web app:

- `components/NewStudentPage.tsx` -> `app/students/new.tsx`
- `components/TakeAttendancePage.tsx` -> `app/attendance.tsx`
- `components/FeeDuesListPage.tsx` -> `app/fees/dues.tsx`
- `components/StudentFeeDetailsPage.tsx` -> `app/fees/[studentId].tsx`
- `components/ManageExamsPage.tsx` -> `app/exams/index.tsx`
- `components/HomeworkPage.tsx` -> `app/homework/index.tsx`
- `components/NoticeBoardPage.tsx` -> `app/notices/index.tsx`
- `components/TransportOptionsPage.tsx` -> `app/transport/index.tsx`

## 8. Important mobile changes from web

Do not port these directly:

- `window.print`
- large desktop tables
- hover menus
- multi-column dashboard layouts
- web file upload assumptions

Instead:

- Use cards and lists
- Use stacked forms
- Use bottom tabs + stack navigation
- Use document picker / image picker for uploads
- Use share sheets for receipts and PDF actions

## 9. Suggested development order in VS Code

### Phase 1

- Auth
- Dashboard
- Student list
- Student details
- Attendance
- Fees summary

### Phase 2

- Batch management
- Homework
- Study material
- Notices
- Staff dashboard
- Student dashboard

### Phase 3

- Exams
- Quizzes
- Transport
- Leave
- Reports
- Super admin

## 10. What is already prepared for you in this workspace

I replaced the Expo starter with a migration-friendly shell that already includes:

- role-based mock login
- mobile dashboard
- students list
- student details
- fees summary
- attendance prototype
- shared domain types based on your web app

So your next step is not “start from zero”. It is:

1. Open [MOBILE_APP_GUIDE.md](C:/Users/Lenovo/Desktop/OPTILEARN/optilearn/MOBILE_APP_GUIDE.md)
2. Run the Expo project
3. Install Firebase packages
4. Replace mock data with real Firestore services
5. Migrate one web module at a time

## 11. First modules I recommend you build next

Start with these exact files:

- `src/services/firebase.ts`
- `src/services/auth-service.ts`
- `src/services/student-service.ts`
- `src/services/attendance-service.ts`
- `app/students/index.tsx`
- `app/students/[id].tsx`
- `app/attendance.tsx`

If you want, I can do the next step too: I can turn this scaffold into a real Firebase-connected app and migrate your `Students` plus `Attendance` modules first.
