import { useEffect, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { collection, onSnapshot } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/src/context/auth-context';
import { db, isFirebaseConfigured } from '@/src/lib/firebase';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const WEEK_DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const STATUS_COLOR = { Present: '#22c55e', Absent: '#ef4444', Leave: '#f59e0b', Holiday: '#a855f7' };

export default function AttendanceScreen() {
  const { currentUser, batches, students } = useAuth();
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [records, setRecords] = useState({});

  const monthKey = `${selectedMonth.getFullYear()}-${String(selectedMonth.getMonth() + 1).padStart(2, '0')}`;
  const isStudent = currentUser?.role === 'student';
  const isStaff = currentUser?.role === 'staff';
  const assignedBatchIds = currentUser?.profile?.batchIds || [];
  const staffPermissionBatchIds = useMemo(
    () =>
      Object.entries(currentUser?.profile?.permissionsByBatch || {})
        .filter(([, perm]) => perm?.markAttendance)
        .map(([batchId]) => batchId),
    [currentUser?.profile?.permissionsByBatch]
  );
  const studentRecord = useMemo(
    () =>
      students.find((item) => item.id === currentUser?.profile?.id)
      || students.find(
        (item) =>
          normalizeIdentity(item.studentId) === normalizeIdentity(currentUser?.profile?.studentId)
          || normalizeIdentity(item.rollNumber) === normalizeIdentity(currentUser?.profile?.rollNumber)
      ),
    [currentUser?.profile?.id, currentUser?.profile?.rollNumber, currentUser?.profile?.studentId, students]
  );
  const studentBatchIds = useMemo(() => {
    if (studentRecord?.batchIds?.length) {
      return studentRecord.batchIds;
    }
    if (currentUser?.profile?.batchIds?.length) {
      return currentUser.profile.batchIds;
    }
    const batchNames = studentRecord?.batches || currentUser?.profile?.batches || [];
    if (batchNames.length) {
      return batches.filter((batch) => batchNames.includes(batch.name)).map((batch) => batch.id);
    }
    return [];
  }, [batches, currentUser?.profile?.batchIds, currentUser?.profile?.batches, studentRecord?.batchIds, studentRecord?.batches]);
  const studentIdentityKeys = useMemo(
    () =>
      [
        currentUser?.profile?.id,
        currentUser?.profile?.name,
        studentRecord?.id,
        studentRecord?.name,
        studentRecord?.studentId,
        studentRecord?.rollNumber,
        currentUser?.profile?.studentId,
        currentUser?.profile?.rollNumber,
      ]
        .map((item) => String(item || '').trim())
        .filter(Boolean),
    [
      currentUser?.profile?.id,
      currentUser?.profile?.name,
      currentUser?.profile?.rollNumber,
      currentUser?.profile?.studentId,
      studentRecord?.id,
      studentRecord?.name,
      studentRecord?.rollNumber,
      studentRecord?.studentId,
    ]
  );

  useEffect(() => {
    if (!isStudent || !isFirebaseConfigured || !db || !currentUser?.academyId || !currentUser?.profile?.id) {
      setRecords({});
      return undefined;
    }

    const summaryMap = {};
    const batchMap = {};
    const recompute = () => setRecords({ ...summaryMap, ...batchMap });

    const unsubscribeSummary = onSnapshot(
      collection(db, 'academies', currentUser.academyId, 'studentAttendance'),
      (snapshot) => {
        Object.keys(summaryMap).forEach((key) => delete summaryMap[key]);
        snapshot.docs.forEach((docItem) => {
          const data = docItem.data();
          if (data.monthKey !== monthKey || !matchesStudentSummary(data, studentIdentityKeys)) {
            return;
          }
          Object.entries(data.dayStatuses || {}).forEach(([date, status]) => {
            if (date.startsWith(monthKey) && status) {
              summaryMap[date] = status;
            }
          });
        });
        recompute();
      },
      () => {
        Object.keys(summaryMap).forEach((key) => delete summaryMap[key]);
        recompute();
      }
    );

    const batchUnsubs = (studentBatchIds || []).map((batchId) =>
      onSnapshot(
        collection(db, 'academies', currentUser.academyId, 'batches', batchId, 'attendance'),
        (snapshot) => {
          snapshot.docs.forEach((docItem) => {
            const dateKey = normalizeAttendanceDateKey(docItem.id);
            if (!dateKey.startsWith(monthKey)) {
              return;
            }
            const status = getRecordStatus(docItem.data()?.records, studentIdentityKeys);
            if (status) {
              batchMap[dateKey] = status;
            }
          });
          recompute();
        },
        () => {}
      )
    );

    return () => {
      unsubscribeSummary();
      batchUnsubs.forEach((unsub) => unsub());
    };
  }, [currentUser?.academyId, currentUser?.profile?.id, isStudent, monthKey, studentBatchIds, studentIdentityKeys]);

  if (!isStudent) {
    if (isStaff || currentUser?.role === 'admin') {
      const visibleBatches =
        currentUser?.role === 'admin'
          ? batches.filter((batch) => batch.isActive)
          : batches.filter(
              (batch) =>
                (
                  staffPermissionBatchIds.includes(batch.id) ||
                  assignedBatchIds.includes(batch.id) ||
                  currentUser?.profile?.batches?.includes(batch.name)
                ) &&
                (currentUser?.profile?.permissionsByBatch?.[batch.id]?.markAttendance || staffPermissionBatchIds.includes(batch.id))
            );
      return (
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <Pressable onPress={() => router.back()} style={styles.backButton}>
              <Ionicons color="#ffffff" name="arrow-back" size={28} />
            </Pressable>
            <Text style={styles.headerTitle}>Attendance</Text>
          </View>
          <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
            {visibleBatches.map((batch) => (
              <Pressable
                key={batch.id}
                onPress={() =>
                  router.push({
                    pathname: '/attendance-take',
                    params: { batchId: batch.id, date: formatLocalDateKey(new Date()) },
                  })
                }
                style={styles.batchCard}>
                <Text style={styles.batchTitle}>{batch.name}</Text>
                <Text style={styles.batchMeta}>{batch.time || '-'}</Text>
              </Pressable>
            ))}
            {!visibleBatches.length ? (
              <View style={styles.centerWrap}>
                <Text style={styles.centerText}>
                  {currentUser?.role === 'admin' ? 'Create an active batch first.' : 'No batch assigned for attendance.'}
                </Text>
              </View>
            ) : null}
          </ScrollView>
        </SafeAreaView>
      );
    }
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons color="#ffffff" name="arrow-back" size={28} />
          </Pressable>
          <Text style={styles.headerTitle}>Attendance</Text>
        </View>
        <View style={styles.centerWrap}>
          <Text style={styles.centerText}>Use batch attendance from admin section.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const counts = countMonth(records);
  const calendarGrid = buildCalendarGrid(selectedMonth, records);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={28} />
        </Pressable>
        <Text style={styles.headerTitle}>Attendance</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryTitle}>This Month&apos;s Summary</Text>
          <View style={styles.summaryRow}>
            <SummaryItem color="#22c55e" label="Present" value={counts.Present} />
            <SummaryItem color="#ef4444" label="Absent" value={counts.Absent} />
            <SummaryItem color="#f59e0b" label="Leave" value={counts.Leave} />
            <SummaryItem color="#a855f7" label="Holiday" value={counts.Holiday} />
          </View>
        </View>

        <View style={styles.calendarCard}>
          <View style={styles.monthRow}>
            <Pressable onPress={() => setSelectedMonth(moveMonth(selectedMonth, -1))}>
              <Ionicons color="#111827" name="arrow-back" size={30} />
            </Pressable>
            <Text style={styles.monthText}>{MONTHS[selectedMonth.getMonth()]} {selectedMonth.getFullYear()}</Text>
            <Pressable onPress={() => setSelectedMonth(moveMonth(selectedMonth, 1))}>
              <Ionicons color="#111827" name="arrow-forward" size={30} />
            </Pressable>
          </View>

          <View style={styles.weekHeader}>
            {WEEK_DAYS.map((day, index) => (
              <Text key={`${day}-${index}`} style={styles.weekDay}>{day}</Text>
            ))}
          </View>

          <View style={styles.grid}>
            {calendarGrid.map((cell, index) => (
              <View key={`${cell.dateKey || 'empty'}-${index}`} style={styles.cell}>
                {cell.day ? (
                  <View style={[styles.dayBubble, cell.status ? { backgroundColor: STATUS_COLOR[cell.status] } : null]}>
                    <Text style={[styles.dayText, cell.status ? styles.dayTextFilled : null]}>{cell.day}</Text>
                    {cell.status ? <Ionicons color="#ffffff" name="checkmark" size={12} style={styles.statusTick} /> : null}
                  </View>
                ) : null}
              </View>
            ))}
          </View>
        </View>

        <View style={styles.legendCard}>
          <LegendDot color="#22c55e" label="Present" />
          <LegendDot color="#ef4444" label="Absent" />
          <LegendDot color="#f59e0b" label="Leave" />
          <LegendDot color="#a855f7" label="Holiday" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SummaryItem({ value, label, color }) {
  return (
    <View style={styles.summaryItem}>
      <Text style={[styles.summaryValue, { color }]}>{value}</Text>
      <Text style={styles.summaryLabel}>{label}</Text>
    </View>
  );
}

function LegendDot({ color, label }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

function moveMonth(current, offset) {
  return new Date(current.getFullYear(), current.getMonth() + offset, 1);
}

function formatLocalDateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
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
    normalizedMap[normalizeIdentity(key)] = typeof value === 'string' ? value : value?.status || '';
  });
  for (const key of identityKeys) {
    const status = normalizedMap[normalizeIdentity(key)];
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
    .map(normalizeIdentity)
    .filter(Boolean);
  return identityKeys.map(normalizeIdentity).some((key) => key && summaryKeys.includes(key));
}

function normalizeIdentity(value) {
  return String(value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
}

function countMonth(records) {
  return Object.values(records).reduce(
    (acc, status) => ({ ...acc, [status]: (acc[status] || 0) + 1 }),
    { Present: 0, Absent: 0, Leave: 0, Holiday: 0 }
  );
}

function buildCalendarGrid(date, records) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const totalDays = new Date(year, month + 1, 0).getDate();
  const grid = [];

  for (let i = 0; i < firstDay; i += 1) {
    grid.push({ day: null, dateKey: '' });
  }
  for (let d = 1; d <= totalDays; d += 1) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    grid.push({ day: d, dateKey: key, status: records[key] });
  }
  while (grid.length % 7 !== 0) {
    grid.push({ day: null, dateKey: '' });
  }
  return grid;
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#eceff4', flex: 1 },
  header: {
    alignItems: 'center',
    backgroundColor: '#4338ca',
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  backButton: { marginRight: 10, padding: 4 },
  headerTitle: { color: '#ffffff', fontSize: 26, fontWeight: '800' },
  content: { padding: 14, paddingBottom: 30 },
  summaryCard: { backgroundColor: '#ffffff', borderRadius: 14, padding: 16 },
  summaryTitle: { color: '#1f2937', fontSize: 20, fontWeight: '800', textAlign: 'center' },
  summaryRow: { flexDirection: 'row', marginTop: 16 },
  summaryItem: { alignItems: 'center', flex: 1 },
  summaryValue: { fontSize: 46, fontWeight: '800' },
  summaryLabel: { color: '#6b7280', fontSize: 14, marginTop: -4 },
  calendarCard: { backgroundColor: '#ffffff', borderRadius: 14, marginTop: 14, padding: 14 },
  monthRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  monthText: { color: '#4338ca', fontSize: 22, fontWeight: '900' },
  weekHeader: { flexDirection: 'row', marginTop: 12 },
  weekDay: { color: '#6b7280', flex: 1, fontSize: 20, fontWeight: '700', textAlign: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  cell: { alignItems: 'center', paddingVertical: 7, width: '14.285%' },
  dayBubble: { alignItems: 'center', borderRadius: 18, height: 36, justifyContent: 'center', width: 36 },
  dayText: { color: '#374151', fontSize: 15, fontWeight: '700' },
  dayTextFilled: { color: '#ffffff' },
  statusTick: { position: 'absolute', right: 3, top: 2 },
  legendCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
    padding: 14,
    rowGap: 10,
  },
  legendItem: { alignItems: 'center', flexDirection: 'row', width: '50%' },
  legendDot: { borderRadius: 10, height: 14, marginRight: 8, width: 14 },
  legendText: { color: '#374151', fontSize: 20, fontWeight: '600' },
  centerWrap: { alignItems: 'center', flex: 1, justifyContent: 'center' },
  centerText: { color: '#6b7280', fontSize: 16 },
  batchCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    marginBottom: 10,
    padding: 14,
  },
  batchTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '800',
  },
  batchMeta: {
    color: '#6b7280',
    marginTop: 4,
  },
});
