import { useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { router } from 'expo-router';

import { AppHeader } from '@/src/components/app-header';
import { useAuth } from '@/src/context/auth-context';

export default function TransportFormScreen() {
  const { addTransportRoute } = useAuth();
  const [routeName, setRouteName] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverContact, setDriverContact] = useState('');
  const [pickupPoints, setPickupPoints] = useState('');
  const [monthlyFee, setMonthlyFee] = useState('');

  const handleSave = async () => {
    if (!routeName.trim() || !vehicleNumber.trim()) {
      Alert.alert('Incomplete details', 'Please enter route name and vehicle number.');
      return;
    }

    await addTransportRoute({
      routeName: routeName.trim(),
      vehicleNumber: vehicleNumber.trim(),
      driverName: driverName.trim(),
      driverContact: driverContact.trim(),
      pickupPoints: pickupPoints
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      monthlyFee: Number(monthlyFee || 0),
    });

    Alert.alert('Route Saved', 'Transport route has been saved successfully.', [
      { text: 'OK', onPress: () => router.back() },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="New Transport Route" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Field label="Route Name" value={routeName} onChangeText={setRouteName} />
        <Field label="Vehicle Number" value={vehicleNumber} onChangeText={setVehicleNumber} />
        <Field label="Driver Name" value={driverName} onChangeText={setDriverName} />
        <Field keyboardType="phone-pad" label="Driver Contact" value={driverContact} onChangeText={setDriverContact} />
        <Field label="Pickup/Drop Points (comma-separated)" multiline value={pickupPoints} onChangeText={setPickupPoints} />
        <Field keyboardType="numeric" label="Monthly Fee (₹)" value={monthlyFee} onChangeText={setMonthlyFee} />

        <Pressable onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>Save Route</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function Field({ label, multiline = false, ...props }) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        multiline={multiline}
        placeholderTextColor="#9aa3b4"
        style={[styles.input, multiline && styles.textArea]}
        textAlignVertical={multiline ? 'top' : 'center'}
        {...props}
      />
    </>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { padding: 14, paddingBottom: 32 },
  label: { color: '#4b5563', fontSize: 14, fontWeight: '700', marginBottom: 8 },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 10,
    borderWidth: 1,
    color: '#1f2937',
    fontSize: 15,
    marginBottom: 14,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  textArea: { minHeight: 100, paddingTop: 14 },
  saveButton: { alignItems: 'center', backgroundColor: '#5146df', borderRadius: 10, justifyContent: 'center', marginTop: 10, minHeight: 50 },
  saveButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '800', textTransform: 'uppercase' },
});
