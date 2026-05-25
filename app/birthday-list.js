import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ScreenShell } from '@/src/components/screen-shell';
import { getAllStudents } from '@/src/services/mock-repository';
import { useAuth } from '@/src/context/auth-context';

export default function BirthdayListScreen() {
  const { students: liveStudents } = useAuth();
  const students = liveStudents?.length ? liveStudents : getAllStudents();
  const today = new Date();
  const todayMonthDay = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const birthdayStudents = students.filter(
    (student) => student.isActive && student.dob.substring(5) === todayMonthDay
  );

  return (
    <ScreenShell showBackButton title="Today's Birthdays">
      <View style={styles.todayCard}>
        <Text style={styles.todayText}>
          {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
      </View>

      {birthdayStudents.length ? (
        birthdayStudents.map((student) => (
          <View key={student.id} style={styles.card}>
            <View style={styles.iconWrap}>
              <Ionicons color="#4f46e5" name="gift-outline" size={24} />
            </View>
            <View>
              <Text style={styles.studentName}>{student.name}</Text>
              <Text style={styles.studentMeta}>Batch: {student.batches.join(', ')}</Text>
            </View>
          </View>
        ))
      ) : (
        <View style={styles.emptyWrap}>
          <Ionicons color="#c7d2fe" name="gift-outline" size={64} />
          <Text style={styles.emptyTitle}>No birthdays today</Text>
          <Text style={styles.emptySubtitle}>Come back tomorrow to check again.</Text>
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  todayCard: {
    alignItems: 'center',
    backgroundColor: '#eef2ff',
    borderRadius: 18,
    marginBottom: 18,
    padding: 16,
  },
  todayText: {
    color: '#4338ca',
    fontSize: 15,
    fontWeight: '700',
  },
  card: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 12,
    padding: 14,
    shadowColor: '#9aa4b2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  iconWrap: {
    alignItems: 'center',
    backgroundColor: '#eef2ff',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    marginRight: 12,
    width: 44,
  },
  studentName: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
  },
  studentMeta: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 4,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyTitle: {
    color: '#374151',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 14,
  },
  emptySubtitle: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});
