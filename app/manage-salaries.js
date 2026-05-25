import { useMemo, useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppHeader } from '@/src/components/app-header';
import { SelectField } from '@/src/components/select-field';
import { useAuth } from '@/src/context/auth-context';

export default function ManageSalariesScreen() {
  const { staff, financeEntries, addFinanceEntry } = useAuth();
  const activeStaff = useMemo(() => staff.filter((member) => member.isActive !== false), [staff]);
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [amount, setAmount] = useState('');
  const [showStaffPicker, setShowStaffPicker] = useState(false);

  const salaryEntries = financeEntries.filter((entry) => entry.category === 'Salary');

  const handleSave = async () => {
    const selectedStaff = activeStaff.find((member) => member.id === selectedStaffId);
    if (!selectedStaff || !amount) {
      Alert.alert('Incomplete details', 'Please select staff and enter salary amount.');
      return;
    }

    await addFinanceEntry({
      type: 'expense',
      category: 'Salary',
      amount: Number(amount),
      paymentMethod: 'Cash',
      date: new Date().toISOString().split('T')[0],
      description: `Salary payment for ${selectedStaff.name}`,
    });

    setSelectedStaffId('');
    setAmount('');
    Alert.alert('Salary Added', 'Salary expense has been added successfully.');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Manage Salaries" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <SelectField
          label="Select Staff"
          placeholder="Select staff member"
          value={selectedStaffId}
          visible={showStaffPicker}
          onOpen={() => setShowStaffPicker(true)}
          onClose={() => setShowStaffPicker(false)}
          onSelect={setSelectedStaffId}
          selectedLabel={activeStaff.find((member) => member.id === selectedStaffId)?.name}
          options={activeStaff.map((member) => ({ label: member.name, value: member.id }))}
        />

        <TextInput
          keyboardType="numeric"
          onChangeText={setAmount}
          placeholder="Salary amount"
          placeholderTextColor="#9aa3b4"
          style={styles.input}
          value={amount}
        />

        <Pressable onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>Add Salary Entry</Text>
        </Pressable>

        <Text style={styles.sectionTitle}>Recent Salary Entries</Text>
        {salaryEntries.map((entry) => (
          <View key={entry.id} style={styles.entryCard}>
            <Text style={styles.entryTitle}>{entry.description}</Text>
            <Text style={styles.entryMeta}>{entry.date}</Text>
            <Text style={styles.entryAmount}>Rs {Number(entry.amount || 0).toFixed(2)}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#d7dbea',
    borderRadius: 12,
    borderWidth: 1,
    color: '#1f2937',
    fontSize: 15,
    marginBottom: 14,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 50,
  },
  saveButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  sectionTitle: { color: '#1f2937', fontSize: 18, fontWeight: '800', marginBottom: 12, marginTop: 22 },
  entryCard: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    padding: 14,
  },
  entryTitle: { color: '#1f2937', fontSize: 15, fontWeight: '700' },
  entryMeta: { color: '#6b7280', fontSize: 13, marginTop: 4 },
  entryAmount: { color: '#dc2626', fontSize: 18, fontWeight: '800', marginTop: 8 },
});
