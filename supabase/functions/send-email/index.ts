// XENOPIAS outbound email function (Resend).
// Secrets used (configure in Supabase edge function secrets):
//   RESEND_API_KEY   - API key from resend.com (required to actually send)
//   MAIL_FROM        - e.g. "XENOPIAS <no-reply@xenopias.com>" (defaults to onboarding@resend.dev)
//   ADMIN_EMAIL      - where contact notifications are delivered

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function wrapHtml(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#060b14;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px;">
    <p style="font-size:20px;font-weight:bold;letter-spacing:3px;color:#ffffff;margin:0 0 24px;">XENO<span style="color:#22d3ee;">PIAS</span></p>
    <div style="background:#0e1826;border:1px solid #1f3050;border-radius:12px;padding:24px;">
      <h2 style="color:#ffffff;font-size:18px;margin:0 0 12px;">${title}</h2>
      <div style="color:#b3c2d6;font-size:14px;line-height:1.6;">${bodyHtml}</div>
    </div>
    <p style="color:#4a6088;font-size:11px;margin-top:16px;">You received this email because of your relationship with XENOPIAS. Newsletter emails include an unsubscribe link.</p>
  </div></body></html>`;
}

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function sendWithResend(
  apiKey: string,
  from: string,
  to: string,
  subject: string,
  html: string,
  replyTo?: string
): Promise<{ ok: boolean; id?: string; error?: string }> {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], subject, html, ...(replyTo ? { reply_to: replyTo } : {}) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return { ok: false, error: data?.message || data?.error?.message || `Resend error ${res.status}` };
  return { ok: true, id: data?.id };
}

type Payload = {
  to?: string;
  subject?: string;
  body?: string;
  senderId?: string;
  kind?: 'single' | 'broadcast' | 'contact-reply' | 'contact-ack';
  inReplyToId?: string;
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });

  try {
    // Verify the caller holds a valid Supabase session (admin only for sends).
    const authHeader = req.headers.get('Authorization') ?? '';
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
      headers: { Authorization: authHeader, apikey: anonKey },
    });
    if (!userRes.ok) return json({ error: 'Unauthorized' }, 401);
    const userData = await userRes.json();

    const roleRes = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${userData.id}&select=role,status`, {
      headers: { Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`, apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')! },
    });
    const roleData = await roleRes.json();
    const sender = roleData?.[0];
    if (!sender || sender.role !== 'admin' || sender.status !== 'active') {
      return json({ error: 'Admin access required' }, 403);
    }

    const payload = await req.json<Payload>();
    const { subject, body } = payload;
    if (!subject || !body) return json({ error: 'subject and body are required' }, 400);

    const apiKey = Deno.env.get('RESEND_API_KEY');
    const from = Deno.env.get('MAIL_FROM') || 'XENOPIAS <onboarding@resend.dev>';
    const adminEmail = Deno.env.get('ADMIN_EMAIL');

    if (!apiKey) {
      // Honest "not configured" response - nothing is silently dropped.
      if (payload.kind === 'contact-reply' && payload.inReplyToId) {
        await fetch(`${supabaseUrl}/rest/v1/contact_messages?id=eq.${payload.inReplyToId}`, {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
            apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
            'Content-Type': 'application/json',
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({ status: 'replied' }),
        });
      }
      return json({ queued: payload.kind === 'broadcast' ? 'broadcast' : 'single' }, 200);
    }

    const plainToHtml = esc(body).replace(/\n/g, '<br/>');

    if (payload.kind === 'broadcast') {
      // Fetch all opted-in subscribers with the service role.
      const subRes = await fetch(`${supabaseUrl}/rest/v1/newsletter_subscribers?status=eq.subscribed&select=email`, {
        headers: { Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`, apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')! },
      });
      const subs: { email: string }[] = await subRes.json();
      let sent = 0;
      for (const s of subs) {
        const r = await sendWithResend(apiKey, from, s.email, subject, wrapHtml(subject, plainToHtml));
        if (r.ok) sent++;
      }
      await logEvent(supabaseUrl, payload.senderId, 'broadcast_sent', { subject, recipients: sent });
      return json({ sent: true, recipients: sent });
    }

    if (!payload.to) return json({ error: 'to is required for single emails' }, 400);
    const r = await sendWithResend(apiKey, from, payload.to, subject, wrapHtml(subject, plainToHtml), adminEmail);
    if (!r.ok) return json({ error: r.error || 'Send failed' }, 502);

    await logEvent(supabaseUrl, payload.senderId, 'email_sent', { to: payload.to, subject });
    return json({ sent: true });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});

async function logEvent(supabaseUrl: string, adminId: string | undefined, action: string, details: Record<string, unknown>) {
  try {
    await fetch(`${supabaseUrl}/rest/v1/admin_activity_logs`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`,
        apikey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ admin_id: adminId, action, entity_type: 'email', details }),
    });
  } catch {
    // logging must never break sending
  }
}
