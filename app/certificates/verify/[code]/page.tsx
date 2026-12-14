'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, ShieldAlert } from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';
import { courseFinalExamApi } from '@/services/courseFinalExamService';

export default function VerifyCertificatePage() {
  const { code } = useParams<{ code: string }>();
  const query = useQuery({ queryKey: ['certificate-verification', code], queryFn: async () => (await courseFinalExamApi.verify(code)).data, enabled: Boolean(code) });
  const result = query.data;
  return <MainLayout><main className="mx-auto max-w-xl px-4 py-14"><section className="rounded-3xl border border-[#D6E1EB] bg-white p-7 text-center shadow-sm">{query.isLoading ? <p className="text-sm text-[#687B8D]">Verifying certificate…</p> : query.isError ? <p role="alert" className="text-sm text-red-700">Could not verify this certificate.</p> : result?.found && result.isValid ? <><BadgeCheck className="mx-auto text-emerald-700" size={42}/><h1 className="mt-4 text-2xl font-bold text-[#17324B]">Certificate verified</h1><p className="mt-5 text-sm text-[#687B8D]">Issued to</p><p className="text-lg font-bold text-[#17324B]">{result.studentName}</p><p className="mt-4 text-sm text-[#687B8D]">For completing</p><p className="text-lg font-bold text-[#17324B]">{result.courseTitle}</p><p className="mt-3 text-sm text-[#687B8D]">{result.issuerName} · {result.issuedAt ? new Date(result.issuedAt).toLocaleDateString() : ''} · Score {Math.round(result.scorePercent || 0)}%</p></> : result?.found ? <><ShieldAlert className="mx-auto text-red-700" size={42}/><h1 className="mt-4 text-2xl font-bold text-red-800">Certificate revoked</h1><p className="mt-2 text-sm text-[#687B8D]">This certificate is no longer valid.</p></> : <><ShieldAlert className="mx-auto text-amber-700" size={42}/><h1 className="mt-4 text-2xl font-bold text-[#17324B]">Certificate not found</h1><p className="mt-2 text-sm text-[#687B8D]">Check the verification link or code and try again.</p></>}<Link href="/" className="mt-6 inline-block text-sm font-semibold text-[#275F89]">Back to Let’s Learn</Link></section></main></MainLayout>;
}
