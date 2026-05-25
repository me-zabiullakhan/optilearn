import { useMemo, useState } from 'react';
import { Alert, Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';

import { AppHeader } from '@/src/components/app-header';
import { useAuth } from '@/src/context/auth-context';

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

export default function StaffFormScreen() {
  const params = useLocalSearchParams();
  const { staff, batches, addStaffMember, updateStaffMember } = useAuth();
  const editingStaff = useMemo(
    () => staff.find((member) => member.id === params.id) || null,
    [params.id, staff]
  );

  const [fullName, setFullName] = useState(editingStaff?.name || '');
  const staffId = editingStaff?.staffId || '';
  const [dob, setDob] = useState(editingStaff?.dob || '');
  const [mobile, setMobile] = useState(editingStaff?.mobile || '');
  const [email, setEmail] = useState(editingStaff?.email || '');
  const [gender, setGender] = useState(editingStaff?.gender || 'Male');
  const [address, setAddress] = useState(editingStaff?.address || '');
  const [joiningDate, setJoiningDate] = useState(editingStaff?.joiningDate || '');
  const [photoUri, setPhotoUri] = useState(editingStaff?.photoUri || '');
  const [showDobPicker, setShowDobPicker] = useState(false);
  const [showJoinPicker, setShowJoinPicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedBatchIds, setSelectedBatchIds] = useState(editingStaff?.batchIds || []);
  const [permissionsByBatch, setPermissionsByBatch] = useState(editingStaff?.permissionsByBatch || {});

  const activeBatches = useMemo(() => batches.filter((item) => item.isActive), [batches]);

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission required', 'Allow gallery access to upload a staff photo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled) {
      setPhotoUri(result.assets[0]?.uri || '');
    }
  };

  const handleSave = async () => {
    if (!fullName.trim() || !mobile.trim()) {
      Alert.alert('Incomplete details', 'Please fill full name and mobile number.');
      return;
    }

    setIsSaving(true);

    const payload = {
      name: fullName.trim(),
      staffId,
      dob,
      mobile: mobile.trim(),
      email: email.trim(),
      gender,
      address: address.trim(),
      joiningDate,
      photoUri,
      isActive: editingStaff?.isActive ?? true,
      batchIds: selectedBatchIds,
      batches: activeBatches
        .filter((batch) => selectedBatchIds.includes(batch.id))
        .map((batch) => batch.name),
      permissionsByBatch,
      role: editingStaff?.role || 'Teacher',
    };

    try {
      if (editingStaff) {
        await updateStaffMember(editingStaff.id, payload);
      } else {
        await addStaffMember(payload);
      }

      Alert.alert('Saved Successfully', editingStaff ? 'Staff details updated.' : 'Staff created successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title={editingStaff ? 'Edit Staff' : 'Add New Staff'} />

      {showDobPicker ? (
        <DateTimePicker
          mode="date"
          value={dob ? new Date(dob) : new Date()}
          onChange={(_, value) => {
            setShowDobPicker(false);
            if (value) {
              setDob(value.toISOString().split('T')[0]);
            }
          }}
        />
      ) : null}

      {showJoinPicker ? (
        <DateTimePicker
          mode="date"
          value={joiningDate ? new Date(joiningDate) : new Date()}
          onChange={(_, value) => {
            setShowJoinPicker(false);
            if (value) {
              setJoiningDate(value.toISOString().split('T')[0]);
            }
          }}
        />
      ) : null}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable onPress={handlePickImage} style={styles.imagePicker}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={styles.profileImage} />
          ) : (
            <Ionicons color="#5b4de8" name="camera-outline" size={34} />
          )}
        </Pressable>

        <Input label="Full Name" value={fullName} onChangeText={setFullName} />
        <ReadOnlyId label="Teacher Login ID" value={staffId || 'Generated after save'} />
        <DateField label="Date of Birth" value={dob} onPress={() => setShowDobPicker(true)} />
        <Input keyboardType="phone-pad" label="Mobile Number" value={mobile} onChangeText={setMobile} />
        <Input keyboardType="email-address" label="Email (Optional)" value={email} onChangeText={setEmail} />

        <View style={styles.genderBox}>
          {GENDER_OPTIONS.map((option) => {
            const active = gender === option;
            return (
              <Pressable key={option} onPress={() => setGender(option)} style={styles.genderOption}>
                <View style={[styles.radio, active && styles.radioActive]} />
                <Text style={styles.genderText}>{option}</Text>
              </Pressable>
            );
          })}
        </View>

        <Input label="Address" value={address} onChangeText={setAddress} />
        <DateField label="Date of Joining" value={joiningDate} onPress={() => setShowJoinPicker(true)} />

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>Assign Batches & Permissions</Text>
          {activeBatches.map((batch) => {
            const selected = selectedBatchIds.includes(batch.id);
            const perms = permissionsByBatch[batch.id] || {};
            return (
              <View key={batch.id} style={styles.batchCard}>
                <Pressable
                  onPress={() =>
                    setSelectedBatchIds((current) =>
                      current.includes(batch.id) ? current.filter((id) => id !== batch.id) : [...current, batch.id]
                    )
                  }
                  style={styles.batchRow}>
                  <View style={[styles.checkbox, selected && styles.checkboxActive]} />
                  <Text style={styles.batchName}>{batch.name}</Text>
                </Pressable>

                {selected ? (
                  <View style={styles.permissionList}>
                    <PermissionToggle
                      label="Can Mark Attendance"
                      value={!!perms.markAttendance}
                      onToggle={(value) =>
                        setPermissionsByBatch((current) => ({
                          ...current,
                          [batch.id]: { ...(current[batch.id] || {}), markAttendance: value },
                        }))
                      }
                    />
                    <PermissionToggle
                      label="Can Upload Study Material"
                      value={!!perms.uploadStudyMaterial}
                      onToggle={(value) =>
                        setPermissionsByBatch((current) => ({
                          ...current,
                          [batch.id]: { ...(current[batch.id] || {}), uploadStudyMaterial: value },
                        }))
                      }
                    />
                    <PermissionToggle
                      label="Can Collect Fees"
                      value={!!perms.collectFees}
                      onToggle={(value) =>
                        setPermissionsByBatch((current) => ({
                          ...current,
                          [batch.id]: { ...(current[batch.id] || {}), collectFees: value },
                        }))
                      }
                    />
                    <PermissionToggle
                      label="Can Manage Homework"
                      value={!!perms.manageHomework}
                      onToggle={(value) =>
                        setPermissionsByBatch((current) => ({
                          ...current,
                          [batch.id]: { ...(current[batch.id] || {}), manageHomework: value },
                        }))
                      }
                    />
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={styles.actionRow}>
          <Pressable onPress={() => router.back()} style={styles.cancelButton}>
            <Text style={styles.actionTextLight}>Cancel</Text>
          </Pressable>
          <Pressable disabled={isSaving} onPress={handleSave} style={styles.saveButton}>
            <Text style={styles.actionTextDark}>{isSaving ? 'Saving...' : 'Save'}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Input({ label, ...props }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput placeholderTextColor="#9aa3b4" style={styles.input} {...props} />
    </View>
  );
}

function DateField({ label, value, onPress }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable onPress={onPress} style={styles.input}>
        <Text style={[styles.inputText, !value && styles.placeholderText]}>{value || ''}</Text>
        <Ionicons color="#5b4de8" name="calendar-outline" size={20} />
      </Pressable>
    </View>
  );
}

function PermissionToggle({ label, value, onToggle }) {
  return (
    <Pressable onPress={() => onToggle(!value)} style={styles.permissionRow}>
      <View style={[styles.checkboxSmall, value && styles.checkboxActive]} />
      <Text style={styles.permissionText}>{label}</Text>
    </Pressable>
  );
}

function ReadOnlyId({ label, value }) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.readOnlyIdBox}>
        <Ionicons color="#5146df" name="id-card-outline" size={20} />
        <Text style={styles.readOnlyIdText}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  imagePicker: {
    alignItems: 'center',
    alignSelf: 'center',
    borderColor: '#b8b3ff',
    borderRadius: 42,
    borderWidth: 2,
    height: 84,
    justifyContent: 'center',
    marginBottom: 18,
    width: 84,
  },
  profileImage: { borderRadius: 40, height: 78, width: 78 },
  fieldWrap: { marginBottom: 14 },
  fieldLabel: { color: '#6b7280', fontSize: 13, marginBottom: 6 },
  input: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 10,
    borderWidth: 1,
    color: '#1f2937',
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: 14,
  },
  readOnlyIdBox: {
    alignItems: 'center',
    backgroundColor: '#f4f3ff',
    borderColor: '#c9c5ff',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  readOnlyIdText: { color: '#4338ca', fontSize: 15, fontWeight: '800' },
  inputText: { color: '#1f2937', fontSize: 15 },
  placeholderText: { color: '#9aa3b4' },
  genderBox: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 10,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 14,
    minHeight: 52,
    paddingHorizontal: 8,
  },
  genderOption: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  radio: {
    borderColor: '#c7ccd6',
    borderRadius: 9,
    borderWidth: 2,
    height: 18,
    width: 18,
  },
  radioActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  genderText: { color: '#374151', fontSize: 15 },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 8 },
  sectionWrap: {
    marginBottom: 14,
  },
  sectionTitle: {
    color: '#374151',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
  },
  batchCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 8,
    padding: 10,
  },
  batchRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
  },
  batchName: {
    color: '#1f2937',
    fontSize: 15,
    fontWeight: '600',
  },
  permissionList: {
    marginTop: 8,
    paddingLeft: 6,
    rowGap: 6,
  },
  permissionRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  permissionText: {
    color: '#4b5563',
    fontSize: 14,
  },
  checkbox: {
    borderColor: '#c7ccd6',
    borderRadius: 4,
    borderWidth: 2,
    height: 18,
    width: 18,
  },
  checkboxSmall: {
    borderColor: '#c7ccd6',
    borderRadius: 4,
    borderWidth: 2,
    height: 16,
    width: 16,
  },
  checkboxActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  cancelButton: {
    alignItems: 'center',
    backgroundColor: '#ef4444',
    borderRadius: 10,
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
  },
  actionTextLight: { color: '#ffffff', fontSize: 16, fontWeight: '800', textTransform: 'uppercase' },
  actionTextDark: { color: '#ffffff', fontSize: 16, fontWeight: '800', textTransform: 'uppercase' },
});
