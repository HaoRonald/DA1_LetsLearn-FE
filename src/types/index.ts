// ========== Auth ==========
export interface User {
  id: string;
  username: string;
  email: string;
  role?: string;
  avatar?: string;
  enrollments?: Array<{ courseId: string; joinDate: string }>;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

// ========== API Response ==========
export interface ApiResponse<T> {
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Legacy lesson/vocabulary client contracts. These routes currently return 501 until
// the backend modules are implemented; keep the types explicit rather than using any.
export interface Lesson {
  id: string;
  title: string;
  description: string;
  level: string;
  createdAt: string;
}

export interface Vocabulary {
  id: string;
  lessonId: string;
  word: string;
  meaning: string;
  pronunciation?: string;
  example?: string;
}

// ========== Course / Section / Topic ==========
export interface Topic {
  id: string;
  title: string;
  type: string;
  data?: any;
  sectionId: string;
}

export interface Section {
  id: string;
  courseId: string;
  position: number;
  title: string;
  description?: string;
  topics: Topic[];
}

export interface Course {
  id: string;
  creatorId: string;
  title: string;
  description: string;
  totalJoined: number;
  imageUrl?: string;
  price?: number;
  category?: string;
  level?: string;
  isPublished: boolean;
  sections?: Section[];
  creator?: UserBasicInfo;
  students?: UserBasicInfo[];
}

export interface UserBasicInfo {
  id: string;
  username: string;
  avatar?: string;
}

// ========== Notification ==========
export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type?: string;
  entityId?: string;
  timestamp: string;
  isRead: boolean;
}
