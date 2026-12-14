'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import MainLayout from '@/components/layout/MainLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { courseApi, CourseResponse } from '@/services/courseService';

// Import our custom tab components
import { CourseTab } from '@/components/courses/CourseTab';
import { ActivitiesTab } from '@/components/courses/ActivitiesTab';
import { PeopleTab } from '@/components/courses/PeopleTab';
import { DashboardTab } from '@/components/courses/DashboardTab';
import AiQuestionGenerationPage from '@/components/ai-questions/AiQuestionGenerationPage';
import { ProgressTab } from '@/components/courses/ProgressTab';
import { StudentProgressTab } from '@/components/courses/StudentProgressTab';
import { CourseFinalExamCard } from '@/components/courses/CourseFinalExamCard';
import { FinalExamSettings } from '@/components/courses/FinalExamSettings';
import { useAuth } from '@/contexts/AuthContext';

export default function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = React.use(params);
  const router = useRouter();
  const { user } = useAuth();
  const [course, setCourse] = useState<CourseResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const canViewStudentProgress =
    user?.role === 'Admin' ||
    (user?.role === 'Teacher' && user.id.toLowerCase() === course?.creatorId.toLowerCase());

  const fetchCourse = React.useCallback(async () => {
    try {
      const response = await courseApi.getById(unwrappedParams.id);
      setCourse(response.data);
    } catch (err) {
      console.error('Failed to fetch course:', err);
      setError('Course not found or access denied');
    } finally {
      setLoading(false);
    }
  }, [unwrappedParams.id]);

  useEffect(() => {
    fetchCourse();
  }, [fetchCourse]);

  if (loading) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center h-full">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3B82F6]"></div>
        </div>
      </MainLayout>
    );
  }

  if (error || !course) {
    return (
      <MainLayout>
        <div className="flex flex-col items-center justify-center h-full text-center px-4">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Oops!</h2>
          <p className="text-gray-600 mb-6">{error || 'Something went wrong'}</p>
          <button 
            onClick={() => window.location.href = '/'}
            className="bg-[#3B82F6] text-white px-6 py-2 rounded-lg font-bold"
          >
            Back to Home
          </button>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="flex flex-col h-full bg-white relative">
        <div className="px-4 pt-5 md:px-6 lg:px-8"><CourseFinalExamCard courseId={course.id} /></div>
        <Tabs defaultValue="course" className="w-full flex-1 flex flex-col">
          
          {/* Header sticky block for the tabs */}
          <div className="w-full border-b border-[#E5E7EB] bg-white sticky top-0 z-10 pt-2 px-4 md:px-6 lg:px-8 overflow-x-auto scrollbar-hide flex items-center gap-4">
            <TabsList className="bg-transparent h-auto p-0 flex gap-4 md:gap-8 justify-start min-w-max">
              
              <TabsTrigger 
                value="course" 
                className="flex-none w-auto bg-transparent h-auto px-2 pb-1.5 pt-1 text-[13px] md:text-[14px] font-bold text-[#9CA3AF] hover:text-[#6B7280] data-[state=active]:text-[#3B82F6] data-[state=active]:bg-transparent data-[state=active]:border-b-[3px] data-[state=active]:border-[#3B82F6] data-[state=active]:shadow-none rounded-sm transition-all"
              >
                Course
              </TabsTrigger>
              
              <TabsTrigger 
                value="activities" 
                className="flex-none w-auto bg-transparent h-auto px-2 pb-1.5 pt-1 text-[13px] md:text-[14px] font-bold text-[#9CA3AF] hover:text-[#6B7280] data-[state=active]:text-[#3B82F6] data-[state=active]:bg-transparent data-[state=active]:border-b-[3px] data-[state=active]:border-[#3B82F6] data-[state=active]:shadow-none rounded-sm transition-all"
              >
                Activities
              </TabsTrigger>
              
              <TabsTrigger 
                value="people" 
                className="flex-none w-auto bg-transparent h-auto px-2 pb-1.5 pt-1 text-[13px] md:text-[14px] font-bold text-[#9CA3AF] hover:text-[#6B7280] data-[state=active]:text-[#3B82F6] data-[state=active]:bg-transparent data-[state=active]:border-b-[3px] data-[state=active]:border-[#3B82F6] data-[state=active]:shadow-none rounded-sm transition-all"
              >
                People
              </TabsTrigger>

              <TabsTrigger 
                value="ai-questions" 
                className="flex-none w-auto bg-transparent h-auto px-2 pb-1.5 pt-1 text-[13px] md:text-[14px] font-bold text-[#9CA3AF] hover:text-[#6B7280] data-[state=active]:text-[#3B82F6] data-[state=active]:bg-transparent data-[state=active]:border-b-[3px] data-[state=active]:border-[#3B82F6] data-[state=active]:shadow-none rounded-sm transition-all"
              >
                AI Generate Questions
              </TabsTrigger>

              <TabsTrigger 
                value="dashboard" 
                className="flex-none w-auto bg-transparent h-auto px-2 pb-1.5 pt-1 text-[13px] md:text-[14px] font-bold text-[#9CA3AF] hover:text-[#6B7280] data-[state=active]:text-[#3B82F6] data-[state=active]:bg-transparent data-[state=active]:border-b-[3px] data-[state=active]:border-[#3B82F6] data-[state=active]:shadow-none rounded-sm transition-all"
              >
                Dashboard
              </TabsTrigger>

              <TabsTrigger 
                value="progress" 
                className="flex-none w-auto bg-transparent h-auto px-2 pb-1.5 pt-1 text-[13px] md:text-[14px] font-bold text-[#9CA3AF] hover:text-[#6B7280] data-[state=active]:text-[#3B82F6] data-[state=active]:bg-transparent data-[state=active]:border-b-[3px] data-[state=active]:border-[#3B82F6] data-[state=active]:shadow-none rounded-sm transition-all"
              >
                My Progress
              </TabsTrigger>

              {canViewStudentProgress && (
                <TabsTrigger
                  value="student-progress"
                  className="flex-none w-auto bg-transparent h-auto px-2 pb-1.5 pt-1 text-[13px] md:text-[14px] font-bold text-[#9CA3AF] hover:text-[#6B7280] data-[state=active]:text-[#3B82F6] data-[state=active]:bg-transparent data-[state=active]:border-b-[3px] data-[state=active]:border-[#3B82F6] data-[state=active]:shadow-none rounded-sm transition-all"
                >
                  Student Progress
                </TabsTrigger>
              )}

              {canViewStudentProgress && <TabsTrigger value="final-exam" className="flex-none w-auto bg-transparent h-auto px-2 pb-1.5 pt-1 text-[13px] md:text-[14px] font-bold text-[#9CA3AF] hover:text-[#6B7280] data-[state=active]:text-[#3B82F6] data-[state=active]:bg-transparent data-[state=active]:border-b-[3px] data-[state=active]:border-[#3B82F6] data-[state=active]:shadow-none rounded-sm transition-all">Final Exam</TabsTrigger>}

            </TabsList>
          </div>

          <div className="flex-1 overflow-y-auto px-4 md:px-6 lg:px-8 py-6">
            <TabsContent value="course" className="mt-0 outline-none">
              <CourseTab course={course} onUpdate={fetchCourse} />
            </TabsContent>
            
            <TabsContent value="activities" className="mt-0 outline-none">
              <ActivitiesTab course={course} />
            </TabsContent>

            <TabsContent value="people" className="mt-0 outline-none">
              <PeopleTab course={course} />
            </TabsContent>

            <TabsContent value="ai-questions" className="mt-0 outline-none">
              <AiQuestionGenerationPage courseId={course.id} />
            </TabsContent>

            <TabsContent value="dashboard" className="mt-0 outline-none">
              <DashboardTab course={course} />
            </TabsContent>

            <TabsContent value="progress" className="mt-0 outline-none">
              <ProgressTab course={course} />
            </TabsContent>

            {canViewStudentProgress && (
              <TabsContent value="student-progress" className="mt-0 outline-none">
                <StudentProgressTab course={course} />
              </TabsContent>
            )}
            {canViewStudentProgress && <TabsContent value="final-exam" className="mt-0 outline-none"><FinalExamSettings course={course} /></TabsContent>}
          </div>

        </Tabs>
      </div>
    </MainLayout>
  );
}
