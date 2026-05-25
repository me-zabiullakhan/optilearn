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
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/src/context/auth-context';
import { db, isFirebaseConfigured } from '@/src/lib/firebase';
import { SelectField } from '@/src/components/select-field';

const EMPTY_FORM = {
  id: '',
  name: '',
  batchId: '',
  subject: '',
  date: new Date(),
  time: new Date(),
  maxMarks: '',
  passingMarks: '',
  description: '',
};

export default function CreateExamScreen() {
  const { currentUser, batches, students } = useAuth();
  const isLearner = currentUser?.role === 'student' || currentUser?.role === 'staff';
  const [studentTab, setStudentTab] = useState('Results');
  const [examTab, setExamTab] = useState('list');
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [showBatchPicker, setShowBatchPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [exams, setExams] = useState([]);
  const [expandedExamId, setExpandedExamId] = useState('');
  const [marksDraft, setMarksDraft] = useState({});
  const [examMarksFallback, setExamMarksFallback] = useState({});

  const activeBatches = useMemo(() => batches.filter((batch) => batch.isActive), [batches]);
  const selectedBatch = activeBatches.find((batch) => batch.id === formValues.batchId);
  const studentRecord = useMemo(
    () =>
      students.find((item) => {
        const profileKeys = [
          currentUser?.profile?.id,
          currentUser?.profile?.studentId,
          currentUser?.profile?.rollNumber,
        ].map(normalizeIdentity);
        const studentKeys = [item.id, item.studentId, item.rollNumber].map(normalizeIdentity);
        return studentKeys.some((key) => key && profileKeys.includes(key));
      }),
    [currentUser?.profile?.id, currentUser?.profile?.rollNumber, currentUser?.profile?.studentId, students]
  );

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
      setExams([]);
      return undefined;
    }

    const unsubscribe = onSnapshot(
      collection(db, 'academies', currentUser.academyId, 'exams'),
      (snap) => {
        const live = snap.docs
          .map((item) => ({ id: item.id, ...item.data() }))
          .sort((a, b) => toDate(b.date).getTime() - toDate(a.date).getTime());
        setExams(live);
      },
      () => setExams([])
    );

    return () => unsubscribe();
  }, [currentUser?.academyId]);

  const studentBatchIds = useMemo(() => {
    if (studentRecord?.batchIds?.length) {
      return studentRecord.batchIds;
    }
    if (currentUser?.profile?.batchIds?.length) {
      return currentUser.profile.batchIds;
    }
    const batchNames = studentRecord?.batches || currentUser?.profile?.batches || [];
    if (batchNames.length) {
      return batches.filter((batch) => batchNames.includes(batch.name)).map((batch) => batch.id);
    }
    return [];
  }, [batches, currentUser?.profile?.batchIds, currentUser?.profile?.batches, studentRecord?.batchIds, studentRecord?.batches]);
  const studentBatchNames = useMemo(
    () => [...(studentRecord?.batches || []), ...(currentUser?.profile?.batches || [])],
    [currentUser?.profile?.batches, studentRecord?.batches]
  );

  const studentExamEntries = useMemo(() => {
    if (!isLearner) {
      return [];
    }
    const now = new Date();
    return exams
      .filter(
        (exam) =>
          studentBatchIds.includes(exam.batchId) ||
          (!!exam.batchName && studentBatchNames.includes(exam.batchName))
      )
      .map((exam) => ({ ...exam, examDate: toDate(exam.date), isUpcoming: toDate(exam.date).getTime() >= now.getTime() }))
      .sort((a, b) => a.examDate.getTime() - b.examDate.getTime());
  }, [exams, isLearner, studentBatchIds, studentBatchNames]);

  const [studentMarks, setStudentMarks] = useState({});
  const learnerIdentityKeys = useMemo(
    () =>
      [currentUser?.profile?.id, currentUser?.profile?.studentId, currentUser?.profile?.rollNumber]
        .concat([studentRecord?.id, studentRecord?.studentId, studentRecord?.rollNumber])
        .map((item) => String(item || '').trim())
        .filter(Boolean),
    [
      currentUser?.profile?.id,
      currentUser?.profile?.rollNumber,
      currentUser?.profile?.studentId,
      studentRecord?.id,
      studentRecord?.rollNumber,
      studentRecord?.studentId,
    ]
  );
  useEffect(() => {
    if (!isLearner || !isFirebaseConfigured || !db || !currentUser?.academyId || !currentUser?.profile?.id) {
      setStudentMarks({});
      return undefined;
    }

    const unsubscribe = onSnapshot(
      collection(db, 'academies', currentUser.academyId, 'studentExamMarks'),
      (snapshot) => {
        const next = {};
        snapshot.docs.forEach((docItem) => {
          const data = docItem.data();
          if (matchesLearnerMark(data, learnerIdentityKeys)) {
            next[data.examId] = data;
          }
        });
        setStudentMarks(next);
      },
      () => setStudentMarks({})
    );

    return () => unsubscribe();
  }, [currentUser?.academyId, currentUser?.profile?.id, isLearner, learnerIdentityKeys]);

  useEffect(() => {
    if (!isLearner || !isFirebaseConfigured || !db || !currentUser?.academyId || !studentExamEntries.length) {
      setExamMarksFallback({});
      return undefined;
    }

    const next = {};
    const unsubscribers = studentExamEntries.map((exam) =>
      onSnapshot(
        collection(db, 'academies', currentUser.academyId, 'exams', exam.id, 'marks'),
        (snapshot) => {
          snapshot.docs.forEach((docItem) => {
            const mark = docItem.data();
            if (matchesLearnerMark(mark, learnerIdentityKeys)) {
              next[exam.id] = mark;
            }
          });
          setExamMarksFallback({ ...next });
        },
        () => {}
      )
    );

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [currentUser?.academyId, isLearner, learnerIdentityKeys, studentExamEntries]);

  const updateField = (key, value) => {
    setFormValues((current) => ({ ...current, [key]: value }));
  };

  const resetForm = () => {
    setFormValues(EMPTY_FORM);
    setExamTab('list');
  };

  const handleSave = async () => {
    if (!formValues.name.trim() || !formValues.batchId || !formValues.subject.trim() || !formValues.maxMarks.trim() || !formValues.passingMarks.trim()) {
      Alert.alert('Missing fields', 'Please fill all required exam details.');
      return;
    }

    const combinedDate = mergeDateAndTime(formValues.date, formValues.time);

    try {
      setIsSaving(true);
      const payload = {
        name: formValues.name.trim(),
        batchId: formValues.batchId,
        batchName: selectedBatch?.name || 'Unknown Batch',
        subject: formValues.subject.trim(),
        date: combinedDate.toISOString(),
        maxMarks: Number(formValues.maxMarks),
        passingMarks: Number(formValues.passingMarks),
        description: formValues.description.trim(),
        updatedAt: serverTimestamp(),
      };

      if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
        throw new Error('firebase-not-configured');
      }

      if (formValues.id) {
        await updateDoc(doc(db, 'academies', currentUser.academyId, 'exams', formValues.id), payload);
      } else {
        await addDoc(collection(db, 'academies', currentUser.academyId, 'exams'), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }

      Alert.alert('Saved', formValues.id ? 'Exam updated successfully.' : 'Exam created successfully.');
      resetForm();
    } catch (error) {
      Alert.alert('Save failed', error?.message || 'Unable to save exam right now.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (exam) => {
    const examDate = toDate(exam.date);
    setFormValues({
      id: exam.id,
      name: exam.name || '',
      batchId: exam.batchId || '',
      subject: exam.subject || '',
      date: examDate,
      time: examDate,
      maxMarks: String(exam.maxMarks || ''),
      passingMarks: String(exam.passingMarks || ''),
      description: exam.description || '',
    });
    setExamTab('form');
  };

  const handleDelete = (exam) => {
    Alert.alert('Delete exam', `Delete ${exam.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
              return;
            }
            const marksSnap = await getDocs(collection(db, 'academies', currentUser.academyId, 'exams', exam.id, 'marks'));
            await Promise.all(marksSnap.docs.map((item) => deleteDoc(item.ref)));
            await deleteDoc(doc(db, 'academies', currentUser.academyId, 'exams', exam.id));
          } catch (error) {
            Alert.alert('Delete failed', error?.message || 'Unable to delete exam.');
          }
        },
      },
    ]);
  };

  const batchStudents = useMemo(() => {
    const exam = exams.find((item) => item.id === expandedExamId);
    if (!exam) {
      return [];
    }
    return students.filter(
      (student) =>
        (Array.isArray(student.batchIds) && student.batchIds.includes(exam.batchId)) ||
        (Array.isArray(student.batches) && student.batches.includes(exam.batchName))
    );
  }, [expandedExamId, exams, students]);

  const openMarksEditor = async (examId) => {
    setExpandedExamId((current) => (current === examId ? '' : examId));
    if (expandedExamId === examId) {
      return;
    }

    try {
      if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
        return;
      }
      const marksSnap = await getDocs(collection(db, 'academies', currentUser.academyId, 'exams', examId, 'marks'));
      const draft = {};
      marksSnap.docs.forEach((item) => {
        draft[item.id] = String(item.data()?.obtainedMarks ?? '');
      });
      setMarksDraft((current) => ({ ...current, [examId]: draft }));
    } catch {}
  };

  const saveMarksForExam = async (exam) => {
    try {
      if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
        return;
      }
      if (!batchStudents.length) {
        Alert.alert('No students', 'No students found for this exam batch.');
        return;
      }
      const draft = marksDraft[exam.id] || {};
      const maxMarks = Number(exam.maxMarks || 0);
      const passingMarks = Number(exam.passingMarks || 0);
      const batchWriter = writeBatch(db);

      batchStudents.forEach((student) => {
        if (!student?.id) {
          return;
        }
        const obtainedRaw = draft[student.id];
        const parsed = Number(String(obtainedRaw ?? '').trim());
        const obtained = Number.isFinite(parsed) ? parsed : 0;
        const boundedObtained = Math.max(0, Math.min(obtained, maxMarks || obtained));
        const status = boundedObtained >= passingMarks ? 'Pass' : 'Fail';

        const examMarkRef = doc(db, 'academies', currentUser.academyId, 'exams', exam.id, 'marks', student.id);
        const studentMarkRef = doc(db, 'academies', currentUser.academyId, 'studentExamMarks', `${student.id}_${exam.id}`);

        batchWriter.set(examMarkRef, {
          studentId: student.id,
          studentName: student.name || '',
          studentRollNumber: student.rollNumber || student.studentId || '',
          obtainedMarks: boundedObtained,
          maxMarks,
          status,
          updatedAt: serverTimestamp(),
        });

        batchWriter.set(studentMarkRef, {
          examId: exam.id,
          examName: exam.name || '',
          subject: exam.subject || '',
          batchId: exam.batchId || '',
          batchName: exam.batchName || '',
          examDate: exam.date || '',
          studentId: student.id,
          studentLoginId: student.studentId || '',
          studentRollNumber: student.rollNumber || '',
          studentName: student.name || '',
          obtainedMarks: boundedObtained,
          maxMarks,
          passingMarks,
          status,
          updatedAt: serverTimestamp(),
        });
      });

      await batchWriter.commit();
      Alert.alert('Saved', 'Marks updated successfully.');
    } catch (error) {
      Alert.alert('Save failed', error?.message || 'Unable to save marks.');
    }
  };

  if (isLearner) {
    const visibleExams = studentExamEntries.filter((item) => (studentTab === 'Upcoming' ? item.isUpcoming : !item.isUpcoming));

    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons color="#ffffff" name="arrow-back" size={24} />
          </Pressable>
          <Text style={styles.headerTitle}>Exams</Text>
        </View>
        <View style={styles.content}>
          <View style={styles.tabRow}>
            {['Results', 'Upcoming'].map((tab) => {
              const active = studentTab === tab;
              return (
                <Pressable key={tab} onPress={() => setStudentTab(tab)} style={[styles.tabButton, active && styles.tabButtonActive]}>
                  <Text style={[styles.tabText, active && styles.tabTextActive]}>{tab}</Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView style={{ marginTop: 12 }}>
            {visibleExams.length ? (
              visibleExams.map((exam) => {
                const marks = studentMarks[exam.id] || examMarksFallback[exam.id];
                return (
                  <View key={exam.id} style={styles.examCard}>
                    <Text style={styles.examName}>{exam.name}</Text>
                    <Text style={styles.examMeta}>{exam.subject} | {exam.batchName}</Text>
                    <Text style={styles.examMeta}>{formatDate(toDate(exam.date))}</Text>
                    {studentTab === 'Results' ? (
                      <Text style={styles.resultText}>
                        {marks ? `Marks: ${marks.obtainedMarks}/${exam.maxMarks} (${marks.status || '-'})` : 'Result not published yet.'}
                      </Text>
                    ) : null}
                  </View>
                );
              })
            ) : (
              <View style={styles.emptyWrap}><Text style={styles.emptyText}>No {studentTab.toLowerCase()} exams found.</Text></View>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      {showDatePicker ? (
        <DateTimePicker
          mode="date"
          onChange={(_event, selectedDate) => {
            setShowDatePicker(false);
            if (selectedDate) {
              updateField('date', selectedDate);
            }
          }}
          value={formValues.date}
        />
      ) : null}

      {showTimePicker ? (
        <DateTimePicker
          mode="time"
          onChange={(_event, selectedTime) => {
            setShowTimePicker(false);
            if (selectedTime) {
              updateField('time', selectedTime);
            }
          }}
          value={formValues.time}
        />
      ) : null}

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons color="#ffffff" name="arrow-back" size={24} />
        </Pressable>
        <Text style={styles.headerTitle}>Manage Exams</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.tabRow}>
          <Pressable onPress={() => setExamTab('list')} style={[styles.tabButton, examTab === 'list' && styles.tabButtonActive]}>
            <Text style={[styles.tabText, examTab === 'list' && styles.tabTextActive]}>Exam List</Text>
          </Pressable>
          <Pressable onPress={() => setExamTab('form')} style={[styles.tabButton, examTab === 'form' && styles.tabButtonActive]}>
            <Text style={[styles.tabText, examTab === 'form' && styles.tabTextActive]}>{formValues.id ? 'Edit Exam' : 'Create Exam'}</Text>
          </Pressable>
        </View>

        {examTab === 'form' ? (
          <ScrollView contentContainerStyle={{ paddingTop: 14, paddingBottom: 20 }}>
            <TextInput onChangeText={(value) => updateField('name', value)} placeholder="Exam Name" placeholderTextColor="#a1a8b8" style={styles.input} value={formValues.name} />

            <SelectField
              label="Batch / Class"
              onClose={() => setShowBatchPicker(false)}
              onOpen={() => setShowBatchPicker(true)}
              onSelect={(value) => updateField('batchId', value)}
              options={activeBatches.map((batch) => ({ label: batch.name, value: batch.id }))}
              placeholder="Select a batch"
              selectedLabel={selectedBatch?.name}
              value={formValues.batchId}
              visible={showBatchPicker}
            />

            <TextInput onChangeText={(value) => updateField('subject', value)} placeholder="Subject" placeholderTextColor="#a1a8b8" style={styles.input} value={formValues.subject} />

            <View style={styles.dualRow}>
              <Pressable onPress={() => setShowDatePicker(true)} style={styles.selectorBox}><Text style={styles.selectorValue}>{formatDate(formValues.date)}</Text></Pressable>
              <Pressable onPress={() => setShowTimePicker(true)} style={styles.selectorBox}><Text style={styles.selectorValue}>{formatTime(formValues.time)}</Text></Pressable>
            </View>

            <View style={styles.dualRow}>
              <TextInput keyboardType="numeric" onChangeText={(value) => updateField('maxMarks', value)} placeholder="Max Marks" placeholderTextColor="#a1a8b8" style={[styles.input, styles.halfInput]} value={formValues.maxMarks} />
              <TextInput keyboardType="numeric" onChangeText={(value) => updateField('passingMarks', value)} placeholder="Passing Marks" placeholderTextColor="#a1a8b8" style={[styles.input, styles.halfInput]} value={formValues.passingMarks} />
            </View>

            <TextInput multiline onChangeText={(value) => updateField('description', value)} placeholder="Description / Notes" placeholderTextColor="#a1a8b8" style={styles.textarea} value={formValues.description} />

            <View style={styles.actionRow}>
              <Pressable onPress={resetForm} style={styles.cancelButton}><Text style={styles.cancelButtonText}>Cancel</Text></Pressable>
              <Pressable onPress={handleSave} style={styles.saveButton}><Text style={styles.saveButtonText}>{isSaving ? 'Saving...' : 'Save Exam'}</Text></Pressable>
            </View>
          </ScrollView>
        ) : (
          <ScrollView contentContainerStyle={{ paddingTop: 14, paddingBottom: 20 }}>
            {exams.length ? (
              exams.map((exam) => (
                <View key={exam.id} style={styles.examCard}>
                  <Text style={styles.examName}>{exam.name}</Text>
                  <Text style={styles.examMeta}>{exam.subject} | {exam.batchName}</Text>
                  <Text style={styles.examMeta}>{formatDate(toDate(exam.date))}</Text>

                  <View style={styles.actionRow}>
                    <Pressable onPress={() => openMarksEditor(exam.id)} style={styles.secondaryButton}><Text style={styles.secondaryText}>Add Marks</Text></Pressable>
                    <Pressable onPress={() => handleEdit(exam)} style={styles.secondaryButton}><Text style={styles.secondaryText}>Edit</Text></Pressable>
                    <Pressable onPress={() => handleDelete(exam)} style={styles.deleteButton}><Text style={styles.deleteText}>Delete</Text></Pressable>
                  </View>

                  {expandedExamId === exam.id ? (
                    <View style={styles.marksWrap}>
                      {batchStudents.map((student) => (
                        <View key={student.id} style={styles.markRow}>
                          <Text style={styles.markName}>{student.name}</Text>
                          <TextInput
                            keyboardType="numeric"
                            placeholder={`/${exam.maxMarks}`}
                            value={marksDraft[exam.id]?.[student.id] || ''}
                            onChangeText={(value) =>
                              setMarksDraft((current) => ({
                                ...current,
                                [exam.id]: {
                                  ...(current[exam.id] || {}),
                                  [student.id]: value,
                                },
                              }))
                            }
                            style={styles.markInput}
                          />
                        </View>
                      ))}
                      <Pressable onPress={() => saveMarksForExam(exam)} style={styles.saveMarksButton}><Text style={styles.saveMarksText}>Save Marks</Text></Pressable>
                    </View>
                  ) : null}
                </View>
              ))
            ) : (
              <View style={styles.emptyWrap}><Text style={styles.emptyText}>No exams created yet.</Text></View>
            )}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

function toDate(value) {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value?.toDate === 'function') {
    return value.toDate();
  }
  const parsed = new Date(value || Date.now());
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function mergeDateAndTime(dateValue, timeValue) {
  const merged = new Date(dateValue);
  merged.setHours(timeValue.getHours(), timeValue.getMinutes(), 0, 0);
  return merged;
}

function formatDate(date) {
  return toDate(date).toLocaleDateString('en-GB');
}

function formatTime(date) {
  const base = toDate(date);
  let hours = base.getHours();
  const minutes = String(base.getMinutes()).padStart(2, '0');
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours %= 12;
  hours = hours || 12;
  return `${hours}:${minutes} ${suffix}`;
}

function normalizeIdentity(value) {
  return String(value || '').trim().toUpperCase();
}

function matchesLearnerMark(mark, identityKeys) {
  const markKeys = [mark?.studentId, mark?.studentLoginId, mark?.studentRollNumber, mark?.studentName]
    .map(normalizeIdentity)
    .filter(Boolean);
  return identityKeys.map(normalizeIdentity).some((key) => key && markKeys.includes(key));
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
  content: { flex: 1, padding: 18 },
  tabRow: { backgroundColor: '#f3f4f6', borderRadius: 12, flexDirection: 'row', padding: 6, gap: 8 },
  tabButton: { alignItems: 'center', borderRadius: 10, flex: 1, justifyContent: 'center', minHeight: 42 },
  tabButtonActive: { backgroundColor: '#4f46e5' },
  tabText: { color: '#1f2937', fontWeight: '700' },
  tabTextActive: { color: '#ffffff' },
  input: {
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 14,
    borderWidth: 1.2,
    color: '#273247',
    fontSize: 15,
    marginBottom: 12,
    minHeight: 50,
    paddingHorizontal: 14,
  },
  dualRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  halfInput: { flex: 1, marginBottom: 0 },
  selectorBox: {
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 14,
    borderWidth: 1.2,
    flex: 1,
    justifyContent: 'center',
    minHeight: 50,
    paddingHorizontal: 14,
  },
  selectorValue: { color: '#273247', fontSize: 14, fontWeight: '600' },
  textarea: {
    backgroundColor: '#ffffff',
    borderColor: '#d3d7e0',
    borderRadius: 14,
    borderWidth: 1.2,
    color: '#273247',
    fontSize: 15,
    minHeight: 100,
    paddingHorizontal: 14,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  examCard: {
    borderColor: '#e5e7eb',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
    padding: 12,
  },
  examName: { color: '#111827', fontSize: 16, fontWeight: '800' },
  examMeta: { color: '#6b7280', marginTop: 4 },
  resultText: { color: '#4338ca', fontWeight: '700', marginTop: 8 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  secondaryButton: { backgroundColor: '#eef2ff', borderRadius: 10, flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: '#4338ca', fontWeight: '700', fontSize: 12 },
  deleteButton: { backgroundColor: '#fee2e2', borderRadius: 10, flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  deleteText: { color: '#b91c1c', fontWeight: '700', fontSize: 12 },
  cancelButton: { backgroundColor: '#e5e7eb', borderRadius: 12, flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 46 },
  cancelButtonText: { color: '#374151', fontWeight: '700' },
  saveButton: { backgroundColor: '#5146df', borderRadius: 12, flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 46 },
  saveButtonText: { color: '#ffffff', fontWeight: '800' },
  marksWrap: { marginTop: 10, borderTopColor: '#e5e7eb', borderTopWidth: 1, paddingTop: 10 },
  markRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  markName: { flex: 1, color: '#111827', fontWeight: '600' },
  markInput: { width: 90, borderColor: '#cfd6e4', borderWidth: 1, borderRadius: 8, paddingHorizontal: 10, minHeight: 36 },
  saveMarksButton: { backgroundColor: '#4f46e5', borderRadius: 10, minHeight: 40, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  saveMarksText: { color: '#ffffff', fontWeight: '700' },
  emptyWrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  emptyText: { color: '#6b7280', fontSize: 16 },
});
