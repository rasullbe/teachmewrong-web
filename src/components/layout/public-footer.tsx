import { Link } from 'react-router-dom';
import { useI18n, type TranslationKey } from '@/i18n';
import { BrandMark } from './brand';
import { LanguageSelector } from './language-selector';

const groups: Array<{ title: TranslationKey; links: Array<{ label: TranslationKey; to: string }> }> = [
  {
    title: 'footer.product',
    links: [
      { label: 'nav.paths', to: '/app/paths' },
      { label: 'nav.teacher', to: '/app/teacher' },
      { label: 'nav.projects', to: '/app/projects' },
      { label: 'nav.leaderboard', to: '/app/leaderboard' },
    ],
  },
  {
    title: 'footer.resources',
    links: [
      { label: 'footer.docs', to: '/docs' },
      { label: 'footer.api', to: '/docs#api' },
      { label: 'footer.status', to: '/docs#execution' },
    ],
  },
  {
    title: 'footer.legal',
    links: [
      { label: 'footer.terms', to: '/legal/terms' },
      { label: 'footer.privacy', to: '/legal/privacy' },
    ],
  },
];

export function PublicFooter() {
  const { t } = useI18n();

  return (
    <footer className="border-t border-line bg-paper">
      <div className="tmw-container grid gap-10 py-12 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="max-w-xs">
          <BrandMark />
          <p className="mt-4 text-sm leading-relaxed text-muted">{t('footer.tagline')}</p>
          <p className="mt-4 text-sm text-subtle">{t('footer.built')}</p>
        </div>
        {groups.map((group) => (
          <div key={group.title}>
            <p className="tmw-eyebrow">{t(group.title)}</p>
            <ul className="mt-3 space-y-2">
              {group.links.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="text-sm text-muted transition-colors hover:text-navy">
                    {t(link.label)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="tmw-container flex flex-col gap-3 border-t border-line py-5 text-sm text-subtle sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} TEACH ME WRONG. {t('footer.rights')}</p>
        <div className="flex items-center gap-3">
          <span>{t('common.language')}</span>
          <LanguageSelector compact />
        </div>
      </div>
    </footer>
  );
}
