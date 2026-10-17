// Mock data layer. Shapes mirror schema.sql so swapping in Supabase later is a drop-in change.

export type Role = "admin" | "teacher" | "student";
export type AttendanceStatus = "present" | "absent" | "late" | "leave";
export type VoucherStatus = "unpaid" | "partial" | "paid" | "waived";

export interface Student {
  id: string;
  rollNo: string;
  name: string;
  className: string;
  section: string;
  guardian: string;
  phone: string;
  gender: "male" | "female";
}

export interface Teacher {
  id: string;
  employeeNo: string;
  name: string;
  qualification: string;
  subjects: string[];
  phone: string;
}

export interface ClassSection {
  id: string;
  className: string;
  kind: "school" | "academy";
  section: string;
  classTeacher: string;
  strength: number;
}

export interface Voucher {
  id: string;
  voucherNo: string;
  studentId: string;
  studentName: string;
  month: string;
  amount: number;
  dueDate: string;
  status: VoucherStatus;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: "all" | "teachers" | "students";
  date: string;
}

export interface TimetableSlot {
  day: string;
  start: string;
  end: string;
  subject: string;
  teacher: string;
  room: string;
  section: string;
}

export interface MarkRow {
  subject: string;
  assessment: string;
  total: number;
  obtained: number;
}

export const CURRENT_STUDENT_ID = "s1";
export const CURRENT_TEACHER_NAME = "Sir Ahmed Raza";

export const students: Student[] = [
  { id: "s1", rollNo: "2026-001", name: "Ali Hassan", className: "Grade 9", section: "A", guardian: "Hassan Raza", phone: "0300-1234567", gender: "male" },
  { id: "s2", rollNo: "2026-002", name: "Fatima Noor", className: "Grade 9", section: "A", guardian: "Noor Ahmed", phone: "0301-2345678", gender: "female" },
  { id: "s3", rollNo: "2026-003", name: "Hamza Tariq", className: "Grade 9", section: "A", guardian: "Tariq Mehmood", phone: "0302-3456789", gender: "male" },
  { id: "s4", rollNo: "2026-004", name: "Ayesha Khan", className: "Grade 9", section: "A", guardian: "Imran Khan", phone: "0303-4567890", gender: "female" },
  { id: "s5", rollNo: "2026-005", name: "Usman Ghani", className: "Grade 9", section: "A", guardian: "Abdul Ghani", phone: "0304-5678901", gender: "male" },
  { id: "s6", rollNo: "2026-006", name: "Zainab Malik", className: "Grade 10", section: "B", guardian: "Malik Farooq", phone: "0305-6789012", gender: "female" },
  { id: "s7", rollNo: "2026-007", name: "Bilal Ahmad", className: "MDCAT", section: "Morning", guardian: "Ahmad Ali", phone: "0306-7890123", gender: "male" },
  { id: "s8", rollNo: "2026-008", name: "Maryam Siddiqui", className: "MDCAT", section: "Morning", guardian: "Siddiq Hussain", phone: "0307-8901234", gender: "female" },
];

export const teachers: Teacher[] = [
  { id: "t1", employeeNo: "EMP-001", name: "Sir Ahmed Raza", qualification: "MSc Mathematics", subjects: ["Mathematics", "Physics"], phone: "0321-1111111" },
  { id: "t2", employeeNo: "EMP-002", name: "Miss Sana Iqbal", qualification: "MA English", subjects: ["English"], phone: "0322-2222222" },
  { id: "t3", employeeNo: "EMP-003", name: "Sir Kamran Ali", qualification: "MSc Chemistry", subjects: ["Chemistry", "Biology"], phone: "0323-3333333" },
  { id: "t4", employeeNo: "EMP-004", name: "Miss Hina Farooq", qualification: "MA Islamiat", subjects: ["Islamiat", "Urdu"], phone: "0324-4444444" },
];

export const classSections: ClassSection[] = [
  { id: "c1", className: "Grade 9", kind: "school", section: "A", classTeacher: "Sir Ahmed Raza", strength: 5 },
  { id: "c2", className: "Grade 10", kind: "school", section: "B", classTeacher: "Miss Sana Iqbal", strength: 1 },
  { id: "c3", className: "MDCAT", kind: "academy", section: "Morning", classTeacher: "Sir Kamran Ali", strength: 2 },
];

