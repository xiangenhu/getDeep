import { create } from 'zustand';
import type { AppPhase, GenerationConfig, GeneratedContent, UploadedImage, ImageDescription, SuggestedConfig } from '@/lib/types';
import type { AuthUser } from '@/lib/auth';
import { clearToken } from '@/lib/auth';
import { logout as oauthLogout } from '@/lib/auth';
import { TONE, AUDIENCE, CONTEXT, VOICE } from '@/lib/taxonomies';
import { track, VERBS, ACTIVITIES } from '@/lib/xapi';
import { buildRecipeString } from '@/lib/taxonomies';
import type { Locale } from '@/lib/i18n';
import type { UserProfile } from '@/lib/profile';
import { applyTheme, fetchProfile, saveProfileToServer } from '@/lib/profile';

interface AppState {
  user: AuthUser | null;
  authToken: string | null;
  authLoading: boolean;
  guestMode: boolean;
  setGuestMode: (value: boolean) => void;
  profile: UserProfile | null;
  profileLoading: boolean;
  showProfileEditor: boolean;
  phase: AppPhase;
  image: UploadedImage | null;
  config: GenerationConfig;
  content: GeneratedContent | null;
  recipe: string;
  movieUrl: string | null;
  error: string | null;
  isGenerating: boolean;

  background: string;
  goal: string;
  link: string;
  linkLabel: string;
  customVoice: string;
  duration: number;
  selectedLanguage: Locale;
  imageDescription: ImageDescription | null;
  isSuggesting: boolean;

  setAuth: (user: AuthUser, token: string) => void;
  setAuthLoading: (loading: boolean) => void;
  signOut: () => void;
  loadProfile: () => Promise<void>;
  saveProfile: (profile: UserProfile) => Promise<void>;
  setShowProfileEditor: (show: boolean) => void;
  setImage: (image: UploadedImage) => void;
  setConfig: (config: Partial<GenerationConfig>) => void;
  setAudienceFacet: (facetId: string, value: string | null) => void;
  setBackground: (text: string) => void;
  setGoal: (text: string) => void;
  setLink: (text: string) => void;
  setLinkLabel: (text: string) => void;
  setCustomVoice: (text: string) => void;
  setDuration: (seconds: number) => void;
  setSelectedLanguage: (locale: Locale) => void;
  describeImage: () => Promise<void>;
  suggestConfig: () => Promise<void>;
  generate: () => Promise<void>;
  surprise: () => void;
  reset: () => void;
}

