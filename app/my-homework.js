import { useMemo } from 'react';
import { Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/src/context/auth-context';

export default function MyHomeworkScreen() {
  const { currentUser, homework, students } = useAuth();
  const studentRecord = students.find((student) => student.id === currentUser?.profile?.id);

  const assignedHomework = useMemo(
    () => {
      const batchIds = studentRecord?.batchIds || [];

      return (homework || []).filter((item) => {
        if (!item.batchId) {
          return false;
        }

        return batchIds.includes(item.batchId);
      });
    },
    [homework, studentRecord?.batchIds]
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={26} />
        </Pressable>
        <Text style={styles.headerTitle}>My Homework</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {assignedHomework.length ? (
          assignedHomework.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View style={styles.iconBox}>
                  <Ionicons color="#5146df" name="book-outline" size={24} />
                </View>
                <View style={styles.titleWrap}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.meta}>{item.subject || 'Subject'} • {item.batchName || 'Batch'}</Text>
                </View>
              </View>
              {item.description ? <Text style={styles.description}>{item.description}</Text> : null}
              <Text style={styles.dueDate}>Due: {formatDate(item.dueDate)}</Text>
              {item.attachmentUrl ? (
                <Pressable onPress={() => Linking.openURL(item.attachmentUrl)} style={styles.linkButton}>
                  <Text style={styles.linkText}>{item.attachmentName || 'Open attachment'}</Text>
                </Pressable>
              ) : null}
            </View>
          ))
        ) : (
          <View style={styles.emptyWrap}>
            <Ionicons color="#a5adbd" name="library-outline" size={42} />
            <Text style={styles.emptyTitle}>No homework assigned yet</Text>
            <Text style={styles.emptySubtitle}>Homework assigned to your batch will appear here.</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function formatDate(value) {
  if (!value) {
    return '-';
  }

  if (typeof value?.toDate === 'function') {
    return value.toDate().toLocaleDateString('en-GB');
  }

  return new Date(value).toLocaleDateString('en-GB');
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#f5f6fb', flex: 1 },
  header: {
    alignItems: 'center',
    backgroundColor: '#4338ca',
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  backButton: { marginRight: 10, padding: 5 },
  headerTitle: { color: '#ffffff', fontSize: 23, fontWeight: '900' },
  content: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
    padding: 16,
  },
  cardTop: { flexDirection: 'row' },
  iconBox: {
    alignItems: 'center',
    backgroundColor: '#f4f3ff',
    borderRadius: 14,
    height: 48,
    justifyContent: 'center',
    marginRight: 12,
    width: 48,
  },
  titleWrap: { flex: 1 },
  title: { color: '#111827', fontSize: 17, fontWeight: '900' },
  meta: { color: '#6b7280', fontSize: 13, marginTop: 4 },
  description: { color: '#374151', fontSize: 14, lineHeight: 20, marginTop: 14 },
  dueDate: { color: '#4338ca', fontSize: 13, fontWeight: '800', marginTop: 12 },
  linkButton: {
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#eef2ff',
    borderRadius: 10,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  linkText: { color: '#4338ca', fontSize: 13, fontWeight: '800' },
  emptyWrap: { alignItems: 'center', marginTop: 80 },
  emptyTitle: { color: '#374151', fontSize: 18, fontWeight: '900', marginTop: 14 },
  emptySubtitle: { color: '#6b7280', fontSize: 14, marginTop: 8, textAlign: 'center' },
});
