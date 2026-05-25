import { useMemo, useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { AppHeader } from '@/src/components/app-header';
import { useAuth } from '@/src/context/auth-context';

const FILTERS = ['All', 'New', 'Follow-up', 'Converted', 'Lost'];

export default function EnquiryManagerScreen() {
  const { enquiries, deleteEnquiry } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('All');

  const filteredEnquiries = useMemo(
    () =>
      enquiries.filter((item) => {
        const textMatch =
          item.studentName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.mobile?.includes(searchTerm);
        const statusMatch = selectedFilter === 'All' ? true : item.status === selectedFilter;
        return textMatch && statusMatch;
      }),
    [enquiries, searchTerm, selectedFilter]
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Enquiry Manager" />
      <View style={styles.container}>
        <View style={styles.searchBox}>
          <Ionicons color="#9aa3b4" name="search-outline" size={20} />
          <TextInput
            onChangeText={setSearchTerm}
            placeholder="Search by name or mobile..."
            placeholderTextColor="#9aa3b4"
            style={styles.searchInput}
            value={searchTerm}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterStrip}>
          {FILTERS.map((filter) => {
            const active = selectedFilter === filter;
            return (
              <Pressable
                key={filter}
                onPress={() => setSelectedFilter(filter)}
                style={[styles.filterChip, active && styles.filterChipActive]}>
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{filter}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {filteredEnquiries.length ? (
            filteredEnquiries.map((item) => (
              <View key={item.id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <View>
                    <Text style={styles.cardName}>{item.studentName}</Text>
                    <Text style={styles.cardMeta}>{item.mobile}</Text>
                    <Text style={styles.cardMeta}>{item.interestedClass}</Text>
                  </View>
                  <View style={styles.statusBadge}>
                    <Text style={styles.statusText}>{item.status}</Text>
                  </View>
                </View>

                <Text style={styles.notes}>{item.notes || 'No notes added.'}</Text>

                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => router.push({ pathname: '/enquiry-form', params: { id: item.id } })}
                    style={styles.editButton}>
                    <Text style={styles.editButtonText}>Edit</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      Alert.alert('Delete Enquiry', 'Do you want to delete this enquiry?', [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Delete', style: 'destructive', onPress: () => deleteEnquiry(item.id) },
                      ])
                    }
                    style={styles.deleteButton}>
                    <Text style={styles.deleteButtonText}>Delete</Text>
                  </Pressable>
                </View>
              </View>
            ))
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>No enquiries found for this filter.</Text>
              <Text style={styles.emptySubtitle}>Click the + button to add a new enquiry.</Text>
            </View>
          )}
        </ScrollView>

        <Pressable onPress={() => router.push('/enquiry-form')} style={styles.fab}>
          <Ionicons color="#ffffff" name="add" size={30} />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  container: { flex: 1, padding: 12 },
  searchBox: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 46,
    paddingHorizontal: 12,
  },
  searchInput: { color: '#1f2937', flex: 1, fontSize: 15, marginLeft: 8 },
  filterStrip: { marginTop: 12, maxHeight: 44 },
  filterChip: {
    alignItems: 'center',
    backgroundColor: '#eff1f6',
    borderRadius: 999,
    height: 34,
    justifyContent: 'center',
    marginRight: 8,
    minWidth: 70,
    paddingHorizontal: 14,
  },
  filterChipActive: { backgroundColor: '#5146df' },
  filterChipText: { color: '#4b5563', fontSize: 14, fontWeight: '700' },
  filterChipTextActive: { color: '#ffffff' },
  listContent: { paddingBottom: 120, paddingTop: 14 },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 12,
    padding: 14,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  cardName: { color: '#1f2937', fontSize: 18, fontWeight: '800' },
  cardMeta: { color: '#6b7280', fontSize: 13, marginTop: 4 },
  statusBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#eef2ff',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusText: { color: '#5146df', fontSize: 12, fontWeight: '800' },
  notes: { color: '#4b5563', fontSize: 14, marginTop: 10 },
  cardActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  editButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    flex: 1,
    justifyContent: 'center',
    minHeight: 42,
  },
  editButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '800' },
  deleteButton: {
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    borderRadius: 10,
    flex: 1,
    justifyContent: 'center',
    minHeight: 42,
  },
  deleteButtonText: { color: '#dc2626', fontSize: 14, fontWeight: '800' },
  emptyWrap: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { color: '#374151', fontSize: 18, fontWeight: '800', textAlign: 'center' },
  emptySubtitle: { color: '#6b7280', fontSize: 14, marginTop: 8, textAlign: 'center' },
  fab: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 30,
    bottom: 18,
    height: 60,
    justifyContent: 'center',
    position: 'absolute',
    right: 18,
    width: 60,
  },
});
