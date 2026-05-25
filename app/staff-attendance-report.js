import { useMemo, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';

import { AppHeader } from '@/src/components/app-header';
import { SelectField } from '@/src/components/select-field';
import { useAuth } from '@/src/context/auth-context';

export default function StaffAttendanceReportScreen() {
  const { staff, staffAttendanceRecords } = useAuth();
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [showStaffPicker, setShowStaffPicker] = useState(false);
  const [pickerType, setPickerType] = useState('');

  const filteredRecords = useMemo(() => {
    return staffAttendanceRecords.filter((item) => {
      const matchStaff = selectedStaffId ? item.staffId === selectedStaffId : true;
      const itemDate = new Date(item.date);
      const inRange = itemDate >= startOfDay(startDate) && itemDate <= endOfDay(endDate);
      return matchStaff && inRange;
    });
  }, [endDate, selectedStaffId, staffAttendanceRecords, startDate]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Staff Attendance Report" />

      {pickerType ? (
        <DateTimePicker
          mode="date"
          value={pickerType === 'start' ? startDate : endDate}
          onChange={(_, value) => {
            setPickerType('');
            if (value) {
              if (pickerType === 'start') {
                setStartDate(value);
              } else {
                setEndDate(value);
              }
            }
          }}
        />
      ) : null}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.filterCard}>
          <SelectField
            label="Select Staff"
            placeholder="Select a staff member"
            value={selectedStaffId}
            selectedLabel={staff.find((item) => item.id === selectedStaffId)?.name}
            visible={showStaffPicker}
            onOpen={() => setShowStaffPicker(true)}
            onClose={() => setShowStaffPicker(false)}
            onSelect={setSelectedStaffId}
            options={[{ label: 'All Staff', value: '' }, ...staff.map((item) => ({ label: item.name, value: item.id }))]}
          />

          <View style={styles.dateRow}>
            <DateBox value={startDate} onPress={() => setPickerType('start')} />
            <DateBox value={endDate} onPress={() => setPickerType('end')} />
          </View>
        </View>

        {filteredRecords.map((item) => (
          <View key={item.id} style={styles.recordCard}>
            <Text style={styles.name}>{item.staffName}</Text>
            <Text style={styles.meta}>{item.date}</Text>
            <Text style={styles.status}>{item.status}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function DateBox({ value, onPress }) {
  return (
    <Text onPress={onPress} style={styles.dateBox}>
      {value.toLocaleDateString('en-GB')}
    </Text>
  );
}

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function endOfDay(date) {
  const copy = new Date(date);
  copy.setHours(23, 59, 59, 999);
  return copy;
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { padding: 14, paddingBottom: 32 },
  filterCard: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
  },
  dateRow: { flexDirection: 'row', gap: 10, marginTop: 6 },
  dateBox: {
    backgroundColor: '#ffffff',
    borderColor: '#d7dbea',
    borderRadius: 10,
    borderWidth: 1,
    color: '#1f2937',
    flex: 1,
    fontSize: 15,
    overflow: 'hidden',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  recordCard: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 14,
    padding: 14,
  },
  name: { color: '#1f2937', fontSize: 18, fontWeight: '800' },
  meta: { color: '#6b7280', fontSize: 13, marginTop: 4 },
  status: { color: '#5146df', fontSize: 14, fontWeight: '700', marginTop: 8 },
});
