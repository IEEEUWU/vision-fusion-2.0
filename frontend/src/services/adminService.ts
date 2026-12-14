import apiClient from './api';
import type { EventSession } from '../types/event';
import type { QuizSummary, Question, AdminQuizDetail } from '../types/quiz';

export interface AdminStats {
  total_students: number;
  total_sessions: number;
  total_attendance_records: number;
  total_quizzes: number;
  total_quiz_attempts: number;
  total_certificates_claimed: number;
  total_certificates_eligible: number;
}

export interface AdminUserItem {
  id: string;
  full_name: string;
  email: string;
  university: string | null;
  student_id: string | null;
  role: string;
  total_xp: number;
  character_stage: string;
  is_active: boolean;
  created_at: string | null;
  sessions_attended: number;
  quizzes_completed: number;
  certificate_eligible: boolean;
  certificate_claimed: boolean;
}

export interface AdminUserListResponse {
  total: number;
  users: AdminUserItem[];
}

export interface AdminUserCreate {
  full_name: string;
  email: string;
  password: string;
  university?: string;
  student_id?: string;
  total_xp?: number;
  role?: 'STUDENT' | 'ADMIN';
}

export interface AdminUserUpdate {
  full_name?: string;
  email?: string;
  password?: string;
  student_id?: string;
  university?: string;
  total_xp?: number;
  is_active?: boolean;
}

export interface AdminSessionCreate {
  title: string;
  description?: string;
  session_type: 'PHYSICAL' | 'ONLINE';
  session_date: string;
  start_time: string;
  end_time: string;
  venue?: string;
  meeting_url?: string;
  joining_instructions?: string;
  xp_reward: number;
  order_index?: number;
  is_featured?: boolean;
  is_active: boolean;
}

export interface AdminQuestionCreate {
  question_text: string;
  options: string[];
  correct_option_index: number;
  order_index?: number;
}

export interface AdminQuizCreate {
  session_id?: string | null;
  title: string;
  description?: string;
  xp_reward: number;
  pass_percentage: number;
  allow_retakes: boolean;
  max_attempts: number;
  is_active: boolean;
  questions: AdminQuestionCreate[];
}

export const adminService = {
  async getStats(): Promise<AdminStats> {
    const res = await apiClient.get<AdminStats>('/admin/stats');
    return res.data;
  },

  async getUsers(params?: {
    search?: string;
    stage?: string;
    skip?: number;
    limit?: number;
  }): Promise<AdminUserListResponse> {
    const res = await apiClient.get<AdminUserListResponse>('/admin/users', { params });
    return res.data;
  },

  async createUser(data: AdminUserCreate): Promise<AdminUserItem> {
    const res = await apiClient.post<AdminUserItem>('/admin/users', data);
    return res.data;
  },

  async updateUser(userId: string, data: AdminUserUpdate): Promise<AdminUserItem> {
    const res = await apiClient.put<AdminUserItem>(`/admin/users/${userId}`, data);
    return res.data;
  },

  async deleteUser(userId: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`/admin/users/${userId}`);
    return res.data;
  },

  async downloadCsv(): Promise<Blob> {
    const res = await apiClient.get('/admin/export/csv', {
      responseType: 'blob',
    });
    return res.data;
  },

  async getSessions(): Promise<EventSession[]> {
    const res = await apiClient.get<EventSession[]>('/admin/sessions');
    return res.data;
  },

  async createSession(data: AdminSessionCreate): Promise<EventSession> {
    const res = await apiClient.post<EventSession>('/admin/sessions', data);
    return res.data;
  },

  async updateSession(sessionId: string, data: Partial<AdminSessionCreate>): Promise<EventSession> {
    const res = await apiClient.put<EventSession>(`/admin/sessions/${sessionId}`, data);
    return res.data;
  },

  async deleteSession(sessionId: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`/admin/sessions/${sessionId}`);
    return res.data;
  },

  async reorderSessions(sessionIds: string[]): Promise<EventSession[]> {
    const res = await apiClient.put<EventSession[]>('/admin/sessions/reorder', {
      session_ids: sessionIds,
    });
    return res.data;
  },

  async getQuizForAdmin(quizId: string): Promise<AdminQuizDetail> {
    const res = await apiClient.get<AdminQuizDetail>(`/admin/quizzes/${quizId}`);
    return res.data;
  },

  async createQuiz(data: AdminQuizCreate): Promise<QuizSummary> {
    const res = await apiClient.post<QuizSummary>('/admin/quizzes', data);
    return res.data;
  },

  async updateQuiz(quizId: string, data: Partial<AdminQuizCreate>): Promise<QuizSummary> {
    const res = await apiClient.put<QuizSummary>(`/admin/quizzes/${quizId}`, data);
    return res.data;
  },

  async deleteQuiz(quizId: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<{ success: boolean; message: string }>(`/admin/quizzes/${quizId}`);
    return res.data;
  },

  async addQuestionToQuiz(quizId: string, data: AdminQuestionCreate): Promise<Question> {
    const res = await apiClient.post<Question>(`/admin/quizzes/${quizId}/questions`, data);
    return res.data;
  },
};

export default adminService;
