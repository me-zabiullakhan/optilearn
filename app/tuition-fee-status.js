import { useMemo } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/src/context/auth-context';
import {
  formatFeePeriodLabel,
  getDuePeriodsForStudent,
  getPaidPeriodsForStudent,
  getStudentFeeAmount,
} from '@/src/utils/fees';

export default function TuitionFeeStatusScreen() {
  const { currentUser, students, feeCollections } = useAuth();
  const student = useMemo(() => {
    const studentByDocId = students.find((item) => item.id === currentUser?.profile?.id);
    if (studentByDocId) {
      return studentByDocId;
    }
    const studentById = students.find(
      (item) =>
        String(item.studentId || '').toUpperCase() === String(currentUser?.profile?.studentId || '').toUpperCase() ||
        String(item.rollNumber || '').toUpperCase() === String(currentUser?.profile?.rollNumber || '').toUpperCase()
    );
    if (studentById) {
      return studentById;
    }
    return currentUser?.role === 'student'
      ? {
          id: currentUser?.profile?.id || '',
          name: currentUser?.profile?.name || 'Student',
          rollNumber: currentUser?.profile?.rollNumber || currentUser?.profile?.studentId || '-',
          studentId: currentUser?.profile?.studentId || '',
          feeType: 'Monthly',
          feeAmount: 0,
          transportFee: 0,
          admissionDate: new Date().toISOString(),
          isActive: true,
        }
      : null;
  }, [currentUser?.profile?.id, currentUser?.profile?.name, currentUser?.profile?.rollNumber, currentUser?.profile?.studentId, currentUser?.role, students]);

  const feePeriods = useMemo(() => {
    if (!student) {
      return [];
    }
    const paidPeriods = getPaidPeriodsForStudent(student, feeCollections);
    return getDuePeriodsForStudent(student, new Date())
      .map((key) => ({
        key,
        label: formatFeePeriodLabel(key, student.feeType),
        paid: paidPeriods.has(key),
      }))
      .reverse();
  }, [feeCollections, student]);

  const feeAmount = getStudentFeeAmount(student);
  const pendingCount = feePeriods.filter((period) => !period.paid).length;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={30} />
        </Pressable>
        <Text style={styles.headerTitle}>Tuition Fee Status</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.studentCard}>
          <Text style={styles.studentName}>{student?.name || currentUser?.profile?.name || 'Student'}</Text>
          <Text style={styles.studentMeta}>{student?.rollNumber || '-'}</Text>
          <Text style={styles.feeLine}>Monthly Fee: Rs {feeAmount || 0}</Text>
          <Text style={styles.summaryLine}>
            {pendingCount ? `${pendingCount} due till present month` : 'All fees paid till present month'}
          </Text>
        </View>

        {feePeriods.map((month) => (
          <View key={month.key} style={[styles.monthCard, month.paid && styles.paidMonthCard]}>
            <View style={styles.monthRow}>
              <Text style={styles.monthTitle}>{month.label}</Text>
              <View style={month.paid ? styles.paidBadge : styles.pendingBadge}>
                <Text style={month.paid ? styles.paidText : styles.pendingText}>{month.paid ? 'Paid' : 'Pending'}</Text>
              </View>
            </View>
            <Text style={month.paid ? styles.amountPaid : styles.amountDue}>
              {month.paid ? 'Paid Amount' : 'Amount Due'}: Rs {feeAmount.toFixed(2)}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#eef1f6', flex: 1 },
  header: {
    alignItems: 'center',
    backgroundColor: '#4338ca',
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  backButton: { marginRight: 10, padding: 4 },
  headerTitle: { color: '#ffffff', fontSize: 24, fontWeight: '800' },
  content: { paddingBottom: 22 },
  studentCard: {
    backgroundColor: '#ffffff',
    borderBottomColor: '#e5e7eb',
    borderBottomWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 18,
  },
  studentName: { color: '#111827', fontSize: 42, fontWeight: '800' },
  studentMeta: { color: '#6b7280', fontSize: 28, marginTop: 2 },
  feeLine: { color: '#4338ca', fontSize: 34, fontWeight: '700', marginTop: 8 },
  summaryLine: { color: '#4b5563', fontSize: 16, fontWeight: '700', marginTop: 8 },
  monthCard: {
    backgroundColor: '#ffffff',
    borderLeftColor: '#ef4444',
    borderLeftWidth: 4,
    borderRadius: 14,
    marginHorizontal: 14,
    marginTop: 14,
    padding: 14,
  },
  paidMonthCard: {
    borderLeftColor: '#22c55e',
  },
  monthRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  monthTitle: { color: '#111827', fontSize: 20, fontWeight: '800' },
  pendingBadge: { backgroundColor: '#fee2e2', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  paidBadge: { backgroundColor: '#dcfce7', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  pendingText: { color: '#991b1b', fontSize: 16, fontWeight: '700' },
  paidText: { color: '#166534', fontSize: 16, fontWeight: '700' },
  amountDue: { color: '#991b1b', fontSize: 18, fontWeight: '700', marginTop: 10 },
  amountPaid: { color: '#166534', fontSize: 18, fontWeight: '700', marginTop: 10 },
});
