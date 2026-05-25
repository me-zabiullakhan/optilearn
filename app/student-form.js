import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { SelectField } from '@/src/components/select-field';
import { SuccessModal } from '@/src/components/success-modal';
import { useAuth } from '@/src/context/auth-context';
import { isFirebaseConfigured, storage } from '@/src/lib/firebase';

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];
const TRANSPORT_OPTIONS = ['No Transport Use', 'Route 1', 'Route 2', 'Self'];

export default function StudentFormScreen() {
  const { id } = useLocalSearchParams();
  const isEditMode = Boolean(id);
  const { batches, students, addStudent, updateStudent, currentUser } = useAuth();
  const activeBatches = useMemo(() => batches.filter((batch) => batch.isActive), [batches]);
  const existingStudent = students.find((student) => student.id === id);

  const [formValues, setFormValues] = useState(() => createInitialValues(existingStudent));
  const [selectedBatchIds, setSelectedBatchIds] = useState(existingStudent?.batchIds || []);
  const [selectedPhoto, setSelectedPhoto] = useState(existingStudent?.photoUrl || '');
  const [selectedPhotoName, setSelectedPhotoName] = useState(existingStudent?.photoName || '');
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [showDobPicker, setShowDobPicker] = useState(false);
  const [showAdmissionPicker, setShowAdmissionPicker] = useState(false);
  const [showTransportPicker, setShowTransportPicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (existingStudent) {
      setFormValues(createInitialValues(existingStudent));
      setSelectedBatchIds(existingStudent.batchIds || []);
      setSelectedPhoto(existingStudent.photoUrl || '');
      setSelectedPhotoName(existingStudent.photoName || '');
    }
  }, [existingStudent]);

  const selectedBatches = activeBatches.filter((batch) => selectedBatchIds.includes(batch.id));

  const updateField = (key, value) => {
    setFormValues((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const openGallery = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission needed', 'Please allow gallery access to upload a student photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [1, 1],
      mediaTypes: ['images'],
      quality: 0.7,
    });

    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      setSelectedPhoto(asset.uri);
      setSelectedPhotoName(asset.fileName || `student-${Date.now()}.jpg`);
    }
  };

  const toggleBatch = (batchId) => {
    setSelectedBatchIds((current) =>
      current.includes(batchId) ? current.filter((item) => item !== batchId) : [...current, batchId]
    );
  };

  const handleSave = async () => {
    if (
      !formValues.name.trim() ||
      !formValues.mobile1.trim() ||
      !selectedBatchIds.length
    ) {
      Alert.alert('Missing fields', 'Please fill student name, mobile number, and batches.');
      return;
    }

    try {
      setIsSaving(true);
      const photoUrl = await maybeUploadStudentPhoto({
        currentUser,
        existingUrl: existingStudent?.photoUrl || '',
        selectedPhoto,
        selectedPhotoName,
      });

      const payload = {
        studentId: existingStudent?.studentId || formValues.studentId || '',
        rollNumber: formValues.rollNumber.trim(),
        name: formValues.name.trim(),
        fatherName: formValues.fatherName.trim(),
        motherName: formValues.motherName.trim(),
        schoolName: formValues.schoolName.trim(),
        dob: formatDateValue(formValues.dob),
        mobile1: formValues.mobile1.trim(),
        email: formValues.email.trim(),
        gender: formValues.gender,
        address: formValues.address.trim(),
        admissionDate: formatDateValue(formValues.admissionDate),
        batchIds: selectedBatchIds,
        batches: selectedBatches.map((batch) => batch.name),
        transport: formValues.transport,
        feeType: formValues.feeType,
        feeAmount: Number(formValues.feeAmount || 0),
        photoUrl,
        photoName: selectedPhotoName,
        isActive: formValues.isActive,
      };

      if (isEditMode) {
        await updateStudent(id, payload);
      } else {
        await addStudent(payload);
      }

      setShowSuccess(true);
    } catch (error) {
      Alert.alert('Save failed', error?.message || 'Unable to save student right now.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <SuccessModal
        visible={showSuccess}
        title={isEditMode ? 'Student Updated Successfully' : 'Student Saved Successfully'}
        subtitle="The student record has been stored and will appear in your student lists."
        onConfirm={() => {
          setShowSuccess(false);
          router.replace('/active-students');
        }}
      />

      {showDobPicker ? (
        <DateTimePicker
          mode="date"
          value={formValues.dob}
          onChange={(_event, value) => {
            setShowDobPicker(false);
            if (value) {
              updateField('dob', value);
            }
          }}
        />
      ) : null}

      {showAdmissionPicker ? (
        <DateTimePicker
          mode="date"
          value={formValues.admissionDate}
          onChange={(_event, value) => {
            setShowAdmissionPicker(false);
            if (value) {
              updateField('admissionDate', value);
            }
          }}
        />
      ) : null}

      <Modal animationType="slide" transparent visible={showBatchModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Batches</Text>
              <Pressable onPress={() => setShowBatchModal(false)}>
                <Ionicons color="#4b5563" name="close" size={24} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {activeBatches.map((batch) => {
                const selected = selectedBatchIds.includes(batch.id);
                return (
                  <Pressable
                    key={batch.id}
                    onPress={() => toggleBatch(batch.id)}
                    style={[styles.batchOption, selected && styles.batchOptionSelected]}>
                    <Text style={[styles.batchOptionText, selected && styles.batchOptionTextSelected]}>
                      {batch.name}
                    </Text>
                    <Ionicons
                      color={selected ? '#5146df' : '#c0c7d6'}
                      name={selected ? 'checkbox' : 'square-outline'}
                      size={22}
                    />
                  </Pressable>
                );
              })}
            </ScrollView>

            <Pressable onPress={() => setShowBatchModal(false)} style={styles.doneButton}>
              <Text style={styles.doneButtonText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={28} />
        </Pressable>
        <Text style={styles.headerTitle}>{isEditMode ? 'Edit Student' : 'New Student'}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable onPress={openGallery} style={styles.photoUploader}>
          {selectedPhoto ? (
            <Image source={{ uri: selectedPhoto }} style={styles.photoPreview} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Ionicons color="#5146df" name="camera-outline" size={32} />
            </View>
          )}
          <Text style={styles.photoHelp}>{selectedPhotoName || 'Upload student photo'}</Text>
        </Pressable>

        <ReadOnlyId label="Student Login ID" value={formValues.studentId || 'Generated after save'} />
        <StudentInput
          label="Roll Number (Optional)"
          value={formValues.rollNumber}
          onChangeText={(value) => updateField('rollNumber', value)}
          placeholder="Add your own roll number"
        />
        <StudentInput
          label="Student Name"
          value={formValues.name}
          onChangeText={(value) => updateField('name', value)}
          placeholder="Enter student name"
        />
        <StudentInput
          label="Father Name"
          value={formValues.fatherName}
          onChangeText={(value) => updateField('fatherName', value)}
          placeholder="Enter father name"
        />
        <StudentInput
          label="Mother Name"
          value={formValues.motherName}
          onChangeText={(value) => updateField('motherName', value)}
          placeholder="Enter mother name"
        />
        <StudentInput
          label="School / College (Optional)"
          value={formValues.schoolName}
          onChangeText={(value) => updateField('schoolName', value)}
          placeholder="Enter school or college"
        />

        <FieldBlock label="Date of Birth">
          <Pressable onPress={() => setShowDobPicker(true)} style={styles.selectorBox}>
            <Text style={styles.selectorText}>{formatDateValue(formValues.dob)}</Text>
            <Ionicons color="#7d8596" name="calendar-outline" size={20} />
          </Pressable>
        </FieldBlock>

        <StudentInput
          label="Mobile Number"
          value={formValues.mobile1}
          onChangeText={(value) => updateField('mobile1', value)}
          keyboardType="phone-pad"
          placeholder="+91"
        />
        <StudentInput
          label="Email Address (Optional)"
          value={formValues.email}
          onChangeText={(value) => updateField('email', value)}
          keyboardType="email-address"
          placeholder="Enter email address"
        />

        <FieldBlock label="Gender">
          <View style={styles.genderRow}>
            {GENDER_OPTIONS.map((option) => {
              const selected = formValues.gender === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => updateField('gender', option)}
                  style={styles.radioOption}>
                  <Ionicons
                    color={selected ? '#5146df' : '#c0c7d6'}
                    name={selected ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                  />
                  <Text style={styles.radioText}>{option}</Text>
                </Pressable>
              );
            })}
          </View>
        </FieldBlock>

        <StudentInput
          label="Address"
          value={formValues.address}
          onChangeText={(value) => updateField('address', value)}
          placeholder="Enter address"
        />

        <FieldBlock label="Admission Date">
          <Pressable onPress={() => setShowAdmissionPicker(true)} style={styles.selectorBox}>
            <Text style={styles.selectorText}>{formatDateValue(formValues.admissionDate)}</Text>
            <Ionicons color="#7d8596" name="calendar-outline" size={20} />
          </Pressable>
        </FieldBlock>

        <Pressable onPress={() => setShowBatchModal(true)} style={styles.selectBatchesButton}>
          <Text style={styles.selectBatchesButtonText}>
            {selectedBatches.length
              ? `Batches: ${selectedBatches.map((batch) => batch.name).join(', ')}`
              : 'SELECT BATCHES'}
          </Text>
        </Pressable>

        <FieldBlock label="Fee Type">
          <View style={styles.genderRow}>
            {['Monthly', 'Yearly'].map((option) => {
              const selected = formValues.feeType === option;
              return (
                <Pressable
                  key={option}
                  onPress={() => updateField('feeType', option)}
                  style={styles.radioOption}>
                  <Ionicons
                    color={selected ? '#5146df' : '#c0c7d6'}
                    name={selected ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                  />
                  <Text style={styles.radioText}>{option}</Text>
                </Pressable>
              );
            })}
          </View>
        </FieldBlock>

        <StudentInput
          label="Fee Amount"
          value={formValues.feeAmount}
          onChangeText={(value) => updateField('feeAmount', value)}
          keyboardType="numeric"
          placeholder="500"
        />

        <SelectField
          label="Transport"
          placeholder="Select transport"
          value={formValues.transport}
          selectedLabel={formValues.transport}
          visible={showTransportPicker}
          onOpen={() => setShowTransportPicker(true)}
          onClose={() => setShowTransportPicker(false)}
          onSelect={(value) => updateField('transport', value)}
          options={TRANSPORT_OPTIONS.map((option) => ({ label: option, value: option }))}
        />

        <View style={styles.actionRow}>
          <Pressable onPress={() => router.back()} style={styles.cancelButton}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
          <Pressable onPress={handleSave} style={styles.saveButton}>
            <Text style={styles.saveButtonText}>{isSaving ? 'Saving...' : 'Save'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StudentInput({ label, ...props }) {
  return (
    <FieldBlock label={label}>
      <TextInput
        {...props}
        autoCapitalize="words"
        placeholderTextColor="#a1a8b8"
        style={styles.input}
      />
    </FieldBlock>
  );
}

function ReadOnlyId({ label, value }) {
  return (
    <FieldBlock label={label}>
      <View style={styles.readOnlyIdBox}>
        <Ionicons color="#5146df" name="id-card-outline" size={20} />
        <Text style={styles.readOnlyIdText}>{value}</Text>
      </View>
    </FieldBlock>
  );
}

function FieldBlock({ label, children }) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

function createInitialValues(existingStudent) {
  return {
    studentId: existingStudent?.studentId || '',
    rollNumber: existingStudent?.rollNumber || '',
    name: existingStudent?.name || '',
    fatherName: existingStudent?.fatherName || '',
    motherName: existingStudent?.motherName || '',
    schoolName: existingStudent?.schoolName || '',
    dob: existingStudent?.dob ? new Date(existingStudent.dob) : new Date(),
    mobile1: existingStudent?.mobile1 || '',
    email: existingStudent?.email || '',
    gender: existingStudent?.gender || 'Male',
    address: existingStudent?.address || '',
    admissionDate: existingStudent?.admissionDate ? new Date(existingStudent.admissionDate) : new Date(),
    feeType: existingStudent?.feeType || 'Monthly',
    feeAmount: existingStudent?.feeAmount ? String(existingStudent.feeAmount) : '',
    transport: existingStudent?.transport || 'No Transport Use',
    isActive: existingStudent?.isActive ?? true,
  };
}

async function maybeUploadStudentPhoto({ currentUser, existingUrl, selectedPhoto, selectedPhotoName }) {
  if (!selectedPhoto || selectedPhoto === existingUrl) {
    return existingUrl;
  }

  if (!isFirebaseConfigured || !storage || !currentUser?.academyId) {
    return selectedPhoto;
  }

  try {
    const response = await fetch(selectedPhoto);
    const blob = await response.blob();
    const storageRef = ref(
      storage,
      `academies/${currentUser.academyId}/student-photos/${Date.now()}-${selectedPhotoName || 'student.jpg'}`
    );
    await uploadBytes(storageRef, blob);
    return await getDownloadURL(storageRef);
  } catch {
    return selectedPhoto;
  }
}

function formatDateValue(value) {
  return new Date(value).toISOString().split('T')[0];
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
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  photoUploader: {
    alignItems: 'center',
    marginBottom: 18,
  },
  photoPlaceholder: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#cbc6ff',
    borderRadius: 42,
    borderWidth: 2,
    height: 84,
    justifyContent: 'center',
    width: 84,
  },
  photoPreview: {
    borderColor: '#cbc6ff',
    borderRadius: 42,
    borderWidth: 2,
    height: 84,
    width: 84,
  },
  photoHelp: {
    color: '#7d8596',
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  fieldBlock: {
    marginBottom: 14,
  },
  fieldLabel: {
    color: '#7d8596',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#d7dbea',
    borderRadius: 12,
    borderWidth: 1,
    color: '#1f2937',
    fontSize: 15,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  readOnlyIdBox: {
    alignItems: 'center',
    backgroundColor: '#f4f3ff',
    borderColor: '#c9c5ff',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  readOnlyIdText: {
    color: '#4338ca',
    fontSize: 15,
    fontWeight: '800',
  },
  selectorBox: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d7dbea',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 50,
    paddingHorizontal: 14,
  },
  selectorText: {
    color: '#1f2937',
    fontSize: 15,
  },
  genderRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
    paddingVertical: 6,
  },
  radioOption: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  radioText: {
    color: '#4b5563',
    fontSize: 15,
    marginLeft: 6,
  },
  selectBatchesButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    justifyContent: 'center',
    marginBottom: 16,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  selectBatchesButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  cancelButton: {
    alignItems: 'center',
    backgroundColor: '#ef4444',
    borderRadius: 10,
    flex: 1,
    justifyContent: 'center',
    minHeight: 50,
  },
  cancelButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    flex: 1,
    justifyContent: 'center',
    minHeight: 50,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  modalOverlay: {
    backgroundColor: 'rgba(17, 24, 39, 0.4)',
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
    padding: 18,
  },
  modalHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    color: '#111827',
    fontSize: 19,
    fontWeight: '800',
  },
  batchOption: {
    alignItems: 'center',
    borderBottomColor: '#edf0f5',
    borderBottomWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 52,
  },
  batchOptionSelected: {
    backgroundColor: '#f5f4ff',
    borderRadius: 12,
    paddingHorizontal: 10,
  },
  batchOptionText: {
    color: '#374151',
    fontSize: 15,
    fontWeight: '600',
  },
  batchOptionTextSelected: {
    color: '#5146df',
  },
  doneButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 16,
    minHeight: 48,
  },
  doneButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
