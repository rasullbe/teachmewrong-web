import { apiRequest } from './client';
import type {
  Achievement,
  AdminAuditLog,
  AiPromptVersion,
  AnalyticsSummaryDto,
  AuthResponseDto,
  ChangePasswordDto,
  CodeExecutionResultDto,
  CodeExecutorLanguageDto,
  CreatePromptVersionDto,
  Exercise,
  ExerciseAssessment,
  ExerciseAttempt,
  ForgotPasswordDto,
  FriendDto,
  FriendRequestDto,
  LanguageTrack,
  LeaderboardEntryDto,
  LearningPath,
  LearningProject,
  LearningTopic,
  LessonMaterial,
  LoginRequestDto,
  ProjectSubmission,
  PromptAgentType,
  Topic,
  TopicProgress,
  UserCreateDto,
  UserGetDto,
  UserSettingsDto,
  UserUpdateDto,
  UserAchievement,
  VerifyEmailDto,
} from '@/types/api';

export type { FriendDto, FriendRequestDto, UserSettingsDto } from '@/types/api';

/** Wire contracts for endpoints added after the generated API types snapshot. */
export interface ResetPasswordDto {
  Token: string;
  NewPassword: string;
}

export interface SendFriendRequestDto {
  Email: string;
}

export interface UserProfileDto {
  UserId: number;
  FirstName: string;
  LastName: string;
  Email: string;
  Role?: string | null;
  CreatedAt: string;
  Bio?: string | null;
  LearningDirections?: string[];
}

export interface UpdateProfileDto {
  FirstName: string;
  LastName: string;
  Email: string;
  Bio?: string | null;
  LearningDirections?: string[];
}

const encode = encodeURIComponent;

export const authApi = {
  register: (dto: UserCreateDto) =>
    apiRequest<AuthResponseDto>('/api/Auth/register', { method: 'POST', body: dto, auth: false }),
  login: (dto: LoginRequestDto) =>
    apiRequest<AuthResponseDto>('/api/Auth/login', { method: 'POST', body: dto, auth: false }),
  me: () => apiRequest<UserGetDto>('/api/Auth/me'),
  changePassword: (dto: ChangePasswordDto) =>
    apiRequest<string>('/api/Auth/change-password', { method: 'POST', body: dto }),
};

export const accountRecoveryApi = {
  forgotPassword: (dto: ForgotPasswordDto) =>
    apiRequest<string>('/api/AccountRecovery/password/forgot', {
      method: 'POST',
      body: dto,
      auth: false,
    }),
  resetPassword: (dto: ResetPasswordDto) =>
    apiRequest<string>('/api/AccountRecovery/password/reset', {
      method: 'POST',
      body: dto,
      auth: false,
    }),
  verifyEmail: (dto: VerifyEmailDto) =>
    apiRequest<string>('/api/AccountRecovery/email/verify', {
      method: 'POST',
      body: dto,
      auth: false,
    }),
  // Backend resend is authenticated and takes no body: it uses the current user.
  resendVerification: () =>
    apiRequest<string>('/api/AccountRecovery/email/send-verification', {
      method: 'POST',
    }),
};

export const curriculumApi = {
  getTracks: (includeUnpublished = false) =>
    apiRequest<LanguageTrack[]>(`/api/Curriculum/tracks?includeUnpublished=${includeUnpublished}`),
  getTrack: (id: number) => apiRequest<LanguageTrack>(`/api/Curriculum/tracks/${id}`),
  getTopic: (id: number) => apiRequest<Topic>(`/api/Curriculum/topics/${id}`),
  getMyProgress: () => apiRequest<TopicProgress[]>('/api/Curriculum/my-progress'),
};

export const learningPathsApi = {
  getAll: () => apiRequest<LearningPath[]>('/api/LearningPaths'),
  getById: (id: string) => apiRequest<LearningPath>(`/api/LearningPaths/${encode(id)}`),
  getTopic: (id: string, order: number) =>
    apiRequest<LearningTopic>(`/api/LearningPaths/${encode(id)}/topics/${order}`),
};

export const exercisesApi = {
  getByTopic: (topicId: number) => apiRequest<Exercise[]>(`/api/Exercises/topic/${topicId}`),
  getById: (id: number) => apiRequest<Exercise>(`/api/Exercises/${id}`),
  submitAttempt: (id: number, studentResponse: string) =>
    apiRequest<ExerciseAttempt>(`/api/Exercises/${id}/attempt`, {
      method: 'POST',
      body: { ExerciseId: id, StudentResponse: studentResponse },
      timeoutMs: 120_000,
    }),
  getMyAttempts: (id: number) => apiRequest<ExerciseAttempt[]>(`/api/Exercises/${id}/my-attempts`),
};

export const codeExecutionApi = {
  languages: () => apiRequest<CodeExecutorLanguageDto[]>('/api/CodeExecution/languages'),
  execute: (language: string, code: string, stdin = '', timeoutMs = 10_000) =>
    apiRequest<CodeExecutionResultDto>('/api/CodeExecution/execute', {
      method: 'POST',
      body: { Language: language, Code: code, Stdin: stdin, TimeoutMs: timeoutMs },
      timeoutMs: Math.max(timeoutMs + 30_000, 60_000),
    }),
};

