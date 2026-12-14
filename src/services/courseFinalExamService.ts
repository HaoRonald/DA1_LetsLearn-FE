import axiosInstance from '@/lib/axios';

export interface CourseCertificate {
  id: string; verificationCode: string; courseId: string; courseTitle: string; certificateTitle: string;
  studentName: string; issuerName: string; scorePercent: number; issuedAt: string;
  revokedAt?: string | null; revocationReason?: string | null; isValid: boolean;
}
export interface CourseFinalExamStatus {
  courseId: string; configured: boolean; unlocked: boolean; lockedReason?: string | null;
  topicId?: string | null; courseTitle?: string | null; certificateTitle?: string | null;
  issuerName?: string | null; passingScorePercent: number; attemptLimit: number; attemptsUsed: number;
  latestScorePercent?: number | null; certificate?: CourseCertificate | null;
  questions?: Array<{ id: string; type?: string; questionText?: string; defaultMark?: number; multiple: boolean; choices: Array<{ id: string; text?: string }> }>;
}
export interface CertificateVerification {
  found: boolean; isValid: boolean; courseTitle?: string; studentName?: string; issuerName?: string;
  scorePercent?: number; issuedAt?: string; revokedAt?: string;
}
export const courseFinalExamApi = {
  getStatus: (courseId: string) => axiosInstance.get<CourseFinalExamStatus>(`/courses/${courseId}/final-exam`),
  configure: (courseId: string, data: { topicId: string; passingScorePercent: number; attemptLimit: number; certificateTitle: string; issuerName: string }) => axiosInstance.put<CourseFinalExamStatus>(`/courses/${courseId}/final-exam`, data),
  getMine: () => axiosInstance.get<CourseCertificate[]>('/certificates/me'),
  getCourseCertificates: (courseId: string) => axiosInstance.get<CourseCertificate[]>(`/courses/${courseId}/certificates`),
  revoke: (certificateId: string, reason: string) => axiosInstance.post<CourseCertificate>(`/certificates/${certificateId}/revoke`, { reason }),
  verify: (code: string) => axiosInstance.get<CertificateVerification>(`/certificates/verify/${encodeURIComponent(code)}`),
  submit: (courseId: string, requestId: string, answers: Array<{ topicQuizQuestionId: string; answer: string }>) => axiosInstance.post(`/courses/${courseId}/final-exam/submit`, { requestId, answers }),
};
