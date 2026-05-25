import { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

import { useAuth } from '@/src/context/auth-context';

export default function ProfileScreen() {
  const { currentUser, saveAcademyDetails, signOut, updateAcademyLogo } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [formValues, setFormValues] = useState(() => getInitialForm(currentUser));

  if (!currentUser) {
    return null;
  }

  const logoSource = currentUser.academyLogoUrl ? { uri: currentUser.academyLogoUrl } : null;
  const academyInitial = getAcademyInitial(currentUser.academyName);
  const canEditAcademy = currentUser.role === 'admin';
  const details = currentUser.academyDetails || {};

  const updateField = (key, value) => {
    setFormValues((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handlePickLogo = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission required', 'Allow gallery access to upload your academy logo.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      allowsEditing: true,
      aspect: [1, 1],
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.85,
    });

    if (result.canceled || !result.assets[0]?.uri) {
      return;
    }

    setIsUploadingLogo(true);

    try {
      await updateAcademyLogo({
        uri: result.assets[0].uri,
        fileName: result.assets[0].fileName,
      });
      Alert.alert('Logo updated', 'Your academy logo has been saved.');
    } catch (error) {
      Alert.alert('Upload failed', error?.message || 'Unable to upload the academy logo.');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleSaveDetails = async () => {
    setIsSaving(true);

    try {
      await saveAcademyDetails(formValues);
      setIsEditing(false);
      Alert.alert('Saved', 'Academy details updated successfully.');
    } catch (error) {
      Alert.alert('Save failed', error?.message || 'Unable to save academy details.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={28} />
        </Pressable>
        <Text style={styles.headerTitle}>My Account & Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {isEditing && canEditAcademy ? (
          <>
            <Pressable onPress={handlePickLogo} style={styles.uploadLogoBlock}>
              <View style={styles.uploadCircle}>
                {logoSource ? (
                  <Image resizeMode="contain" source={logoSource} style={styles.uploadedLogo} />
                ) : (
                  <Feather color="#7f8797" name="camera" size={42} />
                )}
              </View>
              <Text style={styles.uploadText}>{isUploadingLogo ? 'Uploading...' : 'Upload Logo'}</Text>
            </Pressable>

            <AccountInput
              icon="mail"
              label="Email Address"
              onChangeText={(value) => updateField('email', value)}
              placeholder="e.g., info@myacademy.com"
              value={formValues.email}
            />
            <AccountInput
              icon="phone"
              keyboardType="phone-pad"
              label="Phone Number"
              onChangeText={(value) => updateField('phone', value)}
              placeholder="e.g., +91 12345 67890"
              value={formValues.phone}
            />
            <AccountInput
              icon="phone"
              keyboardType="phone-pad"
              label="Alternative Phone (Optional)"
              onChangeText={(value) => updateField('alternatePhone', value)}
              placeholder="Another contact number"
              value={formValues.alternatePhone}
            />
            <AccountInput
              icon="globe"
              label="Website (Optional)"
              onChangeText={(value) => updateField('website', value)}
              placeholder="e.g., https://www.myacademy.com"
              value={formValues.website}
            />
            <AccountInput
              icon="office-building-outline"
              label="Full Address"
              multiline
              onChangeText={(value) => updateField('address', value)}
              placeholder="Enter your academy's full address"
              value={formValues.address}
            />

            <View style={styles.actionRow}>
              <Pressable disabled={isSaving} onPress={() => setIsEditing(false)} style={styles.cancelButton}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable disabled={isSaving} onPress={handleSaveDetails} style={styles.saveButton}>
                <Text style={styles.saveButtonText}>{isSaving ? 'Saving...' : 'Save Details'}</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={styles.academyCard}>
              <View style={styles.avatarCircle}>
                {logoSource ? (
                  <Image resizeMode="contain" source={logoSource} style={styles.avatarLogo} />
                ) : (
                  <Text style={styles.avatarInitial}>{academyInitial}</Text>
                )}
              </View>
              <Text style={styles.academyName}>{currentUser.academyName}</Text>
              <Text style={styles.academyId}>ID: {currentUser.academyId}</Text>
            </View>

            <View style={styles.detailsCard}>
              <DetailRow icon="home-outline" label="Academy Name" value={currentUser.academyName} />
              <DetailRow icon="mail" label="Email" value={details.email || currentUser.profile.email} />
              <DetailRow icon="phone" label="Phone" value={details.phone} />
              <DetailRow icon="office-building-outline" label="Address" value={details.address} />
            </View>

            <Pressable onPress={signOut} style={styles.logoutCard}>
              <MaterialCommunityIcons color="#d94841" name="logout" size={32} />
              <Text style={styles.logoutText}>Logout</Text>
            </Pressable>

            {canEditAcademy ? (
              <Pressable onPress={() => setIsEditing(true)} style={styles.editButton}>
                <Feather color="#ffffff" name="edit-3" size={22} />
                <Text style={styles.editButtonText}>EDIT DETAILS</Text>
              </Pressable>
            ) : null}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function DetailRow({ icon, label, value }) {
  return (
    <View style={styles.detailRow}>
      {icon === 'office-building-outline' ? (
        <MaterialCommunityIcons color="#584ce4" name={icon} size={22} />
      ) : (
        <Feather color="#584ce4" name={icon} size={21} />
      )}
      <View style={styles.detailTextWrap}>
        <Text style={styles.detailLabel}>{label}</Text>
        <Text style={styles.detailValue}>{value || '-'}</Text>
      </View>
    </View>
  );
}

function AccountInput({ icon, label, multiline = false, ...props }) {
  return (
    <View style={styles.fieldGroup}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputWrap, multiline && styles.textAreaWrap]}>
        {icon === 'office-building-outline' ? (
          <MaterialCommunityIcons color="#a1a8b8" name={icon} size={23} />
        ) : (
          <Feather color="#a1a8b8" name={icon} size={23} />
        )}
        <TextInput
          multiline={multiline}
          placeholderTextColor="#a1a8b8"
          style={[styles.input, multiline && styles.textArea]}
          {...props}
        />
      </View>
    </View>
  );
}

function getInitialForm(currentUser) {
  const details = currentUser?.academyDetails || {};

  return {
    email: details.email || currentUser?.profile?.email || '',
    phone: details.phone || '',
    alternatePhone: details.alternatePhone || '',
    website: details.website || '',
    address: details.address || '',
  };
}

function getAcademyInitial(name) {
  return String(name || 'A').trim().charAt(0).toUpperCase() || 'A';
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#f4f5f8',
    flex: 1,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#4937c8',
    flexDirection: 'row',
    minHeight: 74,
    paddingHorizontal: 18,
  },
  backButton: {
    marginRight: 18,
    paddingVertical: 8,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '900',
  },
  content: {
    padding: 16,
    paddingBottom: 34,
  },
  academyCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e0e3ea',
    borderRadius: 6,
    borderWidth: 1,
    marginBottom: 20,
    paddingVertical: 28,
  },
  avatarCircle: {
    alignItems: 'center',
    borderColor: '#d8ddff',
    borderRadius: 50,
    borderWidth: 2,
    height: 100,
    justifyContent: 'center',
    marginBottom: 22,
    width: 100,
  },
  avatarInitial: {
    color: '#584ce4',
    fontSize: 38,
    fontWeight: '900',
  },
  avatarLogo: {
    height: 78,
    width: 78,
  },
  academyName: {
    color: '#1f2937',
    fontSize: 21,
    fontWeight: '900',
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  academyId: {
    color: '#6f7786',
    fontSize: 15,
    marginTop: 6,
  },
  detailsCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e0e3ea',
    borderRadius: 6,
    borderWidth: 1,
    marginBottom: 20,
    padding: 16,
  },
  detailRow: {
    alignItems: 'flex-start',
    borderBottomColor: '#edf0f5',
    borderBottomWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
  },
  detailTextWrap: {
    flex: 1,
  },
  detailLabel: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  detailValue: {
    color: '#1f2937',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 3,
  },
  logoutCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e0e3ea',
    borderRadius: 6,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 24,
    marginBottom: 38,
    minHeight: 88,
    paddingHorizontal: 34,
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
  },
  logoutText: {
    color: '#c43c38',
    fontSize: 19,
    fontWeight: '800',
  },
  editButton: {
    alignItems: 'center',
    backgroundColor: '#584ce4',
    borderRadius: 7,
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'center',
    minHeight: 56,
    shadowColor: '#3426b4',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '900',
  },
  uploadLogoBlock: {
    alignItems: 'center',
    marginBottom: 26,
    paddingTop: 8,
  },
  uploadCircle: {
    alignItems: 'center',
    borderColor: '#a5acba',
    borderRadius: 62,
    borderStyle: 'dashed',
    borderWidth: 2,
    height: 124,
    justifyContent: 'center',
    width: 124,
  },
  uploadedLogo: {
    height: 94,
    width: 94,
  },
  uploadText: {
    color: '#584ce4',
    fontSize: 17,
    fontWeight: '800',
    marginTop: 12,
  },
  fieldGroup: {
    marginBottom: 20,
  },
  fieldLabel: {
    color: '#323b4f',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 8,
  },
  inputWrap: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d3d7df',
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: 'row',
    minHeight: 54,
    paddingHorizontal: 14,
  },
  input: {
    color: '#1f2937',
    flex: 1,
    fontSize: 16,
    marginLeft: 13,
  },
  textAreaWrap: {
    alignItems: 'flex-start',
    minHeight: 112,
    paddingTop: 18,
  },
  textArea: {
    minHeight: 86,
    textAlignVertical: 'top',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  cancelButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d3d7df',
    borderRadius: 7,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 54,
  },
  cancelButtonText: {
    color: '#4b5563',
    fontSize: 16,
    fontWeight: '800',
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#584ce4',
    borderRadius: 7,
    flex: 1,
    justifyContent: 'center',
    minHeight: 54,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
});
