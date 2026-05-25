import { useMemo, useState } from 'react';
import { Alert, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { router } from 'expo-router';

import { useAuth } from '@/src/context/auth-context';
import { db, isFirebaseConfigured } from '@/src/lib/firebase';

export default function StudyMaterialsScreen() {
  const { currentUser, batches, students, studyMaterials } = useAuth();
  const [title, setTitle] = useState('');
  const [driveLink, setDriveLink] = useState('');
  const [selectedBatchIds, setSelectedBatchIds] = useState([]);

  const isAdmin = currentUser?.role === 'admin';
  const isStaff = currentUser?.role === 'staff';
  const studentRecord = useMemo(
    () =>
      students.find((item) => item.id === currentUser?.profile?.id)
      || students.find(
        (item) =>
          normalizeIdentity(item.studentId) === normalizeIdentity(currentUser?.profile?.studentId)
          || normalizeIdentity(item.rollNumber) === normalizeIdentity(currentUser?.profile?.rollNumber)
      ),
    [currentUser?.profile?.id, currentUser?.profile?.rollNumber, currentUser?.profile?.studentId, students]
  );
  const canUpload = isAdmin || (isStaff && Object.values(currentUser?.profile?.permissionsByBatch || {}).some((perm) => perm?.uploadStudyMaterial));
  const staffUploadBatchIds = useMemo(
    () =>
      Object.entries(currentUser?.profile?.permissionsByBatch || {})
        .filter(([, perm]) => perm?.uploadStudyMaterial)
        .map(([batchId]) => batchId),
    [currentUser?.profile?.permissionsByBatch]
  );

  const allowedBatchIds = useMemo(() => {
    if (isAdmin) {
      return batches.map((item) => item.id);
    }
    if (isStaff) {
      return Array.from(new Set([...(currentUser?.profile?.batchIds || []), ...staffUploadBatchIds]));
    }
    if (studentRecord?.batchIds?.length) {
      return studentRecord.batchIds;
    }
    if (currentUser?.profile?.batchIds?.length) {
      return currentUser.profile.batchIds;
    }
    const names = studentRecord?.batches || currentUser?.profile?.batches || [];
    if (names.length) {
      return batches.filter((batch) => names.includes(batch.name)).map((batch) => batch.id);
    }
    return [];
  }, [batches, currentUser?.profile?.batchIds, currentUser?.profile?.batches, isAdmin, isStaff, staffUploadBatchIds, studentRecord?.batchIds, studentRecord?.batches]);

  const visibleMaterials = useMemo(() => {
    const all = studyMaterials || [];
    return all.filter((item) => !item.batchId || allowedBatchIds.includes(item.batchId));
  }, [allowedBatchIds, studyMaterials]);

  const selectableBatches = useMemo(
    () => batches.filter((batch) => allowedBatchIds.includes(batch.id)),
    [allowedBatchIds, batches]
  );

  const toggleBatch = (batchId) => {
    setSelectedBatchIds((current) =>
      current.includes(batchId) ? current.filter((id) => id !== batchId) : [...current, batchId]
    );
  };

  const handleUpload = async () => {
    if (!canUpload) {
      return;
    }
    if (!title.trim() || !driveLink.trim() || !selectedBatchIds.length) {
      Alert.alert('Missing fields', 'Enter title, Drive PDF link, and select at least one batch.');
      return;
    }
    if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
      Alert.alert('Firebase not configured', 'Please configure Firebase first.');
      return;
    }
    try {
      for (const batchId of selectedBatchIds) {
        const batch = batches.find((item) => item.id === batchId);
        await addDoc(collection(db, 'academies', currentUser.academyId, 'studyMaterial'), {
          title: title.trim(),
          pdfUrl: normalizeUrl(driveLink),
          pdfName: `${title.trim()}.pdf`,
          batchId,
          batchName: batch?.name || '',
          uploadedBy: currentUser.profile.name,
          uploadedAt: serverTimestamp(),
        });
      }
      setTitle('');
      setDriveLink('');
      setSelectedBatchIds([]);
      Alert.alert('Saved', 'Study material link saved.');
    } catch (error) {
      Alert.alert('Save failed', error?.message || 'Unable to save now.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={28} />
        </Pressable>
        <Text style={styles.headerTitle}>Study Material</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {canUpload ? (
          <View style={styles.uploadCard}>
            <Text style={styles.sectionTitle}>Add Drive PDF Link by Batch</Text>
            <TextInput value={title} onChangeText={setTitle} placeholder="Material title" style={styles.input} />
            <TextInput
              autoCapitalize="none"
              onChangeText={setDriveLink}
              placeholder="Paste Google Drive PDF link"
              style={styles.input}
              value={driveLink}
            />
            <View style={styles.batchWrap}>
              {selectableBatches.map((batch) => (
                <Pressable key={batch.id} onPress={() => toggleBatch(batch.id)} style={[styles.batchChip, selectedBatchIds.includes(batch.id) && styles.batchChipActive]}>
                  <Text style={[styles.batchChipText, selectedBatchIds.includes(batch.id) && styles.batchChipTextActive]}>{batch.name}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={handleUpload} style={styles.uploadButton}>
              <Text style={styles.uploadText}>Save Material</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.listCard}>
          <Text style={styles.sectionTitle}>Materials</Text>
          {visibleMaterials.length ? (
            visibleMaterials.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => openMaterialLink(item.pdfUrl)}
                style={styles.materialRow}>
                <Ionicons color="#4f46e5" name="document-text-outline" size={22} />
                <View style={styles.materialTextWrap}>
                  <Text style={styles.materialTitle}>{item.title || 'PDF Material'}</Text>
                  <Text style={styles.materialMeta}>{item.batchName || 'All Batches'}</Text>
                  <Text style={styles.materialLink}>{item.pdfUrl || ''}</Text>
                </View>
              </Pressable>
            ))
          ) : (
            <Text style={styles.emptyText}>No study materials available.</Text>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function normalizeUrl(value) {
  const raw = String(value || '').trim();
  if (!raw) {
    return '';
  }
  if (/^https?:\/\//i.test(raw)) {
    return raw;
  }
  return `https://${raw}`;
}

async function openMaterialLink(url) {
  const normalized = normalizeUrl(url);
  if (!normalized) {
    return;
  }
  const canOpen = await Linking.canOpenURL(normalized);
  if (canOpen) {
    await Linking.openURL(normalized);
  } else {
    Alert.alert('Invalid link', 'Unable to open this material link.');
  }
}

function normalizeIdentity(value) {
  return String(value || '').trim().toUpperCase();
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#eef1f6', flex: 1 },
  header: { alignItems: 'center', backgroundColor: '#4338ca', flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 14 },
  backButton: { marginRight: 10, padding: 4 },
  headerTitle: { color: '#ffffff', fontSize: 24, fontWeight: '800' },
  content: { padding: 14, paddingBottom: 26 },
  uploadCard: { backgroundColor: '#ffffff', borderRadius: 14, marginBottom: 12, padding: 14 },
  listCard: { backgroundColor: '#ffffff', borderRadius: 14, padding: 14 },
  sectionTitle: { color: '#1f2937', fontSize: 16, fontWeight: '800', marginBottom: 10 },
  input: { backgroundColor: '#ffffff', borderColor: '#d1d5db', borderRadius: 10, borderWidth: 1, marginBottom: 10, minHeight: 44, paddingHorizontal: 12 },
  filePicker: {
    alignItems: 'center',
    borderColor: '#d1d5db',
    borderRadius: 10,
    borderStyle: 'dashed',
    borderWidth: 1,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
    minHeight: 44,
    paddingHorizontal: 12,
  },
  filePickerText: {
    color: '#374151',
    fontSize: 13,
    fontWeight: '600',
  },
  batchWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  batchChip: { backgroundColor: '#eef2ff', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  batchChipActive: { backgroundColor: '#4f46e5' },
  batchChipText: { color: '#4f46e5', fontWeight: '700' },
  batchChipTextActive: { color: '#ffffff' },
  uploadButton: { alignItems: 'center', backgroundColor: '#4f46e5', borderRadius: 10, minHeight: 44, justifyContent: 'center' },
  uploadText: { color: '#ffffff', fontSize: 15, fontWeight: '800' },
  materialRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  materialTextWrap: { flex: 1 },
  materialTitle: { color: '#111827', fontSize: 15, fontWeight: '700' },
  materialMeta: { color: '#6b7280', fontSize: 12, marginTop: 2 },
  materialLink: { color: '#2563eb', fontSize: 12, marginTop: 2 },
  emptyText: { color: '#6b7280', fontSize: 14 },
});
