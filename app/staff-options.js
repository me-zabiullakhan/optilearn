import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { AppHeader } from '@/src/components/app-header';

const OPTIONS = [
  { title: 'Add New Staff', icon: 'person-add-outline', route: '/staff-form', iconSet: 'Ionicons' },
  { title: 'Active Staff List', icon: 'format-list-bulleted', route: '/active-staff', iconSet: 'MaterialCommunityIcons' },
  { title: 'Mark Staff Attendance', icon: 'person-check-outline', route: '/staff-attendance', iconSet: 'Ionicons' },
  { title: 'Manage Salaries', icon: 'cash-outline', route: '/manage-salaries', iconSet: 'Ionicons' },
  { title: 'Staff Attendance Report', icon: 'document-text-outline', route: '/staff-attendance-report', iconSet: 'Ionicons' },
  { title: 'Inactive Staff List', icon: 'person-remove-outline', route: '/inactive-staff', iconSet: 'Ionicons' },
];

export default function StaffOptionsScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Staff Options" />

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {OPTIONS.map((option) => (
          <Pressable key={option.title} onPress={() => router.push(option.route)} style={styles.optionCard}>
            <View style={styles.iconWrap}>
              {option.iconSet === 'Ionicons' ? (
                <Ionicons color="#5b4de8" name={option.icon} size={28} />
              ) : (
                <MaterialCommunityIcons color="#5b4de8" name={option.icon} size={28} />
              )}
            </View>
            <Text style={styles.optionText}>{option.title}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#ffffff',
    flex: 1,
  },
  content: {
    padding: 14,
    paddingBottom: 32,
  },
  optionCard: {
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
  iconWrap: {
    width: 42,
  },
  optionText: {
    color: '#5046cf',
    fontSize: 18,
    fontWeight: '700',
  },
});
