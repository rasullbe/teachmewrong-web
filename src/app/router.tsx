import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AppShell } from '@/components/layout/app-shell';
import { LoadingState } from '@/components/ui/states';
import { useAuthStore } from '@/store/auth';

const AdminPage = lazy(() => import('@/features/admin/admin-page').then((m) => ({ default: m.AdminPage })));
const ProfilePage = lazy(() => import('@/features/account/account-pages').then((m) => ({ default: m.ProfilePage })));
const SettingsPage = lazy(() => import('@/features/account/account-pages').then((m) => ({ default: m.SettingsPage })));
const ExaminerPage = lazy(() => import('@/features/ai/examiner-page').then((m) => ({ default: m.ExaminerPage })));
const TeacherPage = lazy(() => import('@/features/ai/teacher-page').then((m) => ({ default: m.TeacherPage })));
const SignInPage = lazy(() => import('@/features/auth/auth-pages').then((m) => ({ default: m.SignInPage })));
const SignUpPage = lazy(() => import('@/features/auth/auth-pages').then((m) => ({ default: m.SignUpPage })));
const ForgotPasswordPage = lazy(() => import('@/features/auth/auth-pages').then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import('@/features/auth/auth-pages').then((m) => ({ default: m.ResetPasswordPage })));
const VerifyEmailPage = lazy(() => import('@/features/auth/auth-pages').then((m) => ({ default: m.VerifyEmailPage })));
const AuthErrorPage = lazy(() => import('@/features/auth/auth-pages').then((m) => ({ default: m.AuthErrorPage })));
const DashboardPage = lazy(() => import('@/features/dashboard/dashboard-page').then((m) => ({ default: m.DashboardPage })));
const AchievementsPage = lazy(() => import('@/features/gamification/gamification-pages').then((m) => ({ default: m.AchievementsPage })));
const LeaderboardPage = lazy(() => import('@/features/gamification/gamification-pages').then((m) => ({ default: m.LeaderboardPage })));
const FriendsPage = lazy(() => import('@/features/gamification/gamification-pages').then((m) => ({ default: m.FriendsPage })));
const IdePage = lazy(() => import('@/features/ide/ide-page').then((m) => ({ default: m.IdePage })));
const LandingPage = lazy(() => import('@/features/landing/landing-page').then((m) => ({ default: m.LandingPage })));
const LessonPage = lazy(() => import('@/features/lesson/lesson-page').then((m) => ({ default: m.LessonPage })));
const PathsPage = lazy(() => import('@/features/paths/paths-pages').then((m) => ({ default: m.PathsPage })));
const PathDetailPage = lazy(() => import('@/features/paths/paths-pages').then((m) => ({ default: m.PathDetailPage })));
const ProjectsPage = lazy(() => import('@/features/projects/projects-page').then((m) => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() => import('@/features/projects/projects-page').then((m) => ({ default: m.ProjectDetailPage })));
const DocsPage = lazy(() => import('@/features/static/static-pages').then((m) => ({ default: m.DocsPage })));
const LegalPage = lazy(() => import('@/features/static/static-pages').then((m) => ({ default: m.LegalPage })));
const NotFoundPage = lazy(() => import('@/features/static/static-pages').then((m) => ({ default: m.NotFoundPage })));

function RequireSession({ children }: { children: ReactNode }) {
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const location = useLocation();
  if (verification === 'checking') {
    return <div className="grid min-h-[60vh] place-items-center p-8"><LoadingState /></div>;
  }
  if (session && verification === 'verified') return <>{children}</>;
  return (
    <Navigate
      to="/auth/sign-in"
      replace
      state={{ from: `${location.pathname}${location.search}${location.hash}` }}
    />
  );
}

function RequireAdmin({ children }: { children: ReactNode }) {
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const location = useLocation();

  if (!session) {
    return (
      <Navigate
        to="/auth/sign-in"
        replace
        state={{ from: `${location.pathname}${location.search}${location.hash}` }}
      />
    );
  }
  if (verification === 'checking') {
    return <div className="grid min-h-[60vh] place-items-center p-8"><LoadingState /></div>;
  }
  const allowed =
    verification === 'verified' &&
    (session.user.role === 'Admin' || session.user.role === 'Owner');
  return allowed ? <>{children}</> : <Navigate to="/app" replace />;
}

export function AppRoutes() {
  useEffect(() => {
    void useAuthStore.getState().hydrateSession();
  }, []);

  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center p-8"><LoadingState /></div>}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/auth/sign-in" element={<SignInPage />} />
        <Route path="/auth/sign-up" element={<SignUpPage />} />
        <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
        <Route path="/auth/verify-email" element={<VerifyEmailPage />} />
        <Route path="/auth/error" element={<AuthErrorPage />} />
        <Route path="/docs" element={<DocsPage />} />
        <Route path="/legal/terms" element={<LegalPage kind="terms" />} />
        <Route path="/legal/privacy" element={<LegalPage kind="privacy" />} />

        <Route path="/app" element={<RequireSession><AppShell /></RequireSession>}>
          <Route index element={<DashboardPage />} />
          <Route path="paths" element={<PathsPage />} />
          <Route path="paths/:directionId" element={<PathDetailPage />} />
          <Route path="learn/:pathId/:order" element={<LessonPage />} />
          <Route path="ide/:directionId/:order" element={<IdePage />} />
          <Route path="teacher" element={<TeacherPage />} />
          <Route path="examiner" element={<ExaminerPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="achievements" element={<AchievementsPage />} />
          <Route path="leaderboard" element={<LeaderboardPage />} />
          <Route path="friends" element={<FriendsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
