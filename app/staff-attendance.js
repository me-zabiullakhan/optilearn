import { useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { AppHeader } from '@/src/components/app-header';
import { useAuth } from '@/src/context/auth-context';

const STATUS_OPTIONS = ['Present', 'Absent', 'Leave'];

export default function StaffAttendanceScreen() {
  const { staff, saveStaffAttendance } = useAuth();
  const activeStaff = staff.filter((member) => member.isActive !== false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [statusMap, setStatusMap] = useState(
    Object.fromEntries(activeStaff.map((member) => [member.id, 'Present']))
  );

  const handleSave = async () => {
    try {
      await Promise.all(
        activeStaff.map((member) =>
          saveStaffAttendance({
            date: selectedDate.toISOString().split('T')[0],
            staffId: member.id,
            staffName: member.name,
            status: statusMap[member.id] || 'Present',
          })
        )
      );

      Alert.alert('Attendance Saved', 'Staff attendance has been saved successfully.');
    } catch {
      Alert.alert('Save failed', 'Unable to save staff attendance right now.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Mark Staff Attendance" />

      {showDatePicker ? (
        <DateTimePicker
          mode="date"
          value={selectedDate}
          onChange={(_, value) => {
            setShowDatePicker(false);
            if (value) {
              setSelectedDate(value);
            }
          }}
        />
      ) : null}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Pressable onPress={() => setShowDatePicker(true)} style={styles.dateBox}>
          <Text style={styles.dateText}>{selectedDate.toLocaleDateString('en-GB')}</Text>
        </Pressable>

        {activeStaff.map((member) => (
          <View key={member.id} style={styles.card}>
            <Text style={styles.name}>{member.name}</Text>
            <Text style={styles.meta}>{member.staffId || member.id}</Text>
            <View style={styles.row}>
              {STATUS_OPTIONS.map((option) => {
                const active = statusMap[member.id] === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setStatusMap((current) => ({ ...current, [member.id]: option }))}
                    style={[styles.chip, active && styles.activeChip]}>
                    <Text style={[styles.chipText, active && styles.activeChipText]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        <Pressable onPress={handleSave} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>Save Attendance</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  dateBox: {
    backgroundColor: '#ffffff',
    borderColor: '#d7dbea',
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 16,
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  dateText: { color: '#1f2937', fontSize: 15, fontWeight: '700' },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
    padding: 14,
  },
  name: { color: '#1f2937', fontSize: 18, fontWeight: '800' },
  meta: { color: '#6b7280', fontSize: 13, marginTop: 4 },
  row: { flexDirection: 'row', gap: 8, marginTop: 12 },
  chip: {
    backgroundColor: '#eff1f6',
    borderRadius: 999,
    flex: 1,
    minHeight: 38,
    justifyContent: 'center',
  },
  activeChip: { backgroundColor: '#5146df' },
  chipText: { color: '#4b5563', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  activeChipText: { color: '#ffffff' },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 8,
    minHeight: 50,
  },
  saveButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
});
