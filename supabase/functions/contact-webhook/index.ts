// XENOPIAS public webhook functions:
// 1. contact-webhook: call it after inserting a contact message (or wire a DB
//    webhook trigger) to notify the admin email and ack the sender.
// 2. email-webhook: inbound email webhook for providers like Resend inbound
//    (configure your provider to point here once MX records are updated).
//
// Secrets used:
//   RESEND_API_KEY - required to deliver admin notifications
//   MAIL_FROM      - optional from address
//   ADMIN_EMAIL    - recipient for contact notifications (required)
//   EMAIL_WEBHOOK_SECRET - shared secret to authenticate inbound email webhooks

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

function esc(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function sendEmail(opts: { apiKey: string; from: string; to: string; subject: string; html: string; replyTo?: string }) {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${opts.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: opts.from,
      to: [opts.to],
      subject: opts.subject,
      html: opts.html,
      ...(opts.replyTo ? { reply_to: opts.replyTo } : {}),
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.message || `Resend error ${res.status}`);
  }
}

function emailHtml(title: string, bodyHtml: string) {
  return `<!doctype html><html><body style="margin:0;background:#060b14;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px;">
    <p style="font-size:20px;font-weight:bold;letter-spacing:3px;color:#ffffff;margin:0 0 24px;">XENO<span style="color:#22d3ee;">PIAS</span></p>
    <div style="background:#0e1826;border:1px solid #1f3050;border-radius:12px;padding:24px;">
      <h2 style="color:#ffffff;font-size:18px;margin:0 0 12px;">${title}</h2>
      <div style="color:#b3c2d6;font-size:14px;line-height:1.6;">${bodyHtml}</div>
    </div>
  </div></body></html>`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 200, headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const route = url.pathname.replace(/^.*\/functions\/v1\//, '').split('/')[0];

    if (route === 'contact-webhook') {
      const payload = await req.json<{
        record?: { id?: string; name: string; email: string; subject: string; message: string };
      }>();
      const rec = payload.record;
      if (!rec) return json({ error: 'Missing record payload' }, 400);

      const apiKey = Deno.env.get('RESEND_API_KEY');
      const adminEmail = Deno.env.get('ADMIN_EMAIL');
      const from = Deno.env.get('MAIL_FROM') || 'XENOPIAS <onboarding@resend.dev>';

      if (!apiKey || !adminEmail) {
        // Provider not configured: the message is already saved in the database,
        // so do not fail - just report honestly.
        return json({ configured: false, note: 'Message stored. Set RESEND_API_KEY and ADMIN_EMAIL to enable email notifications.' });
      }

      const adminHtml = emailHtml(
        'New contact message',
        `<p><b>${esc(rec.name)}</b> &lt;${esc(rec.email)}&gt; wrote:</p>
         <p><b>Subject:</b> ${esc(rec.subject)}</p>
         <p>${esc(rec.message).replace(/\n/g, '<br/>')}</p>
         <p style="margin-top:16px;">Reply from the admin panel to respond.</p>`
      );
      await sendEmail({ apiKey, from, to: adminEmail, subject: `[XENOPIAS Contact] ${rec.subject}`, html: adminHtml, replyTo: rec.email });

      const ackHtml = emailHtml(
        'We received your message',
        `<p>Hi ${esc(rec.name)},</p><p>Thanks for contacting XENOPIAS. We have your message
         ("<b>${esc(rec.subject)}</b>") and will reply to this address as soon as possible.</p>`
      );
      await sendEmail({ apiKey, from, to: rec.email, subject: 'We received your message - XENOPIAS', html: ackHtml });

      return json({ configured: true, notified: adminEmail });
    }

    if (route === 'email-webhook') {
      // Inbound email webhook. Requires EMAIL_WEBHOOK_SECRET shared secret.
      const secret = Deno.env.get('EMAIL_WEBHOOK_SECRET');
      const provided = req.headers.get('X-Webhook-Secret') ?? url.searchParams.get('secret');
      if (!secret || provided !== secret) return json({ error: 'Unauthorized' }, 401);

      const payload = await req.json<{ from?: string; subject?: string; text?: string }>();
      const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;

      await fetch(`${supabaseUrl}/rest/v1/contact_messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify({
          name: payload.from ?? 'Email',
          email: payload.from ?? 'unknown@unknown',
          subject: payload.subject ?? '(no subject)',
          message: payload.text ?? '(empty body)',
          status: 'new',
        }),
      });
      return json({ received: true });
    }

    return json({ error: 'Unknown route' }, 404);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
