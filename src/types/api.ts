/** Contracts mirror backend Swagger. Property names stay PascalCase because the API does not camel-case JSON. */

export interface ApiEnvelope<T> {
  Success: boolean;
  Message: string;
  Data: T;
  Timestamp: string;
}

export interface ApiFieldError {
  Field?: string | null;
  Message: string;
}

export interface ApiErrorBody {
  StatusCode: number;
  Message: string;
  Code?: string | null;
  Errors?: ApiFieldError[];
  TraceId?: string | null;
  Timestamp?: string;
}

export interface AuthResponseDto {
  Token: string;
  TokenType: string;
  ExpiresAt: string;
  UserId: number;
  Email: string;
  FirstName: string;
  LastName: string;
  Role: string;
}

export interface UserGetDto {
  UserId: number;
  FirstName: string;
  LastName: string;
  Email: string;
  Role: string;
  IsActive: boolean;
  CreatedAt: string;
  LastLoginAt?: string | null;
}

export interface UserCreateDto {
  FirstName: string;
  LastName: string;
  Email: string;
  Password: string;
}

export interface LoginRequestDto {
  Email: string;
  Password: string;
}

export interface ChangePasswordDto {
  CurrentPassword: string;
  NewPassword: string;
}

export interface UserUpdateDto {
  FirstName: string;
  LastName: string;
  Email: string;
  Role?: string | null;
  IsActive?: boolean | null;
  CurrentPassword?: string | null;
  NewPassword?: string | null;
}

export interface ForgotPasswordDto {
  Email: string;
}

export interface ResetPasswordDto {
  Token: string;
  NewPassword: string;
}

