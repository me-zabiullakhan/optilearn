import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { ScreenShell } from '@/src/components/screen-shell';
import { getAllStudents } from '@/src/services/mock-repository';
import { useAuth } from '@/src/context/auth-context';

export default function RegistrationFormListScreen() {
  const { students: liveStudents } = useAuth();
  const students = liveStudents?.length ? liveStudents : getAllStudents();

  return (
    <ScreenShell showBackButton title="Select Student for Form">
      {students.length ? (
        students.map((student) => (
          <Pressable
            key={student.id}
            onPress={() => router.push(`/registration-form-view/${student.id}`)}
            style={styles.card}>
            <View>
              <Text style={styles.name}>{student.name}</Text>
              <Text style={styles.meta}>{student.id}</Text>
            </View>
            <View style={[styles.badge, student.isActive ? styles.activeBadge : styles.inactiveBadge]}>
              <Text style={[styles.badgeText, student.isActive ? styles.activeBadgeText : styles.inactiveBadgeText]}>
                {student.isActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </Pressable>
        ))
      ) : (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyTitle}>No students found</Text>
          <Text style={styles.emptySubtitle}>Add a student to view their registration form.</Text>
        </View>
      )}
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    padding: 14,
    shadowColor: '#9aa4b2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  name: {
    color: '#312e81',
    fontSize: 16,
    fontWeight: '800',
  },
  meta: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 4,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  activeBadge: {
    backgroundColor: '#dcfce7',
  },
  inactiveBadge: {
    backgroundColor: '#fee2e2',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  activeBadgeText: {
    color: '#15803d',
  },
  inactiveBadgeText: {
    color: '#dc2626',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    color: '#374151',
    fontSize: 18,
    fontWeight: '800',
  },
  emptySubtitle: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});
