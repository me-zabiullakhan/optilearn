export function isNoticeExpired(notice, todayKey = getTodayKey()) {
  const explicitStatus = String(notice?.status || '').toLowerCase();
  if (explicitStatus === 'expired') {
    return true;
  }

  const expiresOn = String(notice?.expiresOn || '').trim();
  return Boolean(expiresOn && expiresOn < todayKey);
}

export function canUserSeeNotice(notice, role, studentBatchIds = [], staffBatchIds = [], todayKey = getTodayKey()) {
  if (isNoticeExpired(notice, todayKey)) {
    return false;
  }

  const audience = String(notice?.audience || notice?.targetAudience || 'All');
  const batchIds = normalizeIds(notice?.batchIds?.length ? notice.batchIds : notice?.batchId ? [notice.batchId] : []);

  if (audience === 'All') {
    return true;
  }
  if (audience === 'Students') {
    return role === 'student';
  }
  if (audience === 'Staff' || audience === 'Teachers') {
    return role === 'staff';
  }
  if (audience === 'Batch') {
    if (role === 'student') {
      return batchIds.some((batchId) => studentBatchIds.includes(batchId));
    }
    if (role === 'staff') {
      return batchIds.some((batchId) => staffBatchIds.includes(batchId));
    }
  }
  return role === 'admin';
}

export function getTodayKey() {
  return new Date().toISOString().split('T')[0];
}

function normalizeIds(values) {
  return values.filter(Boolean).map((value) => String(value));
}
