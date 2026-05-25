import { useMemo, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ScreenShell } from '@/src/components/screen-shell';
import { useAuth } from '@/src/context/auth-context';
import { formatFeePeriodLabel, formatPaymentDate } from '@/src/utils/fees';

export default function FeeCollectionReportScreen() {
  const [searchTerm, setSearchTerm] = useState('');
  const { feeCollections: liveFeeCollections, updateFeeCollection, deleteFeeCollection } = useAuth();
  const feeCollections = Array.isArray(liveFeeCollections) ? liveFeeCollections : [];
  const [editingFee, setEditingFee] = useState(null);
  const [editValues, setEditValues] = useState({
    amountPaid: '',
    discount: '',
    paymentMode: '',
  });

  const filteredCollections = useMemo(() => {
    const normalizedCollections = feeCollections
      .filter(Boolean)
      .map(normalizeFeeRecord)
      .filter((fee) => fee && fee.id);
    const sortedCollections = [...normalizedCollections].sort(
      (left, right) => new Date(right.paymentDate).getTime() - new Date(left.paymentDate).getTime()
    );

    return sortedCollections.filter(
      (fee) =>
        fee.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        fee.studentRollNumber.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [feeCollections, searchTerm]);

  return (
    <ScreenShell>
      <Modal animationType="fade" transparent visible={Boolean(editingFee)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Fee Record</Text>
            <Text style={styles.modalSubtitle}>{editingFee?.studentName}</Text>

            <TextInput
              keyboardType="numeric"
              value={editValues.amountPaid}
              onChangeText={(value) => setEditValues((current) => ({ ...current, amountPaid: value }))}
              placeholder="Amount Paid"
              placeholderTextColor="#9aa3b4"
              style={styles.modalInput}
            />
            <TextInput
              keyboardType="numeric"
              value={editValues.discount}
              onChangeText={(value) => setEditValues((current) => ({ ...current, discount: value }))}
              placeholder="Discount"
              placeholderTextColor="#9aa3b4"
              style={styles.modalInput}
            />
            <TextInput
              value={editValues.paymentMode}
              onChangeText={(value) => setEditValues((current) => ({ ...current, paymentMode: value }))}
              placeholder="Payment Mode"
              placeholderTextColor="#9aa3b4"
              style={styles.modalInput}
            />

            <View style={styles.modalActions}>
              <Pressable onPress={() => setEditingFee(null)} style={styles.secondaryButton}>
                <Text style={styles.secondaryButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={async () => {
                  if (!editingFee?.id) {
                    return;
                  }
                  await updateFeeCollection(editingFee.id, {
                    amountPaid: Number(editValues.amountPaid || 0),
                    discount: Number(editValues.discount || 0),
                    paymentMode: editValues.paymentMode,
                  });
                  setEditingFee(null);
                }}
                style={styles.editSaveButton}>
                <Text style={styles.editSaveButtonText}>Update</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#4f46e5" name="arrow-back" size={22} />
        </Pressable>
        <Text style={styles.headerTitle}>Fee Collection Report</Text>
      </View>

      <TextInput
        onChangeText={setSearchTerm}
        placeholder="Search by name or roll no..."
        placeholderTextColor="#9aa3b4"
        style={styles.searchInput}
        value={searchTerm}
      />

      <View>
        {filteredCollections.length ? (
          filteredCollections.map((fee) => (
            <View key={fee.id} style={styles.card}>
              <View style={styles.cardTop}>
                <View>
                  <Text style={styles.name}>{fee.studentName}</Text>
                  <Text style={styles.meta}>{fee.studentRollNumber}</Text>
                </View>
                <View style={styles.rightWrap}>
                  <Text style={styles.amount}>Rs {Number(fee.amountPaid || 0).toFixed(2)}</Text>
                  <Text style={styles.date}>{formatPaymentDate(fee.paymentDate)}</Text>
                </View>
              </View>

              <Text style={styles.details}>
                Fee for {formatFeePeriodLabel(fee.feeForMonth, fee.feeForMonth?.length === 4 ? 'Yearly' : 'Monthly')} | Mode: {fee.paymentMode || 'Cash'}
              </Text>

              {Number(fee.discount || 0) > 0 ? (
                <Text style={styles.discount}>Discount: Rs {Number(fee.discount || 0).toFixed(2)}</Text>
              ) : null}

              <View style={styles.actionRow}>
                <Pressable
                  onPress={() => {
                    setEditingFee(fee);
                    setEditValues({
                      amountPaid: String(fee.amountPaid),
                      discount: String(fee.discount || 0),
                      paymentMode: fee.paymentMode || 'Cash',
                    });
                  }}
                  style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Edit</Text>
                </Pressable>
                <Pressable
                  onPress={() =>
                    !fee?.id
                      ? null
                      :
                    Alert.alert('Delete Fee', 'Do you want to delete this fee record?', [
                      { text: 'Cancel', style: 'cancel' },
                      {
                        text: 'Delete',
                        style: 'destructive',
                        onPress: () => deleteFeeCollection(fee.id),
                      },
                    ])
                  }
                  style={styles.deleteButton}>
                  <Text style={styles.deleteButtonText}>Delete</Text>
                </Pressable>
              </View>
            </View>
          ))
        ) : (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>No fee collections found</Text>
            <Text style={styles.emptySubtitle}>Collected fee records will appear here.</Text>
          </View>
        )}
      </View>
    </ScreenShell>
  );
}

function normalizeFeeRecord(fee) {
  if (!fee) {
    return null;
  }

  return {
    ...fee,
    id: fee?.id || null,
    amountPaid: Number(fee?.amountPaid || 0),
    discount: Number(fee?.discount || 0),
    paymentMode: fee?.paymentMode || 'Cash',
    paymentDate: normalizeDateValue(fee?.paymentDate),
    feeForMonth: String(fee?.feeForMonth || ''),
    studentName: fee?.studentName || 'Unknown Student',
    studentRollNumber: fee?.studentRollNumber || '-',
  };
}

function normalizeDateValue(value) {
  if (!value) {
    return new Date().toISOString();
  }

  if (typeof value?.toDate === 'function') {
    return value.toDate().toISOString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  return value;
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
  searchInput: {
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 16,
    borderWidth: 1.5,
    color: '#1f2937',
    fontSize: 15,
    marginBottom: 18,
    minHeight: 54,
    paddingHorizontal: 14,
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
  name: {
    color: '#111827',
    fontSize: 16,
    fontWeight: '800',
  },
  meta: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 4,
  },
  rightWrap: {
    alignItems: 'flex-end',
  },
  amount: {
    color: '#15803d',
    fontSize: 18,
    fontWeight: '900',
  },
  date: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 4,
  },
  details: {
    color: '#4b5563',
    fontSize: 13,
    marginTop: 12,
  },
  discount: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '700',
    marginTop: 6,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  secondaryButton: {
    alignItems: 'center',
    backgroundColor: '#eff1f6',
    borderRadius: 12,
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#4b5563',
    fontSize: 14,
    fontWeight: '700',
  },
  deleteButton: {
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    flex: 1,
    minHeight: 42,
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: '#dc2626',
    fontSize: 14,
    fontWeight: '700',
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
    marginTop: 6,
    marginBottom: 14,
  },
  modalInput: {
    backgroundColor: '#ffffff',
    borderColor: '#d7dbea',
    borderRadius: 12,
    borderWidth: 1,
    color: '#1f2937',
    fontSize: 15,
    marginBottom: 12,
    minHeight: 46,
    paddingHorizontal: 14,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  editSaveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    flex: 1,
    justifyContent: 'center',
    minHeight: 42,
  },
  editSaveButtonText: {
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
