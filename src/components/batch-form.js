import { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const DEFAULT_FORM = {
  name: '',
  location: '',
  teacher: '',
  time: '',
  fee: '',
  feeType: 'Monthly',
  maxSlots: '',
  isActive: true,
  days: ['Mon', 'Wed', 'Fri'],
};

export function BatchForm({
  mode = 'create',
  initialValues,
  submitLabel,
  submitBusyLabel,
  successTitle,
  successSubtitle,
  onSubmit,
  onSuccessConfirm,
}) {
  const seededValues = useMemo(
    () => ({
      ...DEFAULT_FORM,
      ...initialValues,
      fee:
        initialValues?.fee ??
        (initialValues?.batchFeeAmount != null ? String(initialValues.batchFeeAmount) : ''),
      feeType: initialValues?.feeType || initialValues?.batchFeeType || 'Monthly',
      maxSlots:
        initialValues?.maxSlots != null ? String(initialValues.maxSlots) : DEFAULT_FORM.maxSlots,
      days: initialValues?.days?.length ? initialValues.days : DEFAULT_FORM.days,
      isActive: initialValues?.isActive ?? true,
    }),
    [initialValues]
  );

  const [formValues, setFormValues] = useState(seededValues);
  const [selectedDays, setSelectedDays] = useState(seededValues.days);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const updateField = (key, value) => {
    setFormValues((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const toggleDay = (day) => {
    setSelectedDays((current) =>
      current.includes(day) ? current.filter((item) => item !== day) : [...current, day]
    );
  };

  const openTimePicker = () => {
    setShowTimePicker(true);
  };

  const handleTimeChange = (_event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowTimePicker(false);
    }

    if (!selectedDate) {
      return;
    }

    updateField('time', formatTime(selectedDate));
  };

  const handleSubmit = async () => {
    const requiredFields = ['name', 'location', 'teacher', 'time', 'maxSlots'];
    const missingField = requiredFields.find((field) => !String(formValues[field] || '').trim());

    if (missingField) {
      Alert.alert('Missing fields', 'Please fill all required batch details.');
      return { ok: false };
    }

    try {
      setIsSubmitting(true);

      await onSubmit({
        name: formValues.name,
        location: formValues.location,
        teacher: formValues.teacher,
        time: formValues.time,
        days: selectedDays.length ? selectedDays : ['Mon'],
        maxSlots: Number(formValues.maxSlots) || 30,
        batchFeeAmount: Number(formValues.fee) || 0,
        batchFeeType: formValues.feeType,
        isActive: formValues.isActive,
      });

      setShowSuccessModal(true);
      return { ok: true };
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        animationType="fade"
        onRequestClose={() => setShowSuccessModal(false)}
        transparent
        visible={showSuccessModal}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <Ionicons color="#ffffff" name="checkmark" size={26} />
            </View>
            <Text style={styles.modalTitle}>{successTitle}</Text>
            <Text style={styles.modalSubtitle}>{successSubtitle}</Text>
            <Pressable
              onPress={() => {
                setShowSuccessModal(false);
                onSuccessConfirm();
              }}
              style={styles.modalButton}>
              <Text style={styles.modalButtonText}>OK</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {showTimePicker ? (
        <DateTimePicker
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          mode="time"
          onChange={handleTimeChange}
          value={parseTime(formValues.time)}
        />
      ) : null}

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {mode === 'edit' ? (
          <View style={styles.statusCard}>
            <Text style={styles.statusLabel}>Batch Status</Text>
            <View style={styles.statusToggleWrap}>
              <Text style={[styles.statusText, formValues.isActive ? styles.statusTextActive : styles.statusTextInactive]}>
                {formValues.isActive ? 'Active' : 'Inactive'}
              </Text>
              <Switch
                onValueChange={(value) => updateField('isActive', value)}
                thumbColor="#ffffff"
                trackColor={{ false: '#d8dde8', true: '#5146df' }}
                value={formValues.isActive}
              />
            </View>
          </View>
        ) : null}

        <Field
          label="Batch Name"
          onChangeText={(value) => updateField('name', value)}
          value={formValues.name}
        />
        <Field
          label="Batch Location"
          onChangeText={(value) => updateField('location', value)}
          value={formValues.location}
        />
        <Field
          label="Batch Teacher"
          onChangeText={(value) => updateField('teacher', value)}
          value={formValues.teacher}
        />
        <Field
          isPressable
          label="Batch Time"
          onPress={openTimePicker}
          placeholder="Select time"
          rightIcon={<Ionicons color="#99a0af" name="time-outline" size={24} />}
          value={formValues.time}
        />

        <Text style={styles.fieldLabel}>Batch Fee (Optional)</Text>
        <View style={styles.feeRow}>
          <View style={styles.feeInputWrap}>
            <Text style={styles.currency}>Rs</Text>
            <TextInput
              keyboardType="numeric"
              onChangeText={(value) => updateField('fee', value)}
              placeholder="e.g. 500"
              placeholderTextColor="#a1a8b8"
              style={styles.input}
              value={formValues.fee}
            />
          </View>

          <View style={styles.radioWrap}>
            {['Monthly', 'Yearly'].map((option) => (
              <Pressable
                key={option}
                onPress={() => updateField('feeType', option)}
                style={styles.radioOption}>
                <View style={[styles.radioOuter, formValues.feeType === option && styles.radioOuterActive]}>
                  {formValues.feeType === option ? <View style={styles.radioInner} /> : null}
                </View>
                <Text style={styles.radioLabel}>{option}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Text style={styles.fieldLabel}>Batch Days</Text>
        <View style={styles.daysRow}>
          {DAYS.map((day) => {
            const selected = selectedDays.includes(day);

            return (
              <Pressable
                key={day}
                onPress={() => toggleDay(day)}
                style={[styles.dayChip, selected && styles.dayChipActive]}>
                <Text style={[styles.dayChipText, selected && styles.dayChipTextActive]}>{day}</Text>
              </Pressable>
            );
          })}
        </View>

        <Field
          keyboardType="numeric"
          label="Batch Maximum Slots"
          onChangeText={(value) => updateField('maxSlots', value)}
          value={formValues.maxSlots}
        />

        <Pressable onPress={handleSubmit} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>{isSubmitting ? submitBusyLabel : submitLabel}</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

function Field({ label, value, onChangeText, placeholder, keyboardType, rightIcon, isPressable, onPress }) {
  return (
    <View style={styles.fieldBlock}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.lineInputWrap}>
        {isPressable ? (
          <Pressable onPress={onPress} style={styles.pressableInput}>
            <Text style={[styles.pressableInputText, !value && styles.pressablePlaceholder]}>
              {value || placeholder}
            </Text>
          </Pressable>
        ) : (
          <TextInput
            keyboardType={keyboardType}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor="#a1a8b8"
            style={styles.lineInput}
            value={value}
          />
        )}
        {rightIcon}
      </View>
    </View>
  );
}

function parseTime(rawTime) {
  const now = new Date();

  if (!rawTime) {
    return now;
  }

  const match = /^(\d{1,2}):(\d{2})\s?(AM|PM)$/i.exec(rawTime.trim());

  if (!match) {
    return now;
  }

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3].toUpperCase();

  if (meridiem === 'PM' && hours < 12) {
    hours += 12;
  }

  if (meridiem === 'AM' && hours === 12) {
    hours = 0;
  }

  const parsed = new Date();
  parsed.setHours(hours, minutes, 0, 0);
  return parsed;
}

function formatTime(date) {
  let hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const suffix = hours >= 12 ? 'PM' : 'AM';

  hours %= 12;
  hours = hours || 12;

  return `${hours}:${minutes} ${suffix}`;
}

const styles = StyleSheet.create({
  modalOverlay: {
    alignItems: 'center',
    backgroundColor: 'rgba(18, 22, 38, 0.45)',
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingVertical: 28,
    shadowColor: '#1f2747',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
    width: '100%',
  },
  modalIconWrap: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 28,
    height: 56,
    justifyContent: 'center',
    marginBottom: 16,
    width: 56,
  },
  modalTitle: {
    color: '#1d2235',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  modalSubtitle: {
    color: '#6b7387',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
    textAlign: 'center',
  },
  modalButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 14,
    justifyContent: 'center',
    marginTop: 22,
    minHeight: 54,
    width: '100%',
  },
  modalButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  statusCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d8dde8',
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 26,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  statusLabel: {
    color: '#5b6373',
    fontSize: 16,
    fontWeight: '700',
  },
  statusToggleWrap: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  statusText: {
    fontSize: 16,
    fontWeight: '700',
    marginRight: 10,
  },
  statusTextActive: {
    color: '#26a65b',
  },
  statusTextInactive: {
    color: '#8a93a7',
  },
  fieldBlock: {
    marginBottom: 26,
  },
  fieldLabel: {
    color: '#5b6373',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  lineInputWrap: {
    alignItems: 'center',
    borderBottomColor: '#d8dde8',
    borderBottomWidth: 2,
    flexDirection: 'row',
    minHeight: 54,
  },
  lineInput: {
    color: '#1f2937',
    flex: 1,
    fontSize: 18,
    paddingVertical: 10,
  },
  pressableInput: {
    flex: 1,
    justifyContent: 'center',
    minHeight: 44,
  },
  pressableInputText: {
    color: '#1f2937',
    fontSize: 18,
  },
  pressablePlaceholder: {
    color: '#a1a8b8',
  },
  feeRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 26,
  },
  feeInputWrap: {
    alignItems: 'center',
    borderBottomColor: '#d8dde8',
    borderBottomWidth: 2,
    flex: 1,
    flexDirection: 'row',
    marginRight: 18,
    minHeight: 54,
  },
  currency: {
    color: '#5b6373',
    fontSize: 20,
    marginRight: 10,
  },
  input: {
    color: '#1f2937',
    flex: 1,
    fontSize: 18,
    paddingVertical: 10,
  },
  radioWrap: {
    flexDirection: 'row',
    gap: 14,
  },
  radioOption: {
    alignItems: 'center',
    flexDirection: 'row',
  },
  radioOuter: {
    alignItems: 'center',
    borderColor: '#cfd5e1',
    borderRadius: 10,
    borderWidth: 2,
    height: 20,
    justifyContent: 'center',
    width: 20,
  },
  radioOuterActive: {
    borderColor: '#5146df',
  },
  radioInner: {
    backgroundColor: '#5146df',
    borderRadius: 5,
    height: 10,
    width: 10,
  },
  radioLabel: {
    color: '#30384d',
    fontSize: 14,
    marginLeft: 8,
  },
  daysRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 26,
  },
  dayChip: {
    backgroundColor: '#ffffff',
    borderColor: '#d8dde8',
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  dayChipActive: {
    backgroundColor: '#5146df',
    borderColor: '#5146df',
  },
  dayChipText: {
    color: '#4b5563',
    fontSize: 14,
    fontWeight: '700',
  },
  dayChipTextActive: {
    color: '#ffffff',
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 10,
    minHeight: 70,
    shadowColor: '#5146df',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
});
