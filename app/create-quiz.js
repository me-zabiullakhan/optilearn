import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { router } from 'expo-router';
import { addDoc, collection, deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Ionicons } from '@expo/vector-icons';

import { useAuth } from '@/src/context/auth-context';
import { db, isFirebaseConfigured } from '@/src/lib/firebase';
import { SelectField } from '@/src/components/select-field';

const EMPTY_FORM = { id: '', title: '', batchId: '', subject: '', date: new Date(), time: new Date(), duration: '', totalMarks: '', instructions: '' };

export default function CreateQuizScreen() {
  const { currentUser, batches, students } = useAuth();
  const isLearner = currentUser?.role === 'student';
  const isStaff = currentUser?.role === 'staff';
  const [tab, setTab] = useState('Active');
  const [adminView, setAdminView] = useState('list');
  const [formValues, setFormValues] = useState(EMPTY_FORM);
  const [showBatchPicker, setShowBatchPicker] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [quizzes, setQuizzes] = useState([]);
  const [questions, setQuestions] = useState([createQuestion()]);
  const [attempts, setAttempts] = useState({});
  const [answerDrafts, setAnswerDrafts] = useState({});

  const activeBatches = useMemo(() => batches.filter((batch) => batch.isActive), [batches]);
  const selectedBatch = activeBatches.find((batch) => batch.id === formValues.batchId);
  const studentRecord = useMemo(
    () =>
      students.find((student) => {
        const profileKeys = [currentUser?.profile?.id, currentUser?.profile?.studentId, currentUser?.profile?.rollNumber].map(normalizeIdentity);
        const studentKeys = [student.id, student.studentId, student.rollNumber].map(normalizeIdentity);
        return studentKeys.some((key) => key && profileKeys.includes(key));
      }),
    [currentUser?.profile?.id, currentUser?.profile?.rollNumber, currentUser?.profile?.studentId, students]
  );
  const learnerBatchIds = useMemo(() => {
    if (studentRecord?.batchIds?.length) return studentRecord.batchIds;
    if (currentUser?.profile?.batchIds?.length) return currentUser.profile.batchIds;
    const batchNames = studentRecord?.batches?.length ? studentRecord.batches : currentUser?.profile?.batches || [];
    if (batchNames.length) return batches.filter((batch) => batchNames.includes(batch.name)).map((batch) => batch.id);
    return [];
  }, [batches, currentUser?.profile?.batchIds, currentUser?.profile?.batches, studentRecord?.batchIds, studentRecord?.batches]);
  const learnerBatchNames = useMemo(
    () => [...(studentRecord?.batches || []), ...(currentUser?.profile?.batches || [])],
    [currentUser?.profile?.batches, studentRecord?.batches]
  );

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
      setQuizzes([]);
      return undefined;
    }
    const unsub = onSnapshot(collection(db, 'academies', currentUser.academyId, 'quizzes'), (snap) => {
      setQuizzes(snap.docs.map((d) => ({ id: d.id, ...d.data() }))); 
    }, () => setQuizzes([]));
    return () => unsub();
  }, [currentUser?.academyId]);

  const visibleQuizzes = useMemo(() => {
    const now = Date.now();
    return quizzes
      .filter(
        (quiz) =>
          !isLearner ||
          learnerBatchIds.includes(quiz.batchId) ||
          (!!quiz.batchName && learnerBatchNames.includes(quiz.batchName))
      )
      .map((quiz) => {
        const start = toDate(quiz.dateTime).getTime();
        const end = start + Number(quiz.duration || 0) * 60 * 1000;
        let status = 'Completed';
        if (now < start) status = 'Upcoming';
        else if (now >= start && now <= end) status = 'Active';
        return { ...quiz, computedStatus: status, start, end };
      })
      .filter((quiz) => (tab ? quiz.computedStatus === tab : true))
      .sort((a, b) => a.start - b.start);
  }, [isLearner, learnerBatchIds, learnerBatchNames, quizzes, tab]);

  const learnerIdentityKeys = useMemo(
    () =>
      [
        currentUser?.profile?.id,
        currentUser?.profile?.studentId,
        currentUser?.profile?.rollNumber,
        studentRecord?.id,
        studentRecord?.studentId,
        studentRecord?.rollNumber,
      ]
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
    async function loadAttempts() {
      if (!isLearner || !isFirebaseConfigured || !db || !currentUser?.academyId || !learnerIdentityKeys.length) {
        setAttempts({});
        return;
      }
      const next = {};
      await Promise.all(
        quizzes.map(async (quiz) => {
          for (const identityKey of learnerIdentityKeys) {
            const snap = await getDoc(doc(db, 'academies', currentUser.academyId, 'quizzes', quiz.id, 'attempts', identityKey));
            if (snap.exists()) {
              next[quiz.id] = snap.data();
              break;
            }
          }
        })
      );
      setAttempts(next);
    }
    loadAttempts().catch(() => setAttempts({}));
  }, [currentUser?.academyId, isLearner, learnerIdentityKeys, quizzes]);

  const setAnswer = (quizId, questionId, answerIndex) => {
    setAnswerDrafts((current) => ({
      ...current,
      [quizId]: {
        ...(current[quizId] || {}),
        [questionId]: answerIndex,
      },
    }));
  };

  const submitQuiz = async (quiz) => {
    const quizQuestions = Array.isArray(quiz.questions) ? quiz.questions : [];
    const answers = answerDrafts[quiz.id] || {};
    if (!quizQuestions.length || quizQuestions.some((question) => !Number.isInteger(answers[question.id]))) {
      Alert.alert('Incomplete quiz', 'Please answer every question before submitting.');
      return;
    }

    const correctCount = quizQuestions.filter((question) => answers[question.id] === question.correctAnswerIndex).length;
    const totalMarks = Number(quiz.totalMarks || quizQuestions.length);
    const score = quizQuestions.length ? Math.round((correctCount / quizQuestions.length) * totalMarks) : 0;
    const attempt = {
      studentId: currentUser?.profile?.id || studentRecord?.id || '',
      studentName: currentUser?.profile?.name || studentRecord?.name || '',
      studentRollNumber: currentUser?.profile?.rollNumber || currentUser?.profile?.studentId || studentRecord?.rollNumber || studentRecord?.studentId || '',
      answers,
      correctCount,
      totalQuestions: quizQuestions.length,
      score,
      totalMarks,
      submittedAt: new Date().toISOString(),
    };

    try {
      if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
        throw new Error('firebase-not-configured');
      }
      await setDoc(doc(db, 'academies', currentUser.academyId, 'quizzes', quiz.id, 'attempts', attempt.studentId), {
        ...attempt,
        updatedAt: serverTimestamp(),
      });
      setAttempts((current) => ({ ...current, [quiz.id]: attempt }));
      Alert.alert('Quiz submitted', `Your score is ${score}/${totalMarks}.`);
    } catch (error) {
      Alert.alert('Submit failed', error?.message || 'Unable to submit quiz right now.');
    }
  };

  const saveQuiz = async () => {
    if (!formValues.title.trim() || !formValues.batchId || !formValues.subject.trim() || !formValues.duration.trim()) {
      Alert.alert('Missing fields', 'Fill required fields.');
      return;
    }
    if (!questions.length || questions.some((question) => !isQuestionValid(question))) {
      Alert.alert('Incomplete questions', 'Please complete all MCQ questions with 4 options and one correct answer.');
      return;
    }
    try {
      setIsSaving(true);
      const payload = {
        title: formValues.title.trim(),
        batchId: formValues.batchId,
        batchName: selectedBatch?.name || '',
        subject: formValues.subject.trim(),
        dateTime: mergeDateAndTime(formValues.date, formValues.time).toISOString(),
        duration: Number(formValues.duration),
        totalMarks: Number(formValues.totalMarks || 0),
        instructions: formValues.instructions.trim(),
        questions,
        updatedAt: serverTimestamp(),
      };
      if (formValues.id) {
        await updateDoc(doc(db, 'academies', currentUser.academyId, 'quizzes', formValues.id), payload);
      } else {
        await addDoc(collection(db, 'academies', currentUser.academyId, 'quizzes'), { ...payload, createdAt: serverTimestamp() });
      }
      setFormValues(EMPTY_FORM);
      setQuestions([createQuestion()]);
      setAdminView('list');
    } catch (e) {
      Alert.alert('Save failed', e?.message || 'Unable to save quiz');
    } finally {
      setIsSaving(false);
    }
  };

  const startEdit = (quiz) => {
    const dt = toDate(quiz.dateTime);
    setFormValues({ id: quiz.id, title: quiz.title || '', batchId: quiz.batchId || '', subject: quiz.subject || '', date: dt, time: dt, duration: String(quiz.duration || ''), totalMarks: String(quiz.totalMarks || ''), instructions: quiz.instructions || '' });
    setQuestions(Array.isArray(quiz.questions) && quiz.questions.length ? quiz.questions : [createQuestion()]);
    setAdminView('form');
  };

  const removeQuiz = async (quizId) => {
    await deleteDoc(doc(db, 'academies', currentUser.academyId, 'quizzes', quizId));
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {showDatePicker ? <DateTimePicker mode="date" value={formValues.date} onChange={(_e, d) => { setShowDatePicker(false); if (d) setFormValues((c) => ({ ...c, date: d })); }} /> : null}
      {showTimePicker ? <DateTimePicker mode="time" value={formValues.time} onChange={(_e, d) => { setShowTimePicker(false); if (d) setFormValues((c) => ({ ...c, time: d })); }} /> : null}

      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}><Ionicons color="#ffffff" name="arrow-back" size={24} /></Pressable>
        <Text style={styles.headerTitle}>Online Quizzes</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.tabRow}>
          {['Active', 'Upcoming', 'Completed'].map((t) => <Pressable key={t} onPress={() => setTab(t)} style={[styles.tabButton, tab === t && styles.tabButtonActive]}><Text style={[styles.tabText, tab===t && styles.tabTextActive]}>{t}</Text></Pressable>)}
        </View>

        {!isLearner ? (
          <View style={styles.adminSwitchRow}>
            <Pressable onPress={() => setAdminView('list')} style={[styles.smallBtn, adminView==='list' && styles.smallBtnActive]}><Text style={[styles.smallTxt, adminView==='list' && styles.smallTxtActive]}>Quiz List</Text></Pressable>
            <Pressable onPress={() => setAdminView('form')} style={[styles.smallBtn, adminView==='form' && styles.smallBtnActive]}><Text style={[styles.smallTxt, adminView==='form' && styles.smallTxtActive]}>{formValues.id ? 'Edit Quiz' : 'Create Quiz'}</Text></Pressable>
          </View>
        ) : null}

        <ScrollView contentContainerStyle={{ paddingBottom: 20, paddingTop: 12 }}>
          {(!isLearner && adminView === 'form') ? (
            <View>
              <TextInput value={formValues.title} onChangeText={(v)=>setFormValues((c)=>({...c,title:v}))} placeholder="Quiz Title" style={styles.input} />
              <SelectField label="Batch" placeholder="Select batch" value={formValues.batchId} selectedLabel={selectedBatch?.name} visible={showBatchPicker} onOpen={()=>setShowBatchPicker(true)} onClose={()=>setShowBatchPicker(false)} onSelect={(v)=>setFormValues((c)=>({...c,batchId:v}))} options={activeBatches.map((b)=>({label:b.name,value:b.id}))} />
              <TextInput value={formValues.subject} onChangeText={(v)=>setFormValues((c)=>({...c,subject:v}))} placeholder="Subject" style={styles.input} />
              <View style={styles.row}><Pressable onPress={()=>setShowDatePicker(true)} style={styles.selector}><Text>{formatDate(formValues.date)}</Text></Pressable><Pressable onPress={()=>setShowTimePicker(true)} style={styles.selector}><Text>{formatTime(formValues.time)}</Text></Pressable></View>
              <View style={styles.row}><TextInput value={formValues.duration} onChangeText={(v)=>setFormValues((c)=>({...c,duration:v}))} placeholder="Duration (mins)" keyboardType="numeric" style={[styles.input, styles.half]} /><TextInput value={formValues.totalMarks} onChangeText={(v)=>setFormValues((c)=>({...c,totalMarks:v}))} placeholder="Total Marks" keyboardType="numeric" style={[styles.input, styles.half]} /></View>
              <TextInput value={formValues.instructions} onChangeText={(v)=>setFormValues((c)=>({...c,instructions:v}))} placeholder="Instructions" multiline style={styles.textarea} />
              <Text style={{ marginTop: 12, fontWeight: '800', color: '#111827' }}>MCQ Questions</Text>
              {questions.map((question, qIndex) => (
                <View key={question.id} style={styles.card}>
                  <View style={styles.row}>
                    <Text style={{ fontWeight: '700', color: '#111827' }}>Question {qIndex + 1}</Text>
                    {questions.length > 1 ? (
                      <Pressable
                        onPress={() => setQuestions((current) => current.filter((item) => item.id !== question.id))}
                        style={styles.del}>
                        <Text style={styles.delTxt}>Remove</Text>
                      </Pressable>
                    ) : null}
                  </View>
                  <TextInput
                    value={question.questionText}
                    onChangeText={(value) =>
                      setQuestions((current) =>
                        current.map((item) => (item.id === question.id ? { ...item, questionText: value } : item))
                      )
                    }
                    placeholder="Question text"
                    style={styles.input}
                  />
                  {question.options.map((option, optionIndex) => (
                    <View key={`${question.id}-${optionIndex}`} style={styles.row}>
                      <Pressable
                        onPress={() =>
                          setQuestions((current) =>
                            current.map((item) =>
                              item.id === question.id ? { ...item, correctAnswerIndex: optionIndex } : item
                            )
                          )
                        }
                        style={[styles.smallBtn, question.correctAnswerIndex === optionIndex && styles.smallBtnActive]}>
                        <Text style={[styles.smallTxt, question.correctAnswerIndex === optionIndex && styles.smallTxtActive]}>
                          Correct
                        </Text>
                      </Pressable>
                      <TextInput
                        value={option}
                        onChangeText={(value) =>
                          setQuestions((current) =>
                            current.map((item) => {
                              if (item.id !== question.id) {
                                return item;
                              }
                              const nextOptions = [...item.options];
                              nextOptions[optionIndex] = value;
                              return { ...item, options: nextOptions };
                            })
                          )
                        }
                        placeholder={`Option ${optionIndex + 1}`}
                        style={[styles.input, styles.half]}
                      />
                    </View>
                  ))}
                </View>
              ))}
              <Pressable onPress={() => setQuestions((current) => [...current, createQuestion()])} style={styles.edit}>
                <Text style={styles.editTxt}>Add Question</Text>
              </Pressable>
              <Pressable onPress={saveQuiz} style={styles.saveBtn}><Text style={styles.saveTxt}>{isSaving ? 'Saving...' : 'Save Quiz'}</Text></Pressable>
            </View>
          ) : (
            visibleQuizzes.length ? visibleQuizzes.map((quiz) => (
              <View key={quiz.id} style={styles.card}>
                <Text style={styles.cardTitle}>{quiz.title}</Text>
                <Text style={styles.cardMeta}>{quiz.subject} | {quiz.batchName}</Text>
                <Text style={styles.cardMeta}>{formatDate(toDate(quiz.dateTime))} {formatTime(toDate(quiz.dateTime))} | {quiz.computedStatus}</Text>
                {isLearner ? (
                  <LearnerQuizContent
                    answers={answerDrafts[quiz.id] || {}}
                    attempt={attempts[quiz.id]}
                    onSelect={(questionId, answerIndex) => setAnswer(quiz.id, questionId, answerIndex)}
                    onSubmit={() => submitQuiz(quiz)}
                    quiz={quiz}
                  />
                ) : isStaff ? <Text style={styles.cardHint}>{quiz.computedStatus === 'Completed' ? 'Quiz closed.' : 'Quiz available by schedule.'}</Text> : (
                  <View style={styles.row}><Pressable onPress={()=>startEdit(quiz)} style={styles.edit}><Text style={styles.editTxt}>Edit</Text></Pressable><Pressable onPress={()=>removeQuiz(quiz.id)} style={styles.del}><Text style={styles.delTxt}>Delete</Text></Pressable></View>
                )}
              </View>
            )) : <View style={styles.empty}><Text style={styles.emptyText}>No {tab.toLowerCase()} quizzes found.</Text></View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

function toDate(value) { const d = new Date(value || Date.now()); return Number.isNaN(d.getTime()) ? new Date() : d; }
function createQuestion() { return { id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`, questionText: '', options: ['', '', '', ''], correctAnswerIndex: 0 }; }
function isQuestionValid(question) { return question.questionText?.trim() && Array.isArray(question.options) && question.options.length === 4 && question.options.every((item) => String(item || '').trim()); }
function mergeDateAndTime(dateValue, timeValue) { const merged = new Date(dateValue); merged.setHours(timeValue.getHours(), timeValue.getMinutes(), 0, 0); return merged; }
function formatDate(date) { return toDate(date).toLocaleDateString('en-GB'); }
function formatTime(date) { const base=toDate(date); let h=base.getHours(); const m=String(base.getMinutes()).padStart(2,'0'); const s=h>=12?'PM':'AM'; h%=12; h=h||12; return `${h}:${m} ${s}`; }
function normalizeIdentity(value) { return String(value || '').trim().toUpperCase(); }

function LearnerQuizContent({ quiz, attempt, answers, onSelect, onSubmit }) {
  if (attempt) {
    return (
      <Text style={styles.cardHint}>
        Result: {attempt.score}/{attempt.totalMarks} ({attempt.correctCount}/{attempt.totalQuestions} correct)
      </Text>
    );
  }

  if (quiz.computedStatus !== 'Active') {
    return <Text style={styles.cardHint}>{quiz.computedStatus === 'Completed' ? 'Quiz closed. Result not submitted.' : 'Quiz will open by schedule.'}</Text>;
  }

  const quizQuestions = Array.isArray(quiz.questions) ? quiz.questions : [];
  return (
    <View style={styles.quizAttemptWrap}>
      {quizQuestions.map((question, index) => (
        <View key={question.id} style={styles.questionBlock}>
          <Text style={styles.questionText}>{index + 1}. {question.questionText}</Text>
          {question.options.map((option, optionIndex) => {
            const selected = answers[question.id] === optionIndex;
            return (
              <Pressable
                key={`${question.id}-${optionIndex}`}
                onPress={() => onSelect(question.id, optionIndex)}
                style={[styles.optionChoice, selected && styles.optionChoiceActive]}>
                <Text style={[styles.optionChoiceText, selected && styles.optionChoiceTextActive]}>{option}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
      <Pressable onPress={onSubmit} style={styles.saveBtn}><Text style={styles.saveTxt}>Submit Quiz</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: '#ffffff', flex: 1 },
  header: { alignItems: 'center', backgroundColor: '#4a39d9', flexDirection: 'row', paddingHorizontal: 14, paddingVertical: 14 },
  backButton: { marginRight: 10, padding: 6 },
  headerTitle: { color: '#ffffff', fontSize: 22, fontWeight: '800' },
  content: { flex: 1, padding: 14 },
  tabRow: { backgroundColor: '#f3f4f6', borderRadius: 12, flexDirection: 'row', padding: 6, gap: 8 },
  tabButton: { alignItems: 'center', borderRadius: 10, flex: 1, minHeight: 42, justifyContent: 'center' },
  tabButtonActive: { backgroundColor: '#4f46e5' },
  tabText: { color: '#111827', fontWeight: '700' },
  tabTextActive: { color: '#ffffff' },
  adminSwitchRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  smallBtn: { backgroundColor: '#eef2ff', borderRadius: 10, paddingHorizontal: 12, minHeight: 38, alignItems: 'center', justifyContent: 'center' },
  smallBtnActive: { backgroundColor: '#4f46e5' },
  smallTxt: { color: '#4338ca', fontWeight: '700' },
  smallTxtActive: { color: '#fff' },
  card: { borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 12, padding: 12, marginBottom: 10 },
  cardTitle: { color: '#111827', fontWeight: '800', fontSize: 16 },
  cardMeta: { color: '#6b7280', marginTop: 4 },
  cardHint: { color: '#4338ca', marginTop: 8, fontWeight: '700' },
  quizAttemptWrap: { marginTop: 10 },
  questionBlock: { borderTopColor: '#e5e7eb', borderTopWidth: 1, paddingTop: 10, marginTop: 10 },
  questionText: { color: '#111827', fontWeight: '800', marginBottom: 8 },
  optionChoice: { borderColor: '#d1d5db', borderRadius: 10, borderWidth: 1, marginTop: 7, padding: 10 },
  optionChoiceActive: { backgroundColor: '#eef2ff', borderColor: '#4f46e5' },
  optionChoiceText: { color: '#374151', fontWeight: '600' },
  optionChoiceTextActive: { color: '#4338ca' },
  row: { flexDirection: 'row', gap: 8, marginTop: 10 },
  edit: { backgroundColor: '#eef2ff', borderRadius: 10, flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center' },
  del: { backgroundColor: '#fee2e2', borderRadius: 10, flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center' },
  editTxt: { color: '#4338ca', fontWeight: '700' },
  delTxt: { color: '#b91c1c', fontWeight: '700' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, minHeight: 46, paddingHorizontal: 12, marginTop: 10 },
  half: { flex: 1 },
  selector: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, minHeight: 46, justifyContent: 'center', paddingHorizontal: 12, flex: 1 },
  textarea: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10, minHeight: 90, paddingHorizontal: 12, marginTop: 10, paddingTop: 10, textAlignVertical: 'top' },
  saveBtn: { backgroundColor: '#5146df', borderRadius: 10, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  saveTxt: { color: '#fff', fontWeight: '800' },
  empty: { alignItems: 'center', paddingVertical: 30 },
  emptyText: { color: '#6b7280', fontSize: 16 },
});
