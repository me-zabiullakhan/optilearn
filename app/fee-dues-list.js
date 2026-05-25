import { useEffect, useMemo, useState } from 'react';
import { Alert, AppState, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { doc, getDoc } from 'firebase/firestore';

import { ScreenShell } from '@/src/components/screen-shell';
import { useAuth } from '@/src/context/auth-context';
import { db, isFirebaseConfigured } from '@/src/lib/firebase';
import {
  formatFeePeriodLabel,
  getStudentDueSummary,
} from '@/src/utils/fees';

export default function FeeDuesListScreen() {
  const { currentUser, students: liveStudents, feeCollections: liveFeeCollections } = useAuth();
  const students = Array.isArray(liveStudents) ? liveStudents : [];
  const feeCollections = Array.isArray(liveFeeCollections) ? liveFeeCollections : [];
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('This Month');
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [messageQueue, setMessageQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(-1);
  const [feeReminderTemplate, setFeeReminderTemplate] = useState(
    'Dear {studentName}, your fee of {amount} is pending. Please pay by {dueDate}.'
  );

  const dues = useMemo(
    () =>
      students
        .map((student) => {
          const summary = getStudentDueSummary(student, feeCollections, new Date());
          return { student, ...summary };
        })
        .filter((item) => item.pendingPeriods.length > 0),
    [students, feeCollections]
  );

  const totalDueAmount = dues.reduce((sum, item) => sum + item.totalDue, 0);

  const reminderRecipients = useMemo(
    () => dues.filter((item) => sanitizePhone(item.student?.mobile1 || item.student?.mobile || item.student?.phone)),
    [dues]
  );

  useEffect(() => {
    if (!showWhatsAppModal) {
      return;
    }
    setSelectedStudentIds(reminderRecipients.map((item) => item.student.id));
  }, [reminderRecipients, showWhatsAppModal]);

  useEffect(() => {
    let active = true;
    async function loadTemplate() {
      if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
        return;
      }
      try {
        const snap = await getDoc(doc(db, 'academies', currentUser.academyId, 'settings', 'app'));
        const template = snap.data()?.communication?.feeReminder;
        if (active && template) {
          setFeeReminderTemplate(template);
        }
      } catch {}
    }
    loadTemplate();
    return () => {
      active = false;
    };
  }, [currentUser?.academyId]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active' || queueIndex < 0 || !messageQueue.length) {
        return;
      }
      const nextIndex = queueIndex + 1;
      if (nextIndex >= messageQueue.length) {
        setQueueIndex(-1);
        setMessageQueue([]);
        setShowWhatsAppModal(false);
        Alert.alert('Success', 'Sent to all successfully.');
        return;
      }
      setQueueIndex(nextIndex);
      openFeeReminder(messageQueue[nextIndex], feeReminderTemplate);
    });
    return () => subscription.remove();
  }, [feeReminderTemplate, messageQueue, queueIndex]);

  const handleReminder = async (item) => {
    await openFeeReminder(item, feeReminderTemplate);
  };

  const handleBulkSend = async () => {
    const targets = reminderRecipients.filter((item) => selectedStudentIds.includes(item.student.id));
    if (!targets.length) {
      Alert.alert('No recipients', 'Select at least one student.');
      return;
    }
    setMessageQueue(targets);
    setQueueIndex(0);
    await openFeeReminder(targets[0], feeReminderTemplate);
  };

  const toggleStudent = (studentId) => {
    setSelectedStudentIds((current) => toggleArrayValue(current, studentId));
  };

  const handleDownloadPdf = async () => {
    const rows = dues
      .map(
        (item, index) => `
          <tr>
            <td>${index + 1}</td>
            <td>${item.student.name}</td>
            <td>${item.student.mobile1 || '-'}</td>
            <td>${item.pendingPeriods.map((period) => formatFeePeriodLabel(period, item.student.feeType)).join(', ')}</td>
            <td>${item.pendingPeriods.length}</td>
            <td>Rs ${item.totalDue.toLocaleString('en-IN')}</td>
          </tr>`
      )
      .join('');

    const html = `
      <html>
        <body style="font-family: Arial; padding: 24px;">
          <h1 style="margin-bottom: 4px;">${currentUser?.academyName || 'OptiLearn Academy'}</h1>
          <p style="margin-top: 0; color: #666;">Fee Dues Report - ${selectedPeriod}</p>
          <table style="width: 100%; border-collapse: collapse;" border="1" cellpadding="8">
            <thead>
              <tr style="background: #f0f2ff;">
                <th>Sl No.</th>
                <th>Student Name</th>
                <th>Phone Number</th>
                <th>Pending Months</th>
                <th>Total Months Due</th>
                <th>Amount Due</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </body>
      </html>`;

    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri);
    } else {
      Alert.alert('PDF Generated', `PDF saved at ${uri}`);
    }
    setShowPdfModal(false);
  };

  return (
    <ScreenShell>
      <Modal animationType="fade" transparent visible={showPdfModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Download PDF Report</Text>
            <Text style={styles.modalText}>Select report period</Text>
            <View style={styles.periodRow}>
              {['This Month', 'Overall'].map((item) => (
                <Pressable
                  key={item}
                  onPress={() => setSelectedPeriod(item)}
                  style={[styles.periodChip, selectedPeriod === item && styles.periodChipActive]}>
                  <Text
                    style={[styles.periodChipText, selectedPeriod === item && styles.periodChipTextActive]}>
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowPdfModal(false)} style={styles.modalCancel}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleDownloadPdf} style={styles.modalGenerate}>
                <Text style={styles.modalGenerateText}>Generate PDF</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <Modal animationType="fade" transparent visible={showWhatsAppModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Send Fee Reminder (WhatsApp)</Text>
            <Text style={styles.modalText}>Choose recipients</Text>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setSelectedStudentIds(reminderRecipients.map((item) => item.student.id))} style={styles.modalCancel}>
                <Text style={styles.modalCancelText}>Select All</Text>
              </Pressable>
              <Pressable onPress={() => setSelectedStudentIds([])} style={styles.modalCancel}>
                <Text style={styles.modalCancelText}>Clear</Text>
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 260 }}>
              {reminderRecipients.map((item) => (
                <Pressable key={`rem-${item.student.id}`} onPress={() => toggleStudent(item.student.id)} style={styles.reminderRow}>
                  <Ionicons color={selectedStudentIds.includes(item.student.id) ? '#4f46e5' : '#9ca3af'} name={selectedStudentIds.includes(item.student.id) ? 'checkbox' : 'square-outline'} size={20} />
                  <Text style={styles.reminderText}>{item.student.name} - Rs {item.totalDue.toLocaleString('en-IN')}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowWhatsAppModal(false)} style={styles.modalCancel}>
                <Text style={styles.modalCancelText}>Close</Text>
              </Pressable>
              <Pressable onPress={handleBulkSend} style={styles.modalGenerate}>
                <Text style={styles.modalGenerateText}>Send</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#4f46e5" name="arrow-back" size={22} />
        </Pressable>
        <Text style={styles.headerTitle}>Fee Dues List</Text>
      </View>

      <View style={styles.summaryCard}>
        <Text style={styles.summaryLabel}>Outstanding Dues</Text>
        <Text style={styles.summaryValue}>Rs {totalDueAmount.toLocaleString('en-IN')}</Text>
        <Text style={styles.summaryMeta}>{dues.length} students with pending fees</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {dues.length ? (
          dues.map((item) => {
            return (
              <View key={item.student.id} style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.nameWrap}>
                    <Text style={styles.studentName}>{item.student.name}</Text>
                    <Text style={styles.studentMeta}>
                      {item.student.rollNumber} - {item.student.batches.join(', ')}
                    </Text>
                  </View>
                  <Text style={styles.dueAmount}>Rs {item.totalDue.toLocaleString('en-IN')}</Text>
                </View>

                <Text style={styles.monthLabel}>
                  Pending: {item.pendingPeriods
                    .map((period) => formatFeePeriodLabel(period, item.student.feeType))
                    .join(', ')}
                </Text>

                <View style={styles.bottomActions}>
                  <Pressable onPress={() => handleReminder(item)} style={styles.remindButton}>
                    <Text style={styles.remindButtonText}>Send Reminder</Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: '/pay-fee-screen',
                        params: { studentId: item.student.id },
                      })
                    }
                    style={styles.payNowButton}>
                    <Text style={styles.payNowButtonText}>Pay Now</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No fee dues found</Text>
            <Text style={styles.emptySubtitle}>All student fees are up to date right now.</Text>
          </View>
        )}
      </ScrollView>

      <View style={styles.footerActions}>
        <Pressable onPress={() => setShowWhatsAppModal(true)} style={styles.downloadButton}>
          <Ionicons color="#ffffff" name="logo-whatsapp" size={18} />
          <Text style={styles.downloadButtonText}>Send Bulk Reminder</Text>
        </Pressable>
        <Pressable onPress={() => setShowPdfModal(true)} style={styles.downloadButton}>
          <Ionicons color="#ffffff" name="download-outline" size={18} />
          <Text style={styles.downloadButtonText}>Download PDF</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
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
  summaryCard: {
    backgroundColor: '#fff4f4',
    borderColor: '#fecaca',
    borderRadius: 22,
    borderWidth: 1,
    marginBottom: 18,
    padding: 18,
  },
  summaryLabel: {
    color: '#9f1239',
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  summaryValue: {
    color: '#b91c1c',
    fontSize: 28,
    fontWeight: '900',
    marginTop: 8,
  },
  summaryMeta: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 6,
  },
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 14,
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  nameWrap: {
    flex: 1,
    marginRight: 12,
  },
  studentName: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
  },
  studentMeta: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 4,
  },
  dueAmount: {
    color: '#dc2626',
    fontSize: 18,
    fontWeight: '900',
  },
  monthLabel: {
    color: '#4b5563',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  remindButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
  },
  remindButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  bottomActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  payNowButton: {
    alignItems: 'center',
    backgroundColor: '#1f92dc',
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
  },
  payNowButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  footerActions: {
    marginTop: 14,
  },
  downloadButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 14,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
    minHeight: 50,
  },
  downloadButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  modalOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    padding: 20,
    width: '100%',
  },
  modalTitle: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '800',
  },
  modalText: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 8,
  },
  periodRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
  },
  periodChip: {
    backgroundColor: '#eff1f6',
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  periodChipActive: {
    backgroundColor: '#5146df',
  },
  periodChipText: {
    color: '#4b5563',
    fontSize: 14,
    fontWeight: '700',
  },
  periodChipTextActive: {
    color: '#ffffff',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  modalCancel: {
    alignItems: 'center',
    backgroundColor: '#eff1f6',
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    minHeight: 46,
  },
  modalCancelText: {
    color: '#4b5563',
    fontSize: 14,
    fontWeight: '700',
  },
  modalGenerate: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    minHeight: 46,
  },
  modalGenerateText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    color: '#374151',
    fontSize: 18,
    fontWeight: '800',
  },
  emptySubtitle: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});

function toggleArrayValue(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function sanitizePhone(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) {
    return '';
  }
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

async function openFeeReminder(item, template) {
  const student = item.student || {};
  const phone = sanitizePhone(student.mobile1 || student.mobile || student.phone);
  if (!phone) {
    return;
  }
  const dueDate = item.pendingPeriods?.length
    ? formatFeePeriodLabel(item.pendingPeriods[0], student.feeType)
    : 'this month';
  const message = String(template || '')
    .replaceAll('{studentName}', student.name || 'Student')
    .replaceAll('{amount}', `Rs ${Number(item.totalDue || 0).toLocaleString('en-IN')}`)
    .replaceAll('{dueDate}', dueDate)
    .replaceAll('{date}', new Date().toISOString().split('T')[0])
    .replaceAll('{batchName}', Array.isArray(student.batches) ? student.batches.join(', ') : '');
  await Linking.openURL(`https://wa.me/${phone}?text=${encodeURIComponent(message)}`);
}
