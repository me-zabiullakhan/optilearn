import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/src/context/auth-context';
import {
  formatFeePeriodLabel,
  formatPaymentDate,
  getStudentDueSummary,
  getStudentFeeAmount,
} from '@/src/utils/fees';

const PAYMENT_MODES = ['Cash', 'UPI', 'Card', 'Bank Transfer'];

export default function PayFeeScreen() {
  const { studentId } = useLocalSearchParams();
  const {
    students: liveStudents,
    feeCollections,
    addFeeCollection,
  } = useAuth();
  const students = Array.isArray(liveStudents) ? liveStudents : [];
  const student = students.find((item) => item.id === studentId);
  const [showCollectModal, setShowCollectModal] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('');
  const [paymentValues, setPaymentValues] = useState({
    paymentDate: new Date(),
    amountPaid: '',
    discount: '0',
    paymentMode: 'Cash',
    notes: '',
  });
  const [showSuccess, setShowSuccess] = useState(false);
  const tickScale = useRef(new Animated.Value(0.2)).current;

  const dueSummary = useMemo(
    () => (student ? getStudentDueSummary(student, feeCollections, new Date()) : null),
    [student, feeCollections]
  );

  useEffect(() => {
    if (dueSummary?.pendingPeriods?.length && !selectedPeriod) {
      const firstPeriod = dueSummary.pendingPeriods[0];
      setSelectedPeriod(firstPeriod);
      setPaymentValues((current) => ({
        ...current,
        amountPaid: String(getStudentFeeAmount(student)),
      }));
    }
  }, [dueSummary, selectedPeriod, student]);

  useEffect(() => {
    if (showSuccess) {
      tickScale.setValue(0.2);
      Animated.spring(tickScale, {
        toValue: 1,
        useNativeDriver: true,
      }).start();
    }
  }, [showSuccess, tickScale]);

  if (!student || !dueSummary) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons color="#ffffff" name="arrow-back" size={28} />
          </Pressable>
          <Text style={styles.headerTitle}>Collect Fee</Text>
        </View>
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>Student not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const handleOpenCollect = () => {
    if (!selectedPeriod) {
      Alert.alert('No pending fee', 'This student has no pending fee for the selected period.');
      return;
    }
    setShowCollectModal(true);
  };

  const handlePay = async () => {
    try {
      await addFeeCollection({
        studentId: student.id,
        studentName: student.name,
        studentRollNumber: student.rollNumber,
        feeForMonth: selectedPeriod,
        paymentDate: paymentValues.paymentDate.toISOString(),
        amountPaid: Number(paymentValues.amountPaid || 0),
        totalAmount: getStudentFeeAmount(student),
        discount: Number(paymentValues.discount || 0),
        paymentMode: paymentValues.paymentMode,
        notes: paymentValues.notes,
      });
      setShowCollectModal(false);
      setShowSuccess(true);
    } catch (error) {
      Alert.alert('Payment failed', error?.message || 'Unable to save fee payment.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Modal animationType="fade" transparent visible={showCollectModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Collect Fee</Text>
            <Text style={styles.modalSubtitle}>
              {student.name} • {formatFeePeriodLabel(selectedPeriod, student.feeType)}
            </Text>

            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Payment Date</Text>
              <Pressable onPress={() => setShowDatePicker(true)} style={styles.selectorBox}>
                <Text style={styles.selectorText}>{formatPaymentDate(paymentValues.paymentDate)}</Text>
                <Ionicons color="#7d8596" name="calendar-outline" size={18} />
              </Pressable>
            </View>

            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Amount Paid</Text>
              <TextInput
                keyboardType="numeric"
                value={paymentValues.amountPaid}
                onChangeText={(value) => setPaymentValues((current) => ({ ...current, amountPaid: value }))}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Discount</Text>
              <TextInput
                keyboardType="numeric"
                value={paymentValues.discount}
                onChangeText={(value) => setPaymentValues((current) => ({ ...current, discount: value }))}
                style={styles.input}
              />
            </View>

            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Payment Mode</Text>
              <View style={styles.paymentModeRow}>
                {PAYMENT_MODES.map((mode) => (
                  <Pressable
                    key={mode}
                    onPress={() => setPaymentValues((current) => ({ ...current, paymentMode: mode }))}
                    style={[
                      styles.paymentModeChip,
                      paymentValues.paymentMode === mode && styles.paymentModeChipActive,
                    ]}>
                    <Text
                      style={[
                        styles.paymentModeText,
                        paymentValues.paymentMode === mode && styles.paymentModeTextActive,
                      ]}>
                      {mode}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.modalActions}>
              <Pressable onPress={() => setShowCollectModal(false)} style={styles.cancelButton}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handlePay} style={styles.payButton}>
                <Text style={styles.payButtonText}>Pay</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Modal animationType="fade" transparent visible={showSuccess}>
        <View style={styles.modalOverlay}>
          <View style={styles.successCard}>
            <Animated.View style={[styles.tickWrap, { transform: [{ scale: tickScale }] }]}>
              <Ionicons color="#ffffff" name="checkmark" size={34} />
            </Animated.View>
            <Text style={styles.successTitle}>Paid Successfully</Text>
            <Text style={styles.successSubtitle}>
              Fee record saved for {formatFeePeriodLabel(selectedPeriod, student.feeType)}.
            </Text>
            <Pressable
              onPress={() => {
                setShowSuccess(false);
                router.replace('/fee-collection-report');
              }}
              style={styles.doneButton}>
              <Text style={styles.doneButtonText}>OK</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {showDatePicker ? (
        <DateTimePicker
          mode="date"
          value={paymentValues.paymentDate}
          onChange={(_event, value) => {
            setShowDatePicker(false);
            if (value) {
              setPaymentValues((current) => ({ ...current, paymentDate: value }));
            }
          }}
        />
      ) : null}

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={28} />
        </Pressable>
        <Text style={styles.headerTitle}>Collect Fee</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.studentCard}>
          <Text style={styles.studentName}>{student.name}</Text>
          <Text style={styles.studentMeta}>{student.rollNumber} • {student.batches.join(', ')}</Text>
          <Text style={styles.studentMeta}>{student.mobile1}</Text>
        </View>

        <View style={styles.pendingCard}>
          <Text style={styles.pendingTitle}>Pending Fees</Text>
          <Text style={styles.pendingAmount}>Rs {dueSummary.totalDue.toLocaleString('en-IN')}</Text>
          <Text style={styles.pendingSubtitle}>
            {dueSummary.pendingPeriods.length} pending {student.feeType === 'Yearly' ? 'years' : 'months'}
          </Text>

          <View style={styles.periodWrap}>
            {dueSummary.pendingPeriods.map((period) => (
              <Pressable
                key={period}
                onPress={() => setSelectedPeriod(period)}
                style={[styles.periodChip, selectedPeriod === period && styles.periodChipActive]}>
                <Text
                  style={[
                    styles.periodChipText,
                    selectedPeriod === period && styles.periodChipTextActive,
                  ]}>
                  {formatFeePeriodLabel(period, student.feeType)}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable onPress={handleOpenCollect} style={styles.payNowButton}>
            <Text style={styles.payNowButtonText}>Pay Now</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    backgroundColor: '#ffffff',
    flex: 1,
  },
  header: {
    alignItems: 'center',
    backgroundColor: '#4a39d9',
    flexDirection: 'row',
    paddingBottom: 16,
    paddingHorizontal: 18,
    paddingTop: 18,
  },
  backButton: {
    marginRight: 12,
    padding: 2,
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
  },
  content: {
    padding: 16,
    paddingBottom: 30,
  },
  studentCard: {
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
    padding: 16,
  },
  studentName: {
    color: '#111827',
    fontSize: 20,
    fontWeight: '800',
  },
  studentMeta: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 6,
  },
  pendingCard: {
    backgroundColor: '#fff4f4',
    borderColor: '#fecaca',
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
  },
  pendingTitle: {
    color: '#9f1239',
    fontSize: 14,
    fontWeight: '700',
  },
  pendingAmount: {
    color: '#b91c1c',
    fontSize: 30,
    fontWeight: '900',
    marginTop: 8,
  },
  pendingSubtitle: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 8,
  },
  periodWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 18,
  },
  periodChip: {
    backgroundColor: '#ffffff',
    borderColor: '#f7c8c8',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  periodChipActive: {
    backgroundColor: '#5146df',
    borderColor: '#5146df',
  },
  periodChipText: {
    color: '#9f1239',
    fontSize: 13,
    fontWeight: '700',
  },
  periodChipTextActive: {
    color: '#ffffff',
  },
  payNowButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 14,
    justifyContent: 'center',
    marginTop: 20,
    minHeight: 52,
  },
  payNowButtonText: {
    color: '#ffffff',
    fontSize: 16,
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
  modalSubtitle: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 8,
  },
  fieldBlock: {
    marginTop: 14,
  },
  fieldLabel: {
    color: '#4b5563',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 8,
  },
  selectorBox: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d7dbea',
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 46,
    paddingHorizontal: 14,
  },
  selectorText: {
    color: '#1f2937',
    fontSize: 15,
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#d7dbea',
    borderRadius: 12,
    borderWidth: 1,
    color: '#1f2937',
    fontSize: 15,
    minHeight: 46,
    paddingHorizontal: 14,
  },
  paymentModeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  paymentModeChip: {
    backgroundColor: '#eff1f6',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  paymentModeChipActive: {
    backgroundColor: '#5146df',
  },
  paymentModeText: {
    color: '#4b5563',
    fontSize: 13,
    fontWeight: '700',
  },
  paymentModeTextActive: {
    color: '#ffffff',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  cancelButton: {
    alignItems: 'center',
    backgroundColor: '#eff1f6',
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    minHeight: 46,
  },
  cancelButtonText: {
    color: '#4b5563',
    fontSize: 14,
    fontWeight: '700',
  },
  payButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    minHeight: 46,
  },
  payButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  successCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 26,
    padding: 24,
    width: '100%',
  },
  tickWrap: {
    alignItems: 'center',
    backgroundColor: '#22c55e',
    borderRadius: 34,
    height: 68,
    justifyContent: 'center',
    width: 68,
  },
  successTitle: {
    color: '#111827',
    fontSize: 22,
    fontWeight: '800',
    marginTop: 16,
  },
  successSubtitle: {
    color: '#6b7280',
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
    textAlign: 'center',
  },
  doneButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 20,
    minHeight: 46,
    width: '100%',
  },
  doneButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  emptyWrap: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  emptyText: {
    color: '#4b5563',
    fontSize: 16,
    fontWeight: '700',
  },
});
