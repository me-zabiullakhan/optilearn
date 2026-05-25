import { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Redirect, router } from 'expo-router';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/src/context/auth-context';
import { db, isFirebaseConfigured } from '@/src/lib/firebase';
import { SelectField } from '@/src/components/select-field';
import { SuccessModal } from '@/src/components/success-modal';

export default function AssignHomeworkScreen() {
  const { currentUser, batches } = useAuth();
  const [formValues, setFormValues] = useState({
    title: '',
    description: '',
    batchId: '',
    subject: '',
    dueDate: new Date(),
    attachmentName: '',
    attachmentUrl: '',
  });
  const [showBatchPicker, setShowBatchPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const isAdmin = currentUser?.role === 'admin';
  const isStaff = currentUser?.role === 'staff';
  const staffPermissions = currentUser?.profile?.permissionsByBatch || {};
  const homeworkBatchIds = Object.entries(staffPermissions)
    .filter(([, perm]) => perm?.manageHomework)
    .map(([batchId]) => batchId);
  const canManageHomework = isAdmin || (isStaff && homeworkBatchIds.length > 0);
  const activeBatches = useMemo(
    () =>
      batches.filter((batch) =>
        batch.isActive && (isAdmin || homeworkBatchIds.includes(batch.id))
      ),
    [batches, homeworkBatchIds, isAdmin]
  );
  const selectedBatch = activeBatches.find((batch) => batch.id === formValues.batchId);

  if (!canManageHomework) {
    return <Redirect href="/my-homework" />;
  }

  const updateField = (key, value) => {
    setFormValues((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleSave = async () => {
    if (
      !formValues.title.trim() ||
      !formValues.batchId ||
      !formValues.subject.trim() ||
      !formValues.dueDate
    ) {
      Alert.alert(
        'Missing fields',
        'Please fill all required fields: Title, Batch, Subject, and Due Date.'
      );
      return;
    }
    if (isStaff && !homeworkBatchIds.includes(formValues.batchId)) {
      Alert.alert('Permission denied', 'You can only assign homework for batches allowed by admin.');
      return;
    }

    try {
      setIsSaving(true);

      if (isFirebaseConfigured && db && currentUser?.academyId) {
        await addDoc(collection(db, 'academies', currentUser.academyId, 'homework'), {
          title: formValues.title.trim(),
          description: formValues.description.trim(),
          batchId: formValues.batchId,
          batchName: selectedBatch?.name || '',
          subject: formValues.subject.trim(),
          dueDate: formValues.dueDate,
          attachmentName: formValues.attachmentName.trim() || null,
          attachmentUrl: formValues.attachmentUrl.trim() || null,
          assignedAt: serverTimestamp(),
          assignedBy: currentUser.profile.name,
        });
      }

      setShowSuccess(true);
    } catch (error) {
      Alert.alert('Save failed', error?.message || 'Unable to assign homework right now.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <SuccessModal
        onConfirm={() => {
          setShowSuccess(false);
          router.back();
        }}
        subtitle="The homework has been assigned and is ready to appear in the selected batch workflow."
        title="Homework Assigned Successfully"
        visible={showSuccess}
      />

      {showDatePicker ? (
        <DateTimePicker
          mode="date"
          onChange={(_event, selectedDate) => {
            setShowDatePicker(false);
            if (selectedDate) {
              updateField('dueDate', selectedDate);
            }
          }}
          value={formValues.dueDate}
        />
      ) : null}

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={24} />
        </Pressable>
        <Text style={styles.headerTitle}>Assign Homework</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TextInput
          onChangeText={(value) => updateField('title', value)}
          placeholder="Homework Title"
          placeholderTextColor="#a1a8b8"
          style={styles.input}
          value={formValues.title}
        />

        <SelectField
          label="Batch / Class"
          onClose={() => setShowBatchPicker(false)}
          onOpen={() => setShowBatchPicker(true)}
          onSelect={(value) => updateField('batchId', value)}
          options={activeBatches.map((batch) => ({ label: batch.name, value: batch.id }))}
          placeholder="Select a batch"
          selectedLabel={selectedBatch?.name}
          value={formValues.batchId}
          visible={showBatchPicker}
        />

        <TextInput
          onChangeText={(value) => updateField('subject', value)}
          placeholder="Subject"
          placeholderTextColor="#a1a8b8"
          style={styles.input}
          value={formValues.subject}
        />

        <View style={styles.fieldBlock}>
          <Text style={styles.label}>Due Date</Text>
          <Pressable onPress={() => setShowDatePicker(true)} style={styles.selectorBox}>
            <Text style={styles.selectorValue}>{formValues.dueDate.toLocaleDateString('en-GB')}</Text>
          </Pressable>
        </View>

        <TextInput
          multiline
          onChangeText={(value) => updateField('description', value)}
          placeholder="Description / Instructions"
          placeholderTextColor="#a1a8b8"
          style={styles.textarea}
          value={formValues.description}
        />

        <TextInput
          onChangeText={(value) => updateField('attachmentName', value)}
          placeholder="Attachment Name (Optional)"
          placeholderTextColor="#a1a8b8"
          style={styles.input}
          value={formValues.attachmentName}
        />

        <TextInput
          autoCapitalize="none"
          onChangeText={(value) => updateField('attachmentUrl', value)}
          placeholder="Attachment URL (Optional)"
          placeholderTextColor="#a1a8b8"
          style={styles.input}
          value={formValues.attachmentUrl}
        />
      </ScrollView>

      <View style={styles.footer}>
        <Pressable onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>
            {isSaving ? 'Saving...' : 'Assign Homework'}
          </Text>
        </Pressable>
      </View>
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
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  backButton: {
    marginRight: 10,
    padding: 6,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  content: {
    padding: 18,
    paddingBottom: 28,
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 18,
    borderWidth: 1.5,
    color: '#273247',
    fontSize: 17,
    marginBottom: 18,
    minHeight: 62,
    paddingHorizontal: 16,
  },
  fieldBlock: {
    marginBottom: 18,
  },
  label: {
    color: '#384c6b',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 10,
  },
  selectorBox: {
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 18,
    borderWidth: 1.5,
    justifyContent: 'center',
    minHeight: 62,
    paddingHorizontal: 16,
  },
  selectorValue: {
    color: '#273247',
    fontSize: 16,
    fontWeight: '600',
  },
  textarea: {
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 18,
    borderWidth: 1.5,
    color: '#273247',
    fontSize: 16,
    marginBottom: 18,
    minHeight: 120,
    paddingHorizontal: 16,
    paddingTop: 16,
    textAlignVertical: 'top',
  },
  footer: {
    backgroundColor: '#ffffff',
    borderTopColor: '#e6e8f0',
    borderTopWidth: 1,
    padding: 18,
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 14,
    justifyContent: 'center',
    minHeight: 58,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
});
