import { useMemo, useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';

import { AppHeader } from '@/src/components/app-header';
import { SelectField } from '@/src/components/select-field';
import { useAuth } from '@/src/context/auth-context';

const TABS = ['Add Entry', 'View All', 'Reports'];
const TYPE_OPTIONS = ['Expense', 'Income'];
const CATEGORY_OPTIONS = ['Tuition Fees', 'Subscription', 'Salary', 'Rent', 'Utilities', 'Other'];
const PAYMENT_OPTIONS = ['Cash', 'UPI', 'Card', 'Bank Transfer'];

export default function IncomeExpensesScreen() {
  const { financeEntries, addFinanceEntry, updateFinanceEntry, deleteFinanceEntry } = useAuth();
  const [activeTab, setActiveTab] = useState('Add Entry');
  const [entryType, setEntryType] = useState('Expense');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [entryDate, setEntryDate] = useState(new Date());
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [showPaymentPicker, setShowPaymentPicker] = useState(false);
  const [viewTypeFilter, setViewTypeFilter] = useState('');
  const [viewCategoryFilter, setViewCategoryFilter] = useState('');
  const [showViewTypePicker, setShowViewTypePicker] = useState(false);
  const [showViewCategoryPicker, setShowViewCategoryPicker] = useState(false);

  const filteredEntries = useMemo(
    () =>
      financeEntries.filter((entry) => {
        const typeMatch = viewTypeFilter ? entry.type === viewTypeFilter.toLowerCase() : true;
        const categoryMatch = viewCategoryFilter ? entry.category === viewCategoryFilter : true;
        return typeMatch && categoryMatch;
      }),
    [financeEntries, viewCategoryFilter, viewTypeFilter]
  );

  const reportSummary = useMemo(() => {
    const totalIncome = financeEntries
      .filter((entry) => entry.type === 'income')
      .reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
    const totalExpenses = financeEntries
      .filter((entry) => entry.type === 'expense')
      .reduce((sum, entry) => sum + Number(entry.amount || 0), 0);
    return {
      totalIncome,
      totalExpenses,
      netBalance: totalIncome - totalExpenses,
    };
  }, [financeEntries]);

  const handleSave = async () => {
    if (!category || !amount) {
      Alert.alert('Incomplete details', 'Please choose category and enter amount.');
      return;
    }

    const payload = {
      type: entryType.toLowerCase(),
      category,
      amount: Number(amount),
      paymentMethod,
      date: entryDate.toISOString().split('T')[0],
      description: description.trim(),
    };

    if (editingId) {
      await updateFinanceEntry(editingId, payload);
    } else {
      await addFinanceEntry(payload);
    }

    resetForm();
    Alert.alert('Saved Successfully', editingId ? 'Entry updated successfully.' : 'Entry added successfully.');
  };

  const handleEdit = (entry) => {
    setActiveTab('Add Entry');
    setEditingId(entry.id);
    setEntryType(entry.type === 'income' ? 'Income' : 'Expense');
    setCategory(entry.category || '');
    setAmount(String(entry.amount || ''));
    setPaymentMethod(entry.paymentMethod || 'Cash');
    setEntryDate(entry.date ? new Date(entry.date) : new Date());
    setDescription(entry.description || '');
  };

  const resetForm = () => {
    setEditingId('');
    setEntryType('Expense');
    setCategory('');
    setAmount('');
    setPaymentMethod('Cash');
    setEntryDate(new Date());
    setDescription('');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <AppHeader title="Income / Expenses" />

      {showDatePicker ? (
        <DateTimePicker
          mode="date"
          value={entryDate}
          onChange={(_, value) => {
            setShowDatePicker(false);
            if (value) {
              setEntryDate(value);
            }
          }}
        />
      ) : null}

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.tabRow}>
          {TABS.map((tab) => {
            const active = activeTab === tab;
            return (
              <Pressable key={tab} onPress={() => setActiveTab(tab)} style={[styles.tabButton, active && styles.activeTabButton]}>
                <Text style={[styles.tabText, active && styles.activeTabText]}>{tab}</Text>
              </Pressable>
            );
          })}
        </View>

        {activeTab === 'Add Entry' ? (
          <>
            <View style={styles.typeRow}>
              {TYPE_OPTIONS.map((option) => {
                const active = entryType === option;
                return (
                  <Pressable
                    key={option}
                    onPress={() => setEntryType(option)}
                    style={[
                      styles.typeButton,
                      active && (option === 'Expense' ? styles.expenseActive : styles.incomeActive),
                    ]}>
                    <Text style={[styles.typeText, active && styles.typeTextActive]}>{option}</Text>
                  </Pressable>
                );
              })}
            </View>

            <SelectField
              label="Category"
              placeholder="Select Category"
              value={category}
              selectedLabel={category}
              visible={showCategoryPicker}
              onOpen={() => setShowCategoryPicker(true)}
              onClose={() => setShowCategoryPicker(false)}
              onSelect={setCategory}
              options={CATEGORY_OPTIONS.map((item) => ({ label: item, value: item }))}
            />

            <Text style={styles.label}>Amount</Text>
            <TextInput
              keyboardType="numeric"
              onChangeText={setAmount}
              placeholder="0.00"
              placeholderTextColor="#9aa3b4"
              style={styles.input}
              value={amount}
            />

            <SelectField
              label="Payment Method"
              placeholder="Select payment method"
              value={paymentMethod}
              selectedLabel={paymentMethod}
              visible={showPaymentPicker}
              onOpen={() => setShowPaymentPicker(true)}
              onClose={() => setShowPaymentPicker(false)}
              onSelect={setPaymentMethod}
              options={PAYMENT_OPTIONS.map((item) => ({ label: item, value: item }))}
            />

            <Text style={styles.label}>Date</Text>
            <Pressable onPress={() => setShowDatePicker(true)} style={styles.input}>
              <Text style={styles.inputText}>{entryDate.toLocaleDateString('en-GB')}</Text>
              <Ionicons color="#7d8596" name="chevron-down" size={18} />
            </Pressable>

            <Text style={styles.label}>Description</Text>
            <TextInput
              multiline
              numberOfLines={4}
              onChangeText={setDescription}
              placeholder="Add a note..."
              placeholderTextColor="#9aa3b4"
              style={[styles.input, styles.textArea]}
              textAlignVertical="top"
              value={description}
            />

            <View style={styles.footerActions}>
              <Pressable onPress={resetForm} style={styles.cancelButton}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSave} style={styles.saveButton}>
                <Text style={styles.saveButtonText}>{editingId ? 'Update' : 'Save'}</Text>
              </Pressable>
            </View>
          </>
        ) : null}

        {activeTab === 'View All' ? (
          <>
            <View style={styles.filterCard}>
              <View style={styles.filterRow}>
                <SelectField
                  label=""
                  placeholder="All Types"
                  value={viewTypeFilter}
                  selectedLabel={viewTypeFilter}
                  visible={showViewTypePicker}
                  onOpen={() => setShowViewTypePicker(true)}
                  onClose={() => setShowViewTypePicker(false)}
                  onSelect={setViewTypeFilter}
                  options={[
                    { label: 'All Types', value: '' },
                    { label: 'Income', value: 'Income' },
                    { label: 'Expense', value: 'Expense' },
                  ]}
                />
              </View>
              <SelectField
                label=""
                placeholder="All Categories"
                value={viewCategoryFilter}
                selectedLabel={viewCategoryFilter}
                visible={showViewCategoryPicker}
                onOpen={() => setShowViewCategoryPicker(true)}
                onClose={() => setShowViewCategoryPicker(false)}
                onSelect={setViewCategoryFilter}
                options={[{ label: 'All Categories', value: '' }, ...CATEGORY_OPTIONS.map((item) => ({ label: item, value: item }))]}
              />
            </View>

            {filteredEntries.map((entry) => (
              <View
                key={entry.id}
                style={[
                  styles.entryCard,
                  entry.type === 'income' ? styles.incomeBorder : styles.expenseBorder,
                ]}>
                <View style={styles.entryTop}>
                  <View style={styles.entryInfo}>
                    <Text style={styles.entryTitle}>{entry.category}</Text>
                    <Text style={styles.entryDate}>{entry.date}</Text>
                    <Text style={styles.entryDescription}>{entry.description || 'No description'}</Text>
                  </View>
                  <Text style={[styles.entryAmount, entry.type === 'income' ? styles.incomeText : styles.expenseText]}>
                    {entry.type === 'income' ? '₹' : '₹'}
                    {Number(entry.amount || 0).toFixed(2)}
                  </Text>
                </View>

                <View style={styles.entryFooter}>
                  <Text style={styles.entryMethod}>{entry.paymentMethod}</Text>
                  <View style={styles.entryActions}>
                    <Pressable onPress={() => handleEdit(entry)} style={styles.iconAction}>
                      <Ionicons color="#4184ff" name="create-outline" size={18} />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        Alert.alert('Delete Entry', 'Do you want to delete this entry?', [
                          { text: 'Cancel', style: 'cancel' },
                          { text: 'Delete', style: 'destructive', onPress: () => deleteFinanceEntry(entry.id) },
                        ])
                      }
                      style={styles.iconAction}>
                      <Ionicons color="#dc6b6b" name="trash-outline" size={18} />
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </>
        ) : null}

        {activeTab === 'Reports' ? (
          <>
            <View style={styles.summaryBoxIncome}>
              <Text style={styles.summaryLabel}>Total Income</Text>
              <Text style={styles.summaryValue}>₹{reportSummary.totalIncome.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryBoxExpense}>
              <Text style={styles.summaryLabel}>Total Expenses</Text>
              <Text style={styles.summaryValue}>₹{reportSummary.totalExpenses.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryBoxBalance}>
              <Text style={styles.summaryLabel}>Net Balance</Text>
              <Text style={styles.summaryValue}>₹{reportSummary.netBalance.toFixed(2)}</Text>
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  content: { padding: 12, paddingBottom: 32 },
  tabRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  tabButton: {
    alignItems: 'center',
    backgroundColor: '#f6f7fb',
    borderRadius: 8,
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
  },
  activeTabButton: { backgroundColor: '#5146df' },
  tabText: { color: '#202939', fontSize: 16, fontWeight: '700' },
  activeTabText: { color: '#ffffff' },
  typeRow: { flexDirection: 'row', gap: 12, marginBottom: 14 },
  typeButton: {
    alignItems: 'center',
    backgroundColor: '#f1f3f8',
    borderRadius: 8,
    flex: 1,
    justifyContent: 'center',
    minHeight: 46,
  },
  expenseActive: { backgroundColor: '#eb2f2f' },
  incomeActive: { backgroundColor: '#dfeef8' },
  typeText: { color: '#1f2937', fontSize: 16, fontWeight: '700' },
  typeTextActive: { color: '#ffffff' },
  label: { color: '#4b5563', fontSize: 14, fontWeight: '700', marginBottom: 8 },
  input: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#e5e7eb',
    borderRadius: 10,
    borderWidth: 1,
    color: '#1f2937',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
    minHeight: 48,
    paddingHorizontal: 14,
  },
  inputText: { color: '#1f2937', fontSize: 15 },
  textArea: { minHeight: 110, paddingTop: 14 },
  footerActions: { flexDirection: 'row', gap: 12, marginTop: 10 },
  cancelButton: {
    alignItems: 'center',
    backgroundColor: '#eceff5',
    borderRadius: 10,
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
  },
  cancelButtonText: { color: '#111827', fontSize: 16, fontWeight: '800' },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    flex: 1,
    minHeight: 48,
    justifyContent: 'center',
  },
  saveButtonText: { color: '#ffffff', fontSize: 16, fontWeight: '800' },
  filterCard: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
    padding: 12,
  },
  filterRow: { marginBottom: 8 },
  entryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
    padding: 14,
  },
  incomeBorder: { borderColor: '#4ade80' },
  expenseBorder: { borderColor: '#f87171' },
  entryTop: { flexDirection: 'row', justifyContent: 'space-between' },
  entryInfo: { flex: 1, paddingRight: 12 },
  entryTitle: { color: '#1f2937', fontSize: 18, fontWeight: '800' },
  entryDate: { color: '#6b7280', fontSize: 13, marginTop: 2 },
  entryDescription: { color: '#4b5563', fontSize: 14, marginTop: 8 },
  entryAmount: { fontSize: 18, fontWeight: '900' },
  incomeText: { color: '#16a34a' },
  expenseText: { color: '#dc2626' },
  entryFooter: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  entryMethod: { color: '#6b7280', fontSize: 13 },
  entryActions: { flexDirection: 'row', gap: 12 },
  iconAction: { padding: 2 },
  summaryBoxIncome: {
    backgroundColor: '#dcfce7',
    borderRadius: 12,
    marginBottom: 12,
    padding: 22,
  },
  summaryBoxExpense: {
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    marginBottom: 12,
    padding: 22,
  },
  summaryBoxBalance: {
    backgroundColor: '#dbeafe',
    borderRadius: 12,
    marginBottom: 12,
    padding: 22,
  },
  summaryLabel: { color: '#374151', fontSize: 16, fontWeight: '700', textAlign: 'center' },
  summaryValue: { color: '#2563eb', fontSize: 26, fontWeight: '900', marginTop: 8, textAlign: 'center' },
});
