'use client';

import { useEffect, useRef, useState, type DetailedHTMLProps, type HTMLAttributes } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';
import { LOCALES, type Locale } from '@/lib/i18n';
import { THEMES, type AppTheme } from '@/lib/profile';

type HeaderHost = HTMLElement & { configuration?: Record<string, unknown> };

declare module 'react' {
  // React custom-element types require intrinsic namespace augmentation.
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace JSX {
    interface IntrinsicElements {
      'subtext-studio-header': DetailedHTMLProps<HTMLAttributes<HeaderHost>, HeaderHost>;
    }
  }
}

export default function Header() {
  const host = useRef<HeaderHost | null>(null);
  const { user, profile, showProfileEditor, authLoading, phase, signOut, saveProfile, setShowProfileEditor } = useAppStore();
  const { locale, setLocale } = useI18n();
  const [theme, setTheme] = useState<AppTheme>('dark');

  useEffect(() => {
    const sync = () => setTheme((document.documentElement.getAttribute('data-theme') || 'dark') as AppTheme);
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const update = () => {
      if (!active || !host.current) return;
      host.current.configuration = {
        appId: 'subtext', appUrl: location.origin,
        identity: { name: 'Subtext', home: '/', subtitle: 'Meaning beneath the image' },
        pageKey: showProfileEditor ? '/profile' : '/workspace',
        contextMode: window.parent !== window ? 'embedded' : 'normal',
        embeddedControls: ['language'],
        navigation: user ? [{
          id: 'workspace', label: 'Image workspace', active: !showProfileEditor,
          run: () => setShowProfileEditor(false),
        }] : [],
        language: {
          value: locale, options: LOCALES.map(l => ({ value: l.code, label: l.nativeLabel })),
          change: (value: Locale) => setLocale(value),
        },
        theme: user && profile ? {
          value: theme, options: THEMES.map(t => ({ value: t.id, label: t.label })),
          available: !showProfileEditor,
          reason: 'Finish editing your profile before changing appearance here.',
          change: (value: AppTheme) => saveProfile({ ...profile, theme: value }),
        } : undefined,
        auth: { authenticated: !!user, identity: user ? { name: user.name || user.email, email: user.email } : undefined },
        help: { available: false, reason: 'Contextual Help is not connected in this application (U11).' },
        feedback: { available: false, reason: 'BugFix reporting is not connected in this application (U09).' },
        profile: user ? { open: () => host.current?.dispatchEvent(new Event('subtext:profile-ai')) } : { available: false, reason: 'Sign in through the Studio account to configure personal AI.' },
        sessionChecking: authLoading,
        activity: !authLoading,
        accountSettings: user ? { open: () => setShowProfileEditor(true) } : undefined,
        logoutApp: user ? { open: signOut } : undefined,
        logoutStudio: user ? { open: () => host.current?.dispatchEvent(new Event('subtext:logout-studio')) } : undefined,
        login: !user ? { available: !authLoading, reason: 'Checking your existing session.', open: () => location.assign('/auth/studio') } : undefined,
      };
    };
    customElements.whenDefined('subtext-studio-header').then(update);
    return () => { active = false; };
  }, [user, profile, showProfileEditor, authLoading, phase, locale, theme, setLocale, signOut, saveProfile, setShowProfileEditor]);

  return <subtext-studio-header ref={host} className="relative z-[100] block w-full min-w-0" />;
}