export const vouchers: Voucher[] = [
  { id: "v1", voucherNo: "FV-2610-001", studentId: "s1", studentName: "Ali Hassan", month: "October 2026", amount: 4500, dueDate: "2026-10-10", status: "unpaid" },
  { id: "v2", voucherNo: "FV-2609-001", studentId: "s1", studentName: "Ali Hassan", month: "September 2026", amount: 4500, dueDate: "2026-09-10", status: "paid" },
  { id: "v3", voucherNo: "FV-2608-001", studentId: "s1", studentName: "Ali Hassan", month: "August 2026", amount: 4500, dueDate: "2026-08-10", status: "paid" },
  { id: "v4", voucherNo: "FV-2610-002", studentId: "s2", studentName: "Fatima Noor", month: "October 2026", amount: 4500, dueDate: "2026-10-10", status: "paid" },
  { id: "v5", voucherNo: "FV-2610-003", studentId: "s3", studentName: "Hamza Tariq", month: "October 2026", amount: 4500, dueDate: "2026-10-10", status: "partial" },
  { id: "v6", voucherNo: "FV-2610-007", studentId: "s7", studentName: "Bilal Ahmad", month: "October 2026", amount: 9000, dueDate: "2026-10-10", status: "unpaid" },
  { id: "v7", voucherNo: "FV-2610-008", studentId: "s8", studentName: "Maryam Siddiqui", month: "October 2026", amount: 9000, dueDate: "2026-10-10", status: "paid" },
];

export const announcements: Announcement[] = [
  { id: "a1", title: "Mid-term exams schedule", body: "Mid-term exams begin on 3 November. Date sheets will be shared this week.", audience: "all", date: "2026-10-14" },
  { id: "a2", title: "Parent-teacher meeting", body: "PTM is scheduled for Saturday 24 October, 10:00 AM to 1:00 PM.", audience: "all", date: "2026-10-12" },
  { id: "a3", title: "Marks entry deadline", body: "Teachers must submit quiz marks by 20 October.", audience: "teachers", date: "2026-10-10" },
];

export const timetable: TimetableSlot[] = [
  { day: "Mon", start: "08:00", end: "08:45", subject: "Mathematics", teacher: "Sir Ahmed Raza", room: "101", section: "Grade 9-A" },
  { day: "Mon", start: "08:45", end: "09:30", subject: "English", teacher: "Miss Sana Iqbal", room: "101", section: "Grade 9-A" },
  { day: "Mon", start: "09:45", end: "10:30", subject: "Physics", teacher: "Sir Ahmed Raza", room: "Lab 1", section: "Grade 9-A" },
  { day: "Tue", start: "08:00", end: "08:45", subject: "Chemistry", teacher: "Sir Kamran Ali", room: "Lab 2", section: "Grade 9-A" },
  { day: "Tue", start: "08:45", end: "09:30", subject: "Mathematics", teacher: "Sir Ahmed Raza", room: "101", section: "Grade 9-A" },
  { day: "Wed", start: "08:00", end: "08:45", subject: "Urdu", teacher: "Miss Hina Farooq", room: "101", section: "Grade 9-A" },
  { day: "Wed", start: "08:45", end: "09:30", subject: "Physics", teacher: "Sir Ahmed Raza", room: "Lab 1", section: "Grade 9-A" },
  { day: "Thu", start: "08:00", end: "08:45", subject: "English", teacher: "Miss Sana Iqbal", room: "101", section: "Grade 9-A" },
  { day: "Thu", start: "08:45", end: "09:30", subject: "Islamiat", teacher: "Miss Hina Farooq", room: "101", section: "Grade 9-A" },
  { day: "Fri", start: "08:00", end: "08:45", subject: "Mathematics", teacher: "Sir Ahmed Raza", room: "101", section: "Grade 9-A" },
  { day: "Fri", start: "08:45", end: "09:30", subject: "Biology", teacher: "Sir Kamran Ali", room: "Lab 2", section: "Grade 9-A" },
];

export const studentMarks: MarkRow[] = [
  { subject: "Mathematics", assessment: "Quiz 1", total: 20, obtained: 18 },
  { subject: "Mathematics", assessment: "Midterm", total: 50, obtained: 41 },
  { subject: "English", assessment: "Quiz 1", total: 20, obtained: 15 },
  { subject: "English", assessment: "Midterm", total: 50, obtained: 38 },
  { subject: "Physics", assessment: "Quiz 1", total: 20, obtained: 17 },
  { subject: "Physics", assessment: "Midterm", total: 50, obtained: 44 },
  { subject: "Chemistry", assessment: "Quiz 1", total: 20, obtained: 12 },
  { subject: "Urdu", assessment: "Quiz 1", total: 20, obtained: 16 },
];

// Student attendance history (last 20 school days) for the logged-in student.
export const studentAttendance: { date: string; status: AttendanceStatus }[] = Array.from(
  { length: 20 },
  (_, i) => {
    const d = new Date(2026, 9, 15 - i);
    const pattern: AttendanceStatus[] = ["present", "present", "present", "late", "present", "present", "absent", "present", "present", "leave"];
    return { date: d.toISOString().slice(0, 10), status: pattern[i % pattern.length] };
  },
);

export const gradeFor = (pct: number) =>
  pct >= 90 ? "A+" : pct >= 80 ? "A" : pct >= 70 ? "B" : pct >= 60 ? "C" : pct >= 50 ? "D" : "F";

export const rs = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;