export const aiTeacherApi = {
  generateLesson: (topicId: number, preferredStyle?: string) =>
    apiRequest<LessonMaterial>('/api/AiTeacher/generate-lesson', {
      method: 'POST',
      body: { TopicId: topicId, PreferredStyle: preferredStyle ?? null },
      timeoutMs: 180_000,
    }),
  // Backend expects a raw JSON string in the body, not an object with a query field.
  explain: (topicId: number, query: string) =>
    apiRequest<string>(`/api/AiTeacher/explain?topicId=${topicId}`, {
      method: 'POST',
      rawBody: JSON.stringify(query),
      timeoutMs: 180_000,
    }),
};

export const aiExaminerApi = {
  evaluateAttempt: (attemptId: number) =>
    apiRequest<ExerciseAssessment>(`/api/AiExaminer/evaluate-attempt/${attemptId}`, {
      method: 'POST',
      timeoutMs: 120_000,
    }),
};

export const projectsApi = {
  getByModule: (moduleId: number) => apiRequest<LearningProject[]>(`/api/Projects/module/${moduleId}`),
  getById: (id: number) => apiRequest<LearningProject>(`/api/Projects/${id}`),
  submit: (id: number, repositoryUrl: string) =>
    apiRequest<ProjectSubmission>(`/api/Projects/${id}/submit?repositoryUrl=${encode(repositoryUrl)}`, {
      method: 'POST',
    }),
  getSubmission: (submissionId: number) =>
    apiRequest<ProjectSubmission>(`/api/Projects/submissions/${submissionId}`),
  getMySubmissions: (id: number) => apiRequest<ProjectSubmission[]>(`/api/Projects/${id}/my-submissions`),
};

export const gamificationApi = {
  getAchievements: () => apiRequest<Achievement[]>('/api/Gamification/achievements'),
  getMyAchievements: () => apiRequest<UserAchievement[]>('/api/Gamification/my-achievements'),
  getLeaderboard: (top = 20) => apiRequest<LeaderboardEntryDto[]>(`/api/Gamification/leaderboard?top=${top}`),
};

export const friendsApi = {
  list: () => apiRequest<FriendDto[]>('/api/Friends'),
  requests: () => apiRequest<FriendRequestDto[]>('/api/Friends/requests'),
  acceptRequest: (id: number) =>
    apiRequest<FriendDto>(`/api/Friends/requests/${id}/accept`, { method: 'POST' }),
  declineRequest: (id: number) =>
    apiRequest<FriendDto>(`/api/Friends/requests/${id}/decline`, { method: 'POST' }),
  add: (dto: SendFriendRequestDto) =>
    apiRequest<FriendRequestDto>('/api/Friends/requests', { method: 'POST', body: dto }),
  remove: (id: number) => apiRequest<string>(`/api/Friends/${id}`, { method: 'DELETE' }),
};

export const profileApi = {
  getProfile: () => apiRequest<UserProfileDto>('/api/Users/me/profile'),
  updateProfile: (dto: UpdateProfileDto) =>
    apiRequest<UserProfileDto>('/api/Users/me/profile', { method: 'PUT', body: dto }),
  getSettings: () => apiRequest<UserSettingsDto>('/api/Users/me/settings'),
  updateSettings: (dto: UserSettingsDto) =>
    apiRequest<UserSettingsDto>('/api/Users/me/settings', { method: 'PUT', body: dto }),
};

export const settingsApi = {
  get: () => profileApi.getSettings(),
  update: (dto: UserSettingsDto) => profileApi.updateSettings(dto),
};

export const usersApi = {
  get: (id: number) => apiRequest<UserGetDto>(`/api/Users/${id}`),
  list: () => apiRequest<UserGetDto[]>('/api/Users'),
  update: (id: number, dto: UserUpdateDto) =>
    apiRequest<UserGetDto>(`/api/Users/${id}`, { method: 'PUT', body: dto }),
  setStatus: (id: number, isActive: boolean) =>
    apiRequest<string>(`/api/Users/${id}/status?isActive=${isActive}`, { method: 'PATCH' }),
};

export const adminApi = {
  getAnalytics: () => apiRequest<AnalyticsSummaryDto>('/api/Admin/analytics'),
  getAuditLogs: (count = 50) => apiRequest<AdminAuditLog[]>(`/api/Admin/audit-logs?count=${count}`),
  publishTrack: (id: number) =>
    apiRequest<string>(`/api/Admin/tracks/${id}/publish`, { method: 'POST' }),
  getPrompts: (agentType: PromptAgentType | number) =>
    apiRequest<AiPromptVersion[]>(`/api/Admin/prompts/${agentType}`),
  createPrompt: (dto: CreatePromptVersionDto) =>
    apiRequest<AiPromptVersion>('/api/Admin/prompts', { method: 'POST', body: dto }),
};