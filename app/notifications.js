import { useMemo } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { AppHeader } from '@/src/components/app-header';
import { useAuth } from '@/src/context/auth-context';
import { canUserSeeNotice } from '@/src/utils/notices';

export default function NotificationsScreen() {
  const { currentUser, schedules, enquiries, notices, homework, leaveRequests, students, staff } = useAuth();

  const items = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const notifications = [];
    const studentRecord = students.find((item) => item.id === currentUser?.profile?.id);
    const staffRecord = staff.find((item) => item.id === currentUser?.profile?.id);
    const visibleNotices = notices.filter((item) =>
      canUserSeeNotice(item, currentUser?.role, studentRecord?.batchIds || [], staffRecord?.batchIds || [])
    );
    const visibleHomework = homework.filter((item) => {
      if (currentUser?.role !== 'student') {
        return true;
      }
      return !item.batchId || studentRecord?.batchIds?.includes(item.batchId);
    });

    if (currentUser?.role === 'admin') {
      notifications.push({
        id: 'notice-count',
        title: `${visibleNotices.length} notices available.`,
        date: `${today}`,
        icon: 'notifications-outline',
        color: '#4f46e5',
      });
      const pendingLeaves = leaveRequests.filter((item) => item.status === 'Pending').length;
      notifications.push({
        id: 'leave-pending',
        title: `${pendingLeaves} leave requests pending approval.`,
        date: `${today}`,
        icon: 'calendar-outline',
        color: '#f59e0b',
      });
      if (enquiries.length) {
        notifications.push({
          id: 'enquiry-alert',
          title: `${enquiries.length} active enquiries need follow-up.`,
          date: `${today}`,
          icon: 'alert-circle-outline',
          color: '#0ea5e9',
        });
      }
    } else {
      notifications.push({
        id: 'notice-count',
        title: `${visibleNotices.length} notices in your dashboard.`,
        date: `${today}`,
        icon: 'notifications-outline',
        color: '#4f46e5',
      });
      if (visibleHomework.length) {
        notifications.push({
          id: 'homework-count',
          title: `${visibleHomework.length} homework items assigned.`,
          date: `${today}`,
          icon: 'book-outline',
          color: '#16a34a',
        });
      }
      const todayClasses = schedules.filter((item) => item.dateKey === today).length;
      notifications.push({
        id: 'schedule-update',
        title: todayClasses ? `${todayClasses} schedule updates for today.` : 'No schedule updates for today.',
        date: `${today}`,
        icon: 'time-outline',
        color: '#ec4899',
      });
    }

    return notifications;
  }, [currentUser?.profile?.id, currentUser?.role, enquiries, homework, leaveRequests, notices, schedules, staff, students]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Notifications" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {items.map((item) => (
          <View key={item.id} style={styles.card}>
            <View style={styles.row}>
              <Ionicons color={item.color} name={item.icon} size={22} />
              <Text style={styles.title}>{item.title}</Text>
            </View>
            <Text style={styles.date}>{item.date}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { padding: 12, paddingBottom: 32 },
  card: { backgroundColor: '#ffffff', borderColor: '#eceff5', borderRadius: 12, borderWidth: 1, marginBottom: 12, padding: 14 },
  row: { alignItems: 'flex-start', flexDirection: 'row' },
  title: { color: '#1f2937', flex: 1, fontSize: 16, fontWeight: '700', lineHeight: 24, marginLeft: 12 },
  date: { color: '#6b7280', fontSize: 12, marginLeft: 34, marginTop: 12 },
});
