import {
  attendanceRows,
  batches,
  currentUsers,
  legalPolicies,
  leaveRequests,
  enquiries,
  dashboardCards,
  financeEntries,
  feeSummary,
  feeCollections,
  notices,
  reports,
  roleFeatureMap,
  schedules,
  staff,
  staffAttendanceRecords,
  students,
  tasks,
  transportRoutes,
} from '@/src/data/mock-data';

export function getCurrentUserForRole(role) {
  return currentUsers[role];
}

export function getDashboardCards() {
  return dashboardCards;
}

export function getFeaturesForRole(role) {
  return roleFeatureMap[role];
}

export function getAllStudents() {
  return students;
}

export function getStudentById(id) {
  return students.find((student) => student.id === id) ?? null;
}

export function getAllBatches() {
  return batches;
}

export function getAllStaff() {
  return staff;
}

export function getSchedules() {
  return schedules;
}

export function getAttendanceRows() {
  return attendanceRows;
}

export function getFeeSummary() {
  return feeSummary;
}

export function getFeeCollections() {
  return feeCollections;
}

export function getFinanceEntries() {
  return financeEntries;
}

export function getEnquiries() {
  return enquiries;
}

export function getStaffAttendanceRecords() {
  return staffAttendanceRecords;
}

export function getNotices() {
  return notices;
}

export function getReports() {
  return reports;
}

export function getTasks() {
  return tasks;
}

export function getTransportRoutes() {
  return transportRoutes;
}

export function getLeaveRequests() {
  return leaveRequests;
}

export function getLegalPolicies() {
  return legalPolicies;
}
