// Only typed server-owned Studio refusals can be exposed as credit signals.
export function studioCreditFields(error: unknown): {code?: string; retryable?: false; remaining?: number} {
  if (!error || typeof error !== 'object') return {};
  const e = error as {status?: number; code?: string; retryable?: boolean; remaining?: number};
  const confirmed = e.retryable === false && ((e.status === 429 && e.code === 'guest_token_limit') ||
    (e.status === 402 && ['provider_credit_exhausted', 'guest_credit_exhausted', 'credit_required'].includes(e.code || '')));
  if (!confirmed) return {};
  const remaining = e.code === 'guest_token_limit' && Number.isSafeInteger(e.remaining) && e.remaining! >= 0 && e.remaining! <= 200000 ? {remaining:e.remaining} : {};
  return {code:e.code, retryable:false, ...remaining};
}
