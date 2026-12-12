'use client';

import { useState, useCallback } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useI18n } from './I18nProvider';

export default function ShareButton() {
  const { content, authToken } = useAppStore();
  const { t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleSend = useCallback(async () => {
    if (!email || !content || !authToken) return;

    setSending(true);
    setResult(null);

    const subject = t('share.emailSubject', { title: content.title });

    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: email,
          subject,
          body: `${content.title}\n\n${content.message}\n\n— ${content.form_note || ''}`,
          requestId: crypto.randomUUID(),
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Send failed');
      }

      setResult({ ok: true, msg: t('share.sent') });
      setEmail('');
      setTimeout(() => { setResult(null); setIsOpen(false); }, 2000);
    } catch (err) {
      setResult({ ok: false, msg: err instanceof Error ? err.message : 'Failed to send' });
    } finally {
      setSending(false);
    }
  }, [email, content, authToken, t]);

  if (!content || !authToken) return null;

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-ink-faint
                   hover:text-vermillion transition-colors cursor-pointer"
      >
        {t('share.button')}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={t('share.placeholder')}
        className="px-3 py-1.5 bg-[rgba(255,252,245,0.4)] border border-dashed border-ink-faint
                   font-mono text-[11px] text-ink w-48
                   placeholder:text-ink-faint/50
                   focus:outline-none focus:border-vermillion transition-colors"
        autoFocus
        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
      />
      <button
        onClick={handleSend}
        disabled={sending || !email}
        className="font-mono text-[10.5px] uppercase tracking-[0.18em] text-vermillion
                   hover:text-vermillion-deep transition-colors cursor-pointer disabled:opacity-40"
      >
        {sending ? t('share.sending') : t('share.send')}
      </button>
      <button
        onClick={() => { setIsOpen(false); setResult(null); }}
        className="font-mono text-[10.5px] text-ink-faint hover:text-ink-soft cursor-pointer"
      >
        ✕
      </button>
      {result && (
        <span className={`font-mono text-[10px] ${result.ok ? 'text-vermillion' : 'text-vermillion-deep'}`}>
          {result.msg}
        </span>
      )}
    </div>
  );
}
