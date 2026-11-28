import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, KeyRound, UserRound } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Field, Input, PasswordInput, Textarea } from '@/components/ui/field';
import { Badge, Panel, PanelHeader } from '@/components/ui/surfaces';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { PageHeading } from '@/components/ui/section';
import { Dialog, DialogContent, DialogTrigger, Switch } from '@/components/ui/overlays';
import { LanguageSelector } from '@/components/layout/language-selector';
import { useI18n } from '@/i18n';
import { apiErrorMessage } from '@/lib/api/errors';
import { authApi, profileApi, type UserSettingsDto } from '@/lib/api/services';
import { initials } from '@/lib/utils';
import { directions } from '@/mocks/roadmaps';
import { useAuthStore } from '@/store/auth';
import { useLearningStore } from '@/store/learning';
import { useUiStore } from '@/store/ui';

const defaultSettings: UserSettingsDto = {
  Bio: null,
  LearningDirections: [],
  ProfileIsPublic: true,
  ShowEmailToFriends: false,
  AllowFriendRequests: true,
  EmailNotificationsEnabled: true,
  AchievementNotificationsEnabled: true,
  FriendRequestNotificationsEnabled: true,
};

export function ProfilePage() {
  const { t, locale } = useI18n();
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const updateUser = useAuthStore((state) => state.updateUser);
  const queryClient = useQueryClient();
  const userId = session?.user.userId;
  const canUseApi = Boolean(session && verification === 'verified' && userId !== undefined);

  const [firstName, setFirstName] = useState(session?.user.firstName ?? '');
  const [lastName, setLastName] = useState(session?.user.lastName ?? '');
  const [email, setEmail] = useState(session?.user.email ?? '');
  const [bio, setBio] = useState('');
  const [selectedDirections, setSelectedDirections] = useState<string[]>([]);
  const [settings, setSettings] = useState<UserSettingsDto>(defaultSettings);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const profileQuery = useQuery({
    queryKey: ['profile', 'me'],
    queryFn: async () => {
      const [profile, settings] = await Promise.all([profileApi.getProfile(), profileApi.getSettings()]);
      return { profile, settings };
    },
    enabled: canUseApi,
    retry: 1,
  });

  useEffect(() => {
    const data = profileQuery.data;
    if (!data) return;
    setFirstName(data.profile.FirstName);
    setLastName(data.profile.LastName);
    setEmail(data.profile.Email);
    setBio(data.profile.Bio ?? '');
    setSelectedDirections(data.profile.LearningDirections ?? []);
    setSettings(data.settings);
  }, [profileQuery.data]);

  const toggleDirection = (id: string) => {
    setSelectedDirections((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  };

  const save = async () => {
    const trimmedFirst = firstName.trim();
    const trimmedLast = lastName.trim();
    const trimmedEmail = email.trim();
    if (!canUseApi || userId === undefined || !trimmedFirst || !trimmedLast || !trimmedEmail || saving) return;

    setSaving(true);
    setSaveError('');
    try {
      const [updatedProfile, updatedSettings] = await Promise.all([
        profileApi.updateProfile({
          FirstName: trimmedFirst,
          LastName: trimmedLast,
          Email: trimmedEmail,
          Bio: bio.trim() || null,
          LearningDirections: selectedDirections,
        }),
        profileApi.updateSettings(settings),
      ]);
      updateUser({
        firstName: updatedProfile.FirstName,
        lastName: updatedProfile.LastName,
        email: updatedProfile.Email,
      });
      setSettings(updatedSettings);
      queryClient.setQueryData(['profile', 'me'], { profile: updatedProfile, settings: updatedSettings });
      await queryClient.invalidateQueries({ queryKey: ['profile', 'me'] });
      await queryClient.invalidateQueries({ queryKey: ['settings', 'me'] });
      toast.success(t('profile.saved'));
    } catch (error) {
      setSaveError(apiErrorMessage(error, t));
    } finally {
      setSaving(false);
    }
  };

  const role = profileQuery.data?.profile.Role ?? session?.user.role ?? t('gamif.learner');

  return (
    <div className="space-y-8">
      <PageHeading
        eyebrow={t('nav.profile')}
        title={t('profile.title')}
        description={t('profile.subtitle')}
        actions={
          canUseApi
            ? <Badge tone="navy">{t('api.state.live')}</Badge>
            : <Badge tone="warning">{t('api.state.signInRequired')}</Badge>
        }
      />

      {!canUseApi ? <EmptyState title={t('api.state.signInRequired')} message={t('api.state.signInRequired')} /> : null}
      {canUseApi && profileQuery.isPending ? <LoadingState /> : null}
      {canUseApi && profileQuery.error ? (
        <ErrorState message={apiErrorMessage(profileQuery.error, t)} onRetry={() => void profileQuery.refetch()} />
      ) : null}

      {canUseApi && profileQuery.data ? (
        <div className="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
          <div className="space-y-6">
            <Panel className="p-6 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-panel bg-navy text-lg font-bold text-on-navy">
                {initials(firstName, lastName)}
              </span>
              <h2 className="mt-4 text-base font-bold text-navy">{firstName} {lastName}</h2>
              <p className="mt-1 text-caption text-muted">{email}</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Badge tone="navy">{role}</Badge>
              </div>
              <div className="mt-5 border-t border-line pt-4 text-left text-caption text-muted">
                <p>
                  {t('profile.joined')}: {new Date(profileQuery.data.profile.CreatedAt).toLocaleDateString(locale)}
                </p>
              </div>
            </Panel>

            <Panel>
              <PanelHeader title={t('profile.privacy')} action={<Badge tone="navy">{t('api.state.live')}</Badge>} />
              <div className="space-y-4 p-5">
                {[
                  { key: 'ProfileIsPublic' as const, label: t('profile.publicProfile') },
                  { key: 'ShowEmailToFriends' as const, label: t('profile.showEmailToFriends') },
                  { key: 'AllowFriendRequests' as const, label: t('profile.allowFriendRequests') },
                ].map((item) => (
                  <label key={item.key} className="flex items-center justify-between gap-3 text-caption font-semibold text-ink">
                    {item.label}
                    <Switch
                      checked={settings[item.key]}
                      onCheckedChange={(checked) => setSettings((current) => ({ ...current, [item.key]: checked }))}
                      aria-label={item.label}
                    />
                  </label>
                ))}
                <p className="text-caption leading-relaxed text-subtle">{t('profile.privacyHint')}</p>
              </div>
            </Panel>
          </div>

          <Panel>
            <PanelHeader title={t('profile.edit')} action={<UserRound className="h-4 w-4 text-muted" />} />
            <div className="space-y-6 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('auth.signUp.firstName')} htmlFor="profile-first">
                  <Input id="profile-first" value={firstName} onChange={(event) => setFirstName(event.target.value)} />
                </Field>
                <Field label={t('auth.signUp.lastName')} htmlFor="profile-last">
                  <Input id="profile-last" value={lastName} onChange={(event) => setLastName(event.target.value)} />
                </Field>
              </div>
              <Field label={t('profile.email')} htmlFor="profile-email">
                <Input id="profile-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
              </Field>
              <Field label={t('profile.aboutMe')} htmlFor="profile-bio" hint={t('profile.aboutMeHint')}>
                <Textarea id="profile-bio" value={bio} onChange={(event) => setBio(event.target.value)} placeholder={t('profile.bioPlaceholder')} />
              </Field>
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="tmw-eyebrow">{t('profile.directions')}</p>
                  <Badge tone="navy">{t('api.state.live')}</Badge>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {directions.map((direction) => {
                    const active = selectedDirections.includes(direction.id);
                    return (
                      <button
                        key={direction.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleDirection(direction.id)}
                        className={`flex items-center justify-between border px-3 py-3 text-left text-caption font-semibold transition-colors ${active ? 'border-navy bg-navy-soft/60 text-navy' : 'border-line text-muted hover:border-line-strong hover:bg-paper'}`}
                      >
                        {t(direction.translationKey)}
                        {active ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
              {saveError ? <p className="text-caption font-semibold text-danger" role="alert">{saveError}</p> : null}
              <div className="flex justify-end border-t border-line pt-5">
                <Button onClick={() => void save()} disabled={saving || !firstName.trim() || !lastName.trim() || !email.trim()}>
                  {saving ? t('common.loading') : t('common.saveChanges')}
                </Button>
              </div>
            </div>
          </Panel>
        </div>
      ) : null}
    </div>
  );
}

export function SettingsPage() {
  const { t } = useI18n();
  const { sidebarCollapsed, toggleSidebar } = useUiStore();
  const resetAll = useLearningStore((state) => state.resetAll);
  const session = useAuthStore((state) => state.session);
  const verification = useAuthStore((state) => state.verification);
  const queryClient = useQueryClient();
  const canUseApi = Boolean(session && verification === 'verified');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [changing, setChanging] = useState(false);

  const settingsQuery = useQuery({
    queryKey: ['settings', 'me'],
    queryFn: () => profileApi.getSettings(),
    enabled: canUseApi,
    retry: 1,
  });

  const updateNotificationsMutation = useMutation({
    mutationFn: (dto: UserSettingsDto) => profileApi.updateSettings(dto),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['settings', 'me'] }),
        queryClient.invalidateQueries({ queryKey: ['profile', 'me'] }),
      ]);
      toast.success(t('settings.saved'));
    },
    onError: (error: unknown) => {
      toast.error(apiErrorMessage(error, t));
      void settingsQuery.refetch();
    },
  });

  const setNotification = (key: 'EmailNotificationsEnabled' | 'AchievementNotificationsEnabled' | 'FriendRequestNotificationsEnabled', value: boolean) => {
    const current = settingsQuery.data;
    if (!current) return;
    updateNotificationsMutation.mutate({ ...current, [key]: value });
  };

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    if (!canUseApi) {
      setPasswordError(t('api.state.signInRequired'));
      return;
    }
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError(t('auth.error.required'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t('auth.error.mismatch'));
      return;
    }
    setChanging(true);
    setPasswordError('');
    try {
      await authApi.changePassword({ CurrentPassword: currentPassword, NewPassword: newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success(t('auth.reset.success'));
    } catch (error) {
      setPasswordError(apiErrorMessage(error, t));
    } finally {
      setChanging(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeading eyebrow={t('nav.settings')} title={t('settings.title')} description={t('settings.subtitle')} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader title={t('settings.appearance')} />
          <div className="space-y-5 p-5 sm:p-6">
            <div>
              <p className="text-caption font-bold text-navy">{t('common.language')}</p>
              <p className="mt-1 text-caption leading-relaxed text-muted">{t('settings.languageBody')}</p>
              <div className="mt-3"><LanguageSelector /></div>
            </div>
            <div className="border-t border-line pt-5">
              <label className="flex items-center justify-between gap-3 text-caption font-bold text-navy">
                {t('settings.sidebar')}
                <Switch checked={sidebarCollapsed} onCheckedChange={toggleSidebar} aria-label={t('settings.sidebar')} />
              </label>
              <p className="mt-2 text-caption leading-relaxed text-muted">{t('settings.sidebarBody')}</p>
            </div>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title={t('settings.notifications')}
            action={
              canUseApi
                ? <Badge tone="navy">{t('api.state.live')}</Badge>
                : <Badge tone="warning">{t('api.state.signInRequired')}</Badge>
            }
          />
          {!canUseApi ? (
            <div className="p-5"><EmptyState title={t('api.state.signInRequired')} message={t('api.state.signInRequired')} /></div>
          ) : settingsQuery.isPending ? (
            <LoadingState />
          ) : settingsQuery.error || !settingsQuery.data ? (
            <div className="p-5">
              <ErrorState
                message={settingsQuery.error ? apiErrorMessage(settingsQuery.error, t) : t('api.error.generic')}
                onRetry={() => void settingsQuery.refetch()}
              />
            </div>
          ) : (
            <div className="space-y-4 p-5 sm:p-6">
              <p className="text-caption leading-relaxed text-muted">{t('settings.notificationsBody')}</p>
              {[
                { key: 'EmailNotificationsEnabled' as const, label: t('settings.emailNotifications') },
                { key: 'AchievementNotificationsEnabled' as const, label: t('settings.achievementNotifications') },
                { key: 'FriendRequestNotificationsEnabled' as const, label: t('settings.friendRequestNotifications') },
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between gap-3 text-caption font-semibold text-ink">
                  {item.label}
                  <Switch
                    checked={settingsQuery.data[item.key]}
                    disabled={updateNotificationsMutation.isPending}
                    onCheckedChange={(checked) => setNotification(item.key, checked)}
                    aria-label={item.label}
                  />
                </label>
              ))}
            </div>
          )}
        </Panel>

        <Panel>
          <PanelHeader title={t('settings.localData')} />
          <div className="space-y-5 p-5 sm:p-6">
            <p className="text-caption leading-relaxed text-muted">{t('settings.localDataBody')}</p>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="danger" size="sm">{t('settings.clearProgress')}</Button>
              </DialogTrigger>
              <DialogContent title={t('settings.confirmClear')} description={t('settings.clearProgressBody')}>
                <div className="flex justify-end gap-2">
                  <DialogTrigger asChild><Button variant="ghost" size="sm">{t('common.cancel')}</Button></DialogTrigger>
                  <DialogTrigger asChild>
                    <Button variant="danger" size="sm" onClick={() => {
                      resetAll();
                      toast.success(t('settings.cleared'));
                    }}>
                      {t('common.confirm')}
                    </Button>
                  </DialogTrigger>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title={t('auth.reset.title')}
          action={
            <Badge tone={canUseApi ? 'navy' : 'warning'}>
              {t(canUseApi ? 'api.state.live' : 'api.state.signInRequired')}
            </Badge>
          }
        />
        {canUseApi ? (
          <form onSubmit={(event) => void changePassword(event)} className="grid gap-4 p-5 sm:grid-cols-3">
            <Field label={t('auth.signIn.password')} htmlFor="password-current">
              <PasswordInput id="password-current" value={currentPassword} autoComplete="current-password" onChange={(event) => setCurrentPassword(event.target.value)} />
            </Field>
            <Field label={t('auth.reset.title')} htmlFor="password-new">
              <PasswordInput id="password-new" value={newPassword} autoComplete="new-password" onChange={(event) => setNewPassword(event.target.value)} />
            </Field>
            <Field label={t('auth.signUp.confirmPassword')} htmlFor="password-confirm">
              <PasswordInput id="password-confirm" value={confirmPassword} autoComplete="new-password" onChange={(event) => setConfirmPassword(event.target.value)} />
            </Field>
            {passwordError ? (
              <p className="text-caption font-semibold text-danger sm:col-span-3" role="alert">{passwordError}</p>
            ) : null}
            <div className="flex items-center justify-between gap-3 sm:col-span-3">
              <p className="text-caption text-subtle">{t('api.state.live')}</p>
              <Button type="submit" size="sm" disabled={changing}>
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />{changing ? t('common.loading') : t('auth.reset.submit')}
              </Button>
            </div>
          </form>
        ) : (
          <div className="p-5">
            <EmptyState title={t('auth.reset.title')} message={t('api.state.signInRequired')} />
          </div>
        )}
      </Panel>
    </div>
  );
}
