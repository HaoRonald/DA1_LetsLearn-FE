'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen,
  CheckCircle2,
  ListChecks,
  Eye,
  Loader2,
  Trophy,
  TrendingUp,
  TrendingDown,
  Minus,
  Clock,
  Zap,
  ChevronRight,
  RotateCcw,
  AlertTriangle,
  Calendar,
  ExternalLink,
  Target,
  ArrowUpRight,
  Activity,
  Heart,
  Timer,
  Flame,
} from 'lucide-react';
import {
  learningProgressApi,
  LearningProgressSummaryDto,
  TopicProgressDto,
} from '@/services/learningProgressService';
import { CourseResponse, TopicResponse } from '@/services/courseService';
import { toast } from 'sonner';
import {
  learningRecommendationApi,
  LearningRecommendationsResponseDto,
} from '@/services/learningRecommendationService';

interface ProgressTabProps {
  course: CourseResponse;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_LABEL: Record<string, string> = {
  completed: 'Completed',
  in_progress: 'In Progress',
  not_started: 'Not Started',
};

const TOPIC_TYPE_ICON: Record<string, string> = {
  quiz: '📝',
  assignment: '📋',
  meeting: '🎥',
  page: '📄',
  file: '📎',
  link: '🔗',
};

function fmt(iso?: string) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function progressStatusLabel(status?: string | null) {
  switch (status?.toLowerCase()) {
    case 'completed': return 'Đã hoàn thành';
    case 'in_progress': return 'Đang học';
    case 'not_started': return 'Chưa bắt đầu';
    default: return status || 'Chưa có dữ liệu';
  }
}

function topicTypeLabel(type?: string | null) {
  switch (type?.toLowerCase()) {
    case 'quiz': return 'Bài kiểm tra';
    case 'assignment': return 'Bài tập';
    case 'page': return 'Bài đọc';
    case 'file': return 'Tài liệu';
    case 'link': return 'Liên kết';
    case 'meeting': return 'Buổi học';
    default: return type || 'Nội dung học';
  }
}

function formatDateTime(d: Date): string {
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Determines navigation route for a topic */
function getTopicHref(topicType?: string, topicId?: string, courseId?: string): string | null {
  if (!topicId) return null;
  const type = (topicType || '').toLowerCase();
  const cParam = courseId ? `?courseId=${courseId}` : '';
  if (type === 'assignment') return `/assignments/${topicId}${cParam}`;
  if (type === 'quiz') return `/quizzes/${topicId}${cParam}`;
  if (type === 'page') return `/pages/${topicId}${cParam}`;
  if (type === 'file') return `/files/${topicId}${cParam}`;
  if (type === 'link') return `/links/${topicId}${cParam}`;
  if (type === 'meeting') return `/meetings/${topicId}${cParam}`;
  return null;
}

interface TopicSchedule {
  openDate: Date | null;
  closeDate: Date | null;
}

function parseTopicSchedule(data: any): TopicSchedule {
  if (!data) return { openDate: null, closeDate: null };
  let parsed = data;
  if (typeof data === 'string') {
    try {
      parsed = JSON.parse(data);
    } catch {
      return { openDate: null, closeDate: null };
    }
  }
  const openVal = parsed.open ?? parsed.Open ?? null;
  const closeVal = parsed.close ?? parsed.Close ?? parsed.dueDate ?? parsed.DueDate ?? null;

  const openDate = openVal ? new Date(openVal) : null;
  const closeDate = closeVal ? new Date(closeVal) : null;

  return {
    openDate: openDate && !isNaN(openDate.getTime()) ? openDate : null,
    closeDate: closeDate && !isNaN(closeDate.getTime()) ? closeDate : null,
  };
}

// ── Deadline & schedule badge ────────────────────────────────────────────────
function DeadlineBadge({
  schedule,
  isCompleted,
}: {
  schedule: TopicSchedule;
  isCompleted: boolean;
}) {
  const { openDate, closeDate } = schedule;
  if (!openDate && !closeDate) return null;

  const now = new Date();

  // If topic has not opened yet
  if (openDate && openDate > now && !isCompleted) {
    return (
      <span
        title={`Opens on ${formatDateTime(openDate)}`}
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200"
      >
        <Calendar className="w-3 h-3 text-purple-500" />
        Opens {formatDateTime(openDate)}
      </span>
    );
  }

  // If topic has a deadline
  if (closeDate) {
    const isOverdue = closeDate < now;
    const diffHours = (closeDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    const isUrgent = !isOverdue && diffHours <= 24;

    if (isCompleted) {
      return (
        <span
          title={`Deadline was ${formatDateTime(closeDate)}`}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-gray-50 text-gray-500 border border-gray-200"
        >
          <Clock className="w-3 h-3 text-gray-400" />
          Due: {formatDateTime(closeDate)}
        </span>
      );
    }

    if (isOverdue) {
      return (
        <span
          title={`Expired on ${formatDateTime(closeDate)}`}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-600 border border-red-200"
        >
          <AlertTriangle className="w-3 h-3 text-red-500" />
          Overdue: {formatDateTime(closeDate)}
        </span>
      );
    }

    if (isUrgent) {
      const hoursLeft = Math.max(1, Math.ceil(diffHours));
      return (
        <span
          title={`Deadline: ${formatDateTime(closeDate)}`}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-300"
        >
          <Clock className="w-3 h-3 text-amber-600" />
          Due in {hoursLeft}h ({formatDateTime(closeDate)})
        </span>
      );
    }

    return (
      <span
        title={`Deadline: ${formatDateTime(closeDate)}`}
        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-50 text-slate-600 border border-slate-200"
      >
        <Clock className="w-3 h-3 text-slate-400" />
        Due: {formatDateTime(closeDate)}
      </span>
    );
  }

  return null;
}

// ── Circular progress ring ──────────────────────────────────────────────────
function CircularProgress({ percent }: { percent: number }) {
  const radius = 68;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (percent / 100) * circ;
  const color = percent >= 100 ? '#4ADE80' : '#FFFFFF';

  return (
    <svg width="140" height="140" viewBox="0 0 180 180" className="rotate-[-90deg]">
      <circle cx="90" cy="90" r={radius} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="14" />
      <circle
        cx="90" cy="90" r={radius} fill="none" stroke={color}
        strokeWidth="14" strokeLinecap="round"
        strokeDasharray={circ} strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 1s ease' }}
      />
    </svg>
  );
}

// ── Sparkline SVG chart ───────────────────────────────────────────────────────
function Sparkline({ scores, threshold }: { scores: number[]; threshold?: number }) {
  if (scores.length < 2) return null;
  const W = 120, H = 36, pad = 4;
  const min = Math.min(...scores, threshold ?? 100);
  const max = Math.max(...scores, threshold ?? 0, min + 1);
  const range = max - min;
  const toY = (v: number) => H - pad - ((v - min) / range) * (H - pad * 2);
  const toX = (i: number) => pad + (i / (scores.length - 1)) * (W - pad * 2);
  const pts = scores.map((s, i) => `${toX(i)},${toY(s)}`).join(' ');
  const last = scores[scores.length - 1];
  const isRising = scores[scores.length - 1] > scores[0];
  const color = isRising ? '#22c55e' : '#f43f5e';

  return (
    <svg width={W} height={H} className="overflow-visible">
      {threshold !== undefined && (
        <line
          x1={pad} y1={toY(threshold)} x2={W - pad} y2={toY(threshold)}
          stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,2"
        />
      )}
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {scores.map((s, i) => (
        <circle key={i} cx={toX(i)} cy={toY(s)} r={i === scores.length - 1 ? 3.5 : 2}
          fill={i === scores.length - 1 ? color : '#fff'}
          stroke={color} strokeWidth="1.5"
        />
      ))}
    </svg>
  );
}

// ── Trend badge ───────────────────────────────────────────────────────────────
function TrendBadge({ trend, delta }: { trend?: string | null; delta?: number | null }) {
  if (!trend || trend === 'stable') {
    return delta !== undefined && delta !== null ? (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
        <Minus className="h-3.5 w-3.5" /> Điểm ổn định
      </span>
    ) : null;
  }
  if (trend === 'improving') return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
      <TrendingUp className="h-3.5 w-3.5" /> Điểm đang tăng
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
      <TrendingDown className="h-3.5 w-3.5" /> Điểm đang giảm
    </span>
  );
}

// ── Health score gauge ────────────────────────────────────────────────────────
function HealthGauge({ score }: { score: number }) {
  const color = score >= 75 ? '#22c55e' : score >= 45 ? '#f59e0b' : '#f43f5e';
  const label = score >= 75 ? 'Tốt' : score >= 45 ? 'Cần chú ý' : 'Cần cải thiện';
  const radius = 28;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (Math.min(score, 100) / 100) * circ;
  return (
    <div className="flex items-center gap-3">
      <div className="relative">
        <svg width="68" height="68" viewBox="0 0 68 68" className="rotate-[-90deg]">
          <circle cx="34" cy="34" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="8" />
          <circle cx="34" cy="34" r={radius} fill="none" stroke={color} strokeWidth="8"
            strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-black" style={{ color }}>{score}</span>
        </div>
      </div>
      <div>
        <p className="text-sm font-bold" style={{ color }}>{label}</p>
        <p className="text-xs text-slate-500">Sức khỏe</p>
      </div>
    </div>
  );
}

// ── Section health chart ──────────────────────────────────────────────────────
function SectionHealthChart({ sections }: { sections: import('@/services/learningRecommendationService').SectionHealthDto[] }) {
  if (!sections || sections.length === 0) return null;
  const colorMap: Record<string, string> = {
    healthy: 'bg-emerald-500',
    at_risk: 'bg-amber-500',
    critical: 'bg-rose-500',
    not_started: 'bg-slate-300',
  };
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h4 className="text-sm font-semibold text-slate-800">Điểm theo chương</h4>
        <span className="text-xs text-slate-500">Thang điểm 100</span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4">
        {sections.map((s) => (
          <div key={s.sectionId} className="min-w-0" title={`${s.sectionTitle || `Chương ${s.position}`} · ${s.healthScore}/100`}>
            <div
              className="relative h-32 overflow-hidden rounded-lg bg-slate-50"
              role="img"
              aria-label={`${s.sectionTitle || `Chương ${s.position}`}: ${s.healthScore} trên 100`}
            >
              <div className="absolute inset-x-0 top-0 border-t border-dashed border-slate-200" />
              <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-200" />
              <div className="absolute inset-x-0 bottom-0 border-t border-slate-200" />
              <span
                className="absolute inset-x-0 z-10 text-center text-xs font-semibold tabular-nums text-slate-700"
                style={{ bottom: `calc(${Math.max(5, Math.min(100, s.healthScore))}% + 3px)` }}
              >
                {s.healthScore}
              </span>
              <div className="absolute inset-x-0 bottom-0 top-0 flex items-end justify-center px-5">
                <div
                  className={`w-full max-w-10 rounded-t-md ${colorMap[s.healthStatus] ?? colorMap.not_started}`}
                  style={{ height: `${Math.max(3, Math.min(100, s.healthScore))}%` }}
                />
              </div>
            </div>
            <p className="mt-2 truncate text-xs font-medium text-slate-700" title={s.sectionTitle || `Chương ${s.position}`}>
              {s.sectionTitle || `Chương ${s.position}`}
            </p>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-100" title={`Hoàn thành ${s.completionPercent}%`}>
              <div className="h-full rounded-full bg-indigo-400" style={{ width: `${Math.max(0, Math.min(100, s.completionPercent))}%` }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" />Tốt</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" />Cần chú ý</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-rose-500" />Cần ôn</span>
        <span className="ml-auto inline-flex items-center gap-1.5"><span className="h-1 w-3 rounded-full bg-indigo-400" />Tiến độ hoàn thành</span>
      </div>
    </section>
  );
}

function CourseProgressChart({
  completed,
  total,
  toReview,
}: {
  completed: number;
  total: number;
  toReview: number;
}) {
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  return (
    <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-800">Tiến độ khóa học</h4>
          <p className="mt-1 text-xs text-slate-500">Nội dung đã hoàn thành</p>
        </div>
        <span className="text-2xl font-bold tabular-nums tracking-tight text-indigo-700">{percent}%</span>
      </div>
      <div
        className="mt-5 h-4 overflow-hidden rounded-full bg-slate-100"
        role="img"
        aria-label={`Đã hoàn thành ${completed} trên ${total} nội dung, ${percent}%`}
      >
        <div
          className="h-full rounded-full bg-indigo-500 transition-[width] duration-500"
          style={{ width: `${percent}%` }}
        />
      </div>
      <div className="mt-3 flex items-center justify-between gap-3 text-sm">
        <span className="font-medium tabular-nums text-slate-700">{completed} / {total} nội dung</span>
        {toReview > 0 && <span className="text-amber-700">{toReview} cần ôn</span>}
      </div>
    </section>
  );
}

// ── Thin linear progress bar ─────────────────────────────────────────────────
function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div className="w-full bg-white/20 rounded-full h-2.5 overflow-hidden backdrop-blur-sm">
      <div
        className="h-2.5 rounded-full bg-white transition-all duration-700"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

// ── Status pill ──────────────────────────────────────────────────────────────
function StatusPill({ status }: { status: string }) {
  const styles: Record<string, string> = {
    completed: 'bg-[#F0FDF4] text-[#16A34A] border-[#BBF7D0]',
    in_progress: 'bg-[#EFF6FF] text-[#2563EB] border-[#BFDBFE]',
    not_started: 'bg-[#F9FAFB] text-[#9CA3AF] border-[#E5E7EB]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
        styles[status] ?? styles.not_started
      }`}
    >
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

// ── Source badge ─────────────────────────────────────────────────────────────
function SourceBadge({ source }: { source?: string }) {
  // Only show badges for auto-completion sources — hide manual, view_topic, unknown
  const map: Record<string, { label: string; cls: string }> = {
    submit_quiz: { label: '📝 Quiz Submit', cls: 'bg-pink-50 text-pink-600' },
    submit_assignment: { label: '📋 Assignment', cls: 'bg-purple-50 text-purple-600' },
  };
  if (!source || !(source in map)) return null;
  const info = map[source];
  return (
    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${info.cls}`}>
      {info.label}
    </span>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export function ProgressTab({ course }: ProgressTabProps) {
  const router = useRouter();
  const [summary, setSummary] = useState<LearningProgressSummaryDto | null>(null);
  const [topics, setTopics] = useState<TopicProgressDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<LearningRecommendationsResponseDto | null>(null);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [recommendationsFailed, setRecommendationsFailed] = useState(false);

  // Fast map to find topic metadata (type, open/close schedule)
  const courseTopicsMap = useMemo(() => {
    const map = new Map<string, TopicResponse>();
    if (course.sections) {
      for (const sec of course.sections) {
        if (sec.topics) {
          for (const t of sec.topics) {
            if (t?.id) {
              map.set(t.id.toLowerCase(), t);
            }
          }
        }
      }
    }
    return map;
  }, [course.sections]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryRes, topicsRes] = await Promise.all([
        learningProgressApi.getMyProgress(course.id),
        learningProgressApi.getMyTopicProgresses(course.id),
      ]);
      setSummary(summaryRes.data);
      setTopics(topicsRes.data);
    } catch (err) {
      console.error('Failed to fetch progress:', err);
      toast.error('Could not load progress data');
    } finally {
      setLoading(false);
    }
  }, [course.id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const fetchRecommendations = useCallback(async () => {
    setRecommendationsLoading(true);
    try {
      const response = await learningRecommendationApi.getMyRecommendations(course.id, 3);
      setRecommendations(response.data);
      setRecommendationsFailed(false);
    } catch (err) {
      console.error('Failed to fetch learning recommendations:', err);
      setRecommendations(null);
      setRecommendationsFailed(true);
    } finally {
      setRecommendationsLoading(false);
    }
  }, [course.id]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  // Navigate directly into topic detail when clicked
  const handleNavigateToTopic = (topic: TopicProgressDto) => {
    const matched = courseTopicsMap.get(topic.topicId.toLowerCase());
    const type = topic.topicType || matched?.type;
    const href = getTopicHref(type, topic.topicId, course.id);
    if (!href) return;

    // If topic is not started, mark viewed silently in background so user's view is recorded
    const tracksOnOpen = ['page', 'file', 'link'].includes((type || '').toLowerCase());
    if (topic.status === 'not_started' && !tracksOnOpen) {
      learningProgressApi.markTopicViewed(topic.topicId).catch(() => {});
    }
    router.push(href);
  };

  // Click View: marks as viewed and immediately navigates to task
  const handleViewAndNavigate = async (e: React.MouseEvent, topic: TopicProgressDto) => {
    e.stopPropagation();
    if (markingId) return;

    const matched = courseTopicsMap.get(topic.topicId.toLowerCase());
    const type = topic.topicType || matched?.type;
    const href = getTopicHref(type, topic.topicId, course.id);

    if (href && ['page', 'file', 'link'].includes((type || '').toLowerCase())) {
      router.push(href);
      return;
    }

    setMarkingId(topic.topicId);
    try {
      const res = await learningProgressApi.markTopicViewed(topic.topicId);
      setTopics((prev) =>
        prev.map((t) => (t.topicId === topic.topicId ? res.data : t))
      );
      toast.success('Topic marked as viewed');
      const s = await learningProgressApi.getMyProgress(course.id);
      setSummary(s.data);
    } catch {
      toast.error('Failed to mark topic as viewed');
    } finally {
      setMarkingId(null);
      if (href) {
        router.push(href);
      }
    }
  };

  // Click Done: manually marks topic completed
  const handleMarkCompleted = async (e: React.MouseEvent, topicId: string) => {
    e.stopPropagation();
    if (markingId) return;
    setMarkingId(topicId);
    try {
      const res = await learningProgressApi.markTopicCompleted(topicId, 'manual');
      setTopics((prev) =>
        prev.map((t) => (t.topicId === topicId ? res.data : t))
      );
      await fetchRecommendations();
      toast.success('Topic marked as completed!');
      const s = await learningProgressApi.getMyProgress(course.id);
      setSummary(s.data);
    } catch {
      toast.error('Failed to mark topic as completed');
    } finally {
      setMarkingId(null);
    }
  };

  // ── Loading skeleton ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="w-full py-10 space-y-6">
        <div className="h-64 bg-gray-100 rounded-[32px] animate-pulse" />
        <div className="grid grid-cols-3 gap-5">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 bg-gray-100 rounded-[24px] animate-pulse" />
          ))}
        </div>
        <div className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-[20px] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const pct = summary ? Number(summary.progressPercent) : 0;
  const completed = summary?.completedTopicCount ?? 0;
  const total = summary?.totalTopicCount ?? 0;
  const visibleRecommendations = recommendations?.items.filter((item, index, items) =>
    items.findIndex((candidate) =>
      candidate.topicId === item.topicId
      || (candidate.topicType.toLowerCase() === item.topicType.toLowerCase()
        && candidate.title.trim().toLocaleLowerCase() === item.title.trim().toLocaleLowerCase())
    ) === index
  ) ?? [];

  return (
    <div className="w-full py-10 space-y-8">

      {/* ── Hero summary card ─────────────────────────────────────────────── */}
      <div className="relative bg-gradient-to-r from-blue-600 via-[#2563EB] to-indigo-600 rounded-[28px] p-5 sm:p-7 overflow-hidden shadow-lg shadow-blue-500/15">
        {/* Decorative blobs */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/4 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-300/20 rounded-full blur-3xl translate-y-1/2 -translate-x-1/4 pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
          {/* Ring */}
          <div className="relative shrink-0">
            <CircularProgress percent={pct} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-black text-white">{Math.round(pct)}%</span>
              <span className="text-xs font-bold text-blue-100 mt-1">Complete</span>
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 text-center sm:text-left">
            <h2 className="text-white text-2xl font-bold mb-1 leading-tight">
              {course.title}
            </h2>
            <p className="text-blue-100 text-sm mb-5 font-medium">Your learning journey</p>

            <div className="space-y-3">
              <div className="flex justify-between text-base">
                <span className="text-blue-100 font-medium">Topics completed</span>
                <span className="text-white font-black text-lg">{completed} / {total}</span>
              </div>
              <ProgressBar value={completed} max={total} />
            </div>

            <div className="flex flex-wrap gap-3 mt-5">
              {summary?.startedAt && (
                <div className="flex items-center gap-2 text-[13px] text-blue-100 bg-white/10 px-3.5 py-1.5 rounded-xl border border-white/15 backdrop-blur-sm">
                  <Clock className="w-4 h-4 text-blue-200" />
                  Started {fmt(summary.startedAt)}
                </div>
              )}
              {summary?.lastActivityAt && (
                <div className="flex items-center gap-2 text-[13px] text-blue-100 bg-white/10 px-3.5 py-1.5 rounded-xl border border-white/15 backdrop-blur-sm">
                  <Zap className="w-4 h-4 text-blue-200" />
                  Last active {fmt(summary.lastActivityAt)}
                </div>
              )}
              {summary?.completedAt && (
                <div className="flex items-center gap-2 text-[13px] text-emerald-200 bg-emerald-500/20 px-3.5 py-1.5 rounded-xl border border-emerald-400/20 backdrop-blur-sm">
                  <Trophy className="w-4 h-4 text-emerald-300" />
                  Completed {fmt(summary.completedAt)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Inactivity Warning Banner ─────────────────────────────────────── */}
      {!recommendationsLoading && recommendations?.analysis &&
        recommendations.analysis.inactiveDays >= 3 && (
        <div className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 ${
          recommendations.analysis.inactiveDays >= 7
            ? 'border-rose-200 bg-rose-50'
            : 'border-amber-200 bg-amber-50'
        }`}>
          <Flame className={`h-4 w-4 shrink-0 ${
            recommendations.analysis.inactiveDays >= 7 ? 'text-rose-500' : 'text-amber-500'
          }`} />
          <span className={`text-sm font-semibold tabular-nums ${recommendations.analysis.inactiveDays >= 7 ? 'text-rose-700' : 'text-amber-700'}`}>
            {recommendations.analysis.inactiveDays} ngày chưa học
          </span>
          <span className="text-sm text-slate-600">Ôn lại để nhớ lâu hơn</span>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold tracking-tight text-slate-900">Kết quả phân tích học tập</h3>
                <p className="mt-1 text-sm text-slate-500">Tiến độ và điểm theo từng chương</p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap justify-end">
              {!recommendationsLoading && recommendations?.analysis && (
                <HealthGauge score={recommendations.analysis.overallHealthScore} />
              )}
              {visibleRecommendations.length > 0 && (
                <div className="inline-flex w-fit items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                  <Target className="h-4 w-4 text-indigo-600" />
                  <span><strong className="font-semibold text-slate-900">{visibleRecommendations.length}</strong> mục cần xem</span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-4 bg-slate-50/70 p-4 sm:p-6">
          {!recommendationsLoading && recommendations?.analysis && (
            <div className="grid gap-4 lg:grid-cols-[minmax(220px,0.8fr)_minmax(0,1.7fr)]">
              <CourseProgressChart
                completed={recommendations.analysis.completedTopics}
                total={recommendations.analysis.topicsInCourse}
                toReview={recommendations.analysis.weakTopicsFound}
              />
              <SectionHealthChart sections={recommendations.analysis.sectionHealthItems} />
            </div>
          )}

          {!recommendationsLoading && recommendations?.analysis && (
            <details className="group rounded-xl border border-slate-200 bg-white px-4 py-3">
              <summary className="cursor-pointer list-none text-sm font-medium text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
                <span className="flex items-center justify-between gap-3">
                  <span>Chi tiết số liệu</span>
                  <span aria-hidden="true" className="text-slate-400 transition-transform group-open:rotate-180">⌄</span>
                </span>
              </summary>
              <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                <p className="text-sm text-slate-600">Quiz: <strong className="text-slate-900">{recommendations.analysis.quizAttemptsReviewed}/{recommendations.analysis.quizAttemptsFound}</strong> lượt</p>
                <p className="text-sm text-slate-600">Bài tập: <strong className="text-slate-900">{recommendations.analysis.gradedAssignmentsReviewed}/{recommendations.analysis.assignmentSubmissionsFound}</strong> bài đã chấm</p>
                <p className="text-sm text-slate-600">Cần ôn: <strong className="text-slate-900">{recommendations.analysis.weakTopicsFound}</strong> mục</p>
                <p className="text-sm text-slate-600">Đang dở: <strong className="text-slate-900">{recommendations.analysis.stuckTopicsCount}</strong> mục</p>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">{recommendations.analysis.method}</p>
            </details>
          )}

          {/* ── Recommendation cards ─────────────────────────────────────── */}
          {recommendationsLoading ? (
            <div className="grid gap-4">
              {[0, 1].map((i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl border border-white bg-white/80" />
              ))}
            </div>
          ) : visibleRecommendations.length ? (
            <div className="grid gap-4">
              {visibleRecommendations.map((item) => {
                const href = getTopicHref(item.topicType, item.topicId, course.id);
                const hasScore = item.scorePercent != null;
                const isStuck = item.isStuck === true;
                const isDeclining = item.trend === 'declining';
                const sparklineScores = item.recentResults?.map(r => r.scorePercent) ?? [];
                const score = item.scorePercent == null ? null : Math.round(Number(item.scorePercent));
                const adjustedScore = item.decayAdjustedScore == null
                  ? score
                  : Math.round(Number(item.decayAdjustedScore));
                const threshold = Math.round(Number(item.passThresholdPercent ?? 60));
                const daysSince = item.daysSinceLastAccess;
                const friendlyReason = isStuck
                  ? 'Bạn đang làm dở phần này.'
                  : adjustedScore != null && adjustedScore < threshold
                    ? `Điểm ước tính hiện tại là ${adjustedScore}%, thấp hơn mốc đạt ${threshold}%. Làm lại bài để nhớ chắc hơn.`
                    : isDeclining
                      ? 'Điểm gần đây đang giảm. Ôn lại phần này để củng cố kiến thức.'
                      : daysSince != null && daysSince >= 7
                        ? `Đã ${daysSince} ngày bạn chưa ôn phần này. Ôn lại sẽ giúp nhớ lâu hơn.`
                        : item.reason;

                const cardBorder = isStuck
                  ? 'border-amber-200 bg-white'
                  : isDeclining
                    ? 'border-rose-200 bg-rose-50/20'
                    : item.priority === 'high'
                      ? 'border-rose-100'
                      : 'border-slate-200 bg-white';

                return (
                  <article
                    key={`${item.topicId}-${item.evidenceLabel}`}
                    className={`min-w-0 rounded-2xl border p-4 transition-shadow hover:shadow-sm sm:p-5 ${cardBorder}`}
                  >
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isStuck ? 'bg-amber-100 text-amber-600'
                        : item.priority === 'high' ? 'bg-rose-50 text-rose-600'
                        : 'bg-slate-100 text-slate-600'
                      }`}>
                        {isStuck ? <Timer className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
                              <h4 className="text-base font-semibold leading-snug text-slate-900">{item.title}</h4>
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">{topicTypeLabel(item.topicType)}</span>
                              {isStuck && (
                                <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Đang làm dở</span>
                              )}
                              {item.priority === 'high' && !isStuck && (
                                <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">Nên ôn lại</span>
                              )}
                            </div>
                          </div>
                          {href ? (
                            <button
                              type="button"
                              onClick={() => router.push(href)}
                              className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 active:scale-[0.98]"
                            >
                              {item.actionLabel}
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">Chưa có liên kết</span>
                          )}
                        </div>

                        {/* Trend badge */}
                        {item.trend && (
                          <div className="mt-1">
                            <TrendBadge trend={item.trend} delta={item.trendDelta} />
                          </div>
                        )}

                        <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">{friendlyReason}</p>

                        {/* Score section với sparkline */}
                        {hasScore && (
                          <div className="mt-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex-1">
                                <div className="mb-2 flex items-end justify-between gap-2">
                                  <span className="text-sm font-medium text-slate-700">Điểm ôn tập</span>
                                  <span className="text-lg font-bold tabular-nums text-slate-900">{score}%</span>
                                </div>
                                <div className="relative h-2 overflow-visible rounded-full bg-slate-200">
                                  <div
                                    className={`h-full rounded-full ${
                                      Number(item.scorePercent) < Number(item.passThresholdPercent ?? 60)
                                        ? 'bg-rose-500' : 'bg-amber-500'
                                    }`}
                                    style={{ width: `${Math.max(2, Math.min(100, Number(item.scorePercent)))}%` }}
                                  />
                                  {item.passThresholdPercent != null && (
                                    <span
                                      className="absolute -top-0.5 h-3 w-0.5 bg-slate-700"
                                      style={{ left: `${Math.min(100, Number(item.passThresholdPercent))}%` }}
                                      title={`Mốc đạt ${item.passThresholdPercent}%`}
                                    />
                                  )}
                                </div>
                                {item.passThresholdPercent != null && (
                                  <p className="mt-1.5 text-xs text-slate-500">Vạch đánh dấu là mốc đạt {threshold}%</p>
                                )}
                                {/* Điểm ước tính có tính đến thời gian */}
                                {item.decayAdjustedScore != null && (
                                  <div className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-slate-600">
                                    <span>Điểm ước tính hiện tại:</span>
                                    <span className="font-semibold tabular-nums text-slate-900">{Math.round(item.decayAdjustedScore)}%</span>
                                    {item.daysSinceLastAccess != null && item.daysSinceLastAccess > 0 && (
                                      <span className="text-slate-500">· lần ôn gần nhất {item.daysSinceLastAccess} ngày trước</span>
                                    )}
                                  </div>
                                )}
                              </div>
                              {/* Sparkline */}
                              {sparklineScores.length >= 2 && (
                                <div className="shrink-0 pt-1">
                                  <Sparkline scores={sparklineScores} threshold={item.passThresholdPercent ?? undefined} />
                                  <p className="mt-1 text-center text-xs text-slate-500">Điểm qua các lần làm</p>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        {/* Evidence summary: keep useful context visible without a dropdown. */}
                        {(item.sectionTitle || item.lastAccessedAtUtc || item.attemptCount != null || item.recentResults?.length || item.observedProgressStatus) && (
                          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
                            {item.sectionTitle && item.sectionTitle !== item.title && (
                              <span className="text-xs text-slate-500">
                                Phần <span className="font-medium text-slate-700">{item.sectionTitle}</span>
                              </span>
                            )}
                            {item.lastAccessedAtUtc && (
                              <span className="text-xs text-slate-500">
                                Ôn gần nhất <span className="font-medium text-slate-700">{fmt(item.lastAccessedAtUtc)}</span>
                              </span>
                            )}
                            {item.attemptCount != null && (
                              <span className="text-xs text-slate-500">
                                Đã làm <span className="font-medium text-slate-700">{item.attemptCount} lần</span>
                              </span>
                            )}
                            {!item.recentResults?.length && item.observedProgressStatus && (
                              <span className="rounded-md bg-amber-50 px-2 py-1 text-xs font-medium text-amber-800">
                                {progressStatusLabel(item.observedProgressStatus)}
                              </span>
                            )}
                            {item.recentResults && item.recentResults.length > 0 && (
                              <div className="flex w-full flex-wrap items-center gap-2">
                                <span className="mr-0.5 text-xs text-slate-500">Kết quả gần đây</span>
                                {item.recentResults.map((result, ri) => (
                                  <span
                                    key={`${item.topicId}-r-${ri}`}
                                    className="inline-flex items-center gap-2 rounded-md bg-slate-50 px-2.5 py-1 text-xs text-slate-600"
                                  >
                                    <span>{result.recordedAtUtc ? fmt(result.recordedAtUtc) : `Lần ${ri + 1}`}</span>
                                    <span className="font-semibold tabular-nums text-slate-800">
                                      {result.scorePercent}%
                                      {result.earnedMark != null && result.maximumMark != null
                                        ? ` · ${result.earnedMark}/${result.maximumMark} điểm` : ''}
                                    </span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-100 bg-white/80 px-4 py-4">
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                recommendationsFailed ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'
              }`}>
                {recommendationsFailed ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
              </div>
              <p className="text-sm font-medium leading-relaxed text-slate-600">
                {recommendations?.summary ?? 'Chưa tải được gợi ý lúc này. Hãy thử làm mới trang.'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* ── Stat chips ───────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-5">
        {[
          {
            label: 'Completed',
            value: completed,
            icon: CheckCircle2,
            color: 'text-[#22C55E]',
            bg: 'bg-[#F0FDF4]',
          },
          {
            label: 'Remaining',
            value: total - completed,
            icon: ListChecks,
            color: 'text-[#9CA3AF]',
            bg: 'bg-[#F9FAFB]',
          },
          {
            label: 'Total Topics',
            value: total,
            icon: BookOpen,
            color: 'text-[#3B82F6]',
            bg: 'bg-[#EFF6FF]',
          },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div
            key={label}
            className="bg-white border border-[#F3F4F6] rounded-[24px] p-7 flex flex-col items-center gap-3 shadow-sm hover:shadow-md transition-all"
          >
            <div className={`p-3.5 rounded-2xl ${bg}`}>
              <Icon className={`w-7 h-7 ${color}`} />
            </div>
            <span className="text-4xl font-black text-[#1F2937]">{value}</span>
            <span className="text-[13px] font-bold text-[#9CA3AF] uppercase tracking-wider">
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* ── Topic list ───────────────────────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[20px] font-black text-[#1F2937] flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-[#3B82F6]" />
            Topic Progress
          </h3>
          <button
            onClick={() => {
              fetchData();
              fetchRecommendations();
            }}
            className="flex items-center gap-2 text-[13px] font-bold text-gray-400 hover:text-[#3B82F6] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Refresh
          </button>
        </div>

        {topics.length === 0 ? (
          <div className="text-center py-20 bg-gray-50 rounded-[28px] border-2 border-dashed border-gray-100">
            <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-400 font-medium text-lg">No topics tracked yet.</p>
            <p className="text-gray-300 mt-1">Open a topic to start tracking progress.</p>
          </div>
        ) : (
          topics.map((topic) => {
            const isCompleted = topic.status === 'completed';
            const isInProgress = topic.status === 'in_progress';
            const isMarking = markingId === topic.topicId;

            const matched = courseTopicsMap.get(topic.topicId.toLowerCase());
            const topicType = topic.topicType || matched?.type;
            const schedule = parseTopicSchedule(matched?.data);
            const href = getTopicHref(topicType, topic.topicId, course.id);
            const isClickable = !!href;

            return (
              <div
                key={topic.id}
                onClick={() => isClickable && handleNavigateToTopic(topic)}
                className={`group flex items-center gap-5 p-5 bg-white border rounded-[22px] transition-all ${
                  isClickable ? 'cursor-pointer hover:shadow-md hover:border-blue-200' : ''
                } ${
                  isCompleted
                    ? 'border-[#BBF7D0] bg-gradient-to-r from-white to-[#F0FDF4]/60'
                    : 'border-[#F3F4F6]'
                }`}
              >
                {/* Type icon */}
                <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center text-2xl shrink-0 border border-[#F3F4F6] group-hover:scale-105 transition-transform">
                  {TOPIC_TYPE_ICON[topicType ?? ''] ?? '📌'}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-[16px] text-[#1F2937] group-hover:text-[#3B82F6] transition-colors truncate">
                      {topic.topicTitle ?? matched?.title ?? topic.topicId}
                    </span>
                    <StatusPill status={topic.status} />
                    {topic.completionSource && topic.completionSource !== 'manual' && (
                      <SourceBadge source={topic.completionSource} />
                    )}
                    <DeadlineBadge schedule={schedule} isCompleted={isCompleted} />
                  </div>
                  <div className="flex items-center gap-4 mt-1.5 text-[13px] text-gray-400">
                    {topic.firstAccessedAt && (
                      <span>First viewed: {fmt(topic.firstAccessedAt)}</span>
                    )}
                    {topic.completedAt && (
                      <span className="text-[#16A34A] font-medium">Done: {fmt(topic.completedAt)}</span>
                    )}
                    {isClickable && (
                      <span className="text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity font-medium hidden sm:inline-flex items-center gap-1">
                        Click to open <ExternalLink className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                {!isCompleted && (
                  <div className="flex items-center gap-2.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    {!isInProgress && (
                      <button
                        id={`btn-view-${topic.topicId}`}
                        onClick={(e) => handleViewAndNavigate(e, topic)}
                        disabled={isMarking}
                        title="Mark as viewed & open"
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 text-[#3B82F6] hover:bg-[#3B82F6] hover:text-white transition-all text-[13px] font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isMarking ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                        View
                      </button>
                    )}
                    <button
                      id={`btn-complete-${topic.topicId}`}
                      onClick={(e) => handleMarkCompleted(e, topic.topicId)}
                      disabled={isMarking}
                      title="Mark as completed"
                      className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-50 text-[#16A34A] hover:bg-[#16A34A] hover:text-white transition-all text-[13px] font-bold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isMarking ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                      Done
                    </button>
                  </div>
                )}

                {isCompleted && (
                  <CheckCircle2 className="w-7 h-7 text-[#22C55E] shrink-0" />
                )}

                <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-blue-500 group-hover:translate-x-1 transition-all shrink-0" />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
