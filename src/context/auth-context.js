import { createContext, useContext, useEffect, useState } from 'react';
import { router } from 'expo-router';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';

import { auth, db, isFirebaseConfigured, storage } from '@/src/lib/firebase';
const AuthContext = createContext(undefined);
const REGISTRATION_COUNTER_DOC = ['system', 'academyRegistration'];
const RESERVED_PREMIUM_NUMBERS = new Set();

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [batches, setBatches] = useState([]);
  const [students, setStudents] = useState([]);
  const [staff, setStaff] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [feeCollections, setFeeCollections] = useState([]);
  const [financeEntries, setFinanceEntries] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [staffAttendanceRecords, setStaffAttendanceRecords] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [transportRoutes, setTransportRoutes] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);
  const [notices, setNotices] = useState([]);
  const [homework, setHomework] = useState([]);
  const [studyMaterials, setStudyMaterials] = useState([]);
  const [studentsCount, setStudentsCount] = useState(0);
  const [staffCount, setStaffCount] = useState(0);
  const [generatedAcademyId, setGeneratedAcademyId] = useState('AC0001');
  const [isPreparingRegistration, setIsPreparingRegistration] = useState(false);

  const resetAcademyData = () => {
    setBatches([]);
    setStudents([]);
    setStaff([]);
    setSchedules([]);
    setFeeCollections([]);
    setFinanceEntries([]);
    setEnquiries([]);
    setStaffAttendanceRecords([]);
    setTasks([]);
    setTransportRoutes([]);
    setLeaveRequests([]);
    setNotices([]);
    setHomework([]);
    setStudyMaterials([]);
    setStudentsCount(0);
    setStaffCount(0);
  };

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setIsBootstrapping(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      try {
        if (firebaseUser) {
          const profile = await getAdminProfile(firebaseUser);
          setCurrentUser(profile);
        } else {
          setCurrentUser(null);
          resetAcademyData();
        }
      } catch {
        setCurrentUser(
          firebaseUser
            ? {
                role: 'admin',
                academyId: 'LIVE',
                academyName: firebaseUser.displayName || 'OptiLearn Academy',
                academyLogoUrl: '',
                academyDetails: getAcademyDetails({}, firebaseUser.email || ''),
                profile: {
                  id: firebaseUser.uid,
                  name: firebaseUser.displayName || firebaseUser.email || 'OptiLearn User',
                  email: firebaseUser.email || '',
                },
              }
            : null
        );
      }

      setIsBootstrapping(false);
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      return;
    }

    refreshGeneratedAcademyId().catch(() => {
      setGeneratedAcademyId('AC0001');
      setIsPreparingRegistration(false);
    });
    // Only run the registration id bootstrap once when Firebase is available.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
      return undefined;
    }

    resetAcademyData();

    const academyId = currentUser.academyId;
    const batchesRef = query(collection(db, 'academies', academyId, 'batches'));
    const studentsRef = query(collection(db, 'academies', academyId, 'students'));
    const staffRef = query(collection(db, 'academies', academyId, 'staff'));
    const schedulesRef = query(collection(db, 'academies', academyId, 'schedules'));
    const feesRef = query(collection(db, 'academies', academyId, 'fees'));
    const enquiriesRef = query(collection(db, 'academies', academyId, 'enquiries'));
    const transactionsRef = query(collection(db, 'academies', academyId, 'transactions'));
    const staffAttendanceRef = query(collection(db, 'academies', academyId, 'staffAttendance'));
    const tasksRef = query(collection(db, 'academies', academyId, 'tasks'));
    const transportRef = query(collection(db, 'academies', academyId, 'transportRoutes'));
    const leaveRef = query(collection(db, 'academies', academyId, 'leaveRequests'));
    const noticesRef = query(collection(db, 'academies', academyId, 'notices'));
    const homeworkRef = query(collection(db, 'academies', academyId, 'homework'));
    const studyMaterialRef = query(collection(db, 'academies', academyId, 'studyMaterial'));

    const unsubscribeBatches = onSnapshot(
      batchesRef,
      (snapshot) => {
        const liveBatches = snapshot.docs.map((batchDoc) => ({
          id: batchDoc.id,
          currentStudents: 0,
          isActive: true,
          ...batchDoc.data(),
        }));

        setBatches(liveBatches);
      },
      () => {}
    );

    const unsubscribeStudents = onSnapshot(
      studentsRef,
      (snapshot) => {
        const liveStudents = snapshot.docs.map((studentDoc) => ({
          id: studentDoc.id,
          isActive: true,
          ...studentDoc.data(),
        }));

        setStudents(liveStudents);
        setStudentsCount(snapshot.size);
        setCurrentUser((current) => {
          if (!current || current.role !== 'student') {
            return current;
          }
          const matched = liveStudents.find((item) => item.id === current.profile?.id);
          if (!matched) {
            return current;
          }
          return {
            ...current,
            profile: {
              ...current.profile,
              name: matched.name || current.profile?.name || 'Student',
              email: matched.email || current.profile?.email || '',
              studentId: matched.studentId || current.profile?.studentId || '',
              rollNumber: matched.rollNumber || current.profile?.rollNumber || '',
              batchIds: Array.isArray(matched.batchIds) ? matched.batchIds : current.profile?.batchIds || [],
              batches: Array.isArray(matched.batches) ? matched.batches : current.profile?.batches || [],
            },
          };
        });
      },
      () => {}
    );

    const unsubscribeStaff = onSnapshot(
      staffRef,
      (snapshot) => {
        const liveStaff = snapshot.docs.map((staffDoc) => ({
          id: staffDoc.id,
          isActive: true,
          ...staffDoc.data(),
        }));

        setStaff(liveStaff);
        setStaffCount(snapshot.size);
        setCurrentUser((current) => {
          if (!current || current.role !== 'staff') {
            return current;
          }
          const matched = liveStaff.find((item) => item.id === current.profile?.id);
          if (!matched) {
            return current;
          }
          return {
            ...current,
            profile: {
              ...current.profile,
              name: matched.name || current.profile?.name || 'Staff',
              email: matched.email || current.profile?.email || '',
              staffId: matched.staffId || current.profile?.staffId || '',
              batchIds: Array.isArray(matched.batchIds) ? matched.batchIds : current.profile?.batchIds || [],
              batches: Array.isArray(matched.batches) ? matched.batches : current.profile?.batches || [],
              permissionsByBatch: matched.permissionsByBatch || current.profile?.permissionsByBatch || {},
            },
          };
        });
      },
      () => {}
    );

    const unsubscribeSchedules = onSnapshot(
      schedulesRef,
      (snapshot) => {
        const liveSchedules = snapshot.docs.map((scheduleDoc) => ({
          id: scheduleDoc.id,
          ...scheduleDoc.data(),
        }));

        setSchedules(liveSchedules);
      },
      () => {}
    );

    const unsubscribeFees = onSnapshot(
      feesRef,
      (snapshot) => {
        const liveFees = sanitizeFeeCollectionList(
          snapshot.docs.map((feeDoc) => ({
            id: feeDoc.id,
            ...feeDoc.data(),
          }))
        );

        setFeeCollections(liveFees);
      },
      () => {}
    );

    const unsubscribeEnquiries = onSnapshot(
      enquiriesRef,
      (snapshot) => {
        const liveEnquiries = snapshot.docs.map((enquiryDoc) => ({
          id: enquiryDoc.id,
          ...enquiryDoc.data(),
        }));

        setEnquiries(liveEnquiries);
      },
      () => {}
    );

    const unsubscribeTransactions = onSnapshot(
      transactionsRef,
      (snapshot) => {
        const liveTransactions = snapshot.docs.map((transactionDoc) => ({
          id: transactionDoc.id,
          ...transactionDoc.data(),
        }));

        setFinanceEntries(liveTransactions);
      },
      () => {}
    );

    const unsubscribeStaffAttendance = onSnapshot(
      staffAttendanceRef,
      (snapshot) => {
        const liveStaffAttendance = snapshot.docs.map((attendanceDoc) => ({
          id: attendanceDoc.id,
          ...attendanceDoc.data(),
        }));

        setStaffAttendanceRecords(liveStaffAttendance);
      },
      () => {}
    );

    const unsubscribeTasks = onSnapshot(
      tasksRef,
      (snapshot) => {
        setTasks(snapshot.docs.map((taskDoc) => ({ id: taskDoc.id, ...taskDoc.data() })));
      },
      () => {}
    );

    const unsubscribeTransport = onSnapshot(
      transportRef,
      (snapshot) => {
        setTransportRoutes(
          snapshot.docs.map((routeDoc) => ({
            id: routeDoc.id,
            ...routeDoc.data(),
          }))
        );
      },
      () => {}
    );

    const unsubscribeLeave = onSnapshot(
      leaveRef,
      (snapshot) => {
        setLeaveRequests(snapshot.docs.map((leaveDoc) => ({ id: leaveDoc.id, ...leaveDoc.data() })));
      },
      () => {}
    );

    const unsubscribeNotices = onSnapshot(
      noticesRef,
      (snapshot) => {
        setNotices(snapshot.docs.map((noticeDoc) => ({ id: noticeDoc.id, ...noticeDoc.data() })));
      },
      () => {}
    );

    const unsubscribeHomework = onSnapshot(
      homeworkRef,
      (snapshot) => {
        setHomework(snapshot.docs.map((homeworkDoc) => ({ id: homeworkDoc.id, ...homeworkDoc.data() })));
      },
      () => {}
    );
    const unsubscribeStudyMaterial = onSnapshot(
      studyMaterialRef,
      (snapshot) => {
        setStudyMaterials(snapshot.docs.map((docItem) => ({ id: docItem.id, ...docItem.data() })));
      },
      () => {}
    );

    return () => {
      unsubscribeBatches();
      unsubscribeStudents();
      unsubscribeStaff();
      unsubscribeSchedules();
      unsubscribeFees();
      unsubscribeEnquiries();
      unsubscribeTransactions();
      unsubscribeStaffAttendance();
      unsubscribeTasks();
      unsubscribeTransport();
      unsubscribeLeave();
      unsubscribeNotices();
      unsubscribeHomework();
      unsubscribeStudyMaterial();
    };
  }, [currentUser?.academyId, currentUser?.role]);

  const signInAsRole = () => {
    throw new Error('demo-login-disabled');
  };

  const signInWithEmail = async ({ email, password }) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('firebase-not-configured');
    }

    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const signInStudentWithCredentials = async ({ academyId, rollNumber, dob }) => {
    if (!isFirebaseConfigured || !db) {
      throw new Error('firebase-not-configured');
    }

    const normalizedAcademyId = normalizeAcademyId(academyId);
    const normalizedStudentId = normalizeMemberId(rollNumber);
    const normalizedDob = String(dob || '').trim();
    if (!normalizedAcademyId || !normalizedStudentId || !normalizedDob) {
      throw new Error('missing-student-credentials');
    }

    const academySnap = await getDoc(doc(db, 'academies', normalizedAcademyId));
    if (!academySnap.exists()) {
      throw new Error('academy-not-found');
    }

    const studentQuery = query(
      collection(db, 'academies', normalizedAcademyId, 'students'),
      where('studentId', '==', normalizedStudentId)
    );
    const studentSnap = await getDocs(studentQuery);
    let studentDoc = studentSnap.docs.find(
      (docItem) => String(docItem.data()?.dob || '').trim() === normalizedDob
    );

    if (!studentDoc) {
      const legacyStudentQuery = query(
        collection(db, 'academies', normalizedAcademyId, 'students'),
        where('rollNumber', '==', normalizedStudentId)
      );
      const legacyStudentSnap = await getDocs(legacyStudentQuery);
      studentDoc = legacyStudentSnap.docs.find(
        (docItem) => String(docItem.data()?.dob || '').trim() === normalizedDob
      );
    }

    if (!studentDoc) {
      throw new Error('student-login-failed');
    }

    const studentData = studentDoc.data();
    const academyData = academySnap.data() || {};
    const assignedHomework = await getDocs(collection(db, 'academies', normalizedAcademyId, 'homework'));
    const studentLeaveSnap = await getDocs(collection(db, 'academies', normalizedAcademyId, 'leaveRequests'));
    setHomework(
      assignedHomework.docs
        .map((homeworkDoc) => ({ id: homeworkDoc.id, ...homeworkDoc.data() }))
        .filter((item) => !item.batchId || studentData.batchIds?.includes(item.batchId))
    );
    setLeaveRequests(
      studentLeaveSnap.docs
        .map((leaveDoc) => ({ id: leaveDoc.id, ...leaveDoc.data() }))
        .filter((item) => item.requesterId === studentDoc.id)
    );
    setStudents([
      {
        id: studentDoc.id,
        isActive: true,
        ...studentData,
      },
    ]);
    setStudentsCount(1);
    setCurrentUser({
      role: 'student',
      academyId: normalizedAcademyId,
      academyName: academyData.instituteName || academyData.name || 'OptiLearn Academy',
      academyLogoUrl: academyData.logoUrl || '',
      academyDetails: getAcademyDetails(academyData),
      profile: {
        id: studentDoc.id,
        name: studentData.name || 'Student',
        email: studentData.email || '',
        studentId: studentData.studentId || '',
        rollNumber: studentData.rollNumber || '',
        batchIds: Array.isArray(studentData.batchIds) ? studentData.batchIds : [],
        batches: Array.isArray(studentData.batches) ? studentData.batches : [],
      },
    });
  };

  const signInStaffWithCredentials = async ({ academyId, staffId, dob }) => {
    if (!isFirebaseConfigured || !db) {
      throw new Error('firebase-not-configured');
    }

    const normalizedAcademyId = normalizeAcademyId(academyId);
    const normalizedStaffId = normalizeMemberId(staffId);
    const normalizedDob = String(dob || '').trim();
    if (!normalizedAcademyId || !normalizedStaffId || !normalizedDob) {
      throw new Error('missing-staff-credentials');
    }

    const academySnap = await getDoc(doc(db, 'academies', normalizedAcademyId));
    if (!academySnap.exists()) {
      throw new Error('academy-not-found');
    }

    const staffQuery = query(
      collection(db, 'academies', normalizedAcademyId, 'staff'),
      where('staffId', '==', normalizedStaffId)
    );
    const staffSnap = await getDocs(staffQuery);
    const staffDoc = staffSnap.docs.find(
      (docItem) => String(docItem.data()?.dob || '').trim() === normalizedDob
    );

    if (!staffDoc) {
      throw new Error('staff-login-failed');
    }

    const staffData = staffDoc.data();
    const academyData = academySnap.data() || {};
    const staffLeaveSnap = await getDocs(collection(db, 'academies', normalizedAcademyId, 'leaveRequests'));
    setLeaveRequests(
      staffLeaveSnap.docs
        .map((leaveDoc) => ({ id: leaveDoc.id, ...leaveDoc.data() }))
        .filter((item) => item.requesterId === staffDoc.id)
    );
    setStaff([
      {
        id: staffDoc.id,
        isActive: true,
        ...staffData,
      },
    ]);
    setStaffCount(1);
    setCurrentUser({
      role: 'staff',
      academyId: normalizedAcademyId,
      academyName: academyData.instituteName || academyData.name || 'OptiLearn Academy',
      academyLogoUrl: academyData.logoUrl || '',
      academyDetails: getAcademyDetails(academyData),
      profile: {
        id: staffDoc.id,
        name: staffData.name || 'Staff',
        email: staffData.email || '',
        batchIds: staffData.batchIds || [],
        batches: staffData.batches || [],
        permissionsByBatch: staffData.permissionsByBatch || {},
      },
    });
  };

  const registerWithEmail = async ({ email, password, fullName, instituteName }) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('firebase-not-configured');
    }

    const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const assignedAcademyId = await reserveNextAcademyId();

    if (fullName?.trim()) {
      await updateProfile(result.user, {
        displayName: fullName.trim(),
      });
    }

    if (db) {
      await setDoc(doc(db, 'adminProfiles', result.user.uid), {
        uid: result.user.uid,
        email: result.user.email || email.trim(),
        fullName: fullName.trim(),
        instituteName: instituteName.trim(),
        academyId: assignedAcademyId,
        role: 'admin',
        createdAt: serverTimestamp(),
      });

      await setDoc(
        doc(db, 'academies', assignedAcademyId),
        {
          academyId: assignedAcademyId,
          instituteName: instituteName.trim(),
          adminUid: result.user.uid,
          ownerUid: result.user.uid,
          ownerEmail: result.user.email || email.trim(),
          email: result.user.email || email.trim(),
          phone: '',
          alternatePhone: '',
          website: '',
          address: '',
          logoUrl: '',
          createdAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    const profile = await getAdminProfile(result.user);
    setCurrentUser(profile);
    refreshGeneratedAcademyId();
  };

  const resetPassword = async (email) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('firebase-not-configured');
    }

    await sendPasswordResetEmail(auth, email.trim());
  };

  const updateAcademyLogo = async ({ uri, fileName }) => {
    if (!currentUser?.academyId || currentUser.role !== 'admin') {
      throw new Error('admin-profile-required');
    }

    let logoUrl = uri;

    if (isFirebaseConfigured && db && storage) {
      const response = await fetch(uri);
      const blob = await response.blob();
      const storageRef = ref(
        storage,
        `academies/${currentUser.academyId}/academy-logo/${Date.now()}-${fileName || 'logo.jpg'}`
      );

      await uploadBytes(storageRef, blob);
      logoUrl = await getDownloadURL(storageRef);

      await setDoc(
        doc(db, 'academies', currentUser.academyId),
        {
          logoUrl,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    setCurrentUser((current) =>
      current
        ? {
            ...current,
            academyLogoUrl: logoUrl,
          }
        : current
    );

    return logoUrl;
  };

  const saveAcademyDetails = async (details) => {
    if (!currentUser?.academyId || currentUser.role !== 'admin') {
      throw new Error('admin-profile-required');
    }

    const normalizedDetails = {
      email: String(details.email || '').trim(),
      phone: String(details.phone || '').trim(),
      alternatePhone: String(details.alternatePhone || '').trim(),
      website: String(details.website || '').trim(),
      address: String(details.address || '').trim(),
    };

    if (isFirebaseConfigured && db) {
      await setDoc(
        doc(db, 'academies', currentUser.academyId),
        {
          ...normalizedDetails,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    setCurrentUser((current) =>
      current
        ? {
            ...current,
            academyDetails: {
              ...(current.academyDetails || {}),
              ...normalizedDetails,
            },
          }
        : current
    );

    return normalizedDetails;
  };

  const signOut = () => {
    if (isFirebaseConfigured && auth) {
      firebaseSignOut(auth).finally(() => {
        setCurrentUser(null);
        resetAcademyData();
        router.replace('/login');
      });
      return;
    }

    setCurrentUser(null);
    resetAcademyData();
    router.replace('/login');
  };

  const reserveAcademyMemberId = async (type) => {
    if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
      return type === 'student' ? getNextLocalStudentId(students) : getNextLocalStaffId(staff);
    }

    const counterRef = doc(db, 'academies', currentUser.academyId, 'counters', 'memberIds');
    const fieldName = type === 'student' ? 'nextStudentNumber' : 'nextStaffNumber';

    try {
      const assignedNumber = await runTransaction(db, async (transaction) => {
        const counterSnap = await transaction.get(counterRef);
        const currentNumber = Math.max(1, Number(counterSnap.data()?.[fieldName] ?? 1));

        transaction.set(
          counterRef,
          {
            [fieldName]: currentNumber + 1,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );

        return currentNumber;
      });

      return type === 'student' ? formatStudentId(assignedNumber) : formatStaffId(assignedNumber);
    } catch (error) {
      if (error?.code !== 'permission-denied') {
        throw error;
      }

      return type === 'student' ? getNextLocalStudentId(students) : getNextLocalStaffId(staff);
    }
  };

  const addBatch = (batchInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      return addDoc(collection(db, 'academies', currentUser.academyId, 'batches'), {
        ...batchInput,
        isActive: true,
        currentStudents: 0,
        createdAt: serverTimestamp(),
      }).then((docRef) => {
        const newBatch = {
          id: docRef.id,
          isActive: true,
          currentStudents: 0,
          ...batchInput,
        };

        setBatches((current) => {
          if (current.some((batch) => batch.id === docRef.id)) {
            return current;
          }

          return [...current, newBatch];
        });

        return newBatch;
      });
    }

    const newBatch = {
      id: `batch-${Date.now()}`,
      isActive: true,
      currentStudents: 0,
      ...batchInput,
    };

    setBatches((current) => [...current, newBatch]);
    return newBatch;
  };

  const updateBatch = async (batchId, batchInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await updateDoc(doc(db, 'academies', currentUser.academyId, 'batches', batchId), {
        ...batchInput,
        updatedAt: serverTimestamp(),
      });

      setBatches((current) =>
        current.map((batch) => (batch.id === batchId ? { ...batch, ...batchInput } : batch))
      );
      return;
    }

    setBatches((current) =>
      current.map((batch) => (batch.id === batchId ? { ...batch, ...batchInput } : batch))
    );
  };

  const addStudent = async (studentInput) => {
    const requestedStudentId = String(studentInput.studentId || '').trim().toUpperCase();
    const hasValidRequestedStudentId =
      requestedStudentId && requestedStudentId !== 'ST0000' && !students.some((item) => String(item?.studentId || '').trim().toUpperCase() === requestedStudentId);
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      const generatedStudentId = hasValidRequestedStudentId ? requestedStudentId : (await reserveAcademyMemberId('student'));
      const docRef = await addDoc(collection(db, 'academies', currentUser.academyId, 'students'), {
        ...studentInput,
        studentId: generatedStudentId,
        isActive: studentInput.isActive ?? true,
        createdAt: serverTimestamp(),
      });

      const newStudent = {
        id: docRef.id,
        isActive: studentInput.isActive ?? true,
        ...studentInput,
        studentId: generatedStudentId,
      };

      setStudents((current) => {
        if (current.some((student) => student.id === docRef.id)) {
          return current;
        }

        return [...current, newStudent];
      });
      setStudentsCount((count) => count + 1);
      return newStudent;
    }

    const newStudent = {
      id: `student-${Date.now()}`,
      isActive: studentInput.isActive ?? true,
      ...studentInput,
      studentId: hasValidRequestedStudentId ? requestedStudentId : getNextLocalStudentId(students),
    };

    setStudents((current) => [...current, newStudent]);
    setStudentsCount((count) => count + 1);
    return newStudent;
  };

  const updateStudent = async (studentId, studentInput) => {
    const existingStudent = students.find((student) => student.id === studentId);
    const nextStudentInput = {
      ...studentInput,
      studentId: existingStudent?.studentId || studentInput.studentId,
    };

    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await updateDoc(doc(db, 'academies', currentUser.academyId, 'students', studentId), {
        ...nextStudentInput,
        updatedAt: serverTimestamp(),
      });
    }

    setStudents((current) =>
      current.map((student) => (student.id === studentId ? { ...student, ...nextStudentInput } : student))
    );
  };

  const addStaffMember = async (staffInput) => {
    const requestedStaffId = String(staffInput.staffId || '').trim().toUpperCase();
    const hasValidRequestedStaffId =
      requestedStaffId && requestedStaffId !== 'TF0000' && !staff.some((item) => String(item?.staffId || '').trim().toUpperCase() === requestedStaffId);
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      const generatedStaffId = hasValidRequestedStaffId ? requestedStaffId : (await reserveAcademyMemberId('staff'));
      const docRef = await addDoc(collection(db, 'academies', currentUser.academyId, 'staff'), {
        ...staffInput,
        staffId: generatedStaffId,
        isActive: staffInput.isActive ?? true,
        createdAt: serverTimestamp(),
      });

      const newStaffMember = {
        id: docRef.id,
        isActive: staffInput.isActive ?? true,
        ...staffInput,
        staffId: generatedStaffId,
      };

      setStaff((current) => {
        if (current.some((member) => member?.id === docRef.id)) {
          return current;
        }

        return [...current, newStaffMember];
      });
      setStaffCount((count) => count + 1);
      return newStaffMember;
    }

    const newStaffMember = {
      id: `staff-${Date.now()}`,
      isActive: staffInput.isActive ?? true,
      ...staffInput,
      staffId: hasValidRequestedStaffId ? requestedStaffId : getNextLocalStaffId(staff),
    };

    setStaff((current) => [...current, newStaffMember]);
    setStaffCount((count) => count + 1);
    return newStaffMember;
  };

  const updateStaffMember = async (staffId, staffInput) => {
    const existingStaff = staff.find((member) => member.id === staffId);
    const nextStaffInput = {
      ...staffInput,
      staffId: existingStaff?.staffId || staffInput.staffId,
    };

    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await updateDoc(doc(db, 'academies', currentUser.academyId, 'staff', staffId), {
        ...nextStaffInput,
        updatedAt: serverTimestamp(),
      });
    }

    setStaff((current) =>
      current.map((member) => (member.id === staffId ? { ...member, ...nextStaffInput } : member))
    );
  };

  const saveSchedule = async ({ dateKey, batchId, batchName, entries }) => {
    const normalizedSchedule = {
      dateKey,
      batchId,
      batchName,
      entries,
      updatedAt: serverTimestamp(),
    };

    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      const scheduleId = `${dateKey}_${batchId}`;
      await setDoc(doc(db, 'academies', currentUser.academyId, 'schedules', scheduleId), {
        ...normalizedSchedule,
        createdAt: serverTimestamp(),
      });

      setSchedules((current) => {
        const existingIndex = current.findIndex(
          (item) => item.dateKey === dateKey && item.batchId === batchId
        );
        const nextItem = {
          id: scheduleId,
          dateKey,
          batchId,
          batchName,
          entries,
        };

        if (existingIndex === -1) {
          return [...current, nextItem];
        }

        return current.map((item, index) => (index === existingIndex ? nextItem : item));
      });
      return;
    }

    setSchedules((current) => {
      const existingIndex = current.findIndex(
        (item) => item.dateKey === dateKey && item.batchId === batchId
      );
      const nextItem = {
        id: `${dateKey}_${batchId}`,
        dateKey,
        batchId,
        batchName,
        entries,
      };

      if (existingIndex === -1) {
        return [...current, nextItem];
      }

      return current.map((item, index) => (index === existingIndex ? nextItem : item));
    });
  };

  const deleteSchedule = async ({ dateKey, batchId, scheduleId }) => {
    const resolvedScheduleId = scheduleId || `${dateKey}_${batchId}`;

    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await deleteDoc(doc(db, 'academies', currentUser.academyId, 'schedules', resolvedScheduleId));
    }

    setSchedules((current) =>
      current.filter(
        (item) =>
          !(
            item.id === resolvedScheduleId ||
            (item.dateKey === dateKey && item.batchId === batchId)
          )
      )
    );
  };

  const addEnquiry = async (enquiryInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      const docRef = await addDoc(collection(db, 'academies', currentUser.academyId, 'enquiries'), {
        ...enquiryInput,
        createdAt: serverTimestamp(),
      });

      const newEnquiry = { id: docRef.id, ...enquiryInput };
      setEnquiries((current) => [...current, newEnquiry]);
      return newEnquiry;
    }

    const newEnquiry = { id: `enquiry-${Date.now()}`, ...enquiryInput };
    setEnquiries((current) => [...current, newEnquiry]);
    return newEnquiry;
  };

  const updateEnquiry = async (enquiryId, enquiryInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await updateDoc(doc(db, 'academies', currentUser.academyId, 'enquiries', enquiryId), {
        ...enquiryInput,
        updatedAt: serverTimestamp(),
      });
    }

    setEnquiries((current) =>
      current.map((item) => (item.id === enquiryId ? { ...item, ...enquiryInput } : item))
    );
  };

  const deleteEnquiry = async (enquiryId) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await deleteDoc(doc(db, 'academies', currentUser.academyId, 'enquiries', enquiryId));
    }

    setEnquiries((current) => current.filter((item) => item.id !== enquiryId));
  };

  const addFinanceEntry = async (entryInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      const docRef = await addDoc(collection(db, 'academies', currentUser.academyId, 'transactions'), {
        ...entryInput,
        createdAt: serverTimestamp(),
      });

      const newEntry = { id: docRef.id, ...entryInput };
      setFinanceEntries((current) => [...current, newEntry]);
      return newEntry;
    }

    const newEntry = { id: `txn-${Date.now()}`, ...entryInput };
    setFinanceEntries((current) => [...current, newEntry]);
    return newEntry;
  };

  const updateFinanceEntry = async (entryId, entryInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await updateDoc(doc(db, 'academies', currentUser.academyId, 'transactions', entryId), {
        ...entryInput,
        updatedAt: serverTimestamp(),
      });
    }

    setFinanceEntries((current) =>
      current.map((item) => (item.id === entryId ? { ...item, ...entryInput } : item))
    );
  };

  const deleteFinanceEntry = async (entryId) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await deleteDoc(doc(db, 'academies', currentUser.academyId, 'transactions', entryId));
    }

    setFinanceEntries((current) => current.filter((item) => item.id !== entryId));
  };

  const saveStaffAttendance = async (attendanceInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      const docId = `${attendanceInput.date}_${attendanceInput.staffId}`;

      await setDoc(doc(db, 'academies', currentUser.academyId, 'staffAttendance', docId), {
        ...attendanceInput,
        updatedAt: serverTimestamp(),
      });
    }

    setStaffAttendanceRecords((current) => {
      const existingIndex = current.findIndex(
        (item) => item.date === attendanceInput.date && item.staffId === attendanceInput.staffId
      );
      const nextItem = {
        id: attendanceInput.id || `${attendanceInput.date}_${attendanceInput.staffId}`,
        ...attendanceInput,
      };

      if (existingIndex === -1) {
        return [...current, nextItem];
      }

      return current.map((item, index) => (index === existingIndex ? nextItem : item));
    });
  };

  const addTask = async (taskInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      const docRef = await addDoc(collection(db, 'academies', currentUser.academyId, 'tasks'), {
        ...taskInput,
        createdAt: serverTimestamp(),
      });
      const newTask = { id: docRef.id, ...taskInput };
      setTasks((current) => [...current, newTask]);
      return newTask;
    }

    const newTask = { id: `task-${Date.now()}`, ...taskInput };
    setTasks((current) => [...current, newTask]);
    return newTask;
  };

  const updateTask = async (taskId, taskInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await updateDoc(doc(db, 'academies', currentUser.academyId, 'tasks', taskId), {
        ...taskInput,
        updatedAt: serverTimestamp(),
      });
    }

    setTasks((current) => current.map((item) => (item.id === taskId ? { ...item, ...taskInput } : item)));
  };

  const addTransportRoute = async (routeInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      const docRef = await addDoc(collection(db, 'academies', currentUser.academyId, 'transportRoutes'), {
        ...routeInput,
        createdAt: serverTimestamp(),
      });
      const newRoute = { id: docRef.id, ...routeInput };
      setTransportRoutes((current) => [...current, newRoute]);
      return newRoute;
    }

    const newRoute = { id: `route-${Date.now()}`, ...routeInput };
    setTransportRoutes((current) => [...current, newRoute]);
    return newRoute;
  };

  const addNotice = async (noticeInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      const docRef = await addDoc(collection(db, 'academies', currentUser.academyId, 'notices'), {
        ...noticeInput,
        createdAt: serverTimestamp(),
      });
      const newNotice = { id: docRef.id, ...noticeInput };
      setNotices((current) => [...current, newNotice]);
      return newNotice;
    }

    const newNotice = { id: `notice-${Date.now()}`, ...noticeInput };
    setNotices((current) => [...current, newNotice]);
    return newNotice;
  };

  const updateNotice = async (noticeId, noticeInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await updateDoc(doc(db, 'academies', currentUser.academyId, 'notices', noticeId), {
        ...noticeInput,
        updatedAt: serverTimestamp(),
      });
    }

    setNotices((current) =>
      current.map((item) => (item.id === noticeId ? { ...item, ...noticeInput } : item))
    );
  };

  const deleteNotice = async (noticeId) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await deleteDoc(doc(db, 'academies', currentUser.academyId, 'notices', noticeId));
    }

    setNotices((current) => current.filter((item) => item.id !== noticeId));
  };

  const updateLeaveRequest = async (leaveId, leaveInput) => {
    if (isFirebaseConfigured && db && currentUser?.academyId && currentUser.role === 'admin') {
      await updateDoc(doc(db, 'academies', currentUser.academyId, 'leaveRequests', leaveId), {
        ...leaveInput,
        updatedAt: serverTimestamp(),
      });
    }

    setLeaveRequests((current) =>
      current.map((item) => (item.id === leaveId ? { ...item, ...leaveInput } : item))
    );
  };

  const addLeaveRequest = async (leaveInput) => {
    if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
      throw new Error('firebase-not-configured');
    }

    const payload = {
      ...leaveInput,
      createdAt: serverTimestamp(),
      status: leaveInput.status || 'Pending',
    };

    const docRef = await addDoc(collection(db, 'academies', currentUser.academyId, 'leaveRequests'), payload);
    const newLeave = { id: docRef.id, ...leaveInput, status: payload.status };
    setLeaveRequests((current) => [...current, newLeave]);
    return newLeave;
  };

  const refreshLeaveRequests = async () => {
    if (!isFirebaseConfigured || !db || !currentUser?.academyId) {
      return [];
    }

    const leaveSnap = await getDocs(collection(db, 'academies', currentUser.academyId, 'leaveRequests'));
    const allLeaves = leaveSnap.docs.map((leaveDoc) => ({ id: leaveDoc.id, ...leaveDoc.data() }));
    const visibleLeaves =
      currentUser.role === 'admin'
        ? allLeaves
        : allLeaves.filter((item) => item.requesterId === currentUser.profile.id);

    setLeaveRequests(visibleLeaves);
    return visibleLeaves;
  };

  const addFeeCollection = async (feeInput) => {
    const canCollectFees =
      currentUser?.role === 'admin' ||
      (currentUser?.role === 'staff' &&
        Object.values(currentUser?.profile?.permissionsByBatch || {}).some((perm) => perm?.collectFees));
    if (isFirebaseConfigured && db && currentUser?.academyId && canCollectFees) {
      const docRef = await addDoc(collection(db, 'academies', currentUser.academyId, 'fees'), {
        ...feeInput,
        createdAt: serverTimestamp(),
      });

      await addDoc(collection(db, 'academies', currentUser.academyId, 'transactions'), {
        type: 'income',
        category: 'Tuition Fees',
        amount: Number(feeInput.amountPaid || 0),
        paymentMethod: feeInput.paymentMode || 'Cash',
        date: feeInput.paymentDate || new Date().toISOString().split('T')[0],
        description: `Fee from ${feeInput.studentName || 'Student'} (${feeInput.studentRollNumber || '-'}) for ${feeInput.feeForMonth || ''}`,
        feeCollectionId: docRef.id,
        createdAt: serverTimestamp(),
      });

      const newFee = {
        id: docRef.id,
        ...feeInput,
      };

      setFeeCollections((current) => {
        if (current.some((fee) => fee?.id === docRef.id)) {
          return current;
        }

        return sanitizeFeeCollectionList([...current, newFee]);
      });

      return newFee;
    }

    const newFee = {
      id: `fee-${Date.now()}`,
      ...feeInput,
    };

    setFeeCollections((current) => sanitizeFeeCollectionList([...current, newFee]));
    setFinanceEntries((current) => [
      ...current,
      {
        id: `txn-${Date.now()}`,
        type: 'income',
        category: 'Tuition Fees',
        amount: Number(feeInput.amountPaid || 0),
        paymentMethod: feeInput.paymentMode || 'Cash',
        date: feeInput.paymentDate || new Date().toISOString().split('T')[0],
        description: `Fee from ${feeInput.studentName || 'Student'} (${feeInput.studentRollNumber || '-'}) for ${feeInput.feeForMonth || ''}`,
        feeCollectionId: newFee.id,
      },
    ]);
    return newFee;
  };

  const updateFeeCollection = async (feeId, feeInput) => {
    const canCollectFees =
      currentUser?.role === 'admin' ||
      (currentUser?.role === 'staff' &&
        Object.values(currentUser?.profile?.permissionsByBatch || {}).some((perm) => perm?.collectFees));
    if (isFirebaseConfigured && db && currentUser?.academyId && canCollectFees) {
      await updateDoc(doc(db, 'academies', currentUser.academyId, 'fees', feeId), {
        ...feeInput,
        updatedAt: serverTimestamp(),
      });

      const linkedTransactions = await getDocs(
        query(
          collection(db, 'academies', currentUser.academyId, 'transactions'),
          where('feeCollectionId', '==', feeId)
        )
      );

      await Promise.all(
        linkedTransactions.docs.map((transactionDoc) =>
          updateDoc(transactionDoc.ref, {
            amount: Number(feeInput.amountPaid || 0),
            paymentMethod: feeInput.paymentMode || 'Cash',
            date: feeInput.paymentDate || new Date().toISOString().split('T')[0],
            description: `Fee from ${feeInput.studentName || 'Student'} (${feeInput.studentRollNumber || '-'}) for ${feeInput.feeForMonth || ''}`,
            updatedAt: serverTimestamp(),
          })
        )
      );
    }

    setFeeCollections((current) =>
      sanitizeFeeCollectionList(
        current.map((fee) => (fee?.id === feeId ? { ...fee, ...feeInput } : fee))
      )
    );
    setFinanceEntries((current) =>
      current.map((entry) =>
        entry.feeCollectionId === feeId
          ? {
              ...entry,
              amount: Number(feeInput.amountPaid || 0),
              paymentMethod: feeInput.paymentMode || 'Cash',
              date: feeInput.paymentDate || new Date().toISOString().split('T')[0],
              description: `Fee from ${feeInput.studentName || 'Student'} (${feeInput.studentRollNumber || '-'}) for ${feeInput.feeForMonth || ''}`,
            }
          : entry
      )
    );
  };

  const deleteFeeCollection = async (feeId) => {
    const canCollectFees =
      currentUser?.role === 'admin' ||
      (currentUser?.role === 'staff' &&
        Object.values(currentUser?.profile?.permissionsByBatch || {}).some((perm) => perm?.collectFees));
    if (isFirebaseConfigured && db && currentUser?.academyId && canCollectFees) {
      await deleteDoc(doc(db, 'academies', currentUser.academyId, 'fees', feeId));

      const linkedTransactions = await getDocs(
        query(
          collection(db, 'academies', currentUser.academyId, 'transactions'),
          where('feeCollectionId', '==', feeId)
        )
      );

      await Promise.all(linkedTransactions.docs.map((transactionDoc) => deleteDoc(transactionDoc.ref)));
    }

    setFeeCollections((current) => current.filter((fee) => fee?.id !== feeId));
    setFinanceEntries((current) => current.filter((entry) => entry.feeCollectionId !== feeId));
  };

  const refreshGeneratedAcademyId = async () => {
    if (!db) {
      return 'AC0001';
    }

    if (!auth?.currentUser) {
      return generatedAcademyId;
    }

    setIsPreparingRegistration(true);

    try {
      const nextNumber = await ensureAcademyCounterInitialized();
      const nextId = formatAcademyId(nextNumber);
      setGeneratedAcademyId(nextId);
      return nextId;
    } finally {
      setIsPreparingRegistration(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isBootstrapping,
        signInAsRole,
        signInWithEmail,
        signInStudentWithCredentials,
        signInStaffWithCredentials,
        registerWithEmail,
        resetPassword,
        updateAcademyLogo,
        saveAcademyDetails,
        signOut,
        batches,
        students,
        staff,
        schedules,
        feeCollections,
        financeEntries,
        enquiries,
        staffAttendanceRecords,
        homework,
        studyMaterials,
        tasks,
        transportRoutes,
        leaveRequests,
        notices,
        studentsCount,
        staffCount,
        addBatch,
        updateBatch,
        addStudent,
        updateStudent,
        addStaffMember,
        updateStaffMember,
        saveSchedule,
        deleteSchedule,
        addFeeCollection,
        updateFeeCollection,
        deleteFeeCollection,
        addEnquiry,
        updateEnquiry,
        deleteEnquiry,
        addFinanceEntry,
        updateFinanceEntry,
        deleteFinanceEntry,
        saveStaffAttendance,
        addTask,
        updateTask,
        addTransportRoute,
        addNotice,
        updateNotice,
        deleteNotice,
        updateLeaveRequest,
        addLeaveRequest,
        refreshLeaveRequests,
        isFirebaseConfigured,
        generatedAcademyId,
        isPreparingRegistration,
        refreshGeneratedAcademyId,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

async function ensureAcademyCounterInitialized() {
  const counterRef = doc(db, ...REGISTRATION_COUNTER_DOC);
  const counterSnap = await getDoc(counterRef);

  if (counterSnap.exists()) {
    return getNextStandardNumber(counterSnap.data().nextStandardNumber || 1);
  }

  const initializedNextNumber = getNextStandardNumber(1);

  await setDoc(counterRef, {
    nextStandardNumber: initializedNextNumber,
    reservedPremiumNumbers: Array.from(RESERVED_PREMIUM_NUMBERS),
    updatedAt: serverTimestamp(),
  });

  return initializedNextNumber;
}

async function reserveNextAcademyId() {
  if (!db) {
    return 'AC0001';
  }

  await ensureAcademyCounterInitialized();

  const counterRef = doc(db, ...REGISTRATION_COUNTER_DOC);

  const assignedNumber = await runTransaction(db, async (transaction) => {
    const counterSnap = await transaction.get(counterRef);
    let currentNextNumber = getNextStandardNumber(counterSnap.data()?.nextStandardNumber || 1);
    let academyIdSnap = await transaction.get(doc(db, 'academies', formatAcademyId(currentNextNumber)));

    while (academyIdSnap.exists()) {
      currentNextNumber = getNextStandardNumber(currentNextNumber + 1);
      academyIdSnap = await transaction.get(doc(db, 'academies', formatAcademyId(currentNextNumber)));
    }

    const followingNumber = getNextStandardNumber(currentNextNumber + 1);

    transaction.set(
      counterRef,
      {
        nextStandardNumber: followingNumber,
        reservedPremiumNumbers: Array.from(RESERVED_PREMIUM_NUMBERS),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return currentNextNumber;
  });

  return formatAcademyId(assignedNumber);
}

function getNextStandardNumber(startNumber) {
  let candidate = Math.max(1, startNumber);

  while (RESERVED_PREMIUM_NUMBERS.has(candidate)) {
    candidate += 1;
  }

  return candidate;
}

function parseAcademyIdNumber(academyId) {
  const match = /^AC0*(\d+)$/.exec(String(academyId || '').trim().toUpperCase());

  if (!match) {
    return null;
  }

  return Number(match[1]);
}

function formatAcademyId(number) {
  return `AC${String(number).padStart(4, '0')}`;
}

function formatStudentId(number) {
  return `ST${String(Number(number) || 0).padStart(4, '0')}`;
}

function formatStaffId(number) {
  return `TF${String(Number(number) || 0).padStart(4, '0')}`;
}

function getNextLocalStudentId(students) {
  const nextNumber = getNextLocalMemberNumber(students, 'studentId');
  return formatStudentId(nextNumber);
}

function getNextLocalStaffId(staff) {
  const nextNumber = getNextLocalMemberNumber(staff, 'staffId');
  return formatStaffId(nextNumber);
}

function getNextLocalMemberNumber(records, fieldName) {
  const highestNumber = (records || []).reduce((highest, record) => {
    const parsedNumber = parseMemberIdNumber(record?.[fieldName]);
    return parsedNumber === null ? highest : Math.max(highest, parsedNumber);
  }, 0);

  return highestNumber + 1;
}

function parseMemberIdNumber(value) {
  const match = /^(?:ST|TF)0*(\d+)$/.exec(String(value || '').trim().toUpperCase());

  if (!match) {
    return null;
  }

  return Number(match[1]);
}

function normalizeAcademyId(value) {
  const normalized = String(value || '').trim().toUpperCase();
  const parsedNumber = parseAcademyIdNumber(normalized);

  return parsedNumber ? formatAcademyId(parsedNumber) : normalized;
}

function normalizeMemberId(value) {
  return String(value || '').trim().toUpperCase();
}

async function ensureReadableAcademyIdForProfile({ firebaseUser, profileRef, profileData }) {
  const currentAcademyId = String(profileData.academyId || '').trim();

  if (!currentAcademyId || currentAcademyId === 'LIVE' || parseAcademyIdNumber(currentAcademyId)) {
    return currentAcademyId || 'LIVE';
  }

  const oldAcademyRef = doc(db, 'academies', currentAcademyId);
  const oldAcademySnap = await getDoc(oldAcademyRef);
  const oldAcademyData = oldAcademySnap.exists() ? oldAcademySnap.data() : {};
  const ownerUid = oldAcademyData.ownerUid || oldAcademyData.adminUid || profileData.uid;

  if (ownerUid && ownerUid !== firebaseUser.uid) {
    return currentAcademyId;
  }

  const readableAcademyId = await reserveNextAcademyId();

  await setDoc(
    doc(db, 'academies', readableAcademyId),
    {
      ...oldAcademyData,
      academyId: readableAcademyId,
      instituteName:
        oldAcademyData.instituteName ||
        profileData.instituteName ||
        firebaseUser.displayName ||
        'OptiLearn Academy',
      adminUid: firebaseUser.uid,
      ownerUid: firebaseUser.uid,
      ownerEmail: firebaseUser.email || profileData.email || '',
      migratedFromAcademyId: currentAcademyId,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  await setDoc(
    profileRef,
    {
      academyId: readableAcademyId,
      previousAcademyId: currentAcademyId,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return readableAcademyId;
}

function getAcademyDetails(academyData, fallbackEmail = '') {
  return {
    email: academyData.email || academyData.ownerEmail || fallbackEmail,
    phone: academyData.phone || '',
    alternatePhone: academyData.alternatePhone || '',
    website: academyData.website || '',
    address: academyData.address || '',
  };
}

function sanitizeFeeCollectionList(fees) {
  if (!Array.isArray(fees)) {
    return [];
  }

  return fees
    .filter(Boolean)
    .map((fee) => sanitizeFeeRecord(fee))
    .filter((fee) => fee?.id);
}

function sanitizeFeeRecord(fee) {
  if (!fee || !fee.id) {
    return null;
  }

  return {
    ...fee,
    amountPaid: Number(fee.amountPaid || 0),
    discount: Number(fee.discount || 0),
    paymentMode: fee.paymentMode || 'Cash',
    studentName: fee.studentName || 'Unknown Student',
    studentRollNumber: fee.studentRollNumber || '-',
    feeForMonth: String(fee.feeForMonth || ''),
  };
}

async function getAdminProfile(firebaseUser) {
  if (db) {
    const profileRef = doc(db, 'adminProfiles', firebaseUser.uid);
    const profileSnap = await getDoc(profileRef);

    if (profileSnap.exists()) {
      const data = profileSnap.data();
      const academyId = await ensureReadableAcademyIdForProfile({
        firebaseUser,
        profileRef,
        profileData: data,
      });
      const academySnap = academyId !== 'LIVE' ? await getDoc(doc(db, 'academies', academyId)) : null;
      const academyData = academySnap?.exists() ? academySnap.data() : {};

      return {
        role: 'admin',
        academyId,
        academyName:
          academyData.instituteName ||
          academyData.name ||
          data.instituteName ||
          firebaseUser.displayName ||
          'OptiLearn Academy',
        academyLogoUrl: academyData.logoUrl || '',
        academyDetails: getAcademyDetails(academyData, firebaseUser.email || data.email || ''),
        profile: {
          id: firebaseUser.uid,
          name: data.fullName || firebaseUser.displayName || firebaseUser.email || 'OptiLearn User',
          email: firebaseUser.email || '',
        },
      };
    }

    const userRef = doc(db, 'users', firebaseUser.uid);
    const userSnap = await getDoc(userRef);

    if (userSnap.exists()) {
      const userData = userSnap.data();
      const academyId = userData.academyId || userData.academyCode || userData.instituteId;

      if (academyId) {
        const academyRef = doc(db, 'academies', academyId);
        const academySnap = await getDoc(academyRef);
        const academyData = academySnap.exists() ? academySnap.data() : {};

        return {
          role: 'admin',
          academyId,
          academyName:
            academyData.instituteName ||
            academyData.name ||
            userData.instituteName ||
            firebaseUser.displayName ||
            'OptiLearn Academy',
          academyLogoUrl: academyData.logoUrl || '',
          academyDetails: getAcademyDetails(academyData, firebaseUser.email || userData.email || ''),
          profile: {
            id: firebaseUser.uid,
            name:
              userData.fullName ||
              userData.name ||
              firebaseUser.displayName ||
              firebaseUser.email ||
              'OptiLearn User',
            email: firebaseUser.email || '',
          },
        };
      }
    }
  }

  return {
    role: 'admin',
    academyId: 'LIVE',
    academyName: firebaseUser.displayName || 'OptiLearn Academy',
    academyLogoUrl: '',
    academyDetails: getAcademyDetails({}, firebaseUser.email || ''),
    profile: {
      id: firebaseUser.uid,
      name: firebaseUser.displayName || firebaseUser.email || 'OptiLearn User',
      email: firebaseUser.email || '',
    },
  };
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }

  return context;
}
