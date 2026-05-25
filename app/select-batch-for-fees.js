import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ScreenShell } from '@/src/components/screen-shell';
import { useAuth } from '@/src/context/auth-context';

export default function SelectBatchForFeesScreen() {
  const { batches } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');

  const filteredBatches = useMemo(
    () =>
      batches.filter(
        (batch) => batch.isActive && batch.name.toLowerCase().includes(searchTerm.toLowerCase())
      ),
    [batches, searchTerm]
  );

  return (
    <ScreenShell>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#4f46e5" name="arrow-back" size={22} />
        </Pressable>
        <Text style={styles.headerTitle}>Select Batch for Fees</Text>
      </View>

      <TextInput
        onChangeText={setSearchTerm}
        placeholder="Search batch..."
        placeholderTextColor="#9aa3b4"
        style={styles.searchInput}
        value={searchTerm}
      />

      <View>
        {filteredBatches.length ? (
          filteredBatches.map((batch) => (
            <Pressable
              key={batch.id}
              onPress={() => router.push(`/select-student-for-fees/${batch.id}`)}
              style={styles.card}>
              <Text style={styles.batchName}>{batch.name}</Text>
              <Text style={styles.batchMeta}>
                {batch.teacher} - {batch.time}
              </Text>
              <Text style={styles.batchCount}>
                {batch.currentStudents} / {batch.maxSlots} Students
              </Text>
            </Pressable>
          ))
        ) : (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No batches available for fees</Text>
            <Text style={styles.emptySubtitle}>Create or activate a batch first.</Text>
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
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 14,
    padding: 16,
  },
  batchName: {
    color: '#312e81',
    fontSize: 18,
    fontWeight: '800',
  },
  batchMeta: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 6,
  },
  batchCount: {
    color: '#4b5563',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 12,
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
