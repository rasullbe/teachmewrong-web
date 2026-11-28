import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, CircleCheck, Mail } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { AuthLayout } from '@/components/layout/auth-layout';
import { Button } from '@/components/ui/button';
import { Field, Input, PasswordInput } from '@/components/ui/field';
import { useI18n } from '@/i18n';
import { ApiError } from '@/lib/api/client';
import { apiErrorMessage } from '@/lib/api/errors';
import { accountRecoveryApi, authApi } from '@/lib/api/services';
import { useAuthStore } from '@/store/auth';

type Translator = ReturnType<typeof useI18n>['t'];

function readReturnPath(location: ReturnType<typeof useLocation>): string {
  const from = (location.state as { from?: unknown } | null)?.from;
  return typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/app';
}

function describeAuthError(error: unknown, t: Translator, kind: 'signIn' | 'signUp'): string {
  if (kind === 'signUp' && error instanceof ApiError && error.status === 409) {
    return t('auth.error.emailExists');
  }
  return apiErrorMessage(error, t);
}

function AuthCard({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="tmw-enter rounded-panel border border-line bg-paper p-6 shadow-sm md:p-8">
      <h1 className="text-3xl font-bold tracking-tight text-navy">{title}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">{subtitle}</p>
      <div className="mt-8">{children}</div>
      {footer ? <div className="mt-6 border-t border-line pt-5 text-[13px] leading-relaxed text-muted">{footer}</div> : null}
    </div>
  );
}

function SuccessNotice({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 border-l-2 border-success bg-success-soft/50 p-4 text-sm text-success" role="status">
      <CircleCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="leading-relaxed">{children}</p>
    </div>
  );
}

function ErrorNotice({ children }: { children: ReactNode }) {
  return (
    <p className="border-l-2 border-danger bg-danger-soft/50 px-3 py-2 text-[13px] leading-relaxed text-danger" role="alert">
      {children}
    </p>
  );
}

export function SignInPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((state) => state.setSession);
  const [formError, setFormError] = useState('');
  const from = readReturnPath(location);

  const rememberedEmail = useMemo(() => {
    try {
      return window.localStorage.getItem('tmw.rememberedEmail') ?? '';
    } catch {
      return '';
    }
  }, []);
  const [remember, setRemember] = useState(Boolean(rememberedEmail));

  const schema = useMemo(
    () =>
      z.object({
        email: z.string().min(1, t('auth.error.required')).email(t('auth.error.invalidEmail')),
        password: z.string().min(6, t('auth.error.weakPassword')),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: rememberedEmail, password: '' } });

  const onSubmit = async (values: Values) => {
    setFormError('');
    try {
      const response = await authApi.login({ Email: values.email, Password: values.password });
      try {
        if (remember) {
          window.localStorage.setItem('tmw.rememberedEmail', values.email);
        } else {
          window.localStorage.removeItem('tmw.rememberedEmail');
        }
      } catch {
        // Storage may be disabled; sign-in must still work.
      }
      setSession({
        token: response.Token,
        user: {
          userId: response.UserId,
          email: response.Email,
          firstName: response.FirstName,
          lastName: response.LastName,
          role: response.Role,
        },
      });
      navigate(from);
    } catch (error) {
      setFormError(describeAuthError(error, t, 'signIn'));
    }
  };

  return (
    <AuthLayout>
      <AuthCard
        title={t('auth.signIn.title')}
        subtitle={t('auth.signIn.subtitle')}
        footer={
          <p>
            {t('auth.signIn.noAccount')}{' '}
            <Link to="/auth/sign-up" state={{ from }} className="font-bold text-navy underline underline-offset-4">
              {t('auth.signIn.create')}
            </Link>
          </p>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <Field label={t('auth.signIn.email')} htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Field label={t('auth.signIn.password')} htmlFor="password" error={errors.password?.message}>
            <PasswordInput id="password" autoComplete="current-password" {...register('password')} />
          </Field>
          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-[13px] font-medium text-ink">
              <input
                type="checkbox"
                className="h-4 w-4 accent-navy"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              {t('auth.signIn.remember')}
            </label>
            <Link to="/auth/forgot-password" className="text-[13px] font-bold text-navy underline underline-offset-4">
              {t('auth.signIn.forgot')}
            </Link>
          </div>
          {formError ? <ErrorNotice>{formError}</ErrorNotice> : null}
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t('common.loading') : t('auth.signIn.submit')}
            {!isSubmitting ? <ArrowRight className="h-4 w-4" /> : null}
          </Button>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}

