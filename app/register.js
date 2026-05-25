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
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '@/src/context/auth-context';

const OPTILEARN_LOGO = require('../assets/images/optilearn-logo.png');

const INITIAL_FORM = {
  instituteName: '',
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const FIELDS = [
  {
    key: 'instituteName',
    label: 'Institute Name',
    placeholder: 'Enter institute name',
    icon: 'building',
  },
  {
    key: 'fullName',
    label: 'Your Name',
    placeholder: 'Enter your full name',
    icon: 'user',
  },
  {
    key: 'email',
    label: 'Email Address',
    placeholder: 'Enter your email',
    icon: 'mail',
  },
  {
    key: 'password',
    label: 'Password',
    placeholder: 'Create a password',
    icon: 'lock',
    secure: true,
  },
  {
    key: 'confirmPassword',
    label: 'Confirm Password',
    placeholder: 'Confirm your password',
    icon: 'lock',
    secure: true,
  },
];

export default function RegisterScreen() {
  const {
    registerWithEmail,
    isFirebaseConfigured,
    generatedAcademyId,
    isPreparingRegistration,
    refreshGeneratedAcademyId,
  } = useAuth();
  const [formValues, setFormValues] = useState(INITIAL_FORM);

  const updateField = (key, value) => {
    setFormValues((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const handleCreateAccount = () => {
    const missingField = FIELDS.find((field) => !String(formValues[field.key] || '').trim());

    if (missingField) {
      Alert.alert('Missing field', `Please enter ${missingField.label.toLowerCase()}.`);
      return;
    }

    if (formValues.password !== formValues.confirmPassword) {
      Alert.alert('Password mismatch', 'Password and confirm password must be the same.');
      return;
    }

    if (!isFirebaseConfigured) {
      Alert.alert(
        'Firebase not configured',
        'Add your Firebase config values first, then this screen will create real accounts shared with web.'
      );
      return;
    }

    registerWithEmail({
      email: formValues.email,
      password: formValues.password,
      fullName: formValues.fullName,
      instituteName: formValues.instituteName,
    })
      .then(() => {
        router.replace('/');
      })
      .catch((error) => {
        Alert.alert('Registration failed', getFirebaseErrorMessage(error));
      });
  };

  const handleGoogleSignup = () => {
    Alert.alert(
      'Google sign up',
      'We can connect this button with Firebase Google signup in the next step.'
    );
  };

  const handlePremiumIds = () => {
    Alert.alert(
      'Premium IDs',
      'Premium or custom academy ID purchase flow will be connected next. Reserved premium IDs include AC0001 to AC0010 and AC1000.'
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons color="#768096" name="arrow-back" size={28} />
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
          <Text style={styles.heroTitle}>Create Your Account</Text>
          <Text style={styles.heroSubtitle}>
            Register your coaching institute with OptiLearn
          </Text>
        </View>

        <View style={styles.card}>
          <View style={styles.idSection}>
            <View style={styles.idHeaderRow}>
              <Text style={styles.fieldLabel}>Generated Academy ID</Text>
              <Pressable onPress={refreshGeneratedAcademyId}>
                <Text style={styles.refreshText}>Refresh</Text>
              </Pressable>
            </View>

            <View style={styles.generatedIdCard}>
              <MaterialCommunityIcons color="#4f46e5" name="star-four-points-outline" size={22} />
              <Text style={styles.generatedIdValue}>
                {isPreparingRegistration ? 'Loading...' : generatedAcademyId}
              </Text>
            </View>

            <View style={styles.premiumRow}>
              <Pressable onPress={handlePremiumIds} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Buy Premium IDs</Text>
              </Pressable>
              <Pressable onPress={handlePremiumIds} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Buy Custom ID</Text>
              </Pressable>
            </View>
          </View>

          {FIELDS.map((field) => (
            <View key={field.key} style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{field.label}</Text>
              <View style={styles.inputWrapper}>
                <FieldIcon name={field.icon} />
                <TextInput
                  autoCapitalize="none"
                  keyboardType={field.key === 'email' ? 'email-address' : 'default'}
                  onChangeText={(value) => updateField(field.key, value)}
                  placeholder={field.placeholder}
                  placeholderTextColor="#a1a8b8"
                  secureTextEntry={field.secure}
                  style={styles.input}
                  value={formValues[field.key]}
                />
              </View>
            </View>
          ))}

          <Pressable onPress={handleCreateAccount} style={styles.primaryButton}>
            <Text style={styles.primaryButtonText}>Register Academy</Text>
          </Pressable>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          <Pressable onPress={handleGoogleSignup} style={styles.googleButton}>
            <Text style={styles.googleIcon}>G</Text>
            <Text style={styles.googleButtonText}>Sign up with Google</Text>
          </Pressable>
        </View>

        <View style={styles.registerRow}>
          <Text style={styles.registerText}>Already have an account?</Text>
          <Pressable onPress={() => router.push('/login')}>
            <Text style={styles.registerLink}>Sign in here</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FieldIcon({ name }) {
  if (name === 'building') {
    return <MaterialCommunityIcons color="#a1a8b8" name="office-building-outline" size={24} />;
  }

  return <Feather color="#a1a8b8" name={name} size={24} />;
}

function getFirebaseErrorMessage(error) {
  if (error?.code === 'firebase-not-configured') {
    return 'Add your Firebase config values first.';
  }

  if (error?.code === 'auth/email-already-in-use') {
    return 'This email is already in use.';
  }

  if (error?.code === 'auth/invalid-email') {
    return 'Please enter a valid email address.';
  }

  if (error?.code === 'auth/weak-password') {
    return 'Password should be at least 6 characters.';
  }

  return error?.message || 'Something went wrong. Please try again.';
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#ffffff',
  },
  scrollContent: {
    paddingBottom: 32,
  },
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 8,
  },
  backButton: {
    alignItems: 'center',
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  brandBlock: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    marginRight: 40,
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
    paddingHorizontal: 28,
    paddingTop: 24,
  },
  heroTitle: {
    color: '#1e2437',
    fontSize: 30,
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
    borderRadius: 28,
    marginHorizontal: 14,
    marginTop: 24,
    paddingHorizontal: 16,
    paddingVertical: 18,
    shadowColor: '#20284b',
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.12,
    shadowRadius: 26,
  },
  idSection: {
    backgroundColor: '#f7f6ff',
    borderColor: '#dedafb',
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 18,
    padding: 14,
  },
  idHeaderRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  refreshText: {
    color: '#4f46e5',
    fontSize: 13,
    fontWeight: '700',
  },
  generatedIdCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 14,
    flexDirection: 'row',
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  generatedIdValue: {
    color: '#312e81',
    fontSize: 20,
    fontWeight: '900',
    marginLeft: 10,
  },
  premiumRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#cdc7ff',
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 10,
  },
  secondaryButtonText: {
    color: '#4f46e5',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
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
  primaryButton: {
    alignItems: 'center',
    backgroundColor: '#98a3f6',
    borderRadius: 18,
    marginTop: 10,
    minHeight: 68,
    justifyContent: 'center',
    shadowColor: '#98a3f6',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
  },
  dividerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginTop: 24,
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
    color: '#6b7487',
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
