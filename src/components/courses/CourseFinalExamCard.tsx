'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Award, LockKeyhole, ArrowRight, CircleCheck } from 'lucide-react';
import { courseFinalExamApi } from '@/services/courseFinalExamService';

export function CourseFinalExamCard({ courseId }: { courseId: string }) {
  const query = useQuery({ queryKey: ['course-final-exam', courseId], queryFn: async () => (await courseFinalExamApi.getStatus(courseId)).data });
  if (query.isLoading || query.isError || !query.data?.configured) return null;
  const status = query.data;
  return <section className="mb-5 flex flex-col gap-4 rounded-2xl border border-[#C9D8E8] bg-[#F5F9FD] p-5 sm:flex-row sm:items-center sm:justify-between">
    <div className="flex items-start gap-3"><div className="rounded-xl bg-white p-3 text-[#27618D]"><Award size={22} /></div><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#52718E]">Course completion</p><h2 className="mt-1 text-lg font-bold text-[#17324B]">Final exam & certificate</h2><p className="mt-1 text-sm text-[#5C7185]">{status.certificate ? `Certificate earned with ${Math.round(status.certificate.scorePercent)}%` : status.unlocked ? `Pass with ${status.passingScorePercent}% or higher` : status.lockedReason}</p></div></div>
    {status.certificate ? <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#1D5C49] px-4 text-sm font-bold text-white" href="/certificates"><CircleCheck size={17}/> View certificate</Link> : status.unlocked && status.topicId ? <Link className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#245B85] px-4 text-sm font-bold text-white" href={`/courses/${courseId}/final-exam`}><ArrowRight size={17}/> Start final exam</Link> : <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#687B8D]"><LockKeyhole size={16}/> Complete course content first</span>}
  </section>;
}
