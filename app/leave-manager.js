import { useEffect, useMemo, useState } from 'react';
import { Alert, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

import { useAuth } from '@/src/context/auth-context';

export default function LeaveManagerScreen() {
  const { currentUser, leaveRequests, updateLeaveRequest, addLeaveRequest, refreshLeaveRequests } = useAuth();
  const [activeTab, setActiveTab] = useState('Pending');
  const [showApply, setShowApply] = useState(false);
  const [form, setForm] = useState({ fromDate: null, toDate: null, reason: '' });
  const [datePickerField, setDatePickerField] = useState(null);
  const isLearner = currentUser?.role === 'student' || currentUser?.role === 'staff';

  const filteredLeaves = useMemo(() => {
    if (isLearner) {
      return leaveRequests.filter((item) => item.requesterId === currentUser.profile.id);
    }
    return leaveRequests.filter((item) => item.status === activeTab);
  }, [activeTab, currentUser?.profile?.id, isLearner, leaveRequests]);

  useEffect(() => {
    refreshLeaveRequests?.().catch(() => {});
    // refreshLeaveRequests is provided from context and is intentionally called only when the active profile changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser?.academyId, currentUser?.profile?.id]);

  const handleApply = async () => {
    if (!form.fromDate || !form.toDate || !form.reason.trim()) {
      Alert.alert('Missing details', 'Please enter from date, to date, and reason.');
      return;
    }

    try {
      await addLeaveRequest({
        requesterId: currentUser.profile.id,
        requesterName: currentUser.profile.name,
        requesterType: currentUser?.role === 'staff' ? 'Staff' : 'Student',
        fromDate: formatDateKey(form.fromDate),
        toDate: formatDateKey(form.toDate),
        fromDateLabel: formatDisplayDate(form.fromDate),
        toDateLabel: formatDisplayDate(form.toDate),
        reason: form.reason.trim(),
        status: 'Pending',
      });
      setForm({ fromDate: null, toDate: null, reason: '' });
      setShowApply(false);
      refreshLeaveRequests?.().catch(() => {});
      Alert.alert('Submitted', 'Your leave request has been submitted.');
    } catch (error) {
      Alert.alert('Submit failed', getLeaveErrorMessage(error));
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={30} />
        </Pressable>
        <Text style={styles.headerTitle}>{isLearner ? 'My Leave Requests' : 'Leave Manager'}</Text>
      </View>

      <View style={styles.container}>
        {!isLearner ? (
          <View style={styles.tabRow}>
            {['Pending', 'Approved', 'Rejected'].map((tab) => {
              const active = activeTab === tab;
              return (
                <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.tabButton, active && styles.activeTab]}>
                  <Text style={[styles.tabText, active && styles.activeTabText]}>{tab}</Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {filteredLeaves.length ? (
            filteredLeaves.map((item) => (
              <View key={item.id} style={styles.card}>
                <Text style={styles.name}>{item.requesterName}</Text>
                <Text style={styles.meta}>
                  {item.fromDateLabel || formatDisplayDate(item.fromDate)} to {item.toDateLabel || formatDisplayDate(item.toDate)}
                </Text>
                <Text style={styles.reason}>{item.reason}</Text>
                <Text style={styles.status}>Status: {item.status}</Text>
                {!isLearner && item.status === 'Pending' ? (
                  <View style={styles.actions}>
                    <Pressable
                      onPress={() =>
                        updateLeaveRequest(item.id, {
                          status: 'Approved',
                          approvedById: currentUser.profile.id,
                          approvedByName: currentUser.profile.name,
                          approvedByRole: currentUser.role === 'admin' ? 'Admin' : 'Staff',
                          approvedAt: new Date().toISOString(),
                        })
                      }
                      style={styles.approveButton}>
                      <Text style={styles.approveText}>Approve</Text>
                    </Pressable>
                    <Pressable onPress={() => updateLeaveRequest(item.id, { status: 'Rejected' })} style={styles.rejectButton}>
                      <Text style={styles.rejectText}>Reject</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ))
          ) : (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyTitle}>
                {isLearner ? "You haven't applied for any leave yet." : `No ${activeTab.toLowerCase()} requests found.`}
              </Text>
              {isLearner ? <Text style={styles.emptySubtitle}>Click the + button to apply.</Text> : null}
            </View>
          )}
        </ScrollView>

        {isLearner ? (
          <Pressable onPress={() => setShowApply(true)} style={styles.fab}>
            <Text style={styles.fabText}>+</Text>
          </Pressable>
        ) : null}
      </View>

      <Modal animationType="slide" visible={showApply}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.header}>
            <Pressable onPress={() => setShowApply(false)} style={styles.backButton}>
              <Ionicons color="#ffffff" name="arrow-back" size={30} />
            </Pressable>
            <Text style={styles.headerTitle}>Apply for Leave</Text>
          </View>
          <View style={styles.formWrap}>
            {datePickerField ? (
              <DateTimePicker
                mode="date"
                value={form[datePickerField] || new Date()}
                onChange={(_event, value) => {
                  setDatePickerField(null);
                  if (value) {
                    setForm((current) => ({ ...current, [datePickerField]: value }));
                  }
                }}
              />
            ) : null}
            <View style={styles.row}>
              <DateBox
                label="From Date"
                value={form.fromDate}
                onPress={() => setDatePickerField('fromDate')}
              />
              <DateBox
                label="To Date"
                value={form.toDate}
                onPress={() => setDatePickerField('toDate')}
              />
            </View>
            <TextInput
              multiline
              onChangeText={(value) => setForm((c) => ({ ...c, reason: value }))}
              placeholder="Reason for leave..."
              placeholderTextColor="#9aa3b4"
              style={styles.reasonInput}
              textAlignVertical="top"
              value={form.reason}
            />
            <Pressable onPress={handleApply} style={styles.submitButton}>
              <Text style={styles.submitText}>Submit Application</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function getLeaveErrorMessage(error) {
  if (error?.code === 'permission-denied') {
    return 'Leave submission is blocked by Firestore rules. Deploy the latest firestore.rules file and try again.';
  }

  return error?.message || 'Unable to submit leave request right now.';
}

function DateBox({ label, value, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.input, styles.half, styles.dateBox]}>
      <Text style={[styles.dateBoxText, !value && styles.placeholderText]}>
        {value ? formatDisplayDate(value) : label}
      </Text>
      <Ionicons color="#6b7280" name="calendar-outline" size={18} />
    </Pressable>
  );
}

function formatDateKey(date) {
  return date.toISOString().split('T')[0];
}

function formatDisplayDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}-${month}-${date.getFullYear()}`;
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#eef1f6', flex: 1 },
  header: {
    alignItems: 'center',
    backgroundColor: '#4338ca',
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  backButton: { marginRight: 10, padding: 4 },
  headerTitle: { color: '#ffffff', fontSize: 24, fontWeight: '800' },
  container: { flex: 1, padding: 12 },
  tabRow: { flexDirection: 'row', gap: 8 },
  tabButton: { alignItems: 'center', backgroundColor: '#f5f6fa', borderRadius: 8, flex: 1, minHeight: 42, justifyContent: 'center' },
  activeTab: { backgroundColor: '#5146df' },
  tabText: { color: '#111827', fontSize: 16, fontWeight: '700' },
  activeTabText: { color: '#ffffff' },
  listContent: { paddingBottom: 90, paddingTop: 14 },
  card: { backgroundColor: '#ffffff', borderColor: '#eceff5', borderRadius: 14, borderWidth: 1, marginBottom: 12, padding: 14 },
  name: { color: '#1f2937', fontSize: 17, fontWeight: '800' },
  meta: { color: '#6b7280', fontSize: 13, marginTop: 4 },
  reason: { color: '#4b5563', fontSize: 14, marginTop: 8 },
  status: { color: '#4338ca', fontSize: 13, fontWeight: '700', marginTop: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  approveButton: { alignItems: 'center', backgroundColor: '#dcfce7', borderRadius: 10, flex: 1, minHeight: 42, justifyContent: 'center' },
  approveText: { color: '#15803d', fontSize: 14, fontWeight: '800' },
  rejectButton: { alignItems: 'center', backgroundColor: '#fee2e2', borderRadius: 10, flex: 1, minHeight: 42, justifyContent: 'center' },
  rejectText: { color: '#dc2626', fontSize: 14, fontWeight: '800' },
  emptyWrap: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { color: '#6b7280', fontSize: 18, fontWeight: '600', textAlign: 'center' },
  emptySubtitle: { color: '#9aa3b4', fontSize: 14, marginTop: 8 },
  fab: {
    alignItems: 'center',
    backgroundColor: '#4f46e5',
    borderRadius: 32,
    bottom: 18,
    height: 64,
    justifyContent: 'center',
    position: 'absolute',
    right: 18,
    width: 64,
  },
  fabText: { color: '#ffffff', fontSize: 42, lineHeight: 44 },
  formWrap: { padding: 14 },
  row: { flexDirection: 'row', gap: 10 },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#d1d5db',
    borderRadius: 14,
    borderWidth: 1,
    color: '#1f2937',
    minHeight: 56,
    paddingHorizontal: 14,
  },
  half: { flex: 1 },
  dateBox: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  dateBoxText: { color: '#1f2937', fontSize: 14, fontWeight: '700' },
  placeholderText: { color: '#9aa3b4' },
  reasonInput: {
    backgroundColor: '#ffffff',
    borderColor: '#d1d5db',
    borderRadius: 14,
    borderWidth: 1,
    color: '#1f2937',
    marginTop: 14,
    minHeight: 160,
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  submitButton: {
    alignItems: 'center',
    backgroundColor: '#4f46e5',
    borderRadius: 14,
    marginTop: 16,
    minHeight: 56,
    justifyContent: 'center',
  },
  submitText: { color: '#ffffff', fontSize: 22, fontWeight: '800' },
});
