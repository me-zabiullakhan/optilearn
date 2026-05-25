import { useMemo, useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';

import { AppHeader } from '@/src/components/app-header';
import { SelectField } from '@/src/components/select-field';
import { useAuth } from '@/src/context/auth-context';

const SOURCE_OPTIONS = ['Instagram', 'Facebook', 'Walk-in', 'Reference', 'Other'];
const STATUS_OPTIONS = ['New', 'Follow-up', 'Converted', 'Lost'];

export default function EnquiryFormScreen() {
  const params = useLocalSearchParams();
  const { batches, enquiries, addEnquiry, updateEnquiry } = useAuth();
  const editingEnquiry = useMemo(
    () => enquiries.find((item) => item.id === params.id) || null,
    [enquiries, params.id]
  );

  const [studentName, setStudentName] = useState(editingEnquiry?.studentName || '');
  const [mobile, setMobile] = useState(editingEnquiry?.mobile || '');
  const [email, setEmail] = useState(editingEnquiry?.email || '');
  const [interestedClass, setInterestedClass] = useState(editingEnquiry?.interestedClass || '');
  const [source, setSource] = useState(editingEnquiry?.source || 'Other');
  const [followUpDate, setFollowUpDate] = useState(editingEnquiry?.followUpDate || '');
  const [status, setStatus] = useState(editingEnquiry?.status || 'New');
  const [notes, setNotes] = useState(editingEnquiry?.notes || '');
  const [showClassPicker, setShowClassPicker] = useState(false);
  const [showSourcePicker, setShowSourcePicker] = useState(false);
  const [showStatusPicker, setShowStatusPicker] = useState(false);
  const [showFollowupPicker, setShowFollowupPicker] = useState(false);

  const handleSave = async () => {
    if (!studentName.trim() || !mobile.trim()) {
      Alert.alert('Incomplete details', 'Please enter student name and mobile number.');
      return;
    }

    const payload = {
      studentName: studentName.trim(),
      mobile: mobile.trim(),
      email: email.trim(),
      interestedClass,
      source,
      followUpDate,
      status,
      notes: notes.trim(),
    };

    if (editingEnquiry) {
      await updateEnquiry(editingEnquiry.id, payload);
    } else {
      await addEnquiry(payload);
    }

    Alert.alert('Enquiry Saved', editingEnquiry ? 'Enquiry updated successfully.' : 'Enquiry added successfully.', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title={editingEnquiry ? 'Edit Enquiry' : 'New Enquiry'} />

      {showFollowupPicker ? (
        <DateTimePicker
          mode="date"
          value={followUpDate ? new Date(followUpDate) : new Date()}
          onChange={(_, value) => {
            setShowFollowupPicker(false);
            if (value) {
              setFollowUpDate(value.toISOString().split('T')[0]);
            }
          }}
        />
      ) : null}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <TextInput onChangeText={setStudentName} placeholder="Student Name" placeholderTextColor="#9aa3b4" style={styles.input} value={studentName} />
        <TextInput keyboardType="phone-pad" onChangeText={setMobile} placeholder="Mobile Number" placeholderTextColor="#9aa3b4" style={styles.input} value={mobile} />
        <TextInput keyboardType="email-address" onChangeText={setEmail} placeholder="Email (Optional)" placeholderTextColor="#9aa3b4" style={styles.input} value={email} />

        <SelectField
          label="Interested Class"
          placeholder="Select a class"
          value={interestedClass}
          selectedLabel={interestedClass}
          visible={showClassPicker}
          onOpen={() => setShowClassPicker(true)}
          onClose={() => setShowClassPicker(false)}
          onSelect={setInterestedClass}
          options={batches.map((batch) => ({ label: batch.name, value: batch.name }))}
        />

        <SelectField
          label="Reference Source"
          placeholder="Select source"
          value={source}
          selectedLabel={source}
          visible={showSourcePicker}
          onOpen={() => setShowSourcePicker(true)}
          onClose={() => setShowSourcePicker(false)}
          onSelect={setSource}
          options={SOURCE_OPTIONS.map((item) => ({ label: item, value: item }))}
        />

        <Pressable onPress={() => setShowFollowupPicker(true)} style={styles.input}>
          <Text style={[styles.inputText, !followUpDate && styles.placeholder]}>{followUpDate || 'Next Follow-up Date (Optional)'}</Text>
        </Pressable>

        <SelectField
          label="Status"
          placeholder="Select status"
          value={status}
          selectedLabel={status}
          visible={showStatusPicker}
          onOpen={() => setShowStatusPicker(true)}
          onClose={() => setShowStatusPicker(false)}
          onSelect={setStatus}
          options={STATUS_OPTIONS.map((item) => ({ label: item, value: item }))}
        />

        <TextInput
          multiline
          numberOfLines={5}
          onChangeText={setNotes}
          placeholder="Notes (Optional)"
          placeholderTextColor="#9aa3b4"
          style={[styles.input, styles.textArea]}
          textAlignVertical="top"
          value={notes}
        />

        <Pressable onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>Save Enquiry</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { padding: 14, paddingBottom: 32 },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 10,
    borderWidth: 1,
    color: '#1f2937',
    fontSize: 15,
    justifyContent: 'center',
    marginBottom: 14,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  inputText: { color: '#1f2937', fontSize: 15 },
  placeholder: { color: '#9aa3b4' },
  textArea: { minHeight: 110, paddingTop: 14 },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 50,
  },
  saveButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
});
