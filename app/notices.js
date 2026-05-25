import { useMemo, useState } from 'react';
import { Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { AppHeader } from '@/src/components/app-header';
import { useAuth } from '@/src/context/auth-context';
import { canUserSeeNotice, isNoticeExpired } from '@/src/utils/notices';

const EMPTY_FORM = {
  id: '',
  title: '',
  description: '',
  audience: 'All',
  selectedBatchIds: [],
  expiresOn: '',
};

export default function NoticesScreen() {
  const { notices, addNotice, updateNotice, deleteNotice, currentUser, batches, students, staff } = useAuth();
  const [activeTab, setActiveTab] = useState('Active');
  const [showModal, setShowModal] = useState(false);
  const [showExpiryPicker, setShowExpiryPicker] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const isLearner = currentUser?.role === 'student' || currentUser?.role === 'staff';
  const studentRecord = students.find((item) => item.id === currentUser?.profile?.id);
  const staffRecord = staff.find((item) => item.id === currentUser?.profile?.id);
  const studentBatchIds = studentRecord?.batchIds?.length
    ? studentRecord.batchIds
    : currentUser?.profile?.batchIds || [];

  const filteredNotices = useMemo(
    () =>
      notices.filter((item) => {
        const expired = isNoticeExpired(item);
        const statusPass = activeTab === 'Active' ? !expired : expired;
        return statusPass &&
          (currentUser?.role === 'admin' ||
            canUserSeeNotice(item, currentUser?.role, studentBatchIds, staffRecord?.batchIds || []));
      }),
    [activeTab, currentUser?.role, notices, staffRecord?.batchIds, studentBatchIds]
  );

  const handleSave = async () => {
    if (!form.title.trim()) {
      return;
    }

    const payload = {
      title: form.title.trim(),
      audience: form.audience,
      batchId: form.audience === 'Batch' ? form.selectedBatchIds[0] || '' : '',
      batchIds: form.audience === 'Batch' ? form.selectedBatchIds : [],
      description: form.description.trim(),
      date: new Date().toISOString().split('T')[0],
      expiresOn: form.expiresOn.trim(),
      status: 'active',
    };

    if (form.id) {
      await updateNotice(form.id, payload);
    } else {
      await addNotice(payload);
    }

    setForm(EMPTY_FORM);
    setShowModal(false);
  };

  const openEdit = (notice) => {
    setForm({
      id: notice.id,
      title: notice.title || '',
      description: notice.description || '',
      audience: notice.audience || 'All',
      selectedBatchIds: notice.batchIds?.length ? notice.batchIds : notice.batchId ? [notice.batchId] : [],
      expiresOn: notice.expiresOn || '',
    });
    setShowModal(true);
  };

  const toggleBatch = (batchId) => {
    setForm((current) => ({
      ...current,
      selectedBatchIds: current.selectedBatchIds.includes(batchId)
        ? current.selectedBatchIds.filter((id) => id !== batchId)
        : [...current.selectedBatchIds, batchId],
    }));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Notice Board" />

      <View style={styles.container}>
        <View style={styles.tabRow}>
          {['Active', 'Expired'].map((tab) => {
            const active = activeTab === tab;
            return (
              <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.tabButton, active && styles.activeTab]}>
                <Text style={[styles.tabText, active && styles.activeTabText]}>{tab}</Text>
              </Pressable>
            );
          })}
        </View>

        <ScrollView contentContainerStyle={styles.listContent} showsVerticalScrollIndicator={false}>
          {filteredNotices.length ? (
            filteredNotices.map((notice) => (
              <View key={notice.id} style={styles.noticeCard}>
                <Text style={styles.noticeTitle}>{notice.title}</Text>
                <Text style={styles.noticeDescription}>{notice.description}</Text>
                <Text style={styles.noticeDate}>{notice.date} {notice.expiresOn ? `| Expires: ${notice.expiresOn}` : ''}</Text>
                {!isLearner ? (
                  <View style={styles.actionsRow}>
                    <Pressable onPress={() => openEdit(notice)} style={styles.editBtn}><Text style={styles.editTxt}>Edit</Text></Pressable>
                    <Pressable onPress={() => deleteNotice(notice.id)} style={styles.delBtn}><Text style={styles.delTxt}>Delete</Text></Pressable>
                  </View>
                ) : null}
              </View>
            ))
          ) : (
            <View style={styles.emptyWrap}><Text style={styles.emptyTitle}>{isLearner ? 'No new notices at the moment.' : `No ${activeTab.toLowerCase()} notices.`}</Text></View>
          )}
        </ScrollView>

        {!isLearner ? (
          <Pressable onPress={() => { setForm(EMPTY_FORM); setShowModal(true); }} style={styles.fab}><Text style={styles.fabText}>+</Text></Pressable>
        ) : null}
      </View>

      {showExpiryPicker ? (
        <DateTimePicker
          mode="date"
          value={form.expiresOn ? new Date(form.expiresOn) : new Date()}
          onChange={(_event, value) => {
            setShowExpiryPicker(false);
            if (value) {
              const key = `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
              setForm((current) => ({ ...current, expiresOn: key }));
            }
          }}
        />
      ) : null}

      <Modal animationType="fade" transparent visible={showModal && !isLearner}>
        <View style={styles.overlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{form.id ? 'Edit Notice' : 'New Notice'}</Text>
            <TextInput onChangeText={(value) => setForm((c) => ({ ...c, title: value }))} placeholder="Notice title" style={styles.input} value={form.title} />
            <View style={styles.audienceRow}>
              {['All', 'Students', 'Teachers', 'Batch'].map((item) => (
                <Pressable key={item} onPress={() => setForm((c) => ({ ...c, audience: item }))} style={[styles.audienceChip, form.audience === item && styles.audienceChipActive]}>
                  <Text style={[styles.audienceChipText, form.audience === item && styles.audienceChipTextActive]}>{item}</Text>
                </Pressable>
              ))}
            </View>
            {form.audience === 'Batch' ? (
              <View style={styles.batchWrap}>
                {batches.filter((batch) => batch.isActive).map((batch) => (
                  <Pressable key={batch.id} onPress={() => toggleBatch(batch.id)} style={[styles.batchChip, form.selectedBatchIds.includes(batch.id) && styles.batchChipActive]}>
                    <Text style={[styles.batchChipText, form.selectedBatchIds.includes(batch.id) && styles.batchChipTextActive]}>{batch.name}</Text>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <Pressable onPress={() => setShowExpiryPicker(true)} style={styles.input}><Text style={{ color: form.expiresOn ? '#111827' : '#9aa3b4' }}>{form.expiresOn || 'Select expiry date'}</Text></Pressable>
            <TextInput multiline numberOfLines={5} onChangeText={(value) => setForm((c) => ({ ...c, description: value }))} placeholder="Description" style={[styles.input, styles.textArea]} value={form.description} />
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowModal(false)} style={styles.cancelButton}><Text style={styles.cancelText}>Cancel</Text></Pressable>
              <Pressable onPress={handleSave} style={styles.saveButton}><Text style={styles.saveText}>{form.id ? 'Update Notice' : 'Save Notice'}</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  container: { flex: 1, padding: 12 },
  tabRow: { flexDirection: 'row', gap: 8 },
  tabButton: { alignItems: 'center', backgroundColor: '#f5f6fa', borderRadius: 8, flex: 1, minHeight: 42, justifyContent: 'center' },
  activeTab: { backgroundColor: '#5146df' },
  tabText: { color: '#111827', fontSize: 16, fontWeight: '700' },
  activeTabText: { color: '#ffffff' },
  listContent: { paddingBottom: 120, paddingTop: 14 },
  noticeCard: { backgroundColor: '#ffffff', borderColor: '#eceff5', borderRadius: 14, borderWidth: 1, marginBottom: 12, padding: 14 },
  noticeTitle: { color: '#1f2937', fontSize: 17, fontWeight: '800' },
  noticeDescription: { color: '#4b5563', fontSize: 14, marginTop: 8 },
  noticeDate: { color: '#6b7280', fontSize: 12, marginTop: 10 },
  actionsRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  editBtn: { backgroundColor: '#eef2ff', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  delBtn: { backgroundColor: '#fee2e2', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  editTxt: { color: '#4338ca', fontWeight: '700' },
  delTxt: { color: '#b91c1c', fontWeight: '700' },
  emptyWrap: { alignItems: 'center', marginTop: 60 },
  emptyTitle: { color: '#6b7280', fontSize: 18, fontWeight: '600' },
  fab: { alignItems: 'center', backgroundColor: '#5146df', borderRadius: 30, bottom: 18, height: 60, justifyContent: 'center', position: 'absolute', right: 18, width: 60 },
  fabText: { color: '#ffffff', fontSize: 34, lineHeight: 36 },
  overlay: { alignItems: 'center', backgroundColor: 'rgba(15, 23, 42, 0.45)', flex: 1, justifyContent: 'center', padding: 20 },
  modalCard: { backgroundColor: '#ffffff', borderRadius: 20, padding: 18, width: '100%' },
  modalTitle: { color: '#1f2937', fontSize: 24, fontWeight: '800', marginBottom: 14 },
  input: { backgroundColor: '#ffffff', borderColor: '#e5e7eb', borderRadius: 10, borderWidth: 1, color: '#1f2937', marginBottom: 12, minHeight: 48, paddingHorizontal: 14, justifyContent: 'center' },
  textArea: { minHeight: 110, paddingTop: 14, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  cancelButton: { alignItems: 'center', backgroundColor: '#eceff5', borderRadius: 10, flex: 1, minHeight: 46, justifyContent: 'center' },
  cancelText: { color: '#111827', fontSize: 15, fontWeight: '700' },
  saveButton: { alignItems: 'center', backgroundColor: '#5146df', borderRadius: 10, flex: 1, minHeight: 46, justifyContent: 'center' },
  saveText: { color: '#ffffff', fontSize: 15, fontWeight: '700' },
  audienceRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  audienceChip: { backgroundColor: '#eef2ff', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  audienceChipActive: { backgroundColor: '#5146df' },
  audienceChipText: { color: '#5146df', fontSize: 12, fontWeight: '700' },
  audienceChipTextActive: { color: '#ffffff' },
  batchWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  batchChip: { backgroundColor: '#eef2ff', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  batchChipActive: { backgroundColor: '#4f46e5' },
  batchChipText: { color: '#4f46e5', fontSize: 12, fontWeight: '700' },
  batchChipTextActive: { color: '#ffffff' },
});
