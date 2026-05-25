import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ScreenShell } from '@/src/components/screen-shell';
import { getAllStudents } from '@/src/services/mock-repository';

export default function RegistrationFormViewScreen() {
  const { studentId } = useLocalSearchParams();
  const students = getAllStudents();
  const student = students.find((item) => item.id === studentId);

  if (!student) {
    return (
      <ScreenShell>
        <Text style={styles.emptyTitle}>Student not found</Text>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#4f46e5" name="arrow-back" size={22} />
        </Pressable>
        <Text style={styles.headerTitle}>Registration Form</Text>
      </View>

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>Student Registration Form</Text>
        <DetailRow label="Student Name" value={student.name} />
        <DetailRow label="Father's Name" value={student.fatherName} />
        <DetailRow label="Mother's Name" value={student.motherName} />
        <DetailRow label="Roll Number" value={student.rollNumber} />
        <DetailRow label="Date of Birth" value={formatDate(student.dob)} />
        <DetailRow label="Gender" value={student.gender} />
        <DetailRow label="Mobile Number 1" value={student.mobile1} />
        <DetailRow label="Address" value={student.address} />
        <DetailRow label="Admission Date" value={formatDate(student.admissionDate)} />
        <DetailRow label="School / College" value={student.schoolOrCollege} />
        <DetailRow label="Enrolled Batches" value={student.batches.join(', ')} />
        <DetailRow label="Fee Type" value={student.feeType} />
        <DetailRow label="Fee Amount" value={student.feeAmount ? `Rs ${student.feeAmount}` : '-'} />
        <DetailRow label="Transport" value={student.transport} />

        <Pressable onPress={() => router.push('/module/settings')} style={styles.exportButton}>
          <Text style={styles.exportButtonText}>Export as PDF</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value || '-'}</Text>
    </View>
  );
}

function formatDate(value) {
  if (!value) {
    return '-';
  }

  const [year, month, day] = String(value).split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
}

const styles = StyleSheet.create({
  headerRow: {
    alignItems: 'center',
    flexDirection: 'row',
    marginBottom: 16,
  },
  backButton: {
    marginRight: 8,
    padding: 4,
  },
  headerTitle: {
    color: '#111827',
    fontSize: 24,
    fontWeight: '800',
  },
  formCard: {
    backgroundColor: '#ffffff',
    borderRadius: 22,
    padding: 18,
  },
  sectionTitle: {
    color: '#4338ca',
    fontSize: 20,
    fontWeight: '800',
    marginBottom: 14,
    textAlign: 'center',
  },
  row: {
    borderBottomColor: '#eceff5',
    borderBottomWidth: 1,
    paddingVertical: 10,
  },
  label: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  value: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  exportButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 14,
    justifyContent: 'center',
    marginTop: 18,
    minHeight: 52,
  },
  exportButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  emptyTitle: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '800',
  },
});
