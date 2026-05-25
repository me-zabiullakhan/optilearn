import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text } from 'react-native';
import { router } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { AppHeader } from '@/src/components/app-header';

const REPORT_ITEMS = [
  { title: 'Attendance Report', icon: 'person-outline', route: '/attendance-report', set: 'Ionicons' },
  { title: 'Fee Collection Report', icon: 'cash-plus', route: '/fee-collection-report', set: 'MaterialCommunityIcons' },
  { title: 'Fee Dues List', icon: 'calendar-month-outline', route: '/fee-dues-list', set: 'MaterialCommunityIcons' },
  { title: 'Staff Attendance Report', icon: 'person', route: '/staff-attendance-report', set: 'Ionicons' },
  { title: 'Exam Reports', icon: 'school-outline', route: '/create-exam', set: 'Ionicons' },
];

export default function ReportsScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Reports" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {REPORT_ITEMS.map((item) => (
          <Pressable key={item.title} onPress={() => router.push(item.route)} style={styles.card}>
            {item.set === 'Ionicons' ? (
              <Ionicons color="#5b4de8" name={item.icon} size={28} />
            ) : (
              <MaterialCommunityIcons color="#5b4de8" name={item.icon} size={28} />
            )}
            <Text style={styles.cardText}>{item.title}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { padding: 14, paddingBottom: 32 },
  card: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 14,
    minHeight: 68,
    paddingHorizontal: 16,
    shadowColor: '#8f95b2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  cardText: {
    color: '#5046cf',
    fontSize: 18,
    fontWeight: '700',
    marginLeft: 16,
  },
});