export function SignUpPage() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((state) => state.setSession);
  const [formError, setFormError] = useState('');
  const from = readReturnPath(location);

  const schema = useMemo(
    () =>
      z.object({
        firstName: z.string().min(1, t('auth.error.required')),
        lastName: z.string().min(1, t('auth.error.required')),
        email: z.string().min(1, t('auth.error.required')).email(t('auth.error.invalidEmail')),
        password: z.string().min(8, t('auth.error.weakPassword')),
        confirmPassword: z.string().min(1, t('auth.error.required')),
        agree: z.literal(true, { error: t('auth.error.required') }),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '', confirmPassword: '', agree: false as true },
  });

  const onSubmit = async (values: Values) => {
    setFormError('');
    if (values.password !== values.confirmPassword) {
      setFormError(t('auth.error.mismatch'));
      return;
    }
    try {
      const response = await authApi.register({
        FirstName: values.firstName,
        LastName: values.lastName,
        Email: values.email,
        Password: values.password,
      });
      setSession({
        token: response.Token,
        user: {
          userId: response.UserId,
          email: response.Email,
          firstName: response.FirstName,
          lastName: response.LastName,
          role: response.Role,
        },
      });
      navigate(from);
    } catch (error) {
      setFormError(describeAuthError(error, t, 'signUp'));
    }
  };

  return (
    <AuthLayout>
      <AuthCard
        title={t('auth.signUp.title')}
        subtitle={t('auth.signUp.subtitle')}
        footer={
          <p>
            {t('auth.signUp.haveAccount')}{' '}
            <Link to="/auth/sign-in" state={{ from }} className="font-bold text-navy underline underline-offset-4">
              {t('nav.signIn')}
            </Link>
          </p>
        }
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('auth.signUp.firstName')} htmlFor="firstName" error={errors.firstName?.message}>
              <Input id="firstName" autoComplete="given-name" {...register('firstName')} />
            </Field>
            <Field label={t('auth.signUp.lastName')} htmlFor="lastName" error={errors.lastName?.message}>
              <Input id="lastName" autoComplete="family-name" {...register('lastName')} />
            </Field>
          </div>
          <Field label={t('auth.signIn.email')} htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" {...register('email')} />
          </Field>
          <Field label={t('auth.signIn.password')} htmlFor="password" error={errors.password?.message}>
            <PasswordInput id="password" autoComplete="new-password" {...register('password')} />
          </Field>
          <Field label={t('auth.signUp.confirmPassword')} htmlFor="confirmPassword">
            <PasswordInput id="confirmPassword" autoComplete="new-password" {...register('confirmPassword')} />
          </Field>
          <div>
            <label className="flex items-start gap-2 text-[13px] leading-relaxed text-muted">
              <input type="checkbox" className="mt-0.5 accent-navy" {...register('agree')} />
              {t('auth.signUp.agree')}
            </label>
            {errors.agree ? <p className="mt-1 text-[13px] text-danger" role="alert">{errors.agree.message}</p> : null}
          </div>
          {formError ? <ErrorNotice>{formError}</ErrorNotice> : null}
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t('common.loading') : t('auth.signUp.submit')}
          </Button>
        </form>
      </AuthCard>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const { t } = useI18n();
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState('');
  const schema = useMemo(
    () => z.object({ email: z.string().min(1, t('auth.error.required')).email(t('auth.error.invalidEmail')) }),
    [t],
  );
  type Values = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { email: '' } });

  const onSubmit = async (values: Values) => {
    setFormError('');
    try {
      await accountRecoveryApi.forgotPassword({ Email: values.email.trim() });
      setSent(true);
    } catch (error) {
      setFormError(apiErrorMessage(error, t));
    }
  };

  return (
    <AuthLayout>
      <AuthCard
        title={t('auth.forgot.title')}
        subtitle={t('auth.forgot.subtitle')}
        footer={<Link to="/auth/sign-in" className="font-bold text-navy underline underline-offset-4">{t('common.back')}</Link>}
      >
        {sent ? (
          <SuccessNotice>{t('auth.forgot.sent')}</SuccessNotice>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <Field label={t('auth.signIn.email')} htmlFor="forgot-email" error={errors.email?.message}>
              <Input id="forgot-email" type="email" autoComplete="email" {...register('email')} />
            </Field>
            {formError ? <ErrorNotice>{formError}</ErrorNotice> : null}
            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? t('common.loading') : t('auth.forgot.submit')}
            </Button>
          </form>
        )}
      </AuthCard>
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState('');

  const schema = useMemo(
    () =>
      z.object({
        password: z.string().min(8, t('auth.error.weakPassword')),
        confirmPassword: z.string().min(1, t('auth.error.required')),
      }),
    [t],
  );
  type Values = z.infer<typeof schema>;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const onSubmit = async (values: Values) => {
    setFormError('');
    if (!token) {
      setFormError(t('auth.error.tokenMissing'));
      return;
    }
    if (values.password !== values.confirmPassword) {
      setFormError(t('auth.error.mismatch'));
      return;
    }
    try {
      await accountRecoveryApi.resetPassword({
        Token: token,
        Password: values.password,
        ConfirmPassword: values.confirmPassword,
      });
      setSaved(true);
    } catch (error) {
      setFormError(apiErrorMessage(error, t));
    }
  };

  return (
    <AuthLayout>
      <AuthCard
        title={t('auth.reset.title')}
        subtitle={t('auth.reset.subtitle')}
        footer={<Link to="/auth/sign-in" className="font-bold text-navy underline underline-offset-4">{t('nav.signIn')}</Link>}
      >
        {saved ? (
          <SuccessNotice>{t('auth.reset.success')}</SuccessNotice>
        ) : !token ? (
          <ErrorNotice>{t('auth.error.tokenMissing')}</ErrorNotice>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <Field label={t('auth.signIn.password')} htmlFor="new-password" error={errors.password?.message}>
              <PasswordInput id="new-password" autoComplete="new-password" {...register('password')} />
            </Field>
            <Field label={t('auth.signUp.confirmPassword')} htmlFor="confirm-new-password" error={errors.confirmPassword?.message}>
              <PasswordInput id="confirm-new-password" autoComplete="new-password" {...register('confirmPassword')} />
            </Field>
            {formError ? <ErrorNotice>{formError}</ErrorNotice> : null}
            <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? t('common.loading') : t('auth.reset.submit')}
            </Button>
          </form>
        )}
      </AuthCard>
    </AuthLayout>
  );
}

