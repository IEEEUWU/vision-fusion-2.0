import apiClient from './api';
import type { LoginPayload, RegisterPayload, TokenResponse, UserProgress } from '../types/auth';

export interface ProfileUpdatePayload {
  full_name?: string;
  university?: string;
  student_id?: string;
  profile_picture?: string;
  current_password?: string;
  new_password?: string;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<TokenResponse> {
    const response = await apiClient.post<TokenResponse>('/auth/register', payload);
    return response.data;
  },

  async login(payload: LoginPayload): Promise<TokenResponse> {
    const response = await apiClient.post<TokenResponse>('/auth/login', payload);
    return response.data;
  },

  async getCurrentUser(): Promise<UserProgress> {
    const response = await apiClient.get<UserProgress>('/auth/me');
    return response.data;
  },

  async updateProfile(payload: ProfileUpdatePayload): Promise<UserProgress> {
    const response = await apiClient.put<UserProgress>('/auth/me', payload);
    return response.data;
  },
};

export default authService;

