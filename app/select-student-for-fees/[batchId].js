import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ScreenShell } from '@/src/components/screen-shell';
import { useAuth } from '@/src/context/auth-context';
import { getStudentsForBatch } from '@/src/utils/fees';

export default function SelectStudentForFeesScreen() {
  const { batchId } = useLocalSearchParams();
  const { batches, students: liveStudents } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const students = Array.isArray(liveStudents) ? liveStudents : [];
  const batch = batches.find((item) => item.id === batchId);

  const filteredStudents = useMemo(() => {
    if (!batch) {
      return [];
    }

    return getStudentsForBatch(students, batch).filter(
      (student) =>
        student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.rollNumber.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [batch, students, searchTerm]);

  return (
    <ScreenShell>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#4f46e5" name="arrow-back" size={22} />
        </Pressable>
        <Text style={styles.headerTitle}>Select Student</Text>
      </View>

      <View style={styles.batchBanner}>
        <Text style={styles.batchBannerText}>{batch?.name || 'Batch'}</Text>
      </View>

      <TextInput
        onChangeText={setSearchTerm}
        placeholder="Search by name or roll no..."
        placeholderTextColor="#9aa3b4"
        style={styles.searchInput}
        value={searchTerm}
      />

      <View>
        {filteredStudents.length ? (
          filteredStudents.map((student) => (
            <Pressable
              key={student.id}
              onPress={() =>
                router.push({
                  pathname: '/pay-fee-screen',
                  params: { studentId: student.id },
                })
              }
              style={styles.card}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{student.name.charAt(0)}</Text>
              </View>
              <View>
                <Text style={styles.studentName}>{student.name}</Text>
                <Text style={styles.studentMeta}>{student.rollNumber}</Text>
              </View>
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No students found in this batch</Text>
            <Text style={styles.emptySubtitle}>Try another batch or search term.</Text>
          </View>
        )}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 16,
  },
  backButton: {
    marginRight: 8,
    padding: 4,
  },
  headerTitle: {
    color: '#111827',
    fontSize: 24,
    fontWeight: '800',
  },
  batchBanner: {
    backgroundColor: '#eef2ff',
    borderRadius: 14,
    marginBottom: 16,
    padding: 12,
  },
  batchBannerText: {
    color: '#4338ca',
    fontSize: 15,
    fontWeight: '700',
  },
  searchInput: {
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 16,
    borderWidth: 1.5,
    color: '#1f2937',
    fontSize: 15,
    marginBottom: 18,
    minHeight: 54,
    paddingHorizontal: 14,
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
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#e0e7ff',
    borderRadius: 22,
    height: 44,
    justifyContent: 'center',
    marginRight: 12,
    width: 44,
  },
  avatarText: {
    color: '#4f46e5',
    fontSize: 18,
    fontWeight: '800',
  },
  studentName: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '700',
  },
  studentMeta: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 4,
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
