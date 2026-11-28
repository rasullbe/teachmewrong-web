import { Check, Languages } from 'lucide-react';
import { localeLabels, locales, useI18n, type Locale } from '@/i18n';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/overlays';

export function LanguageSelector({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useI18n();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size={compact ? 'sm' : 'md'}
          className="px-2 text-caption font-bold uppercase tracking-wider"
          aria-label={t('common.language')}
        >
          <Languages className="h-4 w-4" aria-hidden="true" />
          {locale.toUpperCase()}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {locales.map((item: Locale) => (
          <DropdownMenuItem key={item} onSelect={() => setLocale(item)} className="justify-between">
            {localeLabels[item]}
            {item === locale ? <Check className="h-3.5 w-3.5 text-navy" aria-hidden="true" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
