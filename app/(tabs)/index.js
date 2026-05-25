import { useEffect, useMemo, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { collection, onSnapshot } from 'firebase/firestore';

import { useAuth } from '@/src/context/auth-context';
import { db, isFirebaseConfigured } from '@/src/lib/firebase';
import { canUserSeeNotice } from '@/src/utils/notices';
import { getStudentDueSummary, getStudentFeeAmount } from '@/src/utils/fees';

const OPTILEARN_LOGO = require('../../assets/images/optilearn-logo.png');

const FEATURE_ITEMS = [
  { title: 'Batches', color: '#18c7bd', iconSet: 'MaterialCommunityIcons', icon: 'account-group' },
  { title: 'Students', color: '#2f6df6', iconSet: 'MaterialCommunityIcons', icon: 'account-group' },
  { title: 'Timetable', color: '#ef3f9a', iconSet: 'Ionicons', icon: 'clipboard-outline' },
  { title: 'Attendance', color: '#9b37f1', iconSet: 'Feather', icon: 'user-check' },
  { title: 'Tuition Fees', color: '#1fc78f', iconSet: 'Ionicons', icon: 'card-outline' },
  { title: 'Income/Expenses', color: '#ff7a0f', iconSet: 'MaterialCommunityIcons', icon: 'tray-arrow-down' },
  { title: 'Manage Exams', color: '#8adb12', iconSet: 'MaterialCommunityIcons', icon: 'school-outline' },
  { title: 'Enquiry Manager', color: '#19bfe3', iconSet: 'Ionicons', icon: 'alert-circle-outline' },
  { title: 'Staff Manager', color: '#1f92dc', iconSet: 'Feather', icon: 'user' },
  { title: 'Reports', color: '#f14444', iconSet: 'Ionicons', icon: 'document-text-outline' },
  { title: 'Study Material', color: '#33425d', iconSet: 'Feather', icon: 'folder' },
  { title: 'Homework', color: '#26cb62', iconSet: 'Feather', icon: 'book-open' },
  { title: 'Online Quiz', color: '#19aa9d', iconSet: 'MaterialCommunityIcons', icon: 'laptop' },
  { title: 'Leave Manager', color: '#4184ff', iconSet: 'Ionicons', icon: 'calendar-outline' },
  { title: 'To Do Task', color: '#6a7ea2', iconSet: 'Feather', icon: 'calendar' },
  { title: 'Notice Board', color: '#0d9bc8', iconSet: 'Ionicons', icon: 'chatbox-ellipses-outline' },
  { title: 'Transport', color: '#ffb200', iconSet: 'MaterialCommunityIcons', icon: 'bus-school' },
  { title: 'Settings', color: '#ea2424', iconSet: 'Ionicons', icon: 'settings-outline' },
];

const FEATURE_ROUTES = {
  Batches: '/batches',
  Students: '/student-options',
  Timetable: '/schedule-classes',
  Attendance: '/attendance',
  'Tuition Fees': '/fees',
  'Income/Expenses': '/income-expenses',
  'Manage Exams': '/create-exam',
  'Enquiry Manager': '/enquiry-manager',
  'Staff Manager': '/staff-options',
  Reports: '/reports',
  'Study Material': '/study-materials',
  Homework: '/assign-homework',
  'Online Quiz': '/create-quiz',
  'Leave Manager': '/leave-manager',
  'To Do Task': '/to-do-list',
  'Notice Board': '/notices',
  Transport: '/transport',
  Settings: '/module/settings',
};

const DRAWER_ITEMS = [
  ['Batches', '/batches'],
  ['Students', '/student-options'],
  ['Attendance', '/attendance'],
  ['Timetable', '/schedule-classes'],
  ['Tuition Fees', '/fees'],
  ['Subscription', '/subscription-billing'],
  ['Income/Expenses', '/income-expenses'],
  ['Manage Exams', '/create-exam'],
  ['Enquiry Manager', '/enquiry-manager'],
  ['Staff Manager', '/staff-options'],
  ['Leave Manager', '/leave-manager'],
  ['Reports', '/reports'],
  ['Study Material', '/study-materials'],
  ['Homework', '/assign-homework'],
  ['Online Quiz', '/create-quiz'],
  ['To Do Task', '/to-do-list'],
  ['Notice Board', '/notices'],
  ['Transport', '/transport'],
  ['Legal', '/legal-policies'],
  ['Settings', '/module/settings'],
];

const STUDENT_DRAWER_ITEMS = [
  ['My Academy', '/profile'],
  ['Timetable', '/schedule-classes'],
  ['Attendance', '/attendance'],
  ['Fee Status', '/tuition-fee-status'],
  ['Exams', '/create-exam'],
  ['Online Quiz', '/create-quiz'],
  ['Study Material', '/study-materials'],
  ['Homework', '/my-homework'],
  ['My Leave', '/leave-manager'],
  ['Notice Board', '/notices'],
  ['Transport', '/transport'],
];

const STUDENT_SHORTCUTS = [
  { title: 'My Academy', color: '#17b3d8', iconSet: 'Ionicons', icon: 'home-outline', route: '/profile' },
  { title: 'Attendance', color: '#9b37f1', iconSet: 'Feather', icon: 'user-check', route: '/attendance' },
  { title: 'Tuition Fees', color: '#22c55e', iconSet: 'Ionicons', icon: 'card-outline', route: '/tuition-fee-status' },
  { title: 'Exams', color: '#84cc16', iconSet: 'MaterialCommunityIcons', icon: 'school-outline', route: '/create-exam' },
  { title: 'Online Quiz', color: '#ec4899', iconSet: 'MaterialCommunityIcons', icon: 'laptop', route: '/create-quiz' },
  { title: 'Study Material', color: '#23324d', iconSet: 'Feather', icon: 'folder', route: '/study-materials' },
  { title: 'Homework', color: '#14b8a6', iconSet: 'Feather', icon: 'book-open', route: '/my-homework' },
  { title: 'My Leave', color: '#3b82f6', iconSet: 'Ionicons', icon: 'calendar-outline', route: '/leave-manager' },
  { title: 'Notice Board', color: '#0891b2', iconSet: 'Ionicons', icon: 'chatbox-ellipses-outline', route: '/notices' },
];
const STAFF_BASE_DRAWER_ITEMS = [
  ['My Academy', '/profile'],
  ['Timetable', '/schedule-classes'],
  ['My Leave', '/leave-manager'],
  ['Notice Board', '/notices'],
  ['Transport', '/transport'],
];

const EMPTY_CURRENT_USER = {
  role: 'admin',
  academyId: '',
  academyName: '',
  academyLogoUrl: '',
  profile: {
    id: '',
    name: '',
    email: '',
  },
};
const EMPTY_BATCH_IDS = [];

export default function DashboardScreen() {
  const { currentUser, batches, students, staff, schedules, feeCollections, financeEntries, notices, homework, leaveRequests, enquiries, studentsCount, staffCount, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [financePeriod, setFinancePeriod] = useState('month');
  const [attendanceStats, setAttendanceStats] = useState({ present: 0, leave: 0, absent: 0, total: 0 });
  const [upcomingQuizzes, setUpcomingQuizzes] = useState([]);
  const { width } = useWindowDimensions();
  const activeUser = currentUser || EMPTY_CURRENT_USER;

  const greeting = getGreetingByTime();
  const todayKey = formatDateKeyLocal(new Date());
  const liveStudents = students || [];
  const liveStaff = staff || [];
  const todaySchedules = schedules.filter((item) => item.dateKey === todayKey);
  const academyLogoSource = activeUser.academyLogoUrl
    ? { uri: activeUser.academyLogoUrl }
    : OPTILEARN_LOGO;

  const stats = [
    {
      title: 'Total Batches',
      value: String(batches.length),
      detail: `${batches.filter((batch) => batch.isActive).length} Active / ${batches.filter((batch) => !batch.isActive).length} Inactive`,
      icon: 'account-group',
    },
    {
      title: 'Total Students',
      value: String(studentsCount),
      detail: `${studentsCount} Active / 0 Inactive`,
      icon: 'account-group',
    },
    {
      title: 'Total Staff',
      value: String(staffCount),
      detail: `${staffCount} Active / 0 Inactive`,
      icon: 'account',
    },
  ];

  const studentRecord = liveStudents.find((student) => student.id === activeUser.profile.id);
  const staffRecord = liveStaff.find((member) => member.id === activeUser.profile.id);
  const isStudent = activeUser.role === 'student';
  const isStaff = activeUser.role === 'staff';
  const effectiveStudentBatchIds = useMemo(() => {
    if (studentRecord?.batchIds?.length) {
      return studentRecord.batchIds;
    }
    if (activeUser?.profile?.batchIds?.length) {
      return activeUser.profile.batchIds;
    }
    const batchNames = studentRecord?.batches?.length
      ? studentRecord.batches
      : activeUser?.profile?.batches || [];
    if (Array.isArray(batchNames) && batchNames.length) {
      return batches.filter((batch) => batchNames.includes(batch.name)).map((batch) => batch.id);
    }
    return EMPTY_BATCH_IDS;
  }, [activeUser?.profile?.batchIds, activeUser?.profile?.batches, batches, studentRecord?.batchIds, studentRecord?.batches]);
  const inferredStudentBatchIds = useMemo(() => {
    if (!isStudent) {
      return EMPTY_BATCH_IDS;
    }
    const identityPool = [activeUser.profile.id, activeUser.profile.name, activeUser?.profile?.studentId, activeUser?.profile?.rollNumber, studentRecord?.studentId, studentRecord?.rollNumber]
      .map((item) => String(item || '').trim().toLowerCase())
      .filter(Boolean);
    if (!identityPool.length) {
      return EMPTY_BATCH_IDS;
    }
    return batches
      .filter((batch) => {
        const linkedIds = [
          ...(Array.isArray(batch.studentIds) ? batch.studentIds : []),
          ...(Array.isArray(batch.students) ? batch.students : []),
          ...(Array.isArray(batch.studentUids) ? batch.studentUids : []),
          ...(Array.isArray(batch.rollNumbers) ? batch.rollNumbers : []),
        ]
          .map((item) => String(item || '').trim().toLowerCase())
          .filter(Boolean);
        return linkedIds.some((item) => identityPool.includes(item));
      })
      .map((batch) => batch.id);
  }, [activeUser?.profile?.rollNumber, activeUser?.profile?.studentId, activeUser.profile.id, activeUser.profile.name, batches, isStudent, studentRecord?.rollNumber, studentRecord?.studentId]);
  const studentSchedule = todaySchedules
    .filter((schedule) =>
      effectiveStudentBatchIds.length
        ? effectiveStudentBatchIds.includes(schedule.batchId)
        : studentRecord?.batches?.includes(schedule.batchName) || activeUser?.profile?.batches?.includes(schedule.batchName)
    )
    .flatMap((schedule) =>
      schedule.entries.map((entry) => ({
        ...entry,
        batchName: schedule.batchName,
      }))
    );
  const staffSchedule = todaySchedules.flatMap((schedule) =>
    schedule.entries
      .filter((entry) => entry.teacherId === activeUser.profile.id || entry.teacherName === activeUser.profile.name)
      .map((entry) => ({
        ...entry,
        batchName: schedule.batchName,
      }))
  );
  const adminTodayClasses = todaySchedules.reduce(
    (count, schedule) => count + schedule.entries.filter((entry) => entry.type === 'class').length,
    0
  );
  const allStudentEntries = useMemo(() => {
    if (!studentRecord) {
      return [];
    }
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    return schedules
      .filter((schedule) =>
        effectiveStudentBatchIds.length
          ? effectiveStudentBatchIds.includes(schedule.batchId)
          : studentRecord?.batches?.includes(schedule.batchName) || activeUser?.profile?.batches?.includes(schedule.batchName)
      )
      .flatMap((schedule) =>
        (schedule.entries || []).map((entry) => ({
          ...entry,
          batchName: schedule.batchName,
          dateKey: schedule.dateKey,
          sortScore: getScheduleSortScore(schedule.dateKey, entry.startTime, now, nowMinutes),
        }))
      )
      .filter((item) => item.sortScore >= 0)
      .sort((a, b) => a.sortScore - b.sortScore);
  }, [activeUser?.profile?.batches, effectiveStudentBatchIds, schedules, studentRecord]);
  const allStaffEntries = useMemo(() => {
    const now = new Date();
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    return schedules
      .flatMap((schedule) =>
        (schedule.entries || [])
          .filter((entry) => entry.teacherId === activeUser.profile.id || entry.teacherName === activeUser.profile.name)
          .map((entry) => ({
            ...entry,
            batchName: schedule.batchName,
            dateKey: schedule.dateKey,
            sortScore: getScheduleSortScore(schedule.dateKey, entry.startTime, now, nowMinutes),
          }))
      )
      .filter((item) => item.sortScore >= 0)
      .sort((a, b) => a.sortScore - b.sortScore);
  }, [activeUser.profile.id, activeUser.profile.name, schedules]);
  const upcomingSchedule = isStudent ? allStudentEntries : isStaff ? allStaffEntries : [];
  const staffPermissions = useMemo(() => {
    const permissions = { markAttendance: false, uploadStudyMaterial: false, collectFees: false, manageHomework: false };
    if (!staffRecord?.permissionsByBatch) {
      return permissions;
    }
    Object.values(staffRecord.permissionsByBatch).forEach((perm) => {
      if (perm?.markAttendance) {
        permissions.markAttendance = true;
      }
      if (perm?.uploadStudyMaterial) {
        permissions.uploadStudyMaterial = true;
      }
      if (perm?.collectFees) {
        permissions.collectFees = true;
      }
      if (perm?.manageHomework) {
        permissions.manageHomework = true;
      }
    });
    return permissions;
  }, [staffRecord?.permissionsByBatch]);
  const staffMenuItems = useMemo(() => {
    const next = [...STAFF_BASE_DRAWER_ITEMS];
    if (staffPermissions.markAttendance) {
      next.splice(2, 0, ['Attendance', '/attendance']);
    }
    if (staffPermissions.collectFees) {
      next.splice(3, 0, ['Fees', '/fees']);
    }
    if (staffPermissions.uploadStudyMaterial) {
      next.splice(4, 0, ['Study Material', '/study-materials']);
    }
    if (staffPermissions.manageHomework) {
      next.splice(5, 0, ['Homework', '/assign-homework']);
    }
    return next;
  }, [staffPermissions.collectFees, staffPermissions.manageHomework, staffPermissions.markAttendance, staffPermissions.uploadStudyMaterial]);
  const staffShortcuts = useMemo(() => {
    const next = [
      { title: 'My Academy', color: '#17b3d8', iconSet: 'Ionicons', icon: 'home-outline', route: '/profile' },
      { title: 'Timetable', color: '#ef3f9a', iconSet: 'Ionicons', icon: 'clipboard-outline', route: '/schedule-classes' },
      { title: 'My Leave', color: '#3b82f6', iconSet: 'Ionicons', icon: 'calendar-outline', route: '/leave-manager' },
      { title: 'Notice Board', color: '#0891b2', iconSet: 'Ionicons', icon: 'chatbox-ellipses-outline', route: '/notices' },
      { title: 'Transport', color: '#f59e0b', iconSet: 'MaterialCommunityIcons', icon: 'bus-school', route: '/transport' },
    ];
    if (staffPermissions.markAttendance) {
      next.unshift({ title: 'Attendance', color: '#9b37f1', iconSet: 'Feather', icon: 'user-check', route: '/attendance' });
    }
    if (staffPermissions.collectFees) {
      next.push({ title: 'Fees', color: '#22c55e', iconSet: 'Ionicons', icon: 'card-outline', route: '/fees' });
    }
    if (staffPermissions.uploadStudyMaterial) {
      next.push({ title: 'Study Material', color: '#23324d', iconSet: 'Feather', icon: 'folder', route: '/study-materials' });
    }
    if (staffPermissions.manageHomework) {
      next.push({ title: 'Homework', color: '#14b8a6', iconSet: 'Feather', icon: 'book-open', route: '/assign-homework' });
    }
    return next;
  }, [staffPermissions.collectFees, staffPermissions.manageHomework, staffPermissions.markAttendance, staffPermissions.uploadStudyMaterial]);
  const menuItems = isStudent ? STUDENT_DRAWER_ITEMS : isStaff ? staffMenuItems : DRAWER_ITEMS;
  const selectedBatchIds = useMemo(() => {
    if (!isStudent) {
      return effectiveStudentBatchIds;
    }
    return Array.from(new Set([...(effectiveStudentBatchIds || []), ...(inferredStudentBatchIds || [])]));
  }, [effectiveStudentBatchIds, inferredStudentBatchIds, isStudent]);
  const studentIdentityKeys = useMemo(
    () =>
      [
        activeUser.profile.id,
        activeUser.profile.name,
        studentRecord?.id,
        studentRecord?.name,
        studentRecord?.studentId,
        studentRecord?.rollNumber,
        activeUser?.profile?.studentId,
        activeUser?.profile?.rollNumber,
      ]
        .map((item) => String(item || '').trim())
        .filter(Boolean),
    [
      activeUser?.profile?.rollNumber,
      activeUser?.profile?.studentId,
      activeUser.profile.id,
      activeUser.profile.name,
      studentRecord?.id,
      studentRecord?.name,
      studentRecord?.rollNumber,
      studentRecord?.studentId,
    ]
  );
  const filteredHomework = useMemo(
    () => (homework || []).filter((item) => !item.batchId || selectedBatchIds.includes(item.batchId)),
    [homework, selectedBatchIds]
  );
  const filteredNotices = useMemo(
    () =>
      (notices || []).filter(
        (item) =>
          canUserSeeNotice(item, activeUser.role, selectedBatchIds, staffRecord?.batchIds || [])
      ),
    [activeUser.role, notices, selectedBatchIds, staffRecord?.batchIds]
  );
  const notificationCount = useMemo(() => {
    if (activeUser.role === 'admin') {
      return filteredNotices.length;
    }
    if (isStudent) {
      return filteredNotices.length + filteredHomework.length + upcomingSchedule.length + upcomingQuizzes.length;
    }
    if (isStaff) {
      return filteredNotices.length + upcomingSchedule.length + leaveRequests.filter((item) => item.requesterId === activeUser.profile.id).length;
    }
    return filteredNotices.length + enquiries.length + leaveRequests.filter((item) => item.status === 'Pending').length;
  }, [activeUser.profile.id, activeUser.role, enquiries.length, filteredHomework.length, filteredNotices.length, isStaff, isStudent, leaveRequests, upcomingQuizzes.length, upcomingSchedule.length]);
  const financeSummary = useMemo(
    () => getFinanceSummary(financeEntries || [], financePeriod),
    [financeEntries, financePeriod]
  );
  const studentFeeSummary = useMemo(() => {
    if (!isStudent || !studentRecord) {
      return null;
    }
    return getStudentDueSummary(studentRecord, feeCollections || [], new Date());
  }, [feeCollections, isStudent, studentRecord]);
  const studentFeeAmount = useMemo(
    () => (studentRecord ? getStudentFeeAmount(studentRecord) : 0),
    [studentRecord]
  );

  useEffect(() => {
    if (!isStudent || !isFirebaseConfigured || !db || !activeUser.academyId || !activeUser.profile.id) {
      setAttendanceStats({ present: 0, leave: 0, absent: 0, total: 0 });
      return undefined;
    }

    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const totals = { Present: 0, Leave: 0, Absent: 0, Holiday: 0 };
    const batchDayStatus = {};
    const recompute = () =>
      setAttendanceStats({
        present: Number(totals.Present || 0),
        leave: Number(totals.Leave || 0),
        absent: Number(totals.Absent || 0),
        holiday: Number(totals.Holiday || 0),
        total: Number(totals.Present || 0) + Number(totals.Leave || 0) + Number(totals.Absent || 0) + Number(totals.Holiday || 0),
      });

    const unsubscribe = onSnapshot(
      collection(db, 'academies', activeUser.academyId, 'studentAttendance'),
      (snapshot) => {
        totals.Present = 0;
        totals.Leave = 0;
        totals.Absent = 0;
        totals.Holiday = 0;
        snapshot.docs.forEach((docItem) => {
          const data = docItem.data();
          if (data.monthKey !== monthKey || !matchesStudentSummary(data, studentIdentityKeys)) {
            return;
          }
          const counts = data.counts || {};
          totals.Present += Number(counts.Present || 0);
          totals.Leave += Number(counts.Leave || 0);
          totals.Absent += Number(counts.Absent || 0);
          totals.Holiday += Number(counts.Holiday || 0);
        });
        if (!totals.Present && !totals.Leave && !totals.Absent && !totals.Holiday) {
          totals.Present = 0;
          totals.Leave = 0;
          totals.Absent = 0;
          totals.Holiday = 0;
          Object.values(batchDayStatus).forEach((status) => {
            if (status && totals[status] !== undefined) {
              totals[status] += 1;
            }
          });
        }
        recompute();
      },
      () => setAttendanceStats({ present: 0, leave: 0, absent: 0, total: 0 })
    );

    const batchUnsubs = (selectedBatchIds || []).map((batchId) =>
      onSnapshot(
        collection(db, 'academies', activeUser.academyId, 'batches', batchId, 'attendance'),
        (snapshot) => {
          snapshot.docs.forEach((docItem) => {
            const dateKey = normalizeAttendanceDateKey(docItem.id);
            if (!dateKey.startsWith(monthKey)) {
              return;
            }
            const status = getRecordStatus(docItem.data()?.records, studentIdentityKeys);
            if (status) {
              batchDayStatus[`${batchId}_${dateKey}`] = status;
            }
          });
          if (!totals.Present && !totals.Leave && !totals.Absent && !totals.Holiday) {
            totals.Present = 0;
            totals.Leave = 0;
            totals.Absent = 0;
            totals.Holiday = 0;
            Object.values(batchDayStatus).forEach((status) => {
              if (status && totals[status] !== undefined) {
                totals[status] += 1;
              }
            });
            recompute();
          }
        },
        () => {}
      )
    );

    return () => {
      unsubscribe();
      batchUnsubs.forEach((unsub) => unsub());
    };
  }, [activeUser.academyId, activeUser.profile.id, isStudent, selectedBatchIds, studentIdentityKeys]);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !activeUser.academyId) {
      setUpcomingQuizzes([]);
      return undefined;
    }
    const unsubscribe = onSnapshot(
      collection(db, 'academies', activeUser.academyId, 'quizzes'),
      (snap) => {
        const now = Date.now();
        const items = snap.docs
          .map((docItem) => ({ id: docItem.id, ...docItem.data() }))
          .map((quiz) => {
            const startDate = toDateFromAny(quiz.dateTime);
            const start = startDate ? startDate.getTime() : 0;
            return { ...quiz, start };
          })
          .filter((quiz) => quiz.start > now)
          .filter((quiz) => {
            if (isStudent) {
              return !quiz.batchId || selectedBatchIds.includes(quiz.batchId);
            }
            if (isStaff) {
              return !quiz.batchId || (staffRecord?.batchIds || []).includes(quiz.batchId);
            }
            return true;
          })
          .sort((a, b) => a.start - b.start);
        setUpcomingQuizzes(items);
      },
      () => setUpcomingQuizzes([])
    );
    return () => unsubscribe();
  }, [activeUser.academyId, isStaff, isStudent, selectedBatchIds, staffRecord?.batchIds]);

  if (!currentUser) {
    return null;
  }

  return (
    <View style={styles.screen}>
      <Modal animationType="fade" transparent visible={menuOpen}>
        <View style={styles.drawerOverlay}>
          <Pressable onPress={() => setMenuOpen(false)} style={styles.drawerBackdrop} />
          <View style={styles.drawer}>
            <View style={styles.drawerHeader}>
              <View style={styles.drawerBrand}>
                <Image resizeMode="contain" source={OPTILEARN_LOGO} style={styles.drawerLogo} />
                <Text style={styles.drawerTitle}>OptiLearn</Text>
              </View>
              <Pressable onPress={() => setMenuOpen(false)}>
                <Ionicons color="#4b5563" name="close" size={24} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {menuItems.map(([label, route]) => (
                <Pressable
                  key={label}
                  onPress={() => {
                    setMenuOpen(false);
                    router.push(route);
                  }}
                  style={styles.drawerItem}>
                  <Text style={styles.drawerItemText}>{label}</Text>
                </Pressable>
              ))}

              <View style={styles.drawerFooter}>
                <Pressable
                  onPress={() => {
                    setMenuOpen(false);
                    router.push('/profile');
                  }}
                  style={styles.drawerFooterItem}>
                  <Text style={styles.drawerFooterText}>My Account</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    setMenuOpen(false);
                    signOut();
                  }}
                  style={styles.drawerFooterItem}>
                  <Text style={styles.drawerFooterText}>Logout</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      <View style={styles.topBar}>
        <View style={styles.topRow}>
          <View style={styles.topLeftGroup}>
            <Pressable onPress={() => setMenuOpen(true)}>
              <Ionicons color="#ffffff" name="menu-outline" size={26} />
            </Pressable>
            <Text numberOfLines={1} style={styles.headerGreeting}>
              {greeting}, {currentUser.role === 'admin' ? currentUser.academyName || currentUser.profile.name : currentUser.profile.name}!
            </Text>
          </View>
          <View style={styles.topActions}>
            <Ionicons color="#ffffff" name="moon-outline" size={22} />
            <Pressable onPress={() => router.push('/notifications')} style={styles.notificationWrap}>
              <Ionicons color="#ffffff" name="notifications-outline" size={22} />
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>{notificationCount}</Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {isStudent || isStaff ? (
          <>
            {isStudent ? (
              <View style={styles.studentAttendanceCard}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Attendance Report</Text>
                </View>
                <Text style={styles.sectionMuted}>Present: {attendanceStats.present}  Leave: {attendanceStats.leave}  Absent: {attendanceStats.absent}</Text>
                <View style={styles.studentSummaryRow}>
                  <View style={[styles.studentSummaryBox, styles.presentSoft]}>
                    <Text style={styles.studentSummaryLabel}>PRESENTS</Text>
                    <Text style={styles.studentSummaryValue}>{attendanceStats.present}</Text>
                  </View>
                  <View style={[styles.studentSummaryBox, styles.leaveSoft]}>
                    <Text style={styles.studentSummaryLabel}>LEAVES</Text>
                    <Text style={styles.studentSummaryValue}>{attendanceStats.leave}</Text>
                  </View>
                  <View style={[styles.studentSummaryBox, styles.absentSoft]}>
                    <Text style={styles.studentSummaryLabel}>ABSENTS</Text>
                    <Text style={styles.studentSummaryValue}>{attendanceStats.absent}</Text>
                  </View>
                </View>
              </View>
            ) : null}
            {isStudent ? (
              <View style={styles.studentAttendanceCard}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Fee Status</Text>
                  <Pressable onPress={() => router.push('/tuition-fee-status')}>
                    <Text style={styles.sectionLink}>Open</Text>
                  </Pressable>
                </View>
                <Text style={styles.sectionMuted}>
                  {studentFeeSummary?.pendingPeriods?.length
                    ? `${studentFeeSummary.pendingPeriods.length} pending periods`
                    : 'All fees paid till present month'}
                </Text>
                <View style={styles.studentSummaryRow}>
                  <View style={[styles.studentSummaryBox, styles.presentSoft]}>
                    <Text style={styles.studentSummaryLabel}>MONTHLY</Text>
                    <Text numberOfLines={1} style={styles.studentMoneyValue}>{formatRupees(studentFeeAmount)}</Text>
                  </View>
                  <View style={[styles.studentSummaryBox, styles.absentSoft]}>
                    <Text style={styles.studentSummaryLabel}>TOTAL DUE</Text>
                    <Text numberOfLines={1} style={styles.studentMoneyValue}>{formatRupees(studentFeeSummary?.totalDue || 0)}</Text>
                  </View>
                </View>
              </View>
            ) : null}
            <View style={styles.studentAttendanceCard}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Upcoming Quizzes</Text>
              </View>
              {upcomingQuizzes.length ? (
                upcomingQuizzes.slice(0, 3).map((quiz) => (
                  <View key={quiz.id} style={styles.scheduleItem}>
                    <Text style={styles.scheduleLabel}>{quiz.title || 'Quiz'}</Text>
                    <Text style={styles.scheduleMeta}>
                      {quiz.subject || '-'} | {quiz.batchName || 'All batches'} | {formatDateLabelFromAny(quiz.dateTime)} {formatTimeLabelFromAny(quiz.dateTime)}
                    </Text>
                  </View>
                ))
              ) : (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyCardText}>No upcoming quizzes.</Text>
                </View>
              )}
            </View>

            <View style={styles.todayScheduleCard}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Today&apos;s Timetable</Text>
                <Pressable onPress={() => router.push('/schedule-classes')}>
                  <Text style={styles.sectionLink}>Open</Text>
                </Pressable>
              </View>
              {upcomingSchedule.length ? (
                upcomingSchedule.slice(0, 4).map((item) => (
                  <View key={`${item.id}-${item.batchName}`} style={styles.scheduleRow}>
                    <View style={styles.scheduleTimeBadge}>
                      <Text style={styles.scheduleTimeText}>{item.startTime} - {item.endTime}</Text>
                    </View>
                    <View style={styles.scheduleTextWrap}>
                      <Text style={styles.scheduleTitle}>{item.type === 'break' ? 'Break' : item.subject || 'Class'}</Text>
                      <Text style={styles.scheduleSubtitle}>{item.batchName}</Text>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.sectionMuted}>No timetable entries for today.</Text>
              )}
            </View>

            <View style={styles.todayScheduleCard}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Latest Updates</Text>
                <Pressable onPress={() => router.push('/notifications')}>
                  <Text style={styles.sectionLink}>All</Text>
                </Pressable>
              </View>
            <Text style={styles.sectionMuted}>Notices: {filteredNotices.length}</Text>
              <Text style={styles.sectionMuted}>Homework: {filteredHomework.length}</Text>
            </View>

            <View style={styles.studentFeatureGrid}>
              {(isStudent ? STUDENT_SHORTCUTS : staffShortcuts).map((item) => (
                <Pressable key={item.title} onPress={() => router.push(item.route)} style={styles.studentFeatureItem}>
                  <View style={[styles.studentFeatureIconWrap, { backgroundColor: item.color }]}>
                    <FeatureIcon item={item} />
                  </View>
                  <Text style={styles.studentFeatureLabel}>{item.title}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}

        {!isStudent && !isStaff ? (
          <>
        <View style={styles.profileCard}>
          <View style={styles.profileIconWrap}>
            <Image resizeMode="contain" source={academyLogoSource} style={styles.profileLogo} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              {currentUser.role === 'admin' ? currentUser.academyName : currentUser.profile.name}
            </Text>
            <Text style={styles.profileEmail}>{currentUser.profile.email}</Text>
            <Text style={styles.profileId}>
              {currentUser.role === 'student'
                ? `Batch: ${studentRecord?.batches?.join(', ') || '-'}`
                : currentUser.role === 'staff'
                  ? `Assigned Batches: ${staffRecord?.batches?.join(', ') || '-'}`
                  : `Academy ID: ${currentUser.academyId}`}
            </Text>
          </View>
        </View>

        {currentUser.role === 'admin' ? (
          <View style={styles.statsRow}>
            {stats.map((item) => (
              <View key={item.title} style={styles.statCard}>
                <View style={styles.statIconWrap}>
                  <MaterialCommunityIcons color="#5b4de8" name={item.icon} size={24} />
                </View>
                <Text style={styles.statTitle}>{item.title}</Text>
                <Text style={styles.statValue}>{item.value}</Text>
                <Text style={styles.statDetail}>{item.detail}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.roleStatsRow}>
            <View style={styles.roleStatCard}>
              <Text style={styles.roleStatLabel}>Today&apos;s Classes</Text>
              <Text style={styles.roleStatValue}>
                {currentUser.role === 'student' ? studentSchedule.filter((item) => item.type === 'class').length : staffSchedule.filter((item) => item.type === 'class').length}
              </Text>
            </View>
            <View style={styles.roleStatCard}>
              <Text style={styles.roleStatLabel}>
                {currentUser.role === 'student' ? 'My Batch' : 'Assigned Batches'}
              </Text>
              <Text style={styles.roleStatValueSmall}>
                {currentUser.role === 'student'
                  ? studentRecord?.batches?.join(', ') || '-'
                  : staffRecord?.batches?.join(', ') || '-'}
              </Text>
            </View>
          </View>
        )}

        {currentUser.role === 'admin' ? (
          <>
            <View style={styles.todayScheduleCard}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Today&apos;s Schedule</Text>
                <Pressable onPress={() => router.push('/schedule-classes')}>
                  <Text style={styles.sectionLink}>Manage</Text>
                </Pressable>
              </View>
              <Text style={styles.sectionMuted}>
                {adminTodayClasses
                  ? `${adminTodayClasses} classes scheduled across ${todaySchedules.length} batch entries today.`
                  : 'No classes scheduled for today yet.'}
              </Text>
            </View>

            <View style={styles.featureGrid}>
              {FEATURE_ITEMS.map((item) => (
                <Pressable
                  key={item.title}
                  onPress={() => router.push(FEATURE_ROUTES[item.title])}
                  style={[styles.featureItem, width < 768 ? styles.featureItemMobile : styles.featureItemDesktop]}>
                  <View style={[styles.featureIconWrap, { backgroundColor: item.color }]}>
                    <FeatureIcon item={item} />
                  </View>
                  <Text style={styles.featureLabel}>{item.title}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : (
          <View style={styles.todayScheduleCard}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>Today&apos;s Schedule</Text>
              <Pressable onPress={() => router.push('/schedule-classes')}>
                <Text style={styles.sectionLink}>Open Timetable</Text>
              </Pressable>
            </View>
            {upcomingSchedule.length ? (
              upcomingSchedule.map((item) => (
                <View key={`${item.id}-${item.batchName}`} style={styles.scheduleRow}>
                  <View style={styles.scheduleTimeBadge}>
                    <Text style={styles.scheduleTimeText}>
                      {item.startTime} - {item.endTime}
                    </Text>
                  </View>
                  <View style={styles.scheduleTextWrap}>
                    <Text style={styles.scheduleTitle}>
                      {item.type === 'break' ? 'Break' : item.subject || 'Class'}
                    </Text>
                    <Text style={styles.scheduleSubtitle}>
                      {item.batchName}
                      {item.teacherName ? ` • ${item.teacherName}` : ''}
                    </Text>
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.sectionMuted}>No classes assigned for today yet.</Text>
            )}
          </View>
        )}

        {currentUser.role === 'admin' ? (
          <View style={styles.financeCard}>
            <View style={styles.financeHeader}>
              <Text style={styles.financeTitle}>Financial Overview</Text>
              <View style={styles.segmentSwitch}>
                <Pressable
                  onPress={() => setFinancePeriod('month')}
                  style={financePeriod === 'month' ? styles.segmentActive : styles.segmentInactive}>
                  <Text style={financePeriod === 'month' ? styles.segmentActiveText : styles.segmentInactiveText}>This Month</Text>
                </Pressable>
                <Pressable
                  onPress={() => setFinancePeriod('overall')}
                  style={financePeriod === 'overall' ? styles.segmentActive : styles.segmentInactive}>
                  <Text style={financePeriod === 'overall' ? styles.segmentActiveText : styles.segmentInactiveText}>Overall</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.financeBar} />

            <View style={styles.financeStats}>
              <View>
                <Text style={styles.financeLabel}>Income</Text>
                <Text style={styles.financeIncome}>{formatRupees(financeSummary.income)}</Text>
              </View>
              <View style={styles.financeRight}>
                <Text style={styles.financeLabel}>Expenses</Text>
                <Text style={styles.financeExpense}>{formatRupees(financeSummary.expenses)}</Text>
              </View>
            </View>

            <View style={styles.financeFooter}>
              <View>
                <Text style={styles.financeLabel}>Net Balance</Text>
                <Text style={financeSummary.balance >= 0 ? styles.financeIncome : styles.financeExpense}>
                  {formatRupees(financeSummary.balance)}
                </Text>
              </View>
              <Pressable
                onPress={() => router.push('/income-expenses')}
                style={styles.detailsButton}>
                <Text style={styles.detailsButtonText}>View Details</Text>
                <Ionicons color="#5b4de8" name="arrow-forward" size={16} />
              </Pressable>
            </View>
          </View>
        ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function FeatureIcon({ item }) {
  if (item.iconSet === 'Ionicons') {
    return <Ionicons color="#ffffff" name={item.icon} size={27} />;
  }

  if (item.iconSet === 'Feather') {
    return <Feather color="#ffffff" name={item.icon} size={24} />;
  }

  return <MaterialCommunityIcons color="#ffffff" name={item.icon} size={26} />;
}

function getGreetingByTime() {
  const hour = new Date().getHours();

  if (hour < 12) {
    return 'Good Morning';
  }

  if (hour < 17) {
    return 'Good Afternoon';
  }

  if (hour < 21) {
    return 'Good Evening';
  }

  return 'Good Night';
}

function getFinanceSummary(entries, period) {
  const now = new Date();
  const filteredEntries = entries.filter((entry) => {
    if (period !== 'month') {
      return true;
    }

    const entryDate = new Date(entry.date || entry.paymentDate || entry.createdAt?.toDate?.() || Date.now());
    return entryDate.getMonth() === now.getMonth() && entryDate.getFullYear() === now.getFullYear();
  });

  const income = filteredEntries
    .filter((entry) => String(entry.type || '').toLowerCase() === 'income')
    .reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
  const expenses = filteredEntries
    .filter((entry) => String(entry.type || '').toLowerCase() === 'expense')
    .reduce((sum, entry) => sum + Number(entry.amount || 0), 0);

  return {
    income,
    expenses,
    balance: income - expenses,
  };
}

function formatRupees(amount) {
  return `Rs ${Number(amount || 0).toLocaleString('en-IN')}`;
}

function formatDateKeyLocal(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getScheduleSortScore(dateKey, timeValue, now, nowMinutes) {
  if (!dateKey) {
    return -1;
  }
  const [year, month, day] = String(dateKey).split('-').map(Number);
  if (!year || !month || !day) {
    return -1;
  }
  const entryDate = new Date(year, month - 1, day);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayDiff = Math.floor((entryDate.getTime() - today.getTime()) / 86400000);
  const entryMinutes = parseStartTimeToMinutes(timeValue);
  const effectiveMinutes = entryMinutes >= 0 ? entryMinutes : 0;
  if (dayDiff < 0) {
    return -1;
  }
  if (dayDiff === 0 && entryMinutes >= 0 && entryMinutes < nowMinutes) {
    return -1;
  }
  return dayDiff * 1440 + effectiveMinutes;
}

function parseStartTimeToMinutes(timeValue) {
  const [hourRaw, minuteRaw] = String(timeValue || '').split(':');
  const hour = Number(hourRaw);
  const minute = Number(minuteRaw);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) {
    return -1;
  }
  return hour * 60 + minute;
}

function normalizeAttendanceDateKey(value) {
  const raw = String(value || '').trim().replace(/[./_]/g, '-');
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }
  const ddmmyyyy = raw.match(/^(\d{2})-(\d{2})-(\d{4})$/);
  if (ddmmyyyy) {
    return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
}

function getRecordStatus(records, identityKeys) {
  if (!records || !identityKeys?.length) {
    return '';
  }
  const normalizedMap = {};
  Object.entries(records || {}).forEach(([key, value]) => {
    normalizedMap[normalizeStudentIdentity(key)] = typeof value === 'string' ? value : value?.status || '';
  });
  for (const key of identityKeys) {
    const status = normalizedMap[normalizeStudentIdentity(key)];
    if (status) {
      return status;
    }
  }
  return '';
}

function matchesStudentSummary(summary, identityKeys) {
  const summaryKeys = [
    summary?.studentId,
    summary?.studentDocId,
    summary?.studentLoginId,
    summary?.studentRollNumber,
    summary?.studentName,
  ]
    .map(normalizeStudentIdentity)
    .filter(Boolean);
  return identityKeys.map(normalizeStudentIdentity).some((key) => key && summaryKeys.includes(key));
}

function normalizeStudentIdentity(value) {
  return String(value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
}

function toDateFromAny(value) {
  if (!value) {
    return null;
  }
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value?.toDate === 'function') {
    const parsed = value.toDate();
    return parsed instanceof Date && !Number.isNaN(parsed.getTime()) ? parsed : null;
  }
  if (typeof value === 'object' && Number.isFinite(value.seconds)) {
    const parsed = new Date(value.seconds * 1000);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatDateLabelFromAny(value) {
  const parsed = toDateFromAny(value);
  if (!parsed) {
    return '-';
  }
  return parsed.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function formatTimeLabelFromAny(value) {
  const parsed = toDateFromAny(value);
  if (!parsed) {
    return '-';
  }
  return parsed.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: '#ffffff',
    flex: 1,
  },
  drawerOverlay: {
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    flex: 1,
    flexDirection: 'row',
  },
  drawerBackdrop: {
    flex: 1,
  },
  drawer: {
    backgroundColor: '#ffffff',
    paddingBottom: 24,
    paddingHorizontal: 14,
    paddingTop: 18,
    width: '72%',
  },
  drawerHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  drawerBrand: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  drawerLogo: {
    height: 22,
    width: 22,
  },
  drawerTitle: {
    color: '#1f2937',
    fontSize: 20,
    fontWeight: '800',
    marginLeft: 8,
  },
  drawerItem: {
    paddingVertical: 11,
  },
  drawerItemText: {
    color: '#374151',
    fontSize: 15,
    fontWeight: '500',
  },
  drawerFooter: {
    borderTopColor: '#e5e7eb',
    borderTopWidth: 1,
    marginTop: 16,
    paddingTop: 16,
  },
  drawerFooterItem: {
    paddingVertical: 10,
  },
  drawerFooterText: {
    color: '#374151',
    fontSize: 15,
    fontWeight: '500',
  },
  topBar: {
    backgroundColor: '#4a39d9',
    paddingBottom: 12,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  topLeftGroup: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    marginRight: 8,
  },
  headerGreeting: {
    color: '#ffffff',
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '700',
  },
  topActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  notificationWrap: {
    position: 'relative',
  },
  notificationBadge: {
    alignItems: 'center',
    backgroundColor: '#ff5448',
    borderRadius: 10,
    height: 18,
    justifyContent: 'center',
    position: 'absolute',
    right: -8,
    top: -5,
    width: 18,
  },
  notificationBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  scrollContent: {
    paddingBottom: 34,
  },
  profileCard: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 18,
    flexDirection: 'row',
    marginHorizontal: 14,
    marginTop: 16,
    padding: 16,
    shadowColor: '#3d34b5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
  },
  profileIconWrap: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 28,
    height: 56,
    justifyContent: 'center',
    width: 56,
  },
  profileLogo: {
    height: 34,
    width: 34,
  },
  profileInfo: {
    marginLeft: 14,
  },
  profileName: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '900',
  },
  profileEmail: {
    color: '#e7e4ff',
    fontSize: 14,
    marginTop: 6,
  },
  profileId: {
    color: '#e7e4ff',
    fontSize: 14,
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 14,
    marginTop: 16,
  },
  statCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    flex: 1,
    minHeight: 128,
    padding: 14,
    shadowColor: '#8f95b2',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
  },
  statIconWrap: {
    alignItems: 'center',
    backgroundColor: '#e8e7ff',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    marginBottom: 10,
    width: 44,
  },
  statTitle: {
    color: '#72788a',
    fontSize: 13,
  },
  statValue: {
    color: '#1d2235',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 2,
  },
  statDetail: {
    color: '#8f95a6',
    fontSize: 11,
    marginTop: 4,
  },
  roleStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginHorizontal: 14,
    marginTop: 16,
  },
  roleStatCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    flex: 1,
    padding: 16,
    shadowColor: '#8f95b2',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
  },
  roleStatLabel: {
    color: '#72788a',
    fontSize: 13,
  },
  roleStatValue: {
    color: '#1d2235',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 8,
  },
  roleStatValueSmall: {
    color: '#1d2235',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 10,
  },
  featureGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginHorizontal: 24,
    marginTop: 24,
    rowGap: 24,
  },
  featureItem: {
    alignItems: 'center',
  },
  featureItemDesktop: {
    width: '23%',
  },
  featureItemMobile: {
    width: '31%',
  },
  featureIconWrap: {
    alignItems: 'center',
    borderRadius: 32,
    height: 64,
    justifyContent: 'center',
    width: 64,
  },
  featureLabel: {
    color: '#3a4154',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
    textAlign: 'center',
  },
  studentAttendanceCard: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 18,
    borderWidth: 1,
    marginHorizontal: 14,
    marginTop: 16,
    padding: 16,
  },
  studentSummaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  studentSummaryBox: {
    borderRadius: 12,
    flex: 1,
    padding: 12,
  },
  presentSoft: {
    backgroundColor: '#eef2ff',
  },
  leaveSoft: {
    backgroundColor: '#fef9c3',
  },
  absentSoft: {
    backgroundColor: '#fee2e2',
  },
  studentSummaryLabel: {
    color: '#4b5563',
    fontSize: 12,
    fontWeight: '700',
  },
  studentSummaryValue: {
    color: '#1f2937',
    fontSize: 28,
    fontWeight: '800',
    marginTop: 4,
  },
  studentMoneyValue: {
    color: '#1f2937',
    fontSize: 18,
    fontWeight: '900',
    marginTop: 6,
  },
  studentFeatureGrid: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginHorizontal: 14,
    marginTop: 16,
    padding: 16,
  },
  studentFeatureItem: {
    alignItems: 'center',
    width: '30%',
  },
  studentFeatureIconWrap: {
    alignItems: 'center',
    borderRadius: 30,
    height: 60,
    justifyContent: 'center',
    width: 60,
  },
  studentFeatureLabel: {
    color: '#374151',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
    textAlign: 'center',
  },
  todayScheduleCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    marginHorizontal: 14,
    marginTop: 18,
    padding: 16,
    shadowColor: '#8f95b2',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
  },
  sectionHeaderRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sectionTitle: {
    color: '#1d2235',
    fontSize: 16,
    fontWeight: '800',
  },
  sectionLink: {
    color: '#5146df',
    fontSize: 14,
    fontWeight: '700',
  },
  sectionMuted: {
    color: '#6a7285',
    fontSize: 14,
    lineHeight: 20,
  },
  scheduleRow: {
    alignItems: 'center',
    borderTopColor: '#edf0f5',
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
    paddingTop: 12,
  },
  scheduleTimeBadge: {
    alignItems: 'center',
    backgroundColor: '#ecebff',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 42,
    minWidth: 98,
    paddingHorizontal: 10,
  },
  scheduleTimeText: {
    color: '#5146df',
    fontSize: 12,
    fontWeight: '700',
  },
  scheduleTextWrap: {
    flex: 1,
  },
  scheduleTitle: {
    color: '#1d2235',
    fontSize: 15,
    fontWeight: '700',
  },
  scheduleSubtitle: {
    color: '#6a7285',
    fontSize: 13,
    marginTop: 4,
  },
  financeCard: {
    backgroundColor: '#ffffff',
    borderRadius: 18,
    marginHorizontal: 14,
    marginTop: 30,
    padding: 16,
    shadowColor: '#8f95b2',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
  },
  financeHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  financeTitle: {
    color: '#1d2235',
    fontSize: 16,
    fontWeight: '800',
  },
  segmentSwitch: {
    backgroundColor: '#edf0f8',
    borderRadius: 12,
    flexDirection: 'row',
    padding: 4,
  },
  segmentActive: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  segmentActiveText: {
    color: '#5b4de8',
    fontSize: 12,
    fontWeight: '700',
  },
  segmentInactive: {
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  segmentInactiveText: {
    color: '#657089',
    fontSize: 12,
    fontWeight: '700',
  },
  financeBar: {
    backgroundColor: '#ffd8d8',
    borderRadius: 10,
    height: 12,
    marginTop: 22,
  },
  financeStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  financeLabel: {
    color: '#6a7285',
    fontSize: 14,
  },
  financeIncome: {
    color: '#1d2235',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  financeRight: {
    alignItems: 'flex-end',
  },
  financeExpense: {
    color: '#d52727',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 4,
  },
  financeFooter: {
    alignItems: 'center',
    borderTopColor: '#ebedf5',
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingTop: 18,
  },
  detailsButton: {
    alignItems: 'center',
    backgroundColor: '#ecebff',
    borderRadius: 12,
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  detailsButtonText: {
    color: '#5b4de8',
    fontSize: 14,
    fontWeight: '700',
  },
});
