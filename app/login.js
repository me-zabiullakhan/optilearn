import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { doc, getDoc } from 'firebase/firestore';

import { useAuth } from '@/src/context/auth-context';
import { StudyLoader } from '@/src/components/study-loader';
import { db } from '@/src/lib/firebase';

const OPTILEARN_LOGO = require('../assets/images/optilearn-logo.png');

const ROLE_OPTIONS = [
  {
    id: 'admin',
    label: 'Academy',
    title: 'Welcome Back!',
    subtitle: 'Please sign in to continue',
    fields: [
      { key: 'email', label: 'Email Address', placeholder: 'Enter your email', icon: 'mail' },
      { key: 'password', label: 'Password', placeholder: 'Enter your password', icon: 'lock' },
    ],
    demo: [
      { label: 'Email', value: 'demo@classcaptain.in' },
      { label: 'Password', value: 'demo123' },
    ],
  },
  {
    id: 'student',
    label: 'Student',
    title: 'Student Login',
    subtitle: 'Enter your academy details to continue',
    fields: [
      { key: 'academyId', label: 'Academy ID', placeholder: 'e.g. AC0001', icon: 'building' },
      { key: 'studentId', label: 'Student ID', placeholder: 'e.g. ST0000', icon: 'user' },
      { key: 'dob', label: 'Date of Birth', placeholder: 'YYYY-MM-DD', icon: 'calendar' },
    ],
    demo: [
      { label: 'Academy ID', value: 'AC0001' },
      { label: 'Student ID', value: 'ST0000' },
      { label: 'Date of Birth', value: '2006-05-15' },
    ],
  },
  {
    id: 'staff',
    label: 'Teacher/Staff',
    title: 'Teacher/Staff Login',
    subtitle: 'Sign in with your academy and staff details',
    fields: [
      { key: 'academyId', label: 'Academy ID', placeholder: 'e.g. AC0001', icon: 'building' },
      { key: 'staffId', label: 'Teacher ID', placeholder: 'e.g. TF0000', icon: 'book-open' },
      { key: 'dob', label: 'Date of Birth', placeholder: 'YYYY-MM-DD', icon: 'calendar' },
    ],
    demo: [
      { label: 'Academy ID', value: 'AC0001' },
      { label: 'Teacher ID', value: 'TF0000' },
      { label: 'Date of Birth', value: '1970-03-15' },
    ],
  },
];

const INITIAL_FORM = {
  email: '',
  password: '',
  academyId: '',
  studentId: '',
  staffId: '',
  dob: '',
};

