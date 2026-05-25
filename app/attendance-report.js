import { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { collection, getDocs } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { useAuth } from '@/src/context/auth-context';
import { db } from '@/src/lib/firebase';
import { SelectField } from '@/src/components/select-field';

export default function AttendanceReportScreen() {
  const { currentUser, batches, students } = useAuth();
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthValue());
  const [showBatchPicker, setShowBatchPicker] = useState(false);
  const [showMonthPicker, setShowMonthPicker] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const activeBatches = useMemo(() => batches.filter((batch) => batch.isActive), [batches]);
  const selectedBatch = activeBatches.find((batch) => batch.id === selectedBatchId);
  const monthOptions = buildMonthOptions();

  const handleGenerateReport = async () => {
    if (!selectedBatchId || !currentUser?.academyId || !db) {
      Alert.alert('Missing selection', 'Please select a batch first.');
      return;
    }

    setIsLoading(true);

    try {
      const [year, month] = selectedMonth.split('-').map(Number);
      const daysInMonth = new Date(year, month, 0).getDate();
      const dayHeaders = Array.from({ length: daysInMonth }, (_, i) => i + 1);
      const batchStudents = students.filter(
        (student) =>
          (Array.isArray(student.batchIds) && student.batchIds.includes(selectedBatchId)) ||
          (selectedBatch?.name && Array.isArray(student.batches) && student.batches.includes(selectedBatch.name))
      );

      const summaryByStudent = {};
      batchStudents.forEach((student) => {
        summaryByStudent[student.id] = {
          studentId: student.studentId || student.rollNumber || student.id,
          studentName: student.name || 'Student',
          dayStatus: {},
          P: 0,
          A: 0,
          L: 0,
          H: 0,
        };
      });

      const attendanceSnap = await getDocs(
        collection(db, 'academies', currentUser.academyId, 'batches', selectedBatchId, 'attendance')
      );

      attendanceSnap.docs.forEach((docItem) => {
        const dateKey = normalizeDateKey(docItem.id);
        if (!dateKey || !dateKey.startsWith(selectedMonth)) {
          return;
        }
        const day = Number(dateKey.split('-')[2]);
        if (!day) {
          return;
        }

        const records = docItem.data()?.records || {};
        Object.entries(summaryByStudent).forEach(([studentDocId, row]) => {
          const status = getStatusForStudent(records, studentDocId, row.studentId);
          if (!status) {
            return;
          }
          row.dayStatus[day] = status;
          if (status === 'Present') {
            row.P += 1;
          } else if (status === 'Absent') {
            row.A += 1;
          } else if (status === 'Leave') {
            row.L += 1;
          } else if (status === 'Holiday') {
            row.H += 1;
          }
        });
      });

      const rows = Object.values(summaryByStudent).sort((a, b) => a.studentName.localeCompare(b.studentName));

      setReportData({
        monthLabel: monthOptions.find((option) => option.value === selectedMonth)?.label || selectedMonth,
        daysInMonth,
        dayHeaders,
        rows,
      });
    } catch (error) {
      Alert.alert('Report failed', error?.message || 'Unable to generate report.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!reportData?.rows?.length) {
      Alert.alert('No report', 'Generate the report first.');
      return;
    }

    const csv = buildAttendanceCsv({ reportData, batchName: selectedBatch?.name || 'Batch' });
    const safeMonth = String(selectedMonth).replace('-', '_');
    const fileName = `attendance_report_${safeMonth}.csv`;

    try {
      if (Platform.OS === 'web') {
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        return;
      }

      const uri = `${FileSystem.cacheDirectory}${fileName}`;
      await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: 'Download Attendance Report' });
      } else {
        Alert.alert('Saved', `Report saved to ${uri}`);
      }
    } catch (error) {
      Alert.alert('Download failed', error?.message || 'Unable to download report.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={24} />
        </Pressable>
        <Text style={styles.headerTitle}>Attendance Report</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.controlCard}>
          <SelectField
            label="Batch"
            onClose={() => setShowBatchPicker(false)}
            onOpen={() => setShowBatchPicker(true)}
            onSelect={setSelectedBatchId}
            options={activeBatches.map((batch) => ({ label: batch.name, value: batch.id }))}
            placeholder="Select a batch"
            selectedLabel={selectedBatch?.name}
            value={selectedBatchId}
            visible={showBatchPicker}
          />

          <SelectField
            label="Month"
            onClose={() => setShowMonthPicker(false)}
            onOpen={() => setShowMonthPicker(true)}
            onSelect={setSelectedMonth}
            options={monthOptions}
            placeholder="Select month"
            selectedLabel={monthOptions.find((option) => option.value === selectedMonth)?.label}
            value={selectedMonth}
            visible={showMonthPicker}
          />

          <Pressable onPress={handleGenerateReport} style={styles.generateButton}>
            <Text style={styles.generateButtonText}>{isLoading ? 'Generating...' : 'Generate Report'}</Text>
          </Pressable>
        </View>

        {reportData ? (
          <View style={styles.reportCard}>
            <Text style={styles.reportTitle}>Monthly Attendance Summary</Text>
            <Text style={styles.reportMeta}>{selectedBatch?.name || 'Batch'} - {reportData.monthLabel}</Text>

            <View style={styles.tableHeader}>
              <Text style={[styles.cellBase, styles.nameCellHeader]}>Student</Text>
              <Text style={styles.summaryHeader}>P</Text>
              <Text style={styles.summaryHeader}>A</Text>
              <Text style={styles.summaryHeader}>L</Text>
              <Text style={styles.summaryHeader}>H</Text>
            </View>

            {reportData.rows.length ? (
              reportData.rows.map((row, index) => {
                const total = row.P + row.A + row.L + row.H;
                const percent = total ? ((row.P / total) * 100).toFixed(1) : '0.0';
                return (
                  <View key={`${row.studentDocId || row.studentId || 'student'}-${index}`} style={styles.tableRow}>
                    <View style={styles.nameCellWrap}>
                      <Text style={[styles.cellBase, styles.nameCell]}>{row.studentName}</Text>
                      <Text style={styles.metaSmall}>{row.studentId} | {percent}%</Text>
                    </View>
                    <Text style={[styles.summaryValue, styles.presentValue]}>{row.P}</Text>
                    <Text style={[styles.summaryValue, styles.absentValue]}>{row.A}</Text>
                    <Text style={[styles.summaryValue, styles.leaveValue]}>{row.L}</Text>
                    <Text style={[styles.summaryValue, styles.holidayValue]}>{row.H}</Text>
                  </View>
                );
              })
            ) : (
              <Text style={styles.emptyText}>No attendance entries found for this month.</Text>
            )}
          </View>
        ) : null}
      </ScrollView>

      {reportData ? (
        <View style={styles.footer}>
          <Pressable onPress={handleDownload} style={[styles.footerButton, styles.downloadButton]}>
            <Ionicons color="#ffffff" name="download-outline" size={18} />
            <Text style={styles.footerButtonText}>Download CSV</Text>
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function getCurrentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function buildMonthOptions() {
  const options = [];
  const now = new Date();

  for (let offset = 0; offset < 12; offset += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    options.push({
      label: date.toLocaleString('en-US', { month: 'long', year: 'numeric' }),
      value,
    });
  }

  return options;
}

function normalizeDateKey(value) {
  const raw = String(value || '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return raw;
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
}

function getStatusForStudent(records, studentDocId, studentIdText) {
  if (records?.[studentDocId]) {
    return records[studentDocId];
  }
  if (studentIdText && records?.[studentIdText]) {
    return records[studentIdText];
  }
  return '';
}

function buildAttendanceCsv({ reportData, batchName }) {
  const header = ['Student Name', 'Student ID'];
  reportData.dayHeaders.forEach((day) => header.push(`D${day}`));
  header.push('Present', 'Absent', 'Leave', 'Holiday', 'Attendance %');

  const rows = reportData.rows.map((row) => {
    const values = [escapeCsv(row.studentName), escapeCsv(row.studentId)];
    reportData.dayHeaders.forEach((day) => {
      const status = row.dayStatus[day] || '';
      const short = status ? status.charAt(0).toUpperCase() : '';
      values.push(short);
    });
    const total = row.P + row.A + row.L + row.H;
    const percent = total ? ((row.P / total) * 100).toFixed(1) : '0.0';
    values.push(String(row.P), String(row.A), String(row.L), String(row.H), `${percent}%`);
    return values.join(',');
  });

  return [`Batch,${escapeCsv(batchName)}`, `Month,${escapeCsv(reportData.monthLabel)}`, '', header.join(','), ...rows].join('\n');
}

function escapeCsv(value) {
  const text = String(value ?? '');
  if (/[",\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  header: {
    alignItems: 'center',
    backgroundColor: '#4a39d9',
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  backButton: { marginRight: 10, padding: 6 },
  headerTitle: { color: '#ffffff', fontSize: 22, fontWeight: '800' },
  content: { padding: 18, paddingBottom: 28 },
  controlCard: { backgroundColor: '#ffffff', borderRadius: 20, marginBottom: 18, padding: 16 },
  generateButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 14,
    justifyContent: 'center',
    minHeight: 56,
  },
  generateButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  reportCard: { backgroundColor: '#ffffff', borderRadius: 20, padding: 16 },
  reportTitle: { color: '#1f2937', fontSize: 18, fontWeight: '800' },
  reportMeta: { color: '#6b7280', fontSize: 13, marginTop: 6 },
  tableHeader: {
    borderBottomColor: '#e5e7eb',
    borderBottomWidth: 1,
    flexDirection: 'row',
    marginTop: 16,
    paddingBottom: 10,
  },
  tableRow: {
    alignItems: 'center',
    borderBottomColor: '#eef1f7',
    borderBottomWidth: 1,
    flexDirection: 'row',
    paddingVertical: 12,
  },
  cellBase: { color: '#1f2937', fontSize: 14 },
  nameCellHeader: { color: '#6b7280', flex: 1, fontWeight: '700' },
  nameCellWrap: { flex: 1 },
  nameCell: { fontWeight: '700' },
  metaSmall: { color: '#9ca3af', fontSize: 11, marginTop: 2 },
  summaryHeader: { color: '#6b7280', fontSize: 13, fontWeight: '700', textAlign: 'center', width: 30 },
  summaryValue: { fontSize: 14, fontWeight: '800', textAlign: 'center', width: 30 },
  presentValue: { color: '#15803d' },
  absentValue: { color: '#dc2626' },
  leaveValue: { color: '#ea580c' },
  holidayValue: { color: '#7e22ce' },
  emptyText: { color: '#6b7280', fontSize: 14, marginTop: 16, textAlign: 'center' },
  footer: {
    backgroundColor: '#ffffff',
    borderTopColor: '#e6e8f0',
    borderTopWidth: 1,
    padding: 18,
  },
  footerButton: {
    alignItems: 'center',
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 56,
  },
  downloadButton: { backgroundColor: '#2563eb' },
  footerButtonText: { color: '#ffffff', fontSize: 14, fontWeight: '800', marginLeft: 8 },
});