export function VerifyEmailPage() {
  const { t } = useI18n();
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const session = useAuthStore((state) => state.session);
  const [status, setStatus] = useState<'idle' | 'verifying' | 'verified' | 'error'>(token ? 'verifying' : 'idle');
  const [formError, setFormError] = useState('');
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendEmail, setResendEmail] = useState(session?.user.email ?? '');

  useEffect(() => {
    if (session?.user.email) setResendEmail(session.user.email);
  }, [session?.user.email]);

  useEffect(() => {
    if (!token) {
      setStatus('idle');
      return;
    }
    let active = true;
    setStatus('verifying');
    setFormError('');
    setResent(false);
    void accountRecoveryApi.verifyEmail({ Token: token })
      .then(() => {
        if (active) setStatus('verified');
      })
      .catch((error: unknown) => {
        if (!active) return;
        setFormError(apiErrorMessage(error, t));
        setStatus('error');
      });
    return () => {
      active = false;
    };
  }, [token, t]);

  const resend = async () => {
    const email = resendEmail.trim();
    if (!email) {
      setFormError(t('auth.error.required'));
      return;
    }
    setFormError('');
    setResent(false);
    setResending(true);
    try {
      await accountRecoveryApi.resendVerification(email);
      setResent(true);
    } catch (error) {
      setFormError(apiErrorMessage(error, t));
    } finally {
      setResending(false);
    }
  };

  const canResend = resendEmail.trim().length > 0;

  return (
    <AuthLayout>
      <AuthCard
        title={t('auth.verify.title')}
        subtitle={t('auth.verify.subtitle')}
        footer={<Link to="/auth/sign-in" className="font-bold text-navy underline underline-offset-4">{t('nav.signIn')}</Link>}
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3 border border-line bg-paper p-4">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-navy" aria-hidden="true" />
            <p className="text-sm leading-relaxed text-muted">{t('auth.verify.resendHint')}</p>
          </div>

          {status === 'verifying' ? <p className="text-sm text-muted" role="status">{t('auth.verify.working')}</p> : null}
          {status === 'verified' ? <SuccessNotice>{t('auth.verify.success')}</SuccessNotice> : null}
          {status === 'idle' ? <ErrorNotice>{t('auth.error.tokenMissing')}</ErrorNotice> : null}
          {status === 'error' && formError ? <ErrorNotice>{formError}</ErrorNotice> : null}
          {resent ? <SuccessNotice>{t('auth.verify.sent')}</SuccessNotice> : null}

          {status === 'idle' || status === 'error' ? (
            <div className="space-y-3">
              <Field label={t('auth.signIn.email')} htmlFor="verify-email">
                <Input
                  id="verify-email"
                  type="email"
                  autoComplete="email"
                  value={resendEmail}
                  onChange={(event) => setResendEmail(event.target.value)}
                />
              </Field>
              <Button size="lg" className="w-full" onClick={() => void resend()} disabled={resending || !canResend}>
                {resending ? t('common.loading') : t('auth.verify.resend')}
              </Button>
            </div>
          ) : null}
        </div>
      </AuthCard>
    </AuthLayout>
  );
}

export function AuthErrorPage() {
  const { t } = useI18n();
  return (
    <AuthLayout>
      <AuthCard
        title={t('state.error.title')}
        subtitle={t('state.error.message')}
        footer={<Link to="/auth/sign-in" className="font-bold text-navy underline underline-offset-4">{t('nav.signIn')}</Link>}
      >
        <ErrorNotice>{t('auth.error.network')}</ErrorNotice>
      </AuthCard>
    </AuthLayout>
  );
}