export interface VerifyEmailDto {
  Token: string;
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

export interface UserSettingsDto {
  Bio: string | null;
  LearningDirections: string[];
  ProfileIsPublic: boolean;
  ShowEmailToFriends: boolean;
  AllowFriendRequests: boolean;
  EmailNotificationsEnabled: boolean;
  AchievementNotificationsEnabled: boolean;
  FriendRequestNotificationsEnabled: boolean;
}

export interface SendFriendRequestDto {
  Email: string;
}

export interface FriendDto {
  FriendshipId: number;
  UserId: number;
  FirstName: string;
  LastName: string;
  Email?: string | null;
  Since?: string | null;
}

export interface FriendRequestDto {
  FriendshipId: number;
  UserId: number;
  FirstName: string;
  LastName: string;
  Direction: string;
  CreatedAt: string;
}

export enum PublicationStatus {
  Draft = 0,
  Published = 1,
  Archived = 2,
}

export enum LearningProgressStatus {
  NotStarted = 0,
  InProgress = 1,
  NeedsReview = 2,
  Mastered = 3,
}

export enum ExerciseType {
  ErrorDetection = 0,
  CodeCorrection = 1,
  CompareExplanations = 2,
  ExplainError = 3,
  CreateChallenge = 4,
  Coding = 5,
}

export enum ExerciseAttemptStatus {
  InProgress = 0,
  Submitted = 1,
  Assessed = 2,
}

export enum FindingSeverity {
  Informational = 0,
  Low = 1,
  Medium = 2,
  High = 3,
  Critical = 4,
}

export enum ProjectSubmissionStatus {
  Submitted = 0,
  UnderReview = 1,
  ChangesRequested = 2,
  Passed = 3,
  Rejected = 4,
}

export enum ReviewStatus {
  Pending = 0,
  Running = 1,
  Completed = 2,
  Failed = 3,
}

export enum PromptAgentType {
  Teacher = 0,
  Examiner = 1,
  FinalEvaluator = 2,
}

export interface TopicObjective {
  TopicObjectiveId: number;
  TopicId: number;
  Order: number;
  Description: string;
  ExpectedSkill: string;
}

export interface TopicPrerequisite {
  TopicPrerequisiteId: number;
  TopicId: number;
  PrerequisiteTopicId: number;
}

export interface LessonMaterial {
  LessonMaterialId: number;
  TopicId: number;
  UserId?: number | null;
  TeacherPromptVersionId?: number | null;
  Version: number;
  Title: string;
  Status: number;
  Content: string;
  CreatedAt: string;
}

export interface Topic {
  TopicId: number;
  CourseModuleId: number;
  Order: number;
  Title: string;
  Description: string;
  MasteryThreshold: number;
  EstimatedMinutes: number;
  Status: PublicationStatus;
  Objectives?: TopicObjective[] | null;
  Prerequisites?: TopicPrerequisite[] | null;
  Materials?: LessonMaterial[] | null;
  Exercises?: Exercise[] | null;
}

export interface CourseModule {
  CourseModuleId: number;
  LanguageTrackId: number;
  Order: number;
  Title: string;
  Description: string;
  Topics?: Topic[] | null;
  Projects?: LearningProject[] | null;
}

export interface LanguageTrack {
  LanguageTrackId: number;
  Language: number;
  Name: string;
  Description: string;
  Version: number;
  Status: PublicationStatus;
  CreatedAt: string;
  PublishedAt?: string | null;
  Modules?: CourseModule[] | null;
}

export interface TopicProgress {
  TopicProgressId: number;
  UserId: number;
  TopicId: number;
  Status: LearningProgressStatus;
  MasteryScore: number;
  ReviewCount: number;
  StartedAt?: string | null;
  LastActivityAt?: string | null;
  MasteredAt?: string | null;
}

export interface LearningTopic {
  Order: number;
  Title: string;
  TitleTranslations?: Record<string, string>;
}

export interface LearningModule {
  Order: number;
  Title: string;
  TitleTranslations?: Record<string, string>;
  Topics: LearningTopic[];
}

export interface LearningPath {
  Id: string;
  Name: string;
  NameTranslations?: Record<string, string>;
  Area: string;
  ProgrammingLanguage: string;
  ContentLanguage: string;
  LanguageVersion: string;
  TechnologyStack: string[];
  Version: number;
  ContentPolicy: string[];
  Modules: LearningModule[];
}

export interface RubricCriterion {
  RubricCriterionId: number;
  RubricId: number;
  Order: number;
  Name: string;
  Description: string;
  Weight: number;
  MaxScore: number;
  IsCritical: boolean;
}

export interface Rubric {
  RubricId: number;
  Name: string;
  TargetType: number;
  Version: number;
  IsActive: boolean;
  Criteria?: RubricCriterion[] | null;
}

export interface Exercise {
  ExerciseId: number;
  TopicId: number;
  RubricId?: number | null;
  Order: number;
  Type: ExerciseType;
  Difficulty: number;
  MaximumScore: number;
  IsPublished: boolean;
  Title: string;
  Prompt: string;
  ReferenceAnswer?: string | null;
  Rubric?: Rubric | null;
}

export interface ExerciseAttempt {
  ExerciseAttemptId: number;
  ExerciseId: number;
  UserId: number;
  AttemptNumber: number;
  Status: ExerciseAttemptStatus;
  Response: string;
  StartedAt: string;
  SubmittedAt?: string | null;
  Assessments?: ExerciseAssessment[] | null;
}

export interface AssessmentCriterionResult {
  AssessmentCriterionResultId: number;
  ExerciseAssessmentId: number;
  RubricCriterionId: number;
  Score: number;
  Feedback: string;
  RubricCriterion?: RubricCriterion | null;
}

export interface AssessmentFinding {
  AssessmentFindingId: number;
  ExerciseAssessmentId: number;
  Severity: FindingSeverity;
  IsConfirmed: boolean;
  Description: string;
  Evidence?: string | null;
}

export interface ExerciseAssessment {
  ExerciseAssessmentId: number;
  ExerciseAttemptId: number;
  ExaminerPromptVersionId?: number | null;
  Score: number;
  Passed: boolean;
  Feedback: string;
  AssessedAt: string;
  CriterionResults?: AssessmentCriterionResult[] | null;
  Findings?: AssessmentFinding[] | null;
}

export interface ProjectRequirement {
  ProjectRequirementId: number;
  LearningProjectId: number;
  Order: number;
  IsCritical: boolean;
  Title: string;
  Description: string;
}

export interface LearningProject {
  LearningProjectId: number;
  CourseModuleId: number;
  RubricId?: number | null;
  Order: number;
  Title: string;
  Specification: string;
  Constraints: string;
  ExpectedOutcome: string;
  Status: PublicationStatus;
  Requirements?: ProjectRequirement[] | null;
}

export interface ProjectFinding {
  ProjectFindingId: number;
  ProjectReviewId: number;
  RubricCriterionId?: number | null;
  Severity: FindingSeverity;
  IsConfirmed: boolean;
  Title: string;
  Description: string;
  Evidence?: string | null;
  FilePath?: string | null;
  StartLine?: number | null;
  EndLine?: number | null;
}

export interface ProjectReview {
  ProjectReviewId: number;
  ProjectSubmissionId: number;
  PromptVersionId?: number | null;
  Reviewer: number;
  ReviewPass: number;
  Status: ReviewStatus;
  Score?: number | null;
  Summary: string;
  StartedAt: string;
  CompletedAt?: string | null;
  Findings?: ProjectFinding[] | null;
}

export interface AutomatedCheckResult {
  AutomatedCheckResultId: number;
  AutomatedCheckRunId: number;
  Passed: boolean;
  IsCritical: boolean;
  DurationMs: number;
  CheckName: string;
  Details?: string | null;
}

export interface AutomatedCheckRun {
  AutomatedCheckRunId: number;
  ProjectSubmissionId: number;
  Status: ReviewStatus;
  BuildPassed?: boolean | null;
  TestsPassed?: boolean | null;
  ExecutionLogStorageKey?: string | null;
  StartedAt: string;
  CompletedAt?: string | null;
  Results?: AutomatedCheckResult[] | null;
}

export interface FinalCriterionResult {
  FinalCriterionResultId: number;
  FinalProjectEvaluationId: number;
  RubricCriterionId: number;
  Score: number;
  Feedback: string;
}

export interface FinalProjectEvaluation {
  FinalProjectEvaluationId: number;
  ProjectSubmissionId: number;
  FinalEvaluatorPromptVersionId?: number | null;
  OverallScore: number;
  Passed: boolean;
  Summary: string;
  EvaluatedAt: string;
  CriterionResults?: FinalCriterionResult[] | null;
}

export interface ProjectSubmission {
  ProjectSubmissionId: number;
  LearningProjectId: number;
  UserId: number;
  SubmissionNumber: number;
  Status: ProjectSubmissionStatus;
  RepositoryUrl?: string | null;
  ArchiveStorageKey?: string | null;
  SubmittedAt: string;
  Reviews?: ProjectReview[] | null;
  AutomatedCheckRuns?: AutomatedCheckRun[] | null;
  FinalEvaluations?: FinalProjectEvaluation[] | null;
}

export enum CodeExecutionStatus {
  Succeeded = 'Succeeded',
  CompilationError = 'CompilationError',
  RuntimeError = 'RuntimeError',
  TimedOut = 'TimedOut',
  OutputLimitExceeded = 'OutputLimitExceeded',
  InfrastructureError = 'InfrastructureError',
  UnsupportedLanguage = 'UnsupportedLanguage',
}

export interface CodeExecutionResultDto {
  CodeExecutionRunId: number;
  Language: string;
  Status: CodeExecutionStatus | string;
  ExitCode: number;
  Stdout: string;
  Stderr: string;
  DurationMs: number;
  Details: string;
  Runner: string;
  RequestedAt: string;
  CompletedAt?: string | null;
}

export interface CodeExecutorLanguageDto {
  Name: string;
  DisplayName: string;
  Available: boolean;
  UnavailableReason?: string | null;
}

export interface Achievement {
  AchievementId: number;
  Name: string;
  Description: string;
  IconKey?: string | null;
  ExperienceReward: number;
  IsActive: boolean;
}

export interface UserAchievement {
  UserAchievementId: number;
  UserId: number;
  AchievementId: number;
  EarnedAt: string;
  Achievement?: Achievement | null;
}

export interface LeaderboardEntryDto {
  UserId: number;
  FirstName: string;
  LastName: string;
  TotalExperience: number;
  AchievementsCount: number;
  TopicsCompleted: number;
}

export interface TrackCompletionStatDto {
  TrackName: string;
  Language: number;
  TotalTopics: number;
  EnrolledUsers: number;
  CompletionRate: number;
}

export interface AnalyticsSummaryDto {
  TotalUsers: number;
  ActiveUsers: number;
  TotalTracks: number;
  TotalExercisesCompleted: number;
  TotalProjectsSubmitted: number;
  ProjectPassRatePercentage: number;
  AverageExerciseScore: number;
  TotalAiOperations: number;
  TotalAiCostUsd: number;
  TrackStats: TrackCompletionStatDto[];
}

export interface AiPromptVersion {
  AiPromptVersionId: number;
  AgentType: PromptAgentType;
  Version: number;
  IsActive: boolean;
  Instructions: string;
  ChangeSummary?: string | null;
  CreatedByUserId?: number | null;
  CreatedAt: string;
}

export interface CreatePromptVersionDto {
  AgentType: PromptAgentType;
  Instructions: string;
  ChangeSummary?: string | null;
  SetActive: boolean;
}

export interface AdminAuditLog {
  AdminAuditLogId: number;
  UserId?: number | null;
  Action: string;
  EntityType: string;
  EntityId?: string | null;
  ChangeSummary?: string | null;
  OccurredAt: string;
}
