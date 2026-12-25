export interface Env {
	RESEND_API_KEY: string;
	SUPABASE_URL: string;
	SUPABASE_ANON_KEY: string;
	ALLOWED_ORIGINS?: string; // e.g. "https://xenopias.com,https://www.xenopias.com"
}

export interface EmailAttachment {
	filename: string;
	content: string; // base64 without data-URL prefix
}

interface SendEmailPayload {
	from: string;
	to: string | string[];
	subject: string;
	text?: string;
	html?: string;
	replyTo?: string;
	attachments?: EmailAttachment[];
}

function corsHeaders(origin: string | null, allowedOrigins?: string): HeadersInit {
	const list = (allowedOrigins ?? "")
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
	const allowOrigin =
		origin && (list.length === 0 || list.includes(origin))
			? origin
			: list[0] ?? "*";

	return {
		"Access-Control-Allow-Origin": allowOrigin,
		"Access-Control-Allow-Methods": "POST, OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type, Authorization",
	};
}

function jsonResponse(
	body: unknown,
	status: number,
	origin: string | null,
	allowedOrigins?: string
): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: {
			"Content-Type": "application/json",
			...corsHeaders(origin, allowedOrigins),
		},
	});
}

async function verifyUserAndMailbox(
	env: Env,
	authHeader: string | null,
	fromAddress: string
): Promise<{ ok: boolean; reason?: string }> {
	if (!authHeader?.startsWith("Bearer ")) {
		return { ok: false, reason: "Missing Authorization token" };
	}

	const userRes = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
		headers: {
			Authorization: authHeader,
			apikey: env.SUPABASE_ANON_KEY,
		},
	});
	if (!userRes.ok) {
		return { ok: false, reason: "Invalid session" };
	}

	const user = (await userRes.json()) as { id?: string; email?: string };
	if (!user?.id) {
		return { ok: false, reason: "User not found" };
	}

	const encodedAddr = encodeURIComponent(fromAddress.toLowerCase());
	const mbRes = await fetch(
		`${env.SUPABASE_URL}/rest/v1/mailboxes?user_id=eq.${user.id}&address=eq.${encodedAddr}&select=id,address`,
		{
			headers: {
				Authorization: authHeader,
				apikey: env.SUPABASE_ANON_KEY,
			},
		}
	);
	if (!mbRes.ok) {
		return { ok: false, reason: "Mailbox check failed" };
	}

	const rows = (await mbRes.json()) as Array<{ id: string; address: string }>;
	if (!Array.isArray(rows) || rows.length === 0) {
		return { ok: false, reason: "You do not own this From mailbox" };
	}

	return { ok: true };
}

export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const origin = request.headers.get("Origin");

		if (request.method === "OPTIONS") {
			return new Response(null, {
				status: 204,
				headers: corsHeaders(origin, env.ALLOWED_ORIGINS),
			});
		}

		const url = new URL(request.url);
		if (request.method !== "POST" || !url.pathname.endsWith("/send-email")) {
			return jsonResponse({ error: "Not found" }, 404, origin, env.ALLOWED_ORIGINS);
		}

		let payload: SendEmailPayload;
		try {
			payload = (await request.json()) as SendEmailPayload;
		} catch {
			return jsonResponse({ error: "Invalid JSON body" }, 400, origin, env.ALLOWED_ORIGINS);
		}

		const from = (payload.from ?? "").trim().toLowerCase();
		const toList = (Array.isArray(payload.to) ? payload.to : [payload.to])
			.map((x) => (x ?? "").trim())
			.filter(Boolean);
		const subject = (payload.subject ?? "").trim() || "(no subject)";
		const text = payload.text?.trim() || undefined;
		const html = payload.html?.trim() || undefined;
		const attachments = (payload.attachments ?? []).filter(
			(item) => Boolean(item?.filename) && Boolean(item?.content)
		);

		if (!from || toList.length === 0 || (!text && !html && attachments.length === 0)) {
			return jsonResponse(
				{ error: "from, to, and text/html/attachments are required" },
				400,
				origin,
				env.ALLOWED_ORIGINS
			);
		}

		const auth = await verifyUserAndMailbox(env, request.headers.get("Authorization"), from);
		if (!auth.ok) {
			return jsonResponse(
				{ error: auth.reason ?? "Unauthorized" },
				403,
				origin,
				env.ALLOWED_ORIGINS
			);
		}

		const resendRes = await fetch("https://api.resend.com/emails", {
			method: "POST",
			headers: {
				Authorization: `Bearer ${env.RESEND_API_KEY}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				from,
				to: toList,
				subject,
				...(text ? { text } : {}),
				...(html ? { html } : {}),
				...(payload.replyTo ? { reply_to: payload.replyTo } : {}),
				...(attachments.length > 0 ? { attachments } : {}),
			}),
		});

		const resendData = await resendRes.json();
		if (!resendRes.ok) {
			return jsonResponse(
				{ error: "Resend rejected email", details: resendData },
				resendRes.status,
				origin,
				env.ALLOWED_ORIGINS
			);
		}

		return jsonResponse({ ok: true, data: resendData }, 200, origin, env.ALLOWED_ORIGINS);
	},
};
