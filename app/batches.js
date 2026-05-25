import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useState } from 'react';

import { useAuth } from '@/src/context/auth-context';

export default function BatchesScreen() {
  const { batches } = useAuth();
  const [activeTab, setActiveTab] = useState('active');

  const filteredBatches = batches.filter((batch) =>
    activeTab === 'active' ? batch.isActive !== false : batch.isActive === false
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={28} />
        </Pressable>
        <Text style={styles.headerTitle}>Batches</Text>
      </View>

      <View style={styles.tabRow}>
        <Pressable
          onPress={() => setActiveTab('active')}
          style={[styles.tabButton, activeTab === 'active' && styles.tabButtonActive]}>
          <Text style={[styles.tabText, activeTab === 'active' && styles.tabTextActive]}>
            Active Batches
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setActiveTab('inactive')}
          style={[styles.tabButton, activeTab === 'inactive' && styles.tabButtonActive]}>
          <Text style={[styles.tabText, activeTab === 'inactive' && styles.tabTextActive]}>
            Inactive Batches
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {filteredBatches.length ? (
          filteredBatches.map((batch) => (
            <View key={batch.id} style={styles.batchCard}>
              <View style={styles.batchTopRow}>
                <View style={styles.batchInfo}>
                  <Text style={styles.batchName}>{batch.name}</Text>
                  <Text style={styles.batchMeta}>{`${batch.teacher} - ${batch.location}`}</Text>
                </View>

                <View style={styles.batchRight}>
                  <View style={styles.timePill}>
                    <Text style={styles.timePillText}>{batch.time}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      batch.isActive === false && styles.statusPillInactive,
                    ]}>
                    <Text
                      style={[
                        styles.statusPillText,
                        batch.isActive === false && styles.statusPillTextInactive,
                      ]}>
                      {batch.isActive === false ? 'Inactive' : 'Active'}
                    </Text>
                  </View>
                </View>
              </View>

              <View style={styles.studentsRow}>
                <Text style={styles.studentsText}>
                  {batch.currentStudents} / {batch.maxSlots} Students
                </Text>
                <Text style={styles.daysText}>{(batch.days || []).join(' ')}</Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.actionsRow}>
                <Pressable
                  onPress={() => router.push(`/edit-batch/${batch.id}`)}
                  style={styles.editButton}>
                  <Feather color="#646d80" name="edit-2" size={18} />
                  <Text style={styles.editButtonText}>Edit</Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    Alert.alert('View Students', 'Student list for this batch will be wired next.')
                  }
                  style={styles.viewButton}>
                  <Ionicons color="#ffffff" name="people" size={18} />
                  <Text style={styles.viewButtonText}>View Students</Text>
                </Pressable>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>
              {activeTab === 'active' ? 'No active batches yet' : 'No inactive batches yet'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {activeTab === 'active'
                ? 'Create a new batch using the add button.'
                : 'Inactive batches will appear here after you switch them off.'}
            </Text>
          </View>
        )}
      </ScrollView>

      {activeTab === 'active' ? (
        <Pressable onPress={() => router.push('/new-batch')} style={styles.fab}>
          <Ionicons color="#ffffff" name="add" size={38} />
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#ffffff',
    flex: 1,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#4a39d9',
    flexDirection: 'row',
    paddingBottom: 16,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  backButton: {
    marginRight: 12,
    padding: 2,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  tabRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  tabButton: {
    alignItems: 'center',
    backgroundColor: '#eaecf5',
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
  },
  tabButtonActive: {
    backgroundColor: '#5146df',
  },
  tabText: {
    color: '#596274',
    fontSize: 14,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#ffffff',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 110,
  },
  batchCard: {
    backgroundColor: '#ffffff',
    borderLeftColor: '#5a4cf0',
    borderLeftWidth: 5,
    borderRadius: 18,
    marginBottom: 16,
    padding: 16,
    shadowColor: '#7d86a5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
  },
  batchTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  batchInfo: {
    flex: 1,
    paddingRight: 12,
  },
  batchName: {
    color: '#1d2235',
    fontSize: 19,
    fontWeight: '800',
  },
  batchMeta: {
    color: '#6b7387',
    fontSize: 14,
    marginTop: 6,
  },
  batchRight: {
    alignItems: 'flex-end',
    gap: 10,
  },
  timePill: {
    backgroundColor: '#eff1f7',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  timePillText: {
    color: '#4c5365',
    fontSize: 13,
    fontWeight: '600',
  },
  statusPill: {
    backgroundColor: '#daf7df',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  statusPillInactive: {
    backgroundColor: '#eceff5',
  },
  statusPillText: {
    color: '#2c7b4d',
    fontSize: 13,
    fontWeight: '700',
  },
  statusPillTextInactive: {
    color: '#697386',
  },
  studentsRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 22,
  },
  studentsText: {
    color: '#30384d',
    fontSize: 15,
    fontWeight: '700',
  },
  daysText: {
    color: '#495164',
    fontSize: 13,
    fontWeight: '700',
  },
  divider: {
    backgroundColor: '#eceef5',
    height: 1,
    marginTop: 18,
  },
  actionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 18,
  },
  editButton: {
    alignItems: 'center',
    backgroundColor: '#f3f4f8',
    borderRadius: 10,
    flexDirection: 'row',
    marginRight: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  editButtonText: {
    color: '#555f74',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 10,
  },
  viewButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  viewButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 10,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 18,
    marginTop: 10,
    padding: 24,
  },
  emptyTitle: {
    color: '#1d2235',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#6b7387',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    textAlign: 'center',
  },
  fab: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 34,
    bottom: 30,
    height: 68,
    justifyContent: 'center',
    position: 'absolute',
    right: 24,
    shadowColor: '#5146df',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.28,
    shadowRadius: 20,
    width: 68,
  },
});
