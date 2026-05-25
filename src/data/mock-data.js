export const academy = {
  id: 'academy-1',
  academyId: 'AC001',
  name: 'TOPPERS ACADEMY',
  adminUid: 'admin-1',
  adminEmail: 'toppers@gmail.com',
  adminName: 'TOPPERS ACADEMY',
  status: 'active',
  contactEmail: 'hello@optilearn.in',
  contactPhone: '+91 99999 99999',
  address: 'Bhopal, India',
  subscriptionStatus: 'active',
  plan: 'monthly',
};

export const batches = [
  {
    id: 'batch-1',
    name: 'TB1',
    location: 'Main Campus',
    teacher: 'Alan Sir',
    time: '7:00 PM - 8:00 PM',
    days: ['Mon', 'Wed', 'Fri'],
    maxSlots: 40,
    currentStudents: 1,
    batchFeeAmount: 1500,
    batchFeeType: 'Monthly',
    isActive: true,
  },
];

export const students = [
  {
    id: 'student-1',
    rollNumber: 'ST001',
    name: 'Aarav Sharma',
    fatherName: 'Manoj Sharma',
    motherName: 'Pooja Sharma',
    dob: '2010-04-12',
    mobile1: '9876543210',
    email: 'aarav@student.optilearn.in',
    gender: 'Male',
    address: 'Arera Colony',
    admissionDate: '2025-06-01',
    batchIds: ['batch-1'],
    batches: ['TB1'],
    transport: 'Route 1',
    feeType: 'Monthly',
    feeAmount: 1500,
    isActive: true,
  },
  {
    id: 'student-2',
    rollNumber: 'ST002',
    name: 'Siya Patel',
    fatherName: 'Rakesh Patel',
    motherName: 'Anita Patel',
    dob: '2011-09-18',
    mobile1: '9123456780',
    email: 'siya@student.optilearn.in',
    gender: 'Female',
    address: 'Kolar Road',
    admissionDate: '2025-06-08',
    batchIds: ['batch-1'],
    batches: ['TB1'],
    transport: 'Self',
    feeType: 'Monthly',
    feeAmount: 1800,
    isActive: true,
  },
];

export const staff = [
  {
    id: 'staff-1',
    name: 'Alan Sir',
    email: 'alan@toppersacademy.in',
    mobile: '9876501234',
    role: 'Mathematics Faculty',
    batchIds: ['batch-1'],
    batches: ['TB1'],
    isActive: true,
  },
  {
    id: 'staff-2',
    name: 'Meera Maam',
    email: 'meera@toppersacademy.in',
    mobile: '9876505555',
    role: 'Science Faculty',
    batchIds: ['batch-1'],
    batches: ['TB1'],
    isActive: true,
  },
];

export const schedules = [
  {
    id: 'schedule-1',
    dateKey: '2026-04-16',
    batchId: 'batch-1',
    batchName: 'TB1',
    entries: [
      {
        id: 'entry-1',
        type: 'class',
        subject: 'Mathematics',
        teacherId: 'staff-1',
        teacherName: 'Alan Sir',
        startTime: '18:00',
        endTime: '19:00',
      },
      {
        id: 'entry-2',
        type: 'break',
        subject: 'Break',
        teacherId: '',
        teacherName: '',
        startTime: '19:00',
        endTime: '19:15',
      },
      {
        id: 'entry-3',
        type: 'class',
        subject: 'Science',
        teacherId: 'staff-2',
        teacherName: 'Meera Maam',
        startTime: '19:15',
        endTime: '20:00',
      },
    ],
  },
];

export const roles = [
  {
    id: 'admin',
    title: 'Admin',
    description: 'Full institute management including batches, students, staff, fees, reports.',
  },
  {
    id: 'staff',
    title: 'Staff',
    description: 'Attendance, homework, exams, schedule, and notices for allowed batches.',
  },
  {
    id: 'student',
    title: 'Student',
    description: 'My academy, attendance, fee status, homework, quizzes, and transport.',
  },
];

