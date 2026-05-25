import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { SelectField } from '@/src/components/select-field';
import { SuccessModal } from '@/src/components/success-modal';
import { useAuth } from '@/src/context/auth-context';

export default function ScheduleClassesScreen() {
  const { currentUser, batches, schedules, staff, saveSchedule, deleteSchedule } = useAuth();
  const isAdmin = currentUser?.role === 'admin';
  const activeBatches = useMemo(() => batches.filter((batch) => batch.isActive), [batches]);
  const activeStaff = useMemo(() => staff.filter((item) => item.isActive !== false), [staff]);

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [entries, setEntries] = useState([]);
  const [isManaging, setIsManaging] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showBatchPicker, setShowBatchPicker] = useState(false);
  const [teacherPickerIndex, setTeacherPickerIndex] = useState(null);
  const [timePickerState, setTimePickerState] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);

  const { local: dateKey, utc: utcDateKey } = getDateKeys(selectedDate);
  const selectedBatch = activeBatches.find((batch) => batch.id === selectedBatchId);
  const schedulesForSelectedDate = useMemo(
    () =>
      schedules
        .filter((schedule) => schedule?.dateKey === dateKey || schedule?.dateKey === utcDateKey)
        .sort((left, right) => String(left.batchName || '').localeCompare(String(right.batchName || ''))),
    [dateKey, schedules]
  );

  const existingSchedule = schedules.find(
    (schedule) =>
      (schedule.dateKey === dateKey || schedule.dateKey === utcDateKey) &&
      schedule.batchId === selectedBatchId
  );

  useEffect(() => {
    if (!isManaging || !selectedBatchId) {
      return;
    }

    if (existingSchedule?.entries?.length) {
      setEntries(prepareEntries(existingSchedule.entries));
      return;
    }

    setEntries([createEntry('class', 1)]);
  }, [existingSchedule, isManaging, selectedBatchId]);

  const handleManageSchedule = () => {
    setIsManaging(true);
  };

  const handleEditSchedule = (schedule) => {
    setSelectedBatchId(schedule.batchId);
    setEntries(prepareEntries(schedule.entries));
    setIsManaging(true);
  };

  const handleDeleteSchedule = (schedule) => {
    Alert.alert(
      'Delete schedule',
      `Delete the saved schedule for ${schedule.batchName || 'this batch'} on ${formatDateLabel(selectedDate)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteSchedule({
              dateKey: schedule.dateKey,
              batchId: schedule.batchId,
              scheduleId: schedule.id,
            });

            if (selectedBatchId === schedule.batchId) {
              setSelectedBatchId('');
              setEntries([]);
              setIsManaging(false);
            }
          },
        },
      ]
    );
  };

  const updateEntry = (entryId, key, value) => {
    setEntries((current) =>
      current.map((entry) => (entry.id === entryId ? { ...entry, [key]: value } : entry))
    );
  };

  const addClassEntry = () => {
    setEntries((current) => [...current, createEntry('class', current.length + 1)]);
  };

  const addBreakEntry = () => {
    setEntries((current) => [...current, createEntry('break', current.length + 1)]);
  };

  const removeEntry = (entryId) => {
    setEntries((current) => current.filter((entry) => entry.id !== entryId));
  };

  const handleTimeChange = (_event, pickedTime) => {
    const state = timePickerState;
    setTimePickerState(null);

    if (!state || !pickedTime) {
      return;
    }

    updateEntry(state.entryId, state.field, formatTimeValue(pickedTime));
  };

  const handleSave = async () => {
    if (!selectedBatchId) {
      Alert.alert('Select batch', 'Please select a batch first.');
      return;
    }

    const hasInvalidClass = entries.some(
      (entry) =>
        entry.type === 'class' &&
        (!entry.subject.trim() || !entry.startTime || !entry.endTime)
    );

    const hasInvalidBreak = entries.some(
      (entry) => entry.type === 'break' && (!entry.startTime || !entry.endTime)
    );

    if (!entries.length || hasInvalidClass || hasInvalidBreak) {
      Alert.alert(
        'Incomplete schedule',
        'Please complete subject and time for every class and time for every break.'
      );
      return;
    }

    await saveSchedule({
      dateKey,
      batchId: selectedBatchId,
      batchName: selectedBatch?.name || '',
      entries: entries.map((entry) => ({
        ...entry,
        order: entries.findIndex((item) => item.id === entry.id) + 1,
      })),
    });

    setShowSuccess(true);
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <SuccessModal
        visible={showSuccess}
        title="Schedule Saved Successfully"
        subtitle="The daily timetable is now available for the selected batch and assigned teacher."
        onConfirm={() => {
          setShowSuccess(false);
          router.back();
        }}
      />

      {showDatePicker ? (
        <DateTimePicker
          mode="date"
          value={selectedDate}
          onChange={(_event, value) => {
            setShowDatePicker(false);
            if (value) {
              setSelectedDate(value);
              setIsManaging(false);
              setEntries([]);
            }
          }}
        />
      ) : null}

      {timePickerState ? (
        <DateTimePicker
          mode="time"
          value={parseTimeValue(timePickerState.value)}
          onChange={handleTimeChange}
        />
      ) : null}

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={28} />
        </Pressable>
        <Text style={styles.headerTitle}>Schedule Classes</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Select Date</Text>
          <Pressable onPress={() => setShowDatePicker(true)} style={styles.selectorBox}>
            <Text style={styles.selectorText}>{formatDateLabel(selectedDate)}</Text>
            <Ionicons color="#7d8596" name="chevron-down" size={18} />
          </Pressable>
        </View>

        {!isManaging ? (
          <>
            {isAdmin ? (
              <Pressable onPress={handleManageSchedule} style={styles.manageButton}>
                <Text style={styles.manageButtonText}>Manage Schedule</Text>
              </Pressable>
            ) : null}

            {schedulesForSelectedDate.length ? (
              <View style={styles.savedSection}>
                <Text style={styles.savedSectionTitle}>Scheduled Classes</Text>
                {schedulesForSelectedDate.map((schedule) => (
                  <View key={schedule.id || `${schedule.dateKey}_${schedule.batchId}`} style={styles.savedCard}>
                    <View style={styles.savedCardTop}>
                      <View style={styles.savedCardInfo}>
                        <Text style={styles.savedBatchName}>{schedule.batchName || 'Unnamed Batch'}</Text>
                        <Text style={styles.savedMeta}>
                          {Array.isArray(schedule.entries) ? schedule.entries.length : 0} item
                          {Array.isArray(schedule.entries) && schedule.entries.length === 1 ? '' : 's'}
                        </Text>
                      </View>
                      <View style={styles.savedBadge}>
                        <Text style={styles.savedBadgeText}>Saved</Text>
                      </View>
                    </View>

                    <View style={styles.savedPreviewList}>
                      {(schedule.entries || []).slice(0, 3).map((entry, index) => (
                        <Text key={entry.id || `${schedule.batchId}-entry-${index}`} style={styles.savedPreviewText}>
                          {entry.type === 'break'
                            ? `Break • ${entry.startTime || '--'} - ${entry.endTime || '--'}`
                            : `${entry.subject || 'Class'} • ${entry.startTime || '--'} - ${entry.endTime || '--'}`}
                        </Text>
                      ))}
                      {(schedule.entries || []).length > 3 ? (
                        <Text style={styles.savedPreviewMore}>
                          +{schedule.entries.length - 3} more items
                        </Text>
                      ) : null}
                    </View>

                    {isAdmin ? (
                      <View style={styles.savedActionRow}>
                        <Pressable onPress={() => handleEditSchedule(schedule)} style={styles.savedEditButton}>
                          <Ionicons color="#4f46e5" name="create-outline" size={16} />
                          <Text style={styles.savedEditText}>Edit</Text>
                        </Pressable>
                        <Pressable onPress={() => handleDeleteSchedule(schedule)} style={styles.savedDeleteButton}>
                          <Ionicons color="#dc2626" name="trash-outline" size={16} />
                          <Text style={styles.savedDeleteText}>Delete</Text>
                        </Pressable>
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.emptyStateCard}>
                <Text style={styles.emptyStateTitle}>No saved schedule for this date</Text>
                <Text style={styles.emptyStateSubtitle}>
                  Create a timetable and it will appear here with edit and delete options.
                </Text>
              </View>
            )}
          </>
        ) : null}

        {isManaging ? (
          <>
            <SelectField
              label="Batch"
              placeholder="Select a Batch"
              value={selectedBatchId}
              selectedLabel={selectedBatch?.name}
              visible={showBatchPicker}
              onOpen={() => setShowBatchPicker(true)}
              onClose={() => setShowBatchPicker(false)}
              onSelect={(value) => setSelectedBatchId(value)}
              options={activeBatches.map((batch) => ({ label: batch.name, value: batch.id }))}
            />

            {!existingSchedule ? (
              <Text style={styles.warningText}>No saved schedule found. Create a new one below.</Text>
            ) : (
              <Text style={styles.warningText}>Loaded saved schedule for this batch and date.</Text>
            )}

            {entries.map((entry, index) => {
              const selectedTeacher = activeStaff.find((item) => item.id === entry.teacherId);

              return (
                <View key={entry.id} style={styles.entryCard}>
                  <View style={styles.entryHeader}>
                    <Text style={styles.entryTitle}>
                      {entry.type === 'break' ? `Break ${index + 1}` : `Class ${index + 1}`}
                    </Text>
                    <Pressable onPress={() => removeEntry(entry.id)} style={styles.deleteButton}>
                      <Ionicons color="#dc6b6b" name="trash-outline" size={18} />
                    </Pressable>
                  </View>

                  {entry.type === 'class' ? (
                    <>
                      <TextInput
                        placeholder="Subject"
                        placeholderTextColor="#a1a8b8"
                        style={styles.input}
                        value={entry.subject}
                        onChangeText={(value) => updateEntry(entry.id, 'subject', value)}
                      />

                      <SelectField
                        label="Teacher (Optional)"
                        placeholder="Select Teacher"
                        value={entry.teacherId}
                        selectedLabel={selectedTeacher?.name || (entry.teacherId === 'manual' ? entry.teacherName : '')}
                        visible={teacherPickerIndex === index}
                        onOpen={() => setTeacherPickerIndex(index)}
                        onClose={() => setTeacherPickerIndex(null)}
                        onSelect={(value) => {
                          if (value === 'manual') {
                            updateEntry(entry.id, 'teacherId', 'manual');
                            return;
                          }

                          const teacher = activeStaff.find((item) => item.id === value);
                          updateEntry(entry.id, 'teacherId', value);
                          updateEntry(entry.id, 'teacherName', teacher?.name || '');
                        }}
                        options={[
                          { label: 'No Teacher Assigned', value: '' },
                          { label: 'Enter Manually', value: 'manual' },
                          ...activeStaff.map((item) => ({ label: item.name, value: item.id })),
                        ]}
                      />

                      {entry.teacherId === 'manual' ? (
                        <TextInput
                          placeholder="Teacher name (optional)"
                          placeholderTextColor="#a1a8b8"
                          style={styles.input}
                          value={entry.teacherName}
                          onChangeText={(value) => updateEntry(entry.id, 'teacherName', value)}
                        />
                      ) : null}
                    </>
                  ) : null}

                  <View style={styles.timeRow}>
                    <Pressable
                      onPress={() =>
                        setTimePickerState({
                          entryId: entry.id,
                          field: 'startTime',
                          value: entry.startTime,
                        })
                      }
                      style={styles.timeBox}>
                      <Text style={styles.timeText}>{entry.startTime || 'Start'}</Text>
                      <Ionicons color="#7d8596" name="chevron-down" size={16} />
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        setTimePickerState({
                          entryId: entry.id,
                          field: 'endTime',
                          value: entry.endTime,
                        })
                      }
                      style={styles.timeBox}>
                      <Text style={styles.timeText}>{entry.endTime || 'End'}</Text>
                      <Ionicons color="#7d8596" name="chevron-down" size={16} />
                    </Pressable>
                  </View>
                </View>
              );
            })}

            <View style={styles.buttonRow}>
              <Pressable onPress={addClassEntry} style={styles.classButton}>
                <Ionicons color="#ffffff" name="add" size={18} />
                <Text style={styles.actionButtonText}>Class</Text>
              </Pressable>
              <Pressable onPress={addBreakEntry} style={styles.breakButton}>
                <Ionicons color="#ffffff" name="time-outline" size={16} />
                <Text style={styles.actionButtonText}>Break</Text>
              </Pressable>
            </View>

            <View style={styles.footerRow}>
              <Pressable
                onPress={() => {
                  setIsManaging(false);
                  setEntries([]);
                }}
                style={styles.cancelButton}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={handleSave} style={styles.saveButton}>
                <Text style={styles.saveButtonText}>
                  {existingSchedule ? 'Update Schedule' : 'Save Schedule'}
                </Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function createEntry(type, order) {
  return {
    id: `${type}-${Date.now()}-${order}`,
    type,
    subject: '',
    teacherId: '',
    teacherName: '',
    startTime: '',
    endTime: '',
  };
}

function prepareEntries(entries) {
  if (!Array.isArray(entries) || !entries.length) {
    return [createEntry('class', 1)];
  }

  return entries.map((entry, index) => ({
    id: entry?.id || `${entry?.type || 'class'}-${Date.now()}-${index + 1}`,
    type: entry?.type || 'class',
    subject: entry?.subject || '',
    teacherId: entry?.teacherId || '',
    teacherName: entry?.teacherName || '',
    startTime: entry?.startTime || '',
    endTime: entry?.endTime || '',
  }));
}

function formatDateKeyLocal(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateKeys(date) {
  return {
    local: formatDateKeyLocal(date),
    utc: date.toISOString().split('T')[0],
  };
}

function formatDateLabel(date) {
  return date.toLocaleDateString('en-GB');
}

function formatTimeValue(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function parseTimeValue(time) {
  const base = new Date();
  if (!time) {
    return base;
  }

  const [hours, minutes] = time.split(':').map(Number);
  base.setHours(hours || 0, minutes || 0, 0, 0);
  return base;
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
  card: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    padding: 14,
    shadowColor: '#8f95b2',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
  },
  fieldLabel: {
    color: '#5f6c83',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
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
  manageButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    justifyContent: 'center',
    marginBottom: 16,
    minHeight: 50,
  },
  manageButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  savedSection: {
    marginBottom: 16,
  },
  savedSectionTitle: {
    color: '#111827',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 12,
  },
  savedCard: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderLeftColor: '#5146df',
    borderLeftWidth: 4,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
    padding: 14,
    shadowColor: '#8f95b2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  savedCardTop: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  savedCardInfo: {
    flex: 1,
    paddingRight: 8,
  },
  savedBatchName: {
    color: '#111827',
    fontSize: 17,
    fontWeight: '800',
  },
  savedMeta: {
    color: '#6b7280',
    fontSize: 13,
    marginTop: 4,
  },
  savedBadge: {
    backgroundColor: '#e0f2fe',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  savedBadgeText: {
    color: '#0369a1',
    fontSize: 12,
    fontWeight: '800',
  },
  savedPreviewList: {
    gap: 6,
    marginBottom: 14,
  },
  savedPreviewText: {
    color: '#374151',
    fontSize: 13,
  },
  savedPreviewMore: {
    color: '#4f46e5',
    fontSize: 13,
    fontWeight: '700',
  },
  savedActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  savedEditButton: {
    alignItems: 'center',
    backgroundColor: '#eef2ff',
    borderRadius: 12,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 42,
  },
  savedEditText: {
    color: '#4f46e5',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 6,
  },
  savedDeleteButton: {
    alignItems: 'center',
    backgroundColor: '#fee2e2',
    borderRadius: 12,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 42,
  },
  savedDeleteText: {
    color: '#dc2626',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 6,
  },
  emptyStateCard: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    padding: 20,
  },
  emptyStateTitle: {
    color: '#111827',
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  warningText: {
    color: '#dc5f5f',
    fontSize: 14,
    marginBottom: 12,
  },
  entryCard: {
    backgroundColor: '#ffffff',
    borderColor: '#eceff5',
    borderLeftColor: '#5146df',
    borderLeftWidth: 4,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 16,
    padding: 14,
    shadowColor: '#8f95b2',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  entryHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  entryTitle: {
    color: '#1f2937',
    fontSize: 18,
    fontWeight: '800',
  },
  deleteButton: {
    padding: 4,
  },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#d7dbea',
    borderRadius: 12,
    borderWidth: 1,
    color: '#1f2937',
    fontSize: 15,
    marginBottom: 14,
    minHeight: 46,
    paddingHorizontal: 14,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timeBox: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderColor: '#d7dbea',
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: 46,
    paddingHorizontal: 12,
  },
  timeText: {
    color: '#1f2937',
    fontSize: 15,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  classButton: {
    alignItems: 'center',
    backgroundColor: '#4184ff',
    borderRadius: 10,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 46,
  },
  breakButton: {
    alignItems: 'center',
    backgroundColor: '#f6be00',
    borderRadius: 10,
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    minHeight: 46,
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 6,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  cancelButton: {
    alignItems: 'center',
    backgroundColor: '#eceff5',
    borderRadius: 10,
    flex: 1,
    justifyContent: 'center',
    minHeight: 46,
  },
  cancelButtonText: {
    color: '#4b5563',
    fontSize: 15,
    fontWeight: '700',
  },
  saveButton: {
    alignItems: 'center',
    backgroundColor: '#5146df',
    borderRadius: 10,
    flex: 1,
    justifyContent: 'center',
    minHeight: 46,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
