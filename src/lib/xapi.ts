const ACTIVITY_BASE = 'https://subtext.app/activities';

export const VERBS = {
  launched: {
    id: 'http://adlnet.gov/expapi/verbs/launched',
    display: { 'en-US': 'launched' },
  },
  uploaded: {
    id: 'https://subtext.app/verbs/uploaded',
    display: { 'en-US': 'uploaded' },
  },
  configured: {
    id: 'http://adlnet.gov/expapi/verbs/interacted',
    display: { 'en-US': 'configured' },
  },
  generated: {
    id: 'http://adlnet.gov/expapi/verbs/experienced',
    display: { 'en-US': 'generated' },
  },
  viewed: {
    id: 'http://id.tincanapi.com/verb/viewed',
    display: { 'en-US': 'viewed' },
  },
  downloaded: {
    id: 'http://id.tincanapi.com/verb/downloaded',
    display: { 'en-US': 'downloaded' },
  },
  regenerated: {
    id: 'https://subtext.app/verbs/regenerated',
    display: { 'en-US': 'regenerated' },
  },
  reset: {
    id: 'https://subtext.app/verbs/reset',
    display: { 'en-US': 'reset' },
  },
} as const;

export const ACTIVITIES = {
  app: {
    id: `${ACTIVITY_BASE}/subtext`,
    definition: {
      name: { 'en-US': 'Subtext App' },
      description: { 'en-US': 'AI-powered image interpretation and message generation tool' },
      type: 'http://adlnet.gov/expapi/activities/application',
    },
  },
  imageUpload: {
    id: `${ACTIVITY_BASE}/image-upload`,
    definition: {
      name: { 'en-US': 'Image Upload' },
      description: { 'en-US': 'Uploading an image for interpretation' },
      type: 'http://adlnet.gov/expapi/activities/media',
    },
  },
  messageConfig: {
    id: `${ACTIVITY_BASE}/message-configuration`,
    definition: {
      name: { 'en-US': 'Message Configuration' },
      description: { 'en-US': 'Configuring tone, audience, occasion, and style for message generation' },
      type: 'http://adlnet.gov/expapi/activities/interaction',
    },
  },
  messageGeneration: {
    id: `${ACTIVITY_BASE}/message-generation`,
    definition: {
      name: { 'en-US': 'Message Generation' },
      description: { 'en-US': 'AI-generated emotionally resonant message from image' },
      type: 'http://adlnet.gov/expapi/activities/assessment',
    },
  },
  presentation: (style: string) => ({
    id: `${ACTIVITY_BASE}/presentation/${style}`,
    definition: {
      name: { 'en-US': `${style.charAt(0).toUpperCase() + style.slice(1)} Presentation` },
      description: { 'en-US': `Viewing generated message in ${style} presentation style` },
      type: 'http://adlnet.gov/expapi/activities/media',
    },
  }),
  download: {
    id: `${ACTIVITY_BASE}/download`,
    definition: {
      name: { 'en-US': 'Image Download' },
      description: { 'en-US': 'Downloading composed image with generated message' },
      type: 'http://adlnet.gov/expapi/activities/media',
    },
  },
};

export interface XAPIStatement {
  id: string;
  actor: {
    mbox: string;
    objectType: 'Agent';
    name?: string;
  };
  verb: {
    id: string;
    display: Record<string, string>;
  };
  object: {
    id: string;
    objectType: 'Activity';
    definition?: {
      name?: Record<string, string>;
      description?: Record<string, string>;
      type?: string;
      extensions?: Record<string, unknown>;
    };
  };
  context?: {
    extensions?: Record<string, unknown>;
  };
  result?: {
    extensions?: Record<string, unknown>;
    response?: string;
    success?: boolean;
    duration?: string;
  };
  timestamp: string;
}

export function buildStatement(
  email: string,
  verb: (typeof VERBS)[keyof typeof VERBS],
  activity: { id: string; definition?: Record<string, unknown> },
  extras?: {
    context?: Record<string, unknown>;
    result?: Record<string, unknown>;
  }
): XAPIStatement {
  const statement: XAPIStatement = {
    id: crypto.randomUUID(),
    actor: {
      mbox: `mailto:${email}`,
      objectType: 'Agent',
      // The gateway supplies the verified profile name from the server session.
    },
    verb: { id: verb.id, display: { ...verb.display } },
    object: {
      id: activity.id,
      objectType: 'Activity',
      definition: activity.definition as XAPIStatement['object']['definition'],
    },
    timestamp: new Date().toISOString(),
  };

  if (extras?.context) {
    statement.context = {
      extensions: extras.context,
    };
  }

  if (extras?.result) {
    statement.result = {
      extensions: extras.result,
    };
  }

  return statement;
}

export async function track(
  email: string,
  verb: (typeof VERBS)[keyof typeof VERBS],
  activity: { id: string; definition?: Record<string, unknown> },
  extras?: {
    context?: Record<string, unknown>;
    result?: Record<string, unknown>;
  }
): Promise<void> {
  if (!email) return;

  const statement = buildStatement(email, verb, activity, extras);

  const body = JSON.stringify(statement);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch('/api/xapi', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
        headers: { 'Content-Type': 'application/json' }, body,
      });
      if (response.ok) {
        const receipt = await response.json();
        if (receipt?.stored === true && receipt.id === statement.id) return;
        if (receipt?.reason === 'Studio Activity unavailable') return;
      } else if (response.status < 500 && response.status !== 408) {
        break;
      }
    } catch { /* Retry an ambiguous write with exactly the same statement ID. */ }
    if (!attempt) await new Promise(resolve => setTimeout(resolve, 350));
  }
  await reportMissingReceipt();
}

let nextDiagnostic = 0;
async function reportMissingReceipt(): Promise<void> {
  if (typeof window === 'undefined' || navigator.doNotTrack === '1' ||
      document.documentElement.hasAttribute('data-studio-activity-disabled') ||
      Date.now() < nextDiagnostic) return;
  nextDiagnostic = Date.now() + 60000;
  const url = 'https://oauth.skoonline.org/sdk/studio-bugs';
  const options = {
    credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer',
  } as const;
  try {
    const response = await fetch(url + '/status', { ...options, signal: AbortSignal.timeout(3000) });
    if (!response.ok) return;
    const policy = await response.json();
    if (!policy?.configured || !policy.diagnostics) return;
    await fetch(url, {
      ...options, method: 'POST', signal: AbortSignal.timeout(4000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: crypto.randomUUID(), revision: 'subtext-activity-v1',
        kind: 'diagnostic', severity: 'error', event: 'http', errorType: 'ActivityBrowserReceipt' }),
    });
  } catch { /* Never recurse into activity or disrupt the user's work. */ }
}
