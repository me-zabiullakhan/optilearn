import { useEffect, useMemo, useState } from 'react';
import { Alert, Animated, AppState, Linking, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

import { AppHeader } from '@/src/components/app-header';
import { useAuth } from '@/src/context/auth-context';
import { db, isFirebaseConfigured } from '@/src/lib/firebase';

const STATUS_OPTIONS = [
  { label: 'Present', color: '#dff8e5', textColor: '#2f9d57' },
  { label: 'Absent', color: '#fde2e2', textColor: '#dc6b6b' },
  { label: 'Leave', color: '#fff3c9', textColor: '#b67a14' },
  { label: 'Holiday', color: '#f2e6ff', textColor: '#9057d5' },
];

export default function AttendanceTakeScreen() {
  const params = useLocalSearchParams();
  const { batches, students, currentUser, leaveRequests } = useAuth();
  const [selectedDate, setSelectedDate] = useState(parseDate(params.date));
  const [statusMap, setStatusMap] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [showSentModal, setShowSentModal] = useState(false);
  const [selectedStatuses, setSelectedStatuses] = useState(['Present', 'Absent', 'Leave', 'Holiday']);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [messageQueue, setMessageQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [whatsAppTemplates, setWhatsAppTemplates] = useState({
    attendancePresent: 'Dear parent, {studentName} is present on {date}.',
    attendanceAbsent: 'Dear parent, {studentName} was absent on {date}.',
    attendanceLeave: 'Dear parent, {studentName} is on leave on {date}.',
    attendanceHoliday: 'Dear parent, {studentName} has holiday on {date}.',
    attendanceAll: 'Dear parent, attendance update for {studentName}: {status} on {date}.',
  });
  const tickScale = useState(new Animated.Value(0.2))[0];

  const batchId = String(params.batchId || '');
  const batch = batches.find((item) => item.id === batchId);
  const dateKey = formatDateKey(selectedDate);
  const batchStudents = useMemo(
    () =>
      students.filter(
        (student) =>
          student.batchIds?.includes(batchId) ||
          (batch?.name && Array.isArray(student.batches) && student.batches.includes(batch.name))
      ),
    [batch?.name, batchId, students]
  );
  const approvedLeavesByStudent = useMemo(() => {
    const leaves = {};
    (leaveRequests || [])
      .filter((item) => item.status === 'Approved' && item.fromDate <= dateKey && item.toDate >= dateKey)
      .forEach((item) => {
        leaves[item.requesterId] = item;
      });
    return leaves;
  }, [dateKey, leaveRequests]);
  const studentsWithPhone = useMemo(
    () => batchStudents.filter((student) => sanitizePhone(student.mobile1 || student.mobile || student.phone)),
    [batchStudents]
  );

  useEffect(() => {
    let isMounted = true;

    async function loadAttendance() {
      const defaultMap = Object.fromEntries(batchStudents.map((student) => [student.id, 'Present']));

      if (!isFirebaseConfigured || !db || !currentUser?.academyId || !batchId) {
        if (isMounted) {
          setStatusMap(defaultMap);
        }
        return;
      }

      try {
        const attendanceSnap = await getDoc(
          doc(db, 'academies', currentUser.academyId, 'batches', batchId, 'attendance', dateKey)
        );

        if (attendanceSnap.exists()) {
          const records = attendanceSnap.data()?.records || {};
          if (isMounted) {
            setStatusMap({ ...defaultMap, ...records });
          }
          return;
        }
      } catch {}

      if (isMounted) {
        setStatusMap(defaultMap);
      }
    }

    loadAttendance();

    return () => {
      isMounted = false;
    };
  }, [batchId, batchStudents, currentUser?.academyId, dateKey]);

  useEffect(() => {
    let active = true;
    async function loadTemplates() {
      if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'academies', currentUser.academyId, 'settings', 'app'));
        if (!active || !snap.exists()) {
          return;
        }
        const communication = snap.data()?.communication || {};
        setWhatsAppTemplates((current) => ({
          ...current,
          attendancePresent: communication.attendancePresent || current.attendancePresent,
          attendanceAbsent: communication.attendanceAbsent || current.attendanceAbsent,
          attendanceLeave: communication.attendanceLeave || current.attendanceLeave,
          attendanceHoliday: communication.attendanceHoliday || current.attendanceHoliday,
          attendanceAll: communication.attendanceAll || current.attendanceAll,
        }));
      } catch {}
    }
    loadTemplates();
    return () => {
      active = false;
    };
  }, [currentUser?.academyId]);

  useEffect(() => {
    if (!showWhatsAppModal || !studentsWithPhone.length) {
      return;
    }
    setSelectedStudentIds(studentsWithPhone.map((student) => student.id));
  }, [showWhatsAppModal, studentsWithPhone]);

  useEffect(() => {
    if (!showSentModal) {
      return;
    }
    tickScale.setValue(0.2);
    Animated.spring(tickScale, { toValue: 1, useNativeDriver: true }).start();
  }, [showSentModal, tickScale]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || queueIndex < 0 || !messageQueue.length) {
        return;
      }
      const nextIndex = queueIndex + 1;
      if (nextIndex >= messageQueue.length) {
        setQueueIndex(-1);
        setShowWhatsAppModal(false);
        setShowSentModal(true);
        return;
      }
      setQueueIndex(nextIndex);
      openWhatsAppForStudent(messageQueue[nextIndex], dateKey, statusMap, whatsAppTemplates);
    });
    return () => subscription.remove();
  }, [dateKey, messageQueue, queueIndex, statusMap, whatsAppTemplates]);

  const setAllStatus = (status) => {
    setStatusMap(Object.fromEntries(batchStudents.map((student) => [student.id, status])));
  };

  const setStudentStatus = (studentId, status) => {
    setStatusMap((current) => ({ ...current, [studentId]: status }));
  };

  const handleSave = async () => {
    if (!batchId || !currentUser?.academyId) {
      return;
    }

    setIsSaving(true);

    try {
      if (isFirebaseConfigured && db) {
        await setDoc(doc(db, 'academies', currentUser.academyId, 'batches', batchId, 'attendance', dateKey), {
          batchId,
          batchName: batch?.name || '',
          date: dateKey,
          records: statusMap,
        });
        await saveStudentAttendanceSummaries({
          academyId: currentUser.academyId,
          batch,
          batchId,
          dateKey,
          statusMap,
          students: batchStudents,
        });
      }
      setShowWhatsAppModal(true);
    } catch (error) {
      const message = String(error?.message || '');
      if (message.includes('permission') || message.includes('insufficient')) {
        Alert.alert('Permission denied', 'You do not have permission to save attendance for this batch.');
      } else {
        Alert.alert('Save failed', 'Unable to save attendance right now. Please try again.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const toggleStatus = (status) => {
    setSelectedStatuses((current) =>
      current.includes(status) ? current.filter((item) => item !== status) : [...current, status]
    );
  };

  const toggleStudent = (studentId) => {
    setSelectedStudentIds((current) =>
      current.includes(studentId) ? current.filter((item) => item !== studentId) : [...current, studentId]
    );
  };

  const handleSendWhatsApp = async () => {
    const targets = studentsWithPhone.filter(
      (student) =>
        selectedStudentIds.includes(student.id) &&
        selectedStatuses.includes(statusMap[student.id] || 'Present')
    );
    if (!targets.length) {
      Alert.alert('No recipients', 'Select at least one student and status to send.');
      return;
    }
    setMessageQueue(targets);
    setQueueIndex(0);
    await openWhatsAppForStudent(targets[0], dateKey, statusMap, whatsAppTemplates);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Modal animationType="slide" transparent visible={showWhatsAppModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Send WhatsApp Messages</Text>
            <Text style={styles.modalSubtitle}>Select status and students</Text>

            <View style={styles.statusRow}>
              <Pressable onPress={() => setSelectedStatuses(['Present', 'Absent', 'Leave', 'Holiday'])} style={styles.selectAllChip}>
                <Text style={styles.selectAllText}>All Status</Text>
              </Pressable>
              {STATUS_OPTIONS.map((option) => (
                <Pressable
                  key={`wa-${option.label}`}
                  onPress={() => toggleStatus(option.label)}
                  style={[styles.statusChip, { backgroundColor: option.color }, selectedStatuses.includes(option.label) && styles.activeStatusChip]}>
                  <Text style={[styles.statusChipText, { color: option.textColor }]}>{option.label}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.modalSelectRow}>
              <Pressable onPress={() => setSelectedStudentIds(studentsWithPhone.map((student) => student.id))} style={styles.linkButton}>
                <Text style={styles.linkButtonText}>Select All</Text>
              </Pressable>
              <Pressable onPress={() => setSelectedStudentIds([])} style={styles.linkButton}>
                <Text style={styles.linkButtonText}>Clear</Text>
              </Pressable>
            </View>

            <ScrollView style={styles.modalStudentList}>
              {studentsWithPhone.map((student) => (
                <Pressable key={`wa-stu-${student.id}`} onPress={() => toggleStudent(student.id)} style={styles.modalStudentRow}>
                  <Ionicons color={selectedStudentIds.includes(student.id) ? '#4f46e5' : '#9ca3af'} name={selectedStudentIds.includes(student.id) ? 'checkbox' : 'square-outline'} size={20} />
                  <Text style={styles.modalStudentText}>{student.name} ({statusMap[student.id] || 'Present'})</Text>
                </Pressable>
              ))}
            </ScrollView>

            <View style={styles.modalActionRow}>
              <Pressable onPress={() => router.back()} style={styles.cancelButton}>
                <Text style={styles.cancelButtonText}>Save & Close</Text>
              </Pressable>
              <Pressable onPress={handleSendWhatsApp} style={styles.saveButton}>
                <Text style={styles.saveButtonText}>Send</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal animationType="fade" transparent visible={showSentModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.sentCard}>
            <Animated.View style={[styles.tickWrap, { transform: [{ scale: tickScale }] }]}>
              <Ionicons color="#ffffff" name="checkmark" size={34} />
            </Animated.View>
            <Text style={styles.sentTitle}>Sent to all successfully</Text>
            <Pressable onPress={() => router.back()} style={styles.doneButton}>
              <Text style={styles.doneButtonText}>Save & Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <AppHeader title="Take Attendance" rightAction="SMS" />

      <View style={styles.dateBar}>
        <Pressable onPress={() => setSelectedDate(moveDate(selectedDate, -1))} style={styles.dateNav}>
          <Ionicons color="#ffffff" name="arrow-back" size={20} />
        </Pressable>
        <Text style={styles.dateText}>{formatDisplayDate(selectedDate)}</Text>
        <Pressable onPress={() => setSelectedDate(moveDate(selectedDate, 1))} style={styles.dateNav}>
          <Ionicons color="#ffffff" name="arrow-forward" size={20} />
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.helperText}>Click to set all students</Text>
        <View style={styles.statusRow}>
          {STATUS_OPTIONS.map((option) => (
            <Pressable
              key={option.label}
              onPress={() => setAllStatus(option.label)}
              style={[styles.statusChip, { backgroundColor: option.color }]}>
              <Text style={[styles.statusChipText, { color: option.textColor }]}>{option.label}</Text>
            </Pressable>
          ))}
        </View>

        {batchStudents.map((student) => {
          const approvedLeave = approvedLeavesByStudent[student.id];
          return (
          <View key={student.id} style={styles.studentCard}>
            <View style={styles.studentHeader}>
              <View>
                <Text style={styles.rollNumber}>{student.rollNumber || student.studentId || '-'}</Text>
                <Text style={styles.studentName}>{student.name}</Text>
                <Text style={styles.batchLabel}>{batch?.name || student.batches?.join(', ') || '-'}</Text>
                {approvedLeave ? (
                  <View style={styles.approvedLeaveLine}>
                    <Ionicons color="#16a34a" name="checkmark-circle" size={15} />
                    <Text style={styles.approvedLeaveText}>
                      Leave approved: {approvedLeave.fromDateLabel || formatDisplayDate(approvedLeave.fromDate)} to {approvedLeave.toDateLabel || formatDisplayDate(approvedLeave.toDate)} by {approvedLeave.approvedByName || approvedLeave.approvedByRole || 'Admin'}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Ionicons color="#5645df" name="information-circle-outline" size={20} />
            </View>

            <View style={styles.statusRow}>
              {STATUS_OPTIONS.map((option) => {
                const isSelected = statusMap[student.id] === option.label;
                return (
                  <Pressable
                    key={option.label}
                    onPress={() => setStudentStatus(student.id, option.label)}
                    style={[
                      styles.statusChip,
                      { backgroundColor: option.color },
                      isSelected && styles.activeStatusChip,
                    ]}>
                    <Text style={[styles.statusChipText, { color: option.textColor }]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
          );
        })}

        <Pressable disabled={isSaving} onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>{isSaving ? 'Saving...' : 'Save Attendance'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

async function openWhatsAppForStudent(student, dateKey, statusMap, templates) {
  const status = statusMap[student.id] || 'Present';
  const phone = sanitizePhone(student.mobile1 || student.mobile || student.phone);
  if (!phone) {
    return;
  }
  const template = getTemplateForStatus(status, templates);
  const message = fillTemplate(template, {
    studentName: student.name || 'Student',
    date: dateKey,
    status,
    batchName: student.batches?.join(', ') || '',
  });
  const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  await Linking.openURL(url);
}

function getTemplateForStatus(status, templates) {
  if (status === 'Present') {
    return templates.attendancePresent;
  }
  if (status === 'Absent') {
    return templates.attendanceAbsent;
  }
  if (status === 'Leave') {
    return templates.attendanceLeave;
  }
  if (status === 'Holiday') {
    return templates.attendanceHoliday;
  }
  return templates.attendanceAll;
}

function fillTemplate(template, values) {
  return String(template || '')
    .replaceAll('{studentName}', values.studentName || '')
    .replaceAll('{date}', values.date || '')
    .replaceAll('{status}', values.status || '')
    .replaceAll('{batchName}', values.batchName || '');
}

function sanitizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

function parseDate(value) {
  const parsed = toDateObject(value);
  return parsed || new Date();
}

function moveDate(date, offset) {
  const safeDate = toDateObject(date) || new Date();
  const next = new Date(safeDate);
  next.setDate(next.getDate() + offset);
  return next;
}

function formatDateKey(date) {
  const safeDate = toDateObject(date) || new Date();
  return `${safeDate.getFullYear()}-${String(safeDate.getMonth() + 1).padStart(2, '0')}-${String(
    safeDate.getDate()
  ).padStart(2, '0')}`;
}

function formatDisplayDate(date) {
  const safeDate = toDateObject(date);
  if (!safeDate) {
    return '-';
  }
  const day = String(safeDate.getDate()).padStart(2, '0');
  const month = String(safeDate.getMonth() + 1).padStart(2, '0');
  return `${day}-${month}-${safeDate.getFullYear()}`;
}

function toDateObject(value) {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  if (typeof value?.toDate === 'function') {
    const converted = value.toDate();
    return converted instanceof Date && !Number.isNaN(converted.getTime()) ? converted : null;
  }

  if (typeof value === 'object' && Number.isFinite(value.seconds)) {
    const converted = new Date(value.seconds * 1000);
    return Number.isNaN(converted.getTime()) ? null : converted;
  }

  const converted = new Date(String(value));
  return Number.isNaN(converted.getTime()) ? null : converted;
}

async function saveStudentAttendanceSummaries({ academyId, batch, batchId, dateKey, statusMap, students }) {
  const monthKey = dateKey.slice(0, 7);
  const day = dateKey.slice(8, 10);

  await Promise.all(
    students.map(async (student) => {
      const status = statusMap[student.id] || 'Present';
      const studentKey = getStudentAttendanceKey(student);
      if (!studentKey) {
        return;
      }

      const summaryRef = doc(db, 'academies', academyId, 'studentAttendance', `${studentKey}_${monthKey}`);
      const existingSnap = await getDoc(summaryRef);
      const existing = existingSnap.exists() ? existingSnap.data() : {};
      const dayStatuses = {
        ...(existing.dayStatuses || {}),
        [dateKey]: status,
      };
      const sequence = buildMonthSequence(monthKey, dayStatuses);
      const counts = countStatuses(dayStatuses);

      await setDoc(
        summaryRef,
        {
          academyId,
          studentId: studentKey,
          studentDocId: student.id || '',
          studentLoginId: student.studentId || '',
          studentRollNumber: student.rollNumber || '',
          studentName: student.name || '',
          batchId,
          batchName: batch?.name || '',
          monthKey,
          lastMarkedDate: dateKey,
          lastMarkedDay: day,
          dayStatuses,
          sequence,
          counts,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    })
  );
}

function getStudentAttendanceKey(student) {
  return sanitizeDocKey(student?.id || student?.studentId || student?.rollNumber || student?.name);
}

function sanitizeDocKey(value) {
  return String(value || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
}

function countStatuses(dayStatuses) {
  return Object.values(dayStatuses || {}).reduce(
    (counts, status) => ({
      ...counts,
      [status]: (counts[status] || 0) + 1,
    }),
    { Present: 0, Absent: 0, Leave: 0, Holiday: 0 }
  );
}

function buildMonthSequence(monthKey, dayStatuses) {
  const [year, month] = monthKey.split('-').map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const shortCode = { Present: 'P', Absent: 'A', Leave: 'L', Holiday: 'H' };
  return Array.from({ length: daysInMonth }, (_, index) => {
    const key = `${monthKey}-${String(index + 1).padStart(2, '0')}`;
    return shortCode[dayStatuses[key]] || '-';
  }).join(',');
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#ffffff',
    flex: 1,
  },
  dateBar: {
    alignItems: 'center',
    backgroundColor: '#352c8e',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  dateNav: {
    padding: 4,
  },
  dateText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
  },
  content: {
    padding: 12,
    paddingBottom: 32,
  },
  helperText: {
    color: '#8f96a8',
    fontSize: 12,
    textAlign: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  statusChip: {
    borderRadius: 999,
    minWidth: 76,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  activeStatusChip: {
    borderColor: '#5645df',
    borderWidth: 1.5,
  },
  statusChipText: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  studentCard: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 14,
    padding: 14,
    shadowColor: '#8f95b2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  studentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  rollNumber: {
    color: '#5645df',
    fontSize: 16,
    fontWeight: '800',
  },
  studentName: {
    color: '#263142',
    fontSize: 24,
    fontWeight: '800',
    marginTop: 4,
  },
  batchLabel: {
    color: '#737c8d',
    fontSize: 16,
    marginTop: 4,
  },
  approvedLeaveLine: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 5,
    marginTop: 6,
  },
  approvedLeaveText: {
    color: '#15803d',
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '700',
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 18,
    minHeight: 52,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  modalOverlay: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    flex: 1,
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    maxHeight: '82%',
    padding: 14,
  },
  modalTitle: { color: '#111827', fontSize: 18, fontWeight: '800' },
  modalSubtitle: { color: '#6b7280', marginBottom: 10, marginTop: 4 },
  selectAllChip: {
    backgroundColor: '#eef2ff',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectAllText: { color: '#4338ca', fontWeight: '700' },
  modalSelectRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  linkButton: { backgroundColor: '#eef2ff', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  linkButtonText: { color: '#4338ca', fontWeight: '700' },
  modalStudentList: { marginTop: 10, maxHeight: 220 },
  modalStudentRow: { alignItems: 'center', flexDirection: 'row', gap: 8, marginBottom: 8 },
  modalStudentText: { color: '#1f2937', fontSize: 14 },
  modalActionRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  sentCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
  },
  tickWrap: {
    alignItems: 'center',
    backgroundColor: '#22c55e',
    borderRadius: 30,
    height: 60,
    justifyContent: 'center',
    width: 60,
  },
  sentTitle: { color: '#111827', fontSize: 18, fontWeight: '800', marginTop: 12 },
  doneButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    marginTop: 14,
    minHeight: 42,
    paddingHorizontal: 16,
    justifyContent: 'center',
  },
  doneButtonText: { color: '#ffffff', fontWeight: '800' },
});