export const currentUsers = {
  admin: {
    role: 'admin',
    academyId: academy.academyId,
    academyName: academy.name,
    profile: {
      id: academy.adminUid,
      name: academy.adminName ?? 'Institute Admin',
      email: academy.adminEmail,
    },
  },
  staff: {
    role: 'staff',
    academyId: academy.academyId,
    academyName: academy.name,
    profile: {
      id: 'staff-1',
      name: 'Alan Sir',
      email: 'alan@toppersacademy.in',
    },
  },
  student: {
    role: 'student',
    academyId: academy.academyId,
    academyName: academy.name,
    profile: {
      id: students[0].id,
      name: students[0].name,
      email: 'aarav@student.optilearn.in',
    },
  },
};

export const dashboardCards = [
  { label: 'Students', value: '124', accent: '#c2410c' },
  { label: 'Collections', value: 'Rs. 86k', accent: '#0f766e' },
  { label: 'Attendance', value: '92%', accent: '#7c3aed' },
  { label: 'Tasks', value: '18', accent: '#1d4ed8' },
];

export const roleFeatureMap = {
  admin: [
    {
      title: 'Batches',
      description: 'Batch list, create batch, edit batch, timing and faculty.',
      status: 'ready to build',
    },
    {
      title: 'Students',
      description: 'Admission form, active list, birthdays, ID card, profile.',
      status: 'ready to build',
    },
    {
      title: 'Attendance',
      description: 'Select batch, take attendance, send SMS, reports.',
      status: 'next after auth',
    },
    {
      title: 'Fees',
      description: 'Fee details, dues list, collection report, reminders.',
      status: 'next after auth',
    },
    {
      title: 'Exams',
      description: 'Create exam, record marks, result publishing, SMS.',
      status: 'later',
    },
    {
      title: 'Study Material',
      description: 'Upload files, manage links, student access.',
      status: 'later',
    },
    {
      title: 'Homework',
      description: 'Assign work, check submissions, remarks.',
      status: 'later',
    },
    {
      title: 'Quizzes',
      description: 'Create quiz, answer flow, score view.',
      status: 'later',
    },
    {
      title: 'Transport',
      description: 'Routes, student mapping, fee link.',
      status: 'later',
    },
    {
      title: 'Reports',
      description: 'Attendance reports, fee reports, staff reports.',
      status: 'later',
    },
  ],
  staff: [
    {
      title: 'Dashboard',
      description: 'Personal batch overview and notices.',
      status: 'ready to build',
    },
    {
      title: 'Attendance',
      description: 'Mark attendance only for assigned batches.',
      status: 'next after auth',
    },
    {
      title: 'Schedule',
      description: 'Class schedule and attendance-linked periods.',
      status: 'later',
    },
    {
      title: 'Homework',
      description: 'Create homework and review submissions.',
      status: 'later',
    },
    {
      title: 'Exams',
      description: 'Record marks and publish student performance.',
      status: 'later',
    },
  ],
  student: [
    {
      title: 'My Academy',
      description: 'Institute profile, timing, contact and notices.',
      status: 'ready to build',
    },
    {
      title: 'Attendance',
      description: 'Attendance calendar and summary.',
      status: 'next after auth',
    },
    {
      title: 'Fee Status',
      description: 'Paid, pending, reminders, and receipts.',
      status: 'next after auth',
    },
    {
      title: 'Homework',
      description: 'Assignments, upload work, deadlines.',
      status: 'later',
    },
    {
      title: 'Quizzes',
      description: 'Online quiz flow and result view.',
      status: 'later',
    },
  ],
};

export const attendanceRows = [
  { studentId: 'student-1', studentName: 'Aarav Sharma', rollNumber: 'ST001', status: 'Present' },
  { studentId: 'student-2', studentName: 'Siya Patel', rollNumber: 'ST002', status: 'Absent' },
];

export const feeSummary = {
  collectedThisMonth: 86000,
  totalDue: 24500,
  pendingCount: 17,
  receiptCount: 46,
  upiShare: 62,
  discountTotal: 3200,
};