export default function LoginScreen() {
  const {
    currentUser,
    signInWithEmail,
    signInStudentWithCredentials,
    signInStaffWithCredentials,
    resetPassword,
    isFirebaseConfigured,
  } = useAuth();
  const [selectedRole, setSelectedRole] = useState('admin');
  const [formValues, setFormValues] = useState(INITIAL_FORM);
  const [academyBrand, setAcademyBrand] = useState(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [showDobPicker, setShowDobPicker] = useState(false);

  const activeRole = useMemo(
    () => ROLE_OPTIONS.find((role) => role.id === selectedRole) ?? ROLE_OPTIONS[0],
    [selectedRole]
  );

  const updateField = (key, value) => {
    setFormValues((current) => ({
      ...current,
      [key]: value,
    }));
  };

  useEffect(() => {
    if (currentUser) {
      router.replace('/');
    }
  }, [currentUser]);

  useEffect(() => {
    if (selectedRole === 'admin' || !isFirebaseConfigured || !db) {
      setAcademyBrand(null);
      return undefined;
    }

    const academyId = normalizeAcademyId(formValues.academyId);

    if (!academyId) {
      setAcademyBrand(null);
      return undefined;
    }

    let isActive = true;

    getDoc(doc(db, 'academies', academyId))
      .then((snapshot) => {
        if (!isActive) {
          return;
        }

        if (!snapshot.exists()) {
          setAcademyBrand(null);
          return;
        }

        const data = snapshot.data();
        setAcademyBrand({
          name: data.instituteName || data.name || academyId,
          logoUrl: data.logoUrl || '',
        });
      })
      .catch(() => {
        if (isActive) {
          setAcademyBrand(null);
        }
      });

    return () => {
      isActive = false;
    };
  }, [formValues.academyId, isFirebaseConfigured, selectedRole]);

  const validateActiveForm = () => {
    const missingField = activeRole.fields.find((field) => !String(formValues[field.key] || '').trim());

    if (missingField) {
      Alert.alert('Missing field', `Please enter ${missingField.label.toLowerCase()}.`);
      return false;
    }

    return true;
  };

  const handleSignIn = () => {
    if (!validateActiveForm()) {
      return;
    }

    if (selectedRole === 'admin' && isFirebaseConfigured) {
      setIsSigningIn(true);
      signInWithEmail({
        email: formValues.email,
        password: formValues.password,
      })
        .catch((error) => {
          Alert.alert('Sign in failed', getFirebaseErrorMessage(error));
        })
        .finally(() => setIsSigningIn(false));
      return;
    }

    if (!isFirebaseConfigured) {
      Alert.alert('Firebase not configured', 'Enable Firebase to allow student and staff login.');
      return;
    }

    if (selectedRole === 'student') {
      setIsSigningIn(true);
      signInStudentWithCredentials({
        academyId: formValues.academyId,
        rollNumber: formValues.studentId,
        dob: formValues.dob,
      })
        .catch((error) => {
          Alert.alert('Sign in failed', getFirebaseErrorMessage(error));
        })
        .finally(() => setIsSigningIn(false));
      return;
    }

    setIsSigningIn(true);
    signInStaffWithCredentials({
      academyId: formValues.academyId,
      staffId: formValues.staffId,
      dob: formValues.dob,
    })
      .catch((error) => {
        Alert.alert('Sign in failed', getFirebaseErrorMessage(error));
      })
      .finally(() => setIsSigningIn(false));
  };

  const handleGoogleSignIn = () => {
    Alert.alert(
      'Google sign-in',
      'We can connect this button to Firebase Google authentication in the next step.'
    );
  };

  const handleRegister = () => {
    router.push('/register');
  };

  const handleForgotPassword = () => {
    if (!isFirebaseConfigured) {
      Alert.alert('Firebase not configured', 'Add your Firebase config first to enable password reset.');
      return;
    }

    if (!formValues.email.trim()) {
      Alert.alert('Email required', 'Enter your email address first.');
      return;
    }

    resetPassword(formValues.email)
      .then(() => {
        Alert.alert('Reset email sent', 'Please check your inbox for password reset instructions.');
      })
      .catch((error) => {
        Alert.alert('Reset failed', getFirebaseErrorMessage(error));
      });
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StudyLoader visible={isSigningIn} text="Signing you in..." />
      {Platform.OS !== 'web' && showDobPicker ? (
        <DateTimePicker
          mode="date"
          value={formValues.dob ? new Date(formValues.dob) : new Date()}
          onChange={(_event, value) => {
            setShowDobPicker(false);
            if (value) {
              updateField('dob', value.toISOString().split('T')[0]);
            }
          }}
        />
      ) : null}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons color="#768096" name="arrow-back" size={34} />
          </Pressable>

          <View style={styles.brandBlock}>
            <Image resizeMode="contain" source={OPTILEARN_LOGO} style={styles.brandLogo} />
            <View>
              <Text style={styles.brandName}>OptiLearn</Text>
              <Text style={styles.brandTagline}>GET ORGANISED</Text>
            </View>
          </View>
        </View>

        <View style={styles.heroBlock}>
          {selectedRole !== 'admin' && academyBrand?.logoUrl ? (
            <View style={styles.academyLogoWrap}>
              <Image resizeMode="contain" source={{ uri: academyBrand.logoUrl }} style={styles.academyLogo} />
            </View>
          ) : null}
          <Text style={styles.heroTitle}>{academyBrand?.name || activeRole.title}</Text>
          <Text style={styles.heroSubtitle}>{activeRole.subtitle}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.segmentedControl}>
            {ROLE_OPTIONS.map((role) => {
              const isActive = role.id === selectedRole;

              return (
                <Pressable
                  key={role.id}
                  onPress={() => setSelectedRole(role.id)}
                  style={[styles.segmentButton, isActive && styles.segmentButtonActive]}
                >
                  <RoleIcon active={isActive} roleId={role.id} />
                  <Text
                    numberOfLines={2}
                    style={[styles.segmentLabel, isActive && styles.segmentLabelActive]}
                  >
                    {role.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.formArea}>
            {activeRole.fields.map((field) => (
              <View key={field.key} style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>{field.label}</Text>
                {field.key === 'dob' && Platform.OS === 'web' ? (
                  <View style={styles.inputWrapper}>
                    <FieldIcon name={field.icon} />
                    <TextInput
                      onChangeText={(value) => updateField(field.key, value)}
                      placeholder={field.placeholder}
                      placeholderTextColor="#a1a8b8"
                      style={styles.input}
                      type="date"
                      value={formValues.dob}
                    />
                  </View>
                ) : field.key === 'dob' ? (
                  <Pressable onPress={() => setShowDobPicker(true)} style={styles.inputWrapper}>
                    <FieldIcon name={field.icon} />
                    <Text style={[styles.input, !formValues.dob && styles.placeholderText]}>
                      {formValues.dob || field.placeholder}
                    </Text>
                  </Pressable>
                ) : (
                  <View style={styles.inputWrapper}>
                    <FieldIcon name={field.icon} />
                    <TextInput
                      autoCapitalize="none"
                      keyboardType={field.key === 'email' ? 'email-address' : 'default'}
                      onChangeText={(value) => updateField(field.key, value)}
                      placeholder={field.placeholder}
                      placeholderTextColor="#a1a8b8"
                      secureTextEntry={field.key === 'password'}
                      style={styles.input}
                      value={formValues[field.key]}
                    />
                  </View>
                )}
              </View>
            ))}

            {selectedRole === 'admin' ? (
              <Pressable onPress={handleForgotPassword} style={styles.forgotPasswordWrap}>
                <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
              </Pressable>
            ) : null}

            <Pressable onPress={handleSignIn} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Sign in</Text>
            </Pressable>

            {selectedRole === 'admin' ? (
              <>
                <View style={styles.dividerRow}>
                  <View style={styles.dividerLine} />
                  <Text style={styles.dividerText}>OR</Text>
                  <View style={styles.dividerLine} />
                </View>

                <Pressable onPress={handleGoogleSignIn} style={styles.googleButton}>
                  <Text style={styles.googleIcon}>G</Text>
                  <Text style={styles.googleButtonText}>Sign in with Google</Text>
                </Pressable>
              </>
            ) : null}
          </View>
        </View>

        <View style={styles.registerRow}>
          <Text style={styles.registerText}>Don&apos;t have an account?</Text>
          <Pressable onPress={handleRegister}>
            <Text style={styles.registerLink}>Register here</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function RoleIcon({ roleId, active }) {
  const color = active ? '#4f46e5' : '#7d8596';

  if (roleId === 'admin') {
    return <MaterialCommunityIcons color={color} name="office-building-outline" size={29} />;
  }

  if (roleId === 'student') {
    return <Feather color={color} name="user" size={28} />;
  }

  return <Feather color={color} name="book-open" size={28} />;
}

function FieldIcon({ name }) {
  if (name === 'building') {
    return <MaterialCommunityIcons color="#a1a8b8" name="office-building-outline" size={28} />;
  }

  if (name === 'calendar') {
    return <Feather color="#a1a8b8" name="calendar" size={26} />;
  }

  if (name === 'book-open') {
    return <Feather color="#a1a8b8" name="book-open" size={26} />;
  }

  return <Feather color="#a1a8b8" name={name} size={26} />;
}

function getFirebaseErrorMessage(error) {
  if (error?.message === 'academy-not-found') {
    return 'Academy ID not found.';
  }

  if (error?.message === 'student-login-failed') {
    return 'Invalid student credentials.';
  }

  if (error?.code === 'permission-denied') {
    return 'Student/teacher login is blocked by Firestore rules. Deploy the latest firestore.rules file and try again.';
  }

  if (error?.message === 'staff-login-failed') {
    return 'Invalid staff credentials.';
  }

  if (error?.code === 'firebase-not-configured') {
    return 'Add your Firebase config values to start using shared web/mobile accounts.';
  }

  if (error?.code === 'auth/invalid-credential') {
    return 'Invalid email or password.';
  }

  if (error?.code === 'auth/user-not-found') {
    return 'No account was found for this email.';
  }

  if (error?.code === 'auth/wrong-password') {
    return 'Incorrect password.';
  }

  if (error?.code === 'auth/too-many-requests') {
    return 'Too many attempts. Please try again in a few minutes.';
  }

  return error?.message || 'Something went wrong. Please try again.';
}

function normalizeAcademyId(value) {
  const normalized = String(value || '').trim().toUpperCase();
  const match = /^AC0*(\d+)$/.exec(normalized);

  if (!match) {
    return normalized;
  }

  return `AC${String(Number(match[1])).padStart(4, '0')}`;
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f6f7fb',
  },
  scrollContent: {
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    paddingBottom: 32,
    paddingHorizontal: 18,
    paddingTop: 24,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    maxWidth: 520,
    width: '100%',
  },
  backButton: {
    alignItems: 'center',
    height: 48,
    justifyContent: 'center',
    width: 48,
  },
  brandBlock: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    marginRight: 48,
  },
  brandLogo: {
    height: 48,
    width: 48,
  },
  brandName: {
    color: '#11182b',
    fontSize: 27,
    fontWeight: '900',
  },
  brandTagline: {
    color: '#768096',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2.5,
  },
  heroBlock: {
    alignItems: 'center',
    paddingHorizontal: 22,
    paddingTop: 22,
    maxWidth: 520,
    width: '100%',
  },
  heroTitle: {
    color: '#1e2437',
    fontSize: 32,
    fontWeight: '900',
    textAlign: 'center',
  },
  heroSubtitle: {
    color: '#72809a',
    fontSize: 16,
    marginTop: 8,
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    marginTop: 24,
    maxWidth: 520,
    paddingHorizontal: 14,
    paddingVertical: 14,
    shadowColor: '#20284b',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.12,
    shadowRadius: 26,
    width: '100%',
  },
  academyLogo: {
    height: 64,
    width: 64,
  },
  academyLogoWrap: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 16,
    borderWidth: 1,
    height: 84,
    justifyContent: 'center',
    marginBottom: 14,
    width: 84,
  },
  segmentedControl: {
    backgroundColor: '#f1f2f7',
    borderRadius: 20,
    flexDirection: 'row',
    padding: 6,
  },
  segmentButton: {
    alignItems: 'center',
    borderRadius: 16,
    flex: 1,
    gap: 6,
    justifyContent: 'center',
    minHeight: 74,
    paddingHorizontal: 6,
    paddingVertical: 10,
  },
  segmentButtonActive: {
    backgroundColor: '#ffffff',
    shadowColor: '#1f2747',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
  },
  segmentLabel: {
    color: '#6d778b',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  segmentLabelActive: {
    color: '#4f46e5',
  },
  formArea: {
    paddingHorizontal: 4,
    paddingTop: 20,
  },
  fieldGroup: {
    marginBottom: 18,
  },
  fieldLabel: {
    color: '#384c6b',
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 10,
  },
  inputWrapper: {
    alignItems: 'center',
    borderColor: '#d3d7e0',
    borderRadius: 18,
    borderWidth: 1.5,
    flexDirection: 'row',
    minHeight: 68,
    paddingHorizontal: 16,
  },
  input: {
    color: '#273247',
    flex: 1,
    fontSize: 18,
    marginLeft: 12,
  },
  placeholderText: {
    color: '#a1a8b8',
  },
  forgotPasswordWrap: {
    alignItems: 'flex-end',
    marginTop: -2,
  },
  forgotPasswordText: {
    color: '#4f46e5',
    fontSize: 15,
    fontWeight: '700',
  },
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 18,
    marginTop: 20,
    minHeight: 68,
    justifyContent: 'center',
    shadowColor: '#5146df',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  demoCard: {
    backgroundColor: '#f5f6fa',
    borderColor: '#e1e5ef',
    borderRadius: 18,
    borderWidth: 1,
    marginTop: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  demoFillButton: {
    alignItems: 'center',
    marginTop: 12,
  },
  demoFillButtonText: {
    color: '#4f46e5',
    fontSize: 14,
    fontWeight: '700',
  },
  demoTitle: {
    color: '#394252',
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 10,
    textAlign: 'center',
  },
  demoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  demoLabel: {
    color: '#61708a',
    fontSize: 15,
    fontWeight: '600',
  },
  demoValue: {
    color: '#61708a',
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'right',
  },
  dividerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 22,
  },
  dividerLine: {
    backgroundColor: '#d4d9e5',
    flex: 1,
    height: 1,
  },
  dividerText: {
    color: '#6b7487',
    fontSize: 15,
    marginHorizontal: 14,
  },
  googleButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 18,
    borderWidth: 1.5,
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
    minHeight: 68,
    paddingHorizontal: 14,
  },
  googleIcon: {
    color: '#db4437',
    fontSize: 24,
    fontWeight: '900',
    marginRight: 12,
  },
  googleButtonText: {
    color: '#243247',
    fontSize: 18,
    fontWeight: '700',
  },
  registerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 22,
    paddingHorizontal: 20,
  },
  registerText: {
    color: '#4e5d77',
    fontSize: 16,
  },
  registerLink: {
    color: '#4f46e5',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
});