const defaultConfig: GenerationConfig = {
  tone: TONE.default,
  audience: { ...AUDIENCE.default },
  context: CONTEXT.default,
  voice: VOICE.default,
};

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  authToken: null,
  authLoading: true,
  guestMode: false,
  setGuestMode: (value) => set({ guestMode: value, showProfileEditor: false, phase: 'landing' }),
  profile: null,
  profileLoading: false,
  showProfileEditor: false,
  phase: 'landing',
  image: null,
  config: { ...defaultConfig, audience: { ...defaultConfig.audience } },
  content: null,
  recipe: '',
  movieUrl: null,
  error: null,
  isGenerating: false,

  background: '',
  goal: '',
  link: '',
  linkLabel: '',
  customVoice: '',
  duration: 30,
  selectedLanguage: 'en',
  imageDescription: null,
  isSuggesting: false,

  setAuth: (user, token) => {
    set({ user, authToken: token, authLoading: false, guestMode: false });
    // Studio owns the launch. Session refreshes must not emit a second one.
  },

  setAuthLoading: (loading) => set({ authLoading: loading }),

  loadProfile: async () => {
    const { user } = get();
    if (!user) return;
    set({ profileLoading: true });
    try {
      const profile = await fetchProfile(user.email);
      if (profile) {
        applyTheme(profile.theme);
        set({
          profile,
          profileLoading: false,
          selectedLanguage: profile.defaultLanguage,
          config: profile.config
            ? { ...profile.config, audience: { ...profile.config.audience } }
            : get().config,
          customVoice: profile.customVoice || '',
          showProfileEditor: false,
        });
      } else {
        set({ profileLoading: false, showProfileEditor: true });
      }
    } catch {
      set({ profileLoading: false, showProfileEditor: true });
    }
  },

  saveProfile: async (profile) => {
    const { user, profile: existing } = get();
    if (!user) return;
    const merged = { ...existing, ...profile };
    await saveProfileToServer(user.email, merged);
    applyTheme(merged.theme);
    set({ profile: merged, showProfileEditor: false, selectedLanguage: merged.defaultLanguage });
  },

  setShowProfileEditor: (show) => set({ showProfileEditor: show }),

  signOut: async () => {
    const { authToken } = get();
    if (authToken) {
      await oauthLogout(authToken);
    }
    clearToken();
    applyTheme('dark');
    set({
      user: null,
      authToken: null,
      guestMode: false,
      authLoading: false,
      profile: null,
      showProfileEditor: false,
      phase: 'landing',
      image: null,
      config: { ...defaultConfig, audience: { ...defaultConfig.audience } },
      content: null,
      recipe: '',
      movieUrl: null,
      error: null,
      isGenerating: false,
      background: '',
      goal: '',
      link: '',
      linkLabel: '',
      customVoice: '',
      duration: 30,
      imageDescription: null,
      isSuggesting: false,
    });
  },

  setImage: (image) => {
    set({ image, error: null });
    const { user } = get();
    if (user) {
      track(user.email, VERBS.uploaded, ACTIVITIES.imageUpload, {
        context: {
          'https://subtext.app/context/fileName': image.fileName,
          'https://subtext.app/context/fileSize': image.fileSize,
          'https://subtext.app/context/mediaType': image.mediaType,
        },
      });
    }
  },

  setConfig: (partial) => set((state) => ({
    config: { ...state.config, ...partial },
  })),

  setAudienceFacet: (facetId, value) => set((state) => ({
    config: {
      ...state.config,
      audience: { ...state.config.audience, [facetId]: value },
    },
  })),

  setBackground: (text) => set({ background: text }),

  setGoal: (text) => set({ goal: text }),

  setLink: (text) => set({ link: text }),

  setLinkLabel: (text) => set({ linkLabel: text }),

  setCustomVoice: (text) => set({ customVoice: text }),

  setDuration: (seconds) => set({ duration: seconds }),

  setSelectedLanguage: (locale) => set({ selectedLanguage: locale }),

  describeImage: async () => {
    const { image, background } = get();
    if (!image) return;

    set({ phase: 'describing', error: null });

    try {
      const res = await fetch('/api/describe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: image.publicUrl, background: background || undefined }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Description failed: ${text.slice(0, 200)}`);
      }

      const description: ImageDescription = await res.json();
      set({ imageDescription: description, phase: 'configuring' });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Something went wrong',
        phase: 'landing',
      });
    }
  },

  suggestConfig: async () => {
    const { imageDescription, background, goal } = get();
    if (!imageDescription) return;

    set({ isSuggesting: true, error: null });

    try {
      const res = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: imageDescription.description,
          background: background || undefined,
          goal: goal || undefined,
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Suggestion failed: ${text.slice(0, 200)}`);
      }

      const suggestion: SuggestedConfig = await res.json();
      set({
        config: {
          tone: suggestion.tone,
          audience: suggestion.audience,
          context: suggestion.context,
          voice: suggestion.voice,
        },
        isSuggesting: false,
      });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Suggestion failed',
        isSuggesting: false,
      });
    }
  },

  surprise: () => {
    const allTones = TONE.clusters.flatMap(c => c.values);
    const allContexts = CONTEXT.clusters.flatMap(c => c.values);
    const allVoices = VOICE.clusters.flatMap(c => c.values).filter(v => v.id !== 'none');

    const randomTone = allTones[Math.floor(Math.random() * allTones.length)].id;
    const randomContext = allContexts[Math.floor(Math.random() * allContexts.length)].id;
    const randomVoice = allVoices[Math.floor(Math.random() * allVoices.length)].id;

    const audience: Record<string, string | null> = {};
    for (const facet of AUDIENCE.facets) {
      audience[facet.id] = null;
    }

    const lifeStages = AUDIENCE.facets.find(f => f.id === 'life_stage')!.values;
    audience.life_stage = lifeStages[Math.floor(Math.random() * lifeStages.length)].id;

    const otherFacets = AUDIENCE.facets.filter(f => f.id !== 'life_stage');
    const pick = otherFacets[Math.floor(Math.random() * otherFacets.length)];
    audience[pick.id] = pick.values[Math.floor(Math.random() * pick.values.length)].id;

    set({ config: { tone: randomTone, audience, context: randomContext, voice: randomVoice } });
  },

  generate: async () => {
    const { image, config, user, profile, selectedLanguage, background, goal, customVoice, link, linkLabel, duration } = get();
    if (!image) return;

    const recipe = buildRecipeString(config);
    set({ phase: 'generating', error: null, isGenerating: true, recipe });

    // Remember the config as the user's preference for next time
    if (user && profile) {
      const savedConfig = { ...config, audience: { ...config.audience } };
      const updatedProfile = { ...profile, config: savedConfig, customVoice };
      set({ profile: updatedProfile });
      saveProfileToServer(user.email, updatedProfile).catch(() => { /* best-effort */ });
    }

    if (user) {
      track(user.email, VERBS.configured, ACTIVITIES.messageConfig, {
        context: {
          'https://subtext.app/context/tone': config.tone,
          'https://subtext.app/context/audience': JSON.stringify(config.audience),
          'https://subtext.app/context/context': config.context,
          'https://subtext.app/context/recipe': recipe,
        },
      });
    }

    try {
      const res = await fetch('/api/movie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageHash: image.imageHash,
          imageGcsPath: image.gcsPath,
          mediaType: image.mediaType,
          config,
          recipe,
          language: selectedLanguage,
          background: background || undefined,
          goal: goal || undefined,
          customVoice: config.voice === 'custom' ? (customVoice || undefined) : undefined,
          link: link || undefined,
          linkLabel: linkLabel || undefined,
          duration,
          email: user?.email || 'anonymous',
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Generation failed: ${text.slice(0, 200)}`);
      }

      const movie = await res.json();
      const content: GeneratedContent = {
        title: movie.title,
        message: movie.message,
        form_note: movie.form_note,
        focus: movie.focus,
      };
      set({ content, movieUrl: movie.movieUrl || null, phase: 'presenting', isGenerating: false });

      if (user) {
        track(user.email, VERBS.generated, ACTIVITIES.messageGeneration, {
          result: {
            'https://subtext.app/result/title': content.title,
            'https://subtext.app/result/formNote': content.form_note,
          },
          context: {
            'https://subtext.app/context/recipe': recipe,
          },
        });
      }
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Something went wrong',
        phase: 'configuring',
        isGenerating: false,
      });
    }
  },

  reset: () => {
    const { user, profile } = get();
    if (user) {
      track(user.email, VERBS.reset, ACTIVITIES.app);
    }
    const preferredConfig = profile?.config
      ? { ...profile.config, audience: { ...profile.config.audience } }
      : { ...defaultConfig, audience: { ...defaultConfig.audience } };
    set({
      phase: 'landing',
      image: null,
      config: preferredConfig,
      content: null,
      recipe: '',
      movieUrl: null,
      error: null,
      isGenerating: false,
      background: '',
      goal: '',
      link: '',
      linkLabel: '',
      customVoice: profile?.customVoice || '',
      duration: 30,
      imageDescription: null,
      isSuggesting: false,
    });
  },
}));
