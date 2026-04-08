/**
 * Slack notification helper for clone lifecycle events.
 *
 * Posts to an Incoming Webhook URL configured via env:
 *   SLACK_NOTIFY_WEBHOOK_URL   (required; bound to #beta-sign-ups or wherever)
 *   SLACK_NOTIFY_ENABLED=false (optional kill switch)
 *
 * Non-blocking by design: failures log and return, never throw into caller.
 */

const WEBHOOK_URL = process.env.SLACK_NOTIFY_WEBHOOK_URL || '';
const ENABLED = process.env.SLACK_NOTIFY_ENABLED !== 'false';

export type CloneEvent = 'started' | 'completed' | 'failed';

export interface CloneNotification {
  event: CloneEvent;
  sourceUrl?: string;
  externalJobId?: string;
  userEmail?: string | null;
  model?: string;
  resolution?: string;
  videoUrl?: string;
  totalTimeS?: number;
  error?: string;
  step?: string | null;
}

function platformOf(url?: string): string {
  if (!url) return 'unknown';
  const u = url.toLowerCase();
  if (u.includes('tiktok')) return 'TikTok';
  if (u.includes('instagram')) return 'Instagram';
  if (u.includes('youtube') || u.includes('youtu.be')) return 'YouTube';
  if (u.includes('twitter') || u.includes('x.com')) return 'X';
  if (u.includes('facebook') || u.includes('fb.watch')) return 'Facebook';
  return 'other';
}

function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return '';
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m${s.toString().padStart(2, '0')}s`;
}

function buildMessage(n: CloneNotification): Record<string, unknown> {
  const platform = platformOf(n.sourceUrl);
  const who = n.userEmail || 'unknown user';
  const shortJob = n.externalJobId ? n.externalJobId.slice(0, 8) : '—';

  if (n.event === 'started') {
    return {
      text: `🎬 Clone started · ${platform} · ${who}`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `🎬 *Clone started* · ${platform}\n<${n.sourceUrl}|source video>`,
          },
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text:
                `*user:* ${who}  ·  *job:* \`${shortJob}\`  ·  *model:* ${n.model || 'full'}  ·  *res:* ${n.resolution || '720p'}`,
            },
          ],
        },
      ],
    };
  }

  if (n.event === 'completed') {
    const dur = formatDuration(n.totalTimeS);
    return {
      text: `✅ Clone completed · ${platform} · ${who}${dur ? ` · ${dur}` : ''}`,
      blocks: [
        {
          type: 'section',
          text: {
            type: 'mrkdwn',
            text: `✅ *Clone completed* · ${platform}${dur ? ` · ⏱ ${dur}` : ''}\n${n.videoUrl ? `<${n.videoUrl}|download video>` : ''}${n.sourceUrl ? ` · <${n.sourceUrl}|source>` : ''}`,
          },
        },
        {
          type: 'context',
          elements: [
            {
              type: 'mrkdwn',
              text: `*user:* ${who}  ·  *job:* \`${shortJob}\``,
            },
          ],
        },
      ],
    };
  }

  // failed
  return {
    text: `❌ Clone failed · ${platform} · ${who}`,
    blocks: [
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `❌ *Clone failed* · ${platform}${n.step ? ` (step: \`${n.step}\`)` : ''}\n${n.error ? `> ${n.error}` : ''}\n${n.sourceUrl ? `<${n.sourceUrl}|source video>` : ''}`,
        },
      },
      {
        type: 'context',
        elements: [
          {
            type: 'mrkdwn',
            text: `*user:* ${who}  ·  *job:* \`${shortJob}\``,
          },
        ],
      },
    ],
  };
}

/**
 * Fire-and-forget notification. Never throws. Returns quickly so the caller
 * (an API route) doesn't pay latency for Slack.
 */
export async function notifyCloneEvent(n: CloneNotification): Promise<void> {
  if (!ENABLED) return;
  if (!WEBHOOK_URL) {
    // Dev-friendly: log once, don't spam.
    if (process.env.NODE_ENV !== 'production') {
      console.info('[slack-notify] SLACK_NOTIFY_WEBHOOK_URL not set, skipping:', n.event);
    }
    return;
  }

  const payload = buildMessage(n);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3000);

  try {
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      console.warn('[slack-notify] non-2xx:', res.status, body.slice(0, 200));
    }
  } catch (err) {
    console.warn(
      '[slack-notify] post failed:',
      err instanceof Error ? err.message : String(err),
    );
  } finally {
    clearTimeout(timeoutId);
  }
}
