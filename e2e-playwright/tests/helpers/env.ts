import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const E2E = {
  baseUrl: process.env.E2E_BASE_URL || 'http://localhost:5173',
  apiUrl: process.env.E2E_API_URL || 'http://localhost:5001',
  studentEmail: process.env.E2E_STUDENT_EMAIL || '',
  studentPassword: process.env.E2E_STUDENT_PASSWORD || '',
  facultyEmail: process.env.E2E_FACULTY_EMAIL || '',
  facultyPassword: process.env.E2E_FACULTY_PASSWORD || '',
  studentName: process.env.E2E_STUDENT_NAME || '',
  offerFile: path.resolve(process.cwd(), process.env.E2E_OFFER_LETTER_FILE || './test-data/offer_letter.pdf'),
  completionFile: path.resolve(process.cwd(), process.env.E2E_COMPLETION_CERT_FILE || './test-data/completion_certificate.pdf'),
  reportFile: path.resolve(process.cwd(), process.env.E2E_INTERNSHIP_REPORT_FILE || './test-data/internship_report.docx')
};

export const hasRequiredCreds = () =>
  Boolean(E2E.studentEmail && E2E.studentPassword && E2E.facultyEmail && E2E.facultyPassword);