export const feeCollections = [
  {
    id: 'fee-1',
    studentId: 'student-1',
    studentName: 'Aarav Sharma',
    studentRollNumber: 'ST001',
    feeForMonth: '2026-02',
    paymentDate: '2026-02-06',
    amountPaid: 1500,
    totalAmount: 1500,
    discount: 0,
    paymentMode: 'UPI',
  },
  {
    id: 'fee-2',
    studentId: 'student-2',
    studentName: 'Siya Patel',
    studentRollNumber: 'ST002',
    feeForMonth: '2026-01',
    paymentDate: '2026-01-11',
    amountPaid: 1700,
    totalAmount: 1800,
    discount: 100,
    paymentMode: 'Cash',
  },
];

export const financeEntries = [
  {
    id: 'txn-1',
    type: 'income',
    category: 'Tuition Fees',
    amount: 3000,
    paymentMethod: 'Cash',
    date: '2026-04-16',
    description: 'Fee from ZABIULLA KHAN (S0001) for 2026-01',
  },
  {
    id: 'txn-2',
    type: 'income',
    category: 'Tuition Fees',
    amount: 3000,
    paymentMethod: 'Cash',
    date: '2026-04-16',
    description: 'Fee from ZABIULLA KHAN (S0001) for 2026-02',
  },
  {
    id: 'txn-3',
    type: 'expense',
    category: 'Subscription',
    amount: 1,
    paymentMethod: 'Card',
    date: '2026-03-25',
    description: 'Subscription payment for monthly plan. Payment ID: Pay_SVUDP7PhPsWBC4',
  },
  {
    id: 'txn-4',
    type: 'expense',
    category: 'Subscription',
    amount: 1,
    paymentMethod: 'Card',
    date: '2026-01-20',
    description: 'Subscription payment for monthly plan. Payment ID: pay_S61RtcdoErF8x8',
  },
];

export const enquiries = [
  {
    id: 'enquiry-1',
    studentName: 'Riya Khan',
    mobile: '9876540011',
    email: 'riya.parent@example.com',
    interestedClass: 'TB1',
    source: 'Instagram',
    followUpDate: '2026-04-24',
    status: 'Follow-up',
    notes: 'Parent wants evening batch details.',
  },
  {
    id: 'enquiry-2',
    studentName: 'Dev Mehta',
    mobile: '9876540022',
    email: '',
    interestedClass: 'TB1',
    source: 'Walk-in',
    followUpDate: '',
    status: 'New',
    notes: 'Asked about demo class availability.',
  },
];

export const staffAttendanceRecords = [
  {
    id: 'staff-att-1',
    date: '2026-04-21',
    staffId: 'staff-1',
    staffName: 'Alan Sir',
    status: 'Present',
  },
];

export const notices = [
  {
    id: 'notice-1',
    title: 'Unit test on Friday',
    audience: 'Students',
    description: 'All Batch A and Batch B students should carry notebooks and ID cards.',
    date: '2026-03-26',
    expiresOn: '2026-05-01',
    status: 'active',
  },
  {
    id: 'notice-2',
    title: 'Staff meeting',
    audience: 'Staff',
    description: 'Monthly staff review at 4:30 PM in the admin office.',
    date: '2026-03-27',
    expiresOn: '2026-04-10',
    status: 'expired',
  },
  {
    id: 'notice-3',
    title: 'Fee reminder cycle',
    audience: 'All',
    description: 'Monthly fee reminders will be sent to all pending students this evening.',
    date: '2026-03-28',
    expiresOn: '2026-05-02',
    status: 'active',
  },
];

export const tasks = [
  {
    id: 'task-1',
    title: 'Prepare April exam seating',
    description: 'Finalize seating chart for batch TB1.',
    category: 'Admin',
    priority: 'Medium',
    assignedTo: 'Unassigned',
    status: 'Pending',
    createdAt: '2026-04-20',
  },
  {
    id: 'task-2',
    title: 'Update fee reminders',
    description: 'Send reminder to students with 2 months due.',
    category: 'Fees',
    priority: 'High',
    assignedTo: 'Alan Sir',
    status: 'Completed',
    createdAt: '2026-04-18',
  },
];

