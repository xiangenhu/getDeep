'use client';

import { useEffect } from 'react';
import { I18nProvider } from '@/components/I18nProvider';
import { useAppStore } from '@/store/useAppStore';
import { extractTokenFromUrl, fetchUserInfo, loadToken, saveToken, clearToken } from '@/lib/auth';
import { applyTheme } from '@/lib/profile';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import LandingHero from '@/components/LandingHero';
import ProfileEditor from '@/components/ProfileEditor';
import Workspace from '@/components/Workspace';

function AppContent() {
  const { user, authLoading, showProfileEditor, profileLoading, phase } = useAppStore();
  const setAuth = useAppStore((s) => s.setAuth);
  const setAuthLoading = useAppStore((s) => s.setAuthLoading);
  const loadProfile = useAppStore((s) => s.loadProfile);

  useEffect(() => {
    applyTheme('dark');
    async function tryAuth() {
      let token = extractTokenFromUrl();
      if (!token) token = loadToken();
      if (token) {
        try {
          const fetchedUser = await fetchUserInfo(token);
          saveToken(token);
          setAuth(fetchedUser, token);
          return;
        } catch (err) {
          console.error('[Auth] Token validation failed:', err);
          clearToken();
        }
      }
      setAuthLoading(false);
    }
    tryAuth();
  }, [setAuth, setAuthLoading]);

  useEffect(() => {
    if (user) {
      loadProfile();
    }
  }, [user, loadProfile]);

  const showHeader = phase !== 'presenting';
  const showFooter = phase !== 'presenting';

  if (authLoading || profileLoading) {
    return (
      <div className="relative z-[1] w-full max-w-[900px] px-5 sm:px-10 py-8 sm:py-14">
        {showHeader && <Header />}
        <section className="flex flex-col items-center justify-center gap-6 min-h-[60vh] animate-[fadeIn_0.5s_ease]">
          <div className="w-3.5 h-3.5 rounded-full bg-vermillion animate-[breathe_1.6s_ease-in-out_infinite]" />
          <div className="font-serif italic font-light text-[20px] text-ink-soft">
            {authLoading ? 'Signing you in…' : 'Loading profile…'}
          </div>
        </section>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="relative z-[1] w-full">
        <LandingHero />
      </div>
    );
  }

  if (showProfileEditor) {
    return (
      <div className="relative z-[1] w-full max-w-[900px] px-5 sm:px-10 py-8 sm:py-14">
        <Header />
        <ProfileEditor />
        <Footer />
      </div>
    );
  }

  return (
    <>
      {showHeader && (
        <div className="relative z-[1] w-full max-w-[900px] px-5 sm:px-10 pt-8 sm:pt-14">
          <Header />
        </div>
      )}
      <div className={`relative z-[1] ${phase === 'presenting' ? 'w-full' : 'w-full max-w-[900px] px-5 sm:px-10 pb-8 sm:pb-14'}`}>
        <Workspace />
      </div>
      {showFooter && (
        <div className="relative z-[1] w-full max-w-[900px] px-5 sm:px-10 pb-8 sm:pb-14">
          <Footer />
        </div>
      )}
    </>
  );
}

export default function Home() {
  return (
    <I18nProvider>
      <AppContent />
    </I18nProvider>
  );
}
