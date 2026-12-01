'use client';

import { createElement } from 'react';
import { useI18n } from './I18nProvider';

// Native app binding only: the central SDK owns every footer UI and interaction.
export default function Footer() {
  const { locale } = useI18n();
  return createElement('subtext-studio-footer', {
    'data-language': locale,
    className: 'block w-full',
  });
}