export const transportRoutes = [
  {
    id: 'route-1',
    routeName: 'North Route',
    vehicleNumber: 'MP04-AB-1234',
    driverName: 'Kamal',
    driverContact: '9876547788',
    pickupPoints: ['Point A', 'Point B', 'Point C'],
    monthlyFee: 1200,
  },
];

export const leaveRequests = [
  {
    id: 'leave-1',
    requesterName: 'Alan Sir',
    requesterType: 'Staff',
    fromDate: '2026-04-23',
    toDate: '2026-04-24',
    reason: 'Medical leave',
    status: 'Pending',
  },
  {
    id: 'leave-2',
    requesterName: 'Aarav Sharma',
    requesterType: 'Student',
    fromDate: '2026-04-19',
    toDate: '2026-04-19',
    reason: 'Family function',
    status: 'Approved',
  },
];

export const legalPolicies = {
  privacy: {
    title: 'Privacy Policy',
    updatedAt: '21/04/2026',
    sections: [
      ['1. Information We Collect', 'We collect information you provide directly to us, such as when you create an account, update your profile, or communicate with us. This may include name, email, phone number, and institute details.'],
      ['2. How We Use Your Information', 'We use the information we collect to provide, maintain, and improve our services, to process transactions, and to communicate with you.'],
      ['3. Data Security', 'We implement appropriate technical and organizational measures to protect the security of your personal information.'],
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    updatedAt: '21/04/2026',
    sections: [
      ['1. Acceptance of Terms', 'By accessing or using our service, you agree to be bound by these Terms. If you disagree with any part of the terms, then you may not access the service.'],
      ['2. User Accounts', 'When you create an account with us, you must provide us information that is accurate, complete, and current at all times.'],
      ['3. Intellectual Property', 'The Service and its original content, features, and functionality are and will remain the exclusive property of OptiLearn and its licensors.'],
    ],
  },
  refund: {
    title: 'Refund Policy',
    updatedAt: '21/04/2026',
    sections: [
      ['1. Trial Period', 'We offer a 7-day free trial for new academies. You will not be charged during this period.'],
      ['2. Subscription Refunds', 'Subscriptions are billed in advance. We do not offer refunds for partial months or unused portions of annual subscriptions once the payment is processed, except where required by law.'],
      ['3. Cancellation', 'You may cancel your subscription at any time. Your access will continue until the end of the current billing cycle.'],
    ],
  },
  subscription: {
    title: 'Subscription Policy',
    updatedAt: '21/04/2026',
    sections: [
      ['1. Billing Cycle', 'The membership fee for the OptiLearn service will be charged to your Payment Method on the specific payment date indicated on the Account page.'],
      ['2. Payment Methods', 'To use the OptiLearn service you must provide one or more Payment Methods. You authorize us to charge any Payment Method associated to your account in case your primary Payment Method is declined.'],
      ['3. Changes to Price', 'We reserve the right to change our subscription plans or adjust pricing for our service or any components thereof in any manner and at any time as we may determine in our sole and absolute discretion.'],
    ],
  },
  sharing: {
    title: 'App Data Sharing',
    updatedAt: '21/04/2026',
    sections: [
      ['1. Third-Party Services', 'We do not sell your personal data to third parties. We may share data with trusted third-party service providers solely for the purpose of providing our services.'],
      ['2. Student Data', 'Student data entered into the system belongs to the Academy. We act as a data processor. We do not use student data for marketing purposes.'],
      ['3. Legal Requirements', 'We may disclose your information if required to do so by law or in the good faith belief that such action is necessary to comply with a legal obligation.'],
    ],
  },
};

export const reports = [
  {
    id: 'report-1',
    title: 'Attendance Report',
    description: 'Overall monthly attendance across active batches.',
    value: '92%',
  },
  {
    id: 'report-2',
    title: 'Fee Collection Report',
    description: 'Current month collection against expected fee plan.',
    value: 'Rs. 86,000',
  },
  {
    id: 'report-3',
    title: 'Staff Attendance Report',
    description: 'Teaching hours captured from scheduled classes.',
    value: '148 hrs',
  },
];
