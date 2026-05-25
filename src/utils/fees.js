export function getStudentsForBatch(students, batch) {
  if (!batch) {
    return [];
  }

  return students.filter((student) => {
    if (!student.isActive) {
      return false;
    }

    if (Array.isArray(student.batchIds) && student.batchIds.includes(batch.id)) {
      return true;
    }

    return Array.isArray(student.batches) && student.batches.includes(batch.name);
  });
}

export function getPendingPeriodsForStudent(student, feeCollections, dueUpToDate = new Date()) {
  const allPeriods = getDuePeriodsForStudent(student, dueUpToDate);
  const paidPeriods = getPaidPeriodsForStudent(student, feeCollections);

  return allPeriods.filter((periodKey) => !paidPeriods.has(periodKey));
}

export function getDuePeriodsForStudent(student, dueUpToDate = new Date()) {
  if (!student?.isActive || !student?.admissionDate || !student?.feeType) {
    return [];
  }

  const pending = [];
  const admissionDate = new Date(student.admissionDate);
  if (Number.isNaN(admissionDate.getTime())) {
    return [];
  }
  const endDate = new Date(dueUpToDate);
  endDate.setHours(23, 59, 59, 999);

  if (student.feeType === 'Yearly') {
    let currentYear = admissionDate.getFullYear();
    while (currentYear <= endDate.getFullYear()) {
      const periodKey = `${currentYear}`;
      pending.push(periodKey);
      currentYear += 1;
    }
    return pending;
  }

  const currentDate = new Date(admissionDate.getFullYear(), admissionDate.getMonth(), 1);
  while (currentDate <= endDate) {
    const periodKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
    pending.push(periodKey);
    currentDate.setMonth(currentDate.getMonth() + 1);
  }

  return pending;
}

export function getPaidPeriodsForStudent(student, feeCollections) {
  const studentIdentityKeys = [
    student?.id,
    student?.studentId,
    student?.rollNumber,
    student?.admissionNumber,
    student?.name,
  ]
    .map(normalizeIdentity)
    .filter(Boolean);

  return new Set(
    (feeCollections || [])
      .filter((collection) => {
        const collectionIdentityKeys = [
          collection?.studentId,
          collection?.studentDocId,
          collection?.studentUid,
          collection?.studentRollNumber,
          collection?.rollNumber,
          collection?.studentIdText,
          collection?.studentName,
          collection?.student?.id,
          collection?.student?.studentId,
          collection?.student?.rollNumber,
        ]
          .map(normalizeIdentity)
          .filter(Boolean);

        return collectionIdentityKeys.some((key) => studentIdentityKeys.includes(key));
      })
      .map((collection) => normalizeFeePeriodKey(collection?.feeForMonth, student?.feeType))
      .filter(Boolean)
  );
}

function normalizeIdentity(value) {
  return String(value || '').trim().toUpperCase();
}

export function formatFeePeriodLabel(period, feeType) {
  if (feeType === 'Yearly') {
    return period;
  }

  const date = new Date(`${period}-02`);
  return date.toLocaleString('default', { month: 'short', year: 'numeric' });
}

export function getStudentFeeAmount(student) {
  return Number(student?.feeAmount || 0) + Number(student?.transportFee || 0);
}

export function getStudentDueSummary(student, feeCollections, dueUpToDate = new Date()) {
  const pendingPeriods = getPendingPeriodsForStudent(student, feeCollections, dueUpToDate);
  const monthlyAmount = getStudentFeeAmount(student);
  return {
    pendingPeriods,
    totalDue: monthlyAmount * pendingPeriods.length,
    monthlyAmount,
  };
}

export function formatPaymentDate(value) {
  return new Date(value).toLocaleDateString('en-GB');
}

function normalizeFeePeriodKey(value, feeType) {
  const raw = String(value || '').trim();
  if (!raw) {
    return '';
  }

  if (feeType === 'Yearly') {
    const yearMatch = /^(\d{4})$/.exec(raw);
    if (yearMatch) {
      return yearMatch[1];
    }

    const parsedYearDate = new Date(raw);
    if (!Number.isNaN(parsedYearDate.getTime())) {
      return String(parsedYearDate.getFullYear());
    }

    return raw;
  }

  const monthKeyMatch = /^(\d{4})-(\d{2})$/.exec(raw);
  if (monthKeyMatch) {
    return `${monthKeyMatch[1]}-${monthKeyMatch[2]}`;
  }

  const monthNameMatch = /^([A-Za-z]+)\s+(\d{4})$/.exec(raw);
  if (monthNameMatch) {
    const parsedMonth = new Date(`${monthNameMatch[1]} 01, ${monthNameMatch[2]}`);
    if (!Number.isNaN(parsedMonth.getTime())) {
      return `${parsedMonth.getFullYear()}-${String(parsedMonth.getMonth() + 1).padStart(2, '0')}`;
    }
  }

  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
  }

  return raw;
}
