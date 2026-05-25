import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { ScreenShell } from '@/src/components/screen-shell';
import { getStudentById } from '@/src/services/mock-repository';
import { useAuth } from '@/src/context/auth-context';

export default function StudentDetailsScreen() {
  const params = useLocalSearchParams();
  const { students } = useAuth();
  const student = students.find((item) => item.id === params.id) || getStudentById(params.id);

  if (!student) {
    return (
      <ScreenShell showBackButton title="Student Details">
        <Text style={styles.title}>Student not found</Text>
      </ScreenShell>
    );
  }

  return (
    <ScreenShell showBackButton title={student.name}>
      <View style={styles.profileCard}>
        {student.photoUrl ? (
          <Image source={{ uri: student.photoUrl }} style={styles.photo} />
        ) : (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{student.name?.charAt(0) || 'S'}</Text>
          </View>
        )}

        <View style={styles.profileText}>
          <Text style={styles.rollNumber}>{student.rollNumber}</Text>
          <Text style={styles.subtitle}>{student.batches?.join(', ') || 'No batches selected'}</Text>
        </View>

        <Pressable
          onPress={() => router.push({ pathname: '/student-form', params: { id: student.id } })}
          style={styles.editButton}>
          <Text style={styles.editButtonText}>Edit</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <DetailRow label="Roll Number" value={student.rollNumber} />
        <DetailRow label="Father Name" value={student.fatherName || '-'} />
        <DetailRow label="Mother Name" value={student.motherName || '-'} />
        <DetailRow label="School / College" value={student.schoolName || '-'} />
        <DetailRow label="Date of Birth" value={student.dob || '-'} />
        <DetailRow label="Mobile" value={student.mobile1 || '-'} />
        <DetailRow label="Email" value={student.email || '-'} />
        <DetailRow label="Gender" value={student.gender || '-'} />
        <DetailRow label="Batches" value={student.batches?.join(', ') || '-'} />
        <DetailRow label="Admission Date" value={student.admissionDate || '-'} />
        <DetailRow label="Fee Type" value={student.feeType || 'Monthly'} />
        <DetailRow label="Fee Amount" value={student.feeAmount ? `Rs ${student.feeAmount}` : '-'} />
        <DetailRow label="Transport" value={student.transport || '-'} />
        <DetailRow label="Address" value={student.address || '-'} />
      </View>
    </ScreenShell>
  );
}

function DetailRow({ label, value }) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    color: '#111827',
    fontSize: 28,
    fontWeight: '800',
  },
  profileCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    marginBottom: 20,
    padding: 18,
  },
  photo: {
    borderRadius: 30,
    height: 60,
    width: 60,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: '#e0e7ff',
    borderRadius: 30,
    height: 60,
    justifyContent: 'center',
    width: 60,
  },
  avatarText: {
    color: '#4f46e5',
    fontSize: 24,
    fontWeight: '800',
  },
  profileText: {
    flex: 1,
    marginLeft: 14,
  },
  rollNumber: {
    color: '#4338ca',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    color: '#6b7280',
    fontSize: 14,
    lineHeight: 20,
  },
  editButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 44,
    minWidth: 76,
    paddingHorizontal: 14,
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
  },
  row: {
    borderBottomColor: '#edf0f5',
    borderBottomWidth: 1,
    gap: 6,
    paddingVertical: 12,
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
  },
});
