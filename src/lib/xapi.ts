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
      name: email.split('@')[0],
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

  try {
    await fetch('/api/xapi', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(statement),
    });
  } catch {
    // xAPI tracking should never block the user experience
  }
}
