'use client';

import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, Save, ShieldAlert } from 'lucide-react';
import { courseFinalExamApi } from '@/services/courseFinalExamService';
import { CourseResponse } from '@/services/courseService';

export function FinalExamSettings({ course }: { course: CourseResponse }) {
  const queryClient = useQueryClient();
  const statusQuery = useQuery({ queryKey: ['course-final-exam', course.id], queryFn: async () => (await courseFinalExamApi.getStatus(course.id)).data });
  const certificatesQuery = useQuery({ queryKey: ['course-certificates', course.id], queryFn: async () => (await courseFinalExamApi.getCourseCertificates(course.id)).data, enabled: Boolean(statusQuery.data?.configured) });
  const quizzes = useMemo(() => (course.sections || []).flatMap((section) => section.topics || []).filter((topic) => topic.type?.toLowerCase() === 'quiz'), [course.sections]);
  const [topicId, setTopicId] = useState('');
  const [pass, setPass] = useState('70');
  const [attempts, setAttempts] = useState('3');
  const [title, setTitle] = useState('Certificate of Completion');
  const [issuer, setIssuer] = useState("Let's Learn");
  const [revocationReason, setRevocationReason] = useState('');
  const revokeMutation = useMutation({
    mutationFn: (certificateId: string) => courseFinalExamApi.revoke(certificateId, revocationReason.trim()),
    onSuccess: async () => {
      setRevocationReason('');
      setNotice('Certificate revoked. Its verification link will now show it as invalid.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['course-certificates', course.id] }),
        queryClient.invalidateQueries({ queryKey: ['course-final-exam', course.id] }),
      ]);
    },
  });
  const mutation = useMutation({
    mutationFn: () => courseFinalExamApi.configure(course.id, { topicId, passingScorePercent: Number(pass), attemptLimit: Number(attempts), certificateTitle: title.trim(), issuerName: issuer.trim() }),
    onSuccess: async () => { await queryClient.invalidateQueries({ queryKey: ['course-final-exam', course.id] }); setNotice('Final exam settings saved.'); },
  });
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const value = statusQuery.data;
    if (!value?.configured) return;
    setTopicId(value.topicId || ''); setPass(String(value.passingScorePercent)); setAttempts(String(value.attemptLimit));
    setTitle(value.certificateTitle || 'Certificate of Completion'); setIssuer(value.issuerName || "Let's Learn");
  }, [statusQuery.data]);
  const selectedTitle = quizzes.find((topic) => topic.id === topicId)?.title;
  return <div className="mx-auto max-w-3xl rounded-2xl border border-[#DCE5EE] bg-white p-6 shadow-sm">
    <div className="mb-6 flex items-start gap-3"><div className="rounded-xl bg-[#EEF5FA] p-3 text-[#275F89]"><Award size={21}/></div><div><h2 className="text-xl font-bold text-[#17324B]">Final exam and certificate</h2><p className="mt-1 text-sm text-[#687B8D]">Select a quiz with no previous attempts. Learners unlock it after completing the other course topics.</p></div></div>
    {statusQuery.isError ? <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">Could not load final exam settings.</p> : null}
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="sm:col-span-2"><span className="mb-1 block text-sm font-semibold text-[#304A61]">Final exam quiz</span><select value={topicId} onChange={(event) => setTopicId(event.target.value)} className="min-h-11 w-full rounded-lg border border-[#C9D5E0] px-3 text-sm"><option value="">Choose a quiz</option>{quizzes.map((topic) => <option key={topic.id} value={topic.id}>{topic.title}</option>)}</select>{quizzes.length === 0 ? <span className="mt-1 block text-xs text-amber-700">Create a quiz in this course first.</span> : null}{selectedTitle ? <span className="mt-1 block text-xs text-[#687B8D]">Selected: {selectedTitle}</span> : null}</label>
      <label><span className="mb-1 block text-sm font-semibold text-[#304A61]">Passing score (%)</span><input type="number" min="1" max="100" value={pass} onChange={(event) => setPass(event.target.value)} className="min-h-11 w-full rounded-lg border border-[#C9D5E0] px-3"/></label>
      <label><span className="mb-1 block text-sm font-semibold text-[#304A61]">Maximum attempts</span><input type="number" min="1" max="20" value={attempts} onChange={(event) => setAttempts(event.target.value)} className="min-h-11 w-full rounded-lg border border-[#C9D5E0] px-3"/></label>
      <label><span className="mb-1 block text-sm font-semibold text-[#304A61]">Certificate title</span><input maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} className="min-h-11 w-full rounded-lg border border-[#C9D5E0] px-3"/></label>
      <label><span className="mb-1 block text-sm font-semibold text-[#304A61]">Issuer name</span><input maxLength={160} value={issuer} onChange={(event) => setIssuer(event.target.value)} className="min-h-11 w-full rounded-lg border border-[#C9D5E0] px-3"/></label>
    </div>
    {mutation.isError ? <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{(mutation.error as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not save settings.'}</p> : null}
    {notice ? <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{notice}</p> : null}
    <button disabled={!topicId || mutation.isPending} onClick={() => { setNotice(''); mutation.mutate(); }} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#245B85] px-4 text-sm font-bold text-white disabled:opacity-50"><Save size={16}/>{mutation.isPending ? 'Saving…' : 'Save final exam'}</button>
    {statusQuery.data?.configured ? <section className="mt-8 border-t border-[#E4EAF0] pt-6">
      <div className="mb-4 flex items-start gap-3"><ShieldAlert size={19} className="mt-0.5 text-[#8B6632]"/><div><h3 className="font-bold text-[#17324B]">Issued certificates</h3><p className="mt-1 text-sm text-[#687B8D]">Revoke a certificate if it was issued in error. The public verification page will immediately show it as invalid.</p></div></div>
      {certificatesQuery.isLoading ? <p className="text-sm text-[#687B8D]">Loading issued certificates…</p> : certificatesQuery.isError ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">Could not load the course certificates.</p> : certificatesQuery.data?.length ? <>
        <label className="mb-3 block"><span className="mb-1 block text-xs font-semibold text-[#304A61]">Reason for revocation</span><input maxLength={500} value={revocationReason} onChange={(event) => setRevocationReason(event.target.value)} placeholder="For example: exam result was invalidated" className="min-h-10 w-full rounded-lg border border-[#C9D5E0] px-3 text-sm"/></label>
        <div className="space-y-2">{certificatesQuery.data.map((certificate) => <div key={certificate.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8EF] p-3"><div><p className="text-sm font-semibold text-[#24384A]">{certificate.studentName}</p><p className="text-xs text-[#687B8D]">{certificate.courseTitle} · {Math.round(certificate.scorePercent)}% · {new Date(certificate.issuedAt).toLocaleDateString()}</p><p className={`mt-1 text-xs font-bold ${certificate.isValid ? 'text-emerald-700' : 'text-red-700'}`}>{certificate.isValid ? 'Valid' : `Revoked${certificate.revocationReason ? `: ${certificate.revocationReason}` : ''}`}</p></div>{certificate.isValid ? <button disabled={!revocationReason.trim() || revokeMutation.isPending} onClick={() => { setNotice(''); revokeMutation.mutate(certificate.id); }} className="min-h-9 rounded-lg border border-red-200 px-3 text-xs font-bold text-red-700 disabled:opacity-40">{revokeMutation.isPending ? 'Revoking…' : 'Revoke certificate'}</button> : null}</div>)}</div>
      </> : <p className="text-sm text-[#687B8D]">No certificates have been issued for this course yet.</p>}
      {revokeMutation.isError ? <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{(revokeMutation.error as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not revoke certificate.'}</p> : null}
    </section> : null}
  </div>;
}
