import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';

import { ScreenShell } from '@/src/components/screen-shell';
import { useAuth } from '@/src/context/auth-context';

export default function InactiveStudentsScreen() {
  const { batches, students } = useAuth();
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const inactiveStudents = useMemo(
    () =>
      students
        .filter((student) => !student.isActive)
        .filter((student) => filter === 'all' || student.batches.includes(filter))
        .filter(
          (student) =>
            student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            String(student.studentId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            String(student.rollNumber || '').toLowerCase().includes(searchTerm.toLowerCase())
        ),
    [students, filter, searchTerm]
  );

  return (
    <ScreenShell showBackButton title="Inactive Students">
      <TextInput
        onChangeText={setSearchTerm}
        placeholder="Search by name, student ID, or roll no..."
        placeholderTextColor="#9aa3b4"
        style={styles.searchInput}
        value={searchTerm}
      />

      <View style={styles.filterRow}>
        <Pressable
          onPress={() => setFilter('all')}
          style={[styles.filterChip, filter === 'all' && styles.filterChipActive]}>
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>All</Text>
        </Pressable>
        {batches
          .filter((batch) => batch.isActive)
          .map((batch) => (
            <Pressable
              key={batch.id}
              onPress={() => setFilter(batch.name)}
              style={[styles.filterChip, filter === batch.name && styles.filterChipActive]}>
              <Text
                style={[styles.filterText, filter === batch.name && styles.filterTextActive]}>
                {batch.name}
              </Text>
            </Pressable>
          ))}
      </View>

      <View>
        {inactiveStudents.length ? (
          inactiveStudents.map((student) => (
            <View key={student.id} style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{student.name.charAt(0)}</Text>
                </View>
                <View style={styles.infoWrap}>
                  <Text style={styles.name}>{student.name}</Text>
                  <Text style={styles.meta}>Student ID: {student.studentId || '-'}</Text>
                  {student.rollNumber ? <Text style={styles.meta}>Roll No: {student.rollNumber}</Text> : null}
                  <Text style={styles.meta}>{student.batches.join(', ')}</Text>
                </View>
                <View style={styles.inactiveBadge}>
                  <Text style={styles.inactiveBadgeText}>Inactive</Text>
                </View>
              </View>
              <View style={styles.actionRow}>
                <Pressable
                  onPress={() => router.push(`/students/${student.id}`)}
                  style={styles.viewButton}>
                  <Text style={styles.viewButtonText}>View Details</Text>
                </Pressable>
                <Pressable
                  onPress={() => router.push({ pathname: '/student-form', params: { id: student.id } })}
                  style={styles.editButton}>
                  <Text style={styles.editButtonText}>Edit</Text>
                </Pressable>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No inactive students found</Text>
            <Text style={styles.emptySubtitle}>Inactive students will appear here.</Text>
          </View>
        )}
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  searchInput: {
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 16,
    borderWidth: 1.5,
    color: '#1f2937',
    fontSize: 15,
    marginBottom: 14,
    minHeight: 54,
    paddingHorizontal: 14,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 18,
  },
  filterChip: {
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  filterChipActive: {
    backgroundColor: '#5146df',
    borderColor: '#5146df',
  },
  filterText: {
    color: '#4b5563',
    fontSize: 13,
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#ffffff',
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderLeftColor: '#9ca3af',
    borderLeftWidth: 4,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
    padding: 14,
    shadowColor: '#9aa4b2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  topRow: {
    flexDirection: 'row',
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    borderRadius: 24,
    height: 48,
    justifyContent: 'center',
    marginRight: 12,
    width: 48,
  },
  avatarText: {
    color: '#4b5563',
    fontSize: 18,
    fontWeight: '800',
  },
  infoWrap: {
    flex: 1,
  },
  name: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
  },
  meta: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 4,
  },
  inactiveBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#fee2e2',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  inactiveBadgeText: {
    color: '#dc2626',
    fontSize: 11,
    fontWeight: '800',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
    marginTop: 14,
  },
  viewButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 38,
    minWidth: 104,
    paddingHorizontal: 12,
  },
  viewButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  editButton: {
    alignItems: 'center',
    backgroundColor: '#eff1f6',
    borderRadius: 10,
    justifyContent: 'center',
    minHeight: 38,
    minWidth: 84,
    paddingHorizontal: 12,
  },
  editButtonText: {
    color: '#4b5563',
    fontSize: 13,
    fontWeight: '700',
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
