import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { ScreenShell } from '@/src/components/screen-shell';
import { getAllStudents } from '@/src/services/mock-repository';

export default function StudentsScreen() {
  const students = getAllStudents();

  return (
    <ScreenShell>
      <View style={styles.header}>
        <Text style={styles.title}>Students</Text>
        <Text style={styles.subtitle}>
          This matches your active students, birthday list, registration form, and profile flow.
        </Text>
      </View>

      <FlatList
        data={students}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Pressable style={styles.card} onPress={() => router.push(`/students/${item.id}`)}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{item.name.slice(0, 1)}</Text>
            </View>
            <View style={styles.content}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>
                {item.rollNumber} - {item.batches.join(', ')}
              </Text>
              <Text style={styles.meta}>
                {item.mobile1} - Fee {item.feeType}
              </Text>
            </View>
          </Pressable>
        )}
        scrollEnabled={false}
      />
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  header: {
    gap: 8,
    marginBottom: 20,
  },
  title: {
    color: '#111827',
    fontSize: 28,
    fontWeight: '800',
  },
  subtitle: {
    color: '#6b7280',
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    alignItems: 'center',
    backgroundColor: '#fffaf4',
    borderColor: '#fcd9bd',
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 14,
    marginBottom: 12,
    padding: 16,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#c2410c',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  avatarText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
  },
  content: {
    flex: 1,
    gap: 3,
  },
  name: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '700',
  },
  meta: {
    color: '#6b7280',
    fontSize: 13,
  },
});
