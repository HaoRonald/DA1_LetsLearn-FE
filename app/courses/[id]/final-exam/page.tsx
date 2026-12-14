'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { Award, ArrowLeft, CheckCircle2, LockKeyhole } from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';
import { courseFinalExamApi } from '@/services/courseFinalExamService';

const createRequestId = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;

export default function FinalExamPage() {
  const { id: courseId } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const requestStorageKey = `final-exam-request:${courseId}`;
  const [requestId, setRequestId] = useState(() => typeof window === 'undefined' ? createRequestId() : window.localStorage.getItem(requestStorageKey) || createRequestId());
  const query = useQuery({ queryKey: ['course-final-exam', courseId], queryFn: async () => (await courseFinalExamApi.getStatus(courseId)).data, enabled: Boolean(courseId) });
  const submit = useMutation({
    mutationFn: async () => {
      const status = query.data;
      if (!status?.configured) throw new Error('Final exam is not configured.');
      window.localStorage.setItem(requestStorageKey, requestId);
      const response = await courseFinalExamApi.submit(courseId, requestId, (status.questions || []).map((question) => ({ topicQuizQuestionId: question.id, answer: answers[question.id] ?? '' })));
      return response.data as { scorePercent: number; passingScorePercent: number; passed: boolean; certificate?: { id: string } | null };
    },
    onSuccess: async () => { const nextRequestId = createRequestId(); setRequestId(nextRequestId); window.localStorage.setItem(requestStorageKey, nextRequestId); await Promise.all([queryClient.invalidateQueries({ queryKey: ['course-final-exam', courseId] }), queryClient.invalidateQueries({ queryKey: ['certificates', 'me'] })]); },
  });
  const status = query.data;
  const questions = status?.questions || [];
  const canSubmit = questions.length > 0 && questions.every((question) => Object.prototype.hasOwnProperty.call(answers, question.id)) && !submit.isPending;

  return <MainLayout><main className="mx-auto max-w-4xl px-4 py-10">
    <Link href={`/courses/${courseId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-[#52718E]"><ArrowLeft size={16}/> Back to course</Link>
    <section className="mt-6 rounded-3xl border border-[#D6E1EB] bg-white p-6 shadow-sm sm:p-8">
      {query.isLoading ? <p className="text-sm text-[#687B8D]">Checking course completion…</p> : query.isError ? <p role="alert" className="text-sm text-red-700">Could not load final exam status. Check course access and try again.</p> : !status?.configured ? <><h1 className="text-2xl font-bold text-[#17324B]">Final exam not set up</h1><p className="mt-2 text-[#687B8D]">The teacher has not configured a final exam for this course yet.</p></> : status.certificate ? <><div className={`mb-4 inline-flex rounded-2xl p-3 ${status.certificate.isValid ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`}><CheckCircle2/></div><h1 className="text-2xl font-bold text-[#17324B]">{status.certificate.isValid ? 'You earned your certificate' : 'Your certificate was revoked'}</h1><p className="mt-2 text-[#687B8D]">Final exam score: {Math.round(status.certificate.scorePercent)}% · passing score: {status.passingScorePercent}%</p>{status.certificate.isValid ? <Link className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#1D5C49] px-4 font-bold text-white" href="/certificates"><Award size={17}/> View certificate</Link> : <p className="mt-3 text-sm text-red-700">Contact the course instructor if you believe this was a mistake.</p>}</> : !status.unlocked ? <><div className="mb-4 inline-flex rounded-2xl bg-amber-50 p-3 text-amber-800"><LockKeyhole/></div><h1 className="text-2xl font-bold text-[#17324B]">Final exam locked</h1><p className="mt-2 text-[#687B8D]">{status.lockedReason || 'Complete every course lesson before starting the final exam.'}</p></> : status.attemptsUsed >= status.attemptLimit ? <><h1 className="text-2xl font-bold text-[#17324B]">No attempts remaining</h1><p className="mt-2 text-[#687B8D]">You used {status.attemptsUsed} of {status.attemptLimit} attempts. Latest score: {Math.round(status.latestScorePercent || 0)}%.</p></> : <>
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#52718E]">Final assessment · attempt {status.attemptsUsed + 1} of {status.attemptLimit}</p><h1 className="mt-2 text-2xl font-bold text-[#17324B]">{status.courseTitle}</h1><p className="mt-2 text-sm text-[#687B8D]">Answer every question. You need at least {status.passingScorePercent}% to receive the certificate.</p>
        <div className="mt-6 space-y-4">{questions.map((question, index) => { const kind = question.type?.toLowerCase() || ''; const trueFalse = kind.includes('true/false') || kind.includes('truefalse') || kind.includes('boolean'); const shortAnswer = kind.includes('short answer') || kind.includes('shortanswer') || kind === 'text'; return <article key={question.id} className="rounded-2xl border border-[#DFE7EF] bg-[#FBFCFE] p-5"><p className="text-xs font-bold uppercase tracking-wider text-[#6A8299]">Question {index + 1}</p><h2 className="mt-2 font-semibold text-[#20384D]">{question.questionText}</h2>{trueFalse ? <div className="mt-4 flex gap-3">{[['1', 'True'], ['0', 'False']].map(([value, label]) => <button key={value} type="button" onClick={() => setAnswers((current) => ({ ...current, [question.id]: value }))} className={`min-h-11 flex-1 rounded-xl border px-4 text-sm font-semibold ${answers[question.id] === value ? 'border-[#245B85] bg-[#EAF2F8] text-[#17324B]' : 'border-[#D4DEE8] bg-white text-[#52677B]'}`}>{label}</button>)}</div> : shortAnswer ? <input value={answers[question.id] || ''} onChange={(event) => setAnswers((current) => ({ ...current, [question.id]: event.target.value }))} className="mt-4 min-h-11 w-full rounded-xl border border-[#D4DEE8] bg-white px-3 text-sm" placeholder="Type your answer"/> : <div className="mt-3 space-y-2">{question.choices.map((choice, choiceIndex) => { const selected = question.multiple ? answers[question.id]?.[choiceIndex] === '1' : answers[question.id] === String(choiceIndex); return <button key={choice.id} type="button" onClick={() => setAnswers((current) => { if (!question.multiple) return { ...current, [question.id]: String(choiceIndex) }; const next = (current[question.id] || '0'.repeat(question.choices.length)).split(''); next[choiceIndex] = next[choiceIndex] === '1' ? '0' : '1'; return { ...current, [question.id]: next.join('') }; })} className={`flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 text-left text-sm ${selected ? 'border-[#245B85] bg-[#EAF2F8] text-[#17324B]' : 'border-[#D4DEE8] bg-white text-[#52677B]'}`}><span className={`h-4 w-4 shrink-0 border ${question.multiple ? 'rounded' : 'rounded-full'} ${selected ? 'border-[#245B85] bg-[#245B85]' : 'border-[#AAB9C7]'}`}/>{choice.text}</button> })}</div>}</article>; })}</div>
        {submit.isError ? <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{(submit.error as { response?: { data?: { message?: string } } })?.response?.data?.message || (submit.error as Error).message || 'Could not submit. Please try again.'}</p> : null}
        {submit.data ? <p role="status" className={`mt-4 rounded-xl p-4 text-sm font-semibold ${submit.data.passed ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{submit.data.passed ? `Passed with ${Math.round(submit.data.scorePercent)}%. Your certificate is being added to your profile.` : `Score: ${Math.round(submit.data.scorePercent)}%. Passing score is ${submit.data.passingScorePercent}%.`}</p> : null}
        <button disabled={!canSubmit} onClick={() => submit.mutate()} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#245B85] px-5 font-bold text-white disabled:opacity-50">{submit.isPending ? 'Submitting…' : 'Submit final exam'} <Award size={17}/></button>
      </>}
    </section>
  </main></MainLayout>;
}
