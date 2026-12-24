import { useEffect, useState } from "react";
import {
	fetchInbox,
	getUserMailContext,
	markEmailRead,
	type EmailRow,
	type MailContext,
} from "../lib/mail";

function decodeQuotedPrintable(input: string): string {
	const softUnwrapped = input.replace(/=\r?\n/g, "");
	const bytes: number[] = [];
	for (let i = 0; i < softUnwrapped.length; i++) {
		const ch = softUnwrapped[i];
		if (ch === "=" && /^[0-9A-Fa-f]{2}$/.test(softUnwrapped.slice(i + 1, i + 3))) {
			bytes.push(parseInt(softUnwrapped.slice(i + 1, i + 3), 16));
			i += 2;
		} else {
			bytes.push(ch.charCodeAt(0));
		}
	}
	return new TextDecoder("utf-8", { fatal: false }).decode(new Uint8Array(bytes));
}

function decodeBase64Utf8(input: string): string {
	const cleaned = input.replace(/[^A-Za-z0-9+/=]/g, "");
	if (!cleaned) return "";
	const binary = atob(cleaned);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}
	return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

function decodePart(body: string, headers: string): string {
	const encMatch = headers.match(/^content-transfer-encoding:\s*([^\r\n]+)/im);
	const enc = (encMatch?.[1] ?? "").toLowerCase();
	if (enc.includes("base64")) {
		try {
			return decodeBase64Utf8(body);
		} catch {
			return body;
		}
	}
	if (enc.includes("quoted-printable")) {
		return decodeQuotedPrintable(body);
	}
	return body;
}

function stripHtmlToText(html: string): string {
	return html
		.replace(/<style[\s\S]*?<\/style>/gi, " ")
		.replace(/<script[\s\S]*?<\/script>/gi, " ")
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
		.replace(/<[^>]+>/g, " ")
		.replace(/&nbsp;/gi, " ")
		.replace(/&amp;/gi, "&")
		.replace(/&lt;/gi, "<")
		.replace(/&gt;/gi, ">")
		.replace(/&quot;/gi, '"')
		.replace(/&#39;/gi, "'")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

function cleanEmailBody(mail: EmailRow): string {
	const directText = (mail.text_body ?? "").trim();
	const directHtml = (mail.html_body ?? "").trim();

	const source = directText || directHtml;
	if (!source) return "(empty body)";

	const boundaryMatch = source.match(/--([A-Za-z0-9'()+_,-./:=? ]{3,})/);
	if (boundaryMatch || /Content-Type:\s*multipart\//i.test(source)) {
		const boundary = boundaryMatch?.[1]?.trim();
		const parts = boundary ? source.split(`--${boundary}`) : [source];
		let plainText = "";
		let htmlText = "";

		for (const part of parts) {
			const trimmed = part.trim();
			if (!trimmed || trimmed === "--") continue;
			const cleanPart = trimmed.endsWith("--") ? trimmed.slice(0, -2).trim() : trimmed;
			const split = cleanPart.match(/\r?\n\r?\n/);
			const headers = split ? cleanPart.slice(0, split.index) : "";
			const body = split ? cleanPart.slice((split.index ?? 0) + split[0].length) : cleanPart;
			const decoded = decodePart(body, headers).trim();

			if (/text\/plain/i.test(headers) && !plainText) {
				plainText = decoded;
			} else if (/text\/html/i.test(headers) && !htmlText) {
				htmlText = stripHtmlToText(decoded);
			}
		}

		if (plainText) return plainText;
		if (htmlText) return htmlText;
	}

	if (!directText && directHtml) {
		return stripHtmlToText(directHtml);
	}

	return directText;
}

export function InboxTab() {
	const [ctx, setCtx] = useState<MailContext | null>(null);
	const [selectedMailbox, setSelectedMailbox] = useState<string>("ALL");
	const [emails, setEmails] = useState<EmailRow[]>([]);
	const [activeEmail, setActiveEmail] = useState<EmailRow | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		(async () => {
			try {
				setLoading(true);
				const context = await getUserMailContext();
				if (cancelled) return;
				setCtx(context);
				const initialMailbox = context.isAdmin
					? "ALL"
					: context.mailboxes[0] ?? "";
				setSelectedMailbox(initialMailbox);
			} catch (err) {
				if (!cancelled) {
					setError(err instanceof Error ? err.message : "Failed to load context");
				}
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, []);

	useEffect(() => {
		if (!ctx) return;
		let cancelled = false;
		(async () => {
			try {
				setLoading(true);
				setError(null);
				const rows = await fetchInbox({
					isAdmin: ctx.isAdmin,
					mailboxAddress:
						ctx.isAdmin && selectedMailbox === "ALL" ? null : selectedMailbox,
				});
				if (cancelled) return;
				setEmails(rows);
				setActiveEmail((prev) => rows.find((r) => r.id === prev?.id) ?? rows[0] ?? null);
			} catch (err) {
				if (!cancelled) {
					setError(err instanceof Error ? err.message : "Failed to load emails");
				}
			} finally {
				if (!cancelled) setLoading(false);
			}
		})();
		return () => {
			cancelled = true;
		};
	}, [ctx, selectedMailbox]);

	async function handleSelectEmail(mail: EmailRow) {
		setActiveEmail(mail);
		if (!mail.is_read) {
			try {
				await markEmailRead(mail.id);
				setEmails((prev) =>
					prev.map((item) =>
						item.id === mail.id ? { ...item, is_read: true } : item
					)
				);
				setActiveEmail((prev) => (prev ? { ...prev, is_read: true } : prev));
			} catch (err) {
				console.error("Failed to mark read:", err);
			}
		}
	}

	if (loading && !ctx) return <div className="p-4 text-sm">Loading inbox...</div>;
	if (error) return <div className="p-4 text-sm text-red-500">{error}</div>;

	return (
		<div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4">
			<div className="md:col-span-1 border rounded-lg overflow-hidden">
				<div className="p-3 border-b flex items-center justify-between gap-2">
					<span className="font-semibold text-sm">
						{ctx?.isAdmin ? "Admin Inbox" : "My Mailboxes"}
					</span>
					<select
						value={selectedMailbox}
						onChange={(e) => setSelectedMailbox(e.target.value)}
						className="border rounded px-2 py-1 text-xs bg-transparent"
					>
						{ctx?.isAdmin && <option value="ALL">All mailboxes</option>}
						{(ctx?.mailboxes ?? []).map((addr) => (
							<option key={addr} value={addr}>
								{addr}
							</option>
						))}
					</select>
				</div>

				<div className="divide-y max-h-[70vh] overflow-y-auto">
					{emails.length === 0 ? (
						<div className="p-4 text-xs opacity-70">No emails found.</div>
					) : (
						emails.map((mail) => (
							<button
								key={mail.id}
								type="button"
								onClick={() => handleSelectEmail(mail)}
								className={`w-full text-left p-3 hover:opacity-90 ${
									activeEmail?.id === mail.id ? "bg-white/10" : ""
								}`}
							>
								<div className="flex items-center justify-between gap-2">
									<span
										className={`text-xs truncate ${
											mail.is_read ? "opacity-75" : "font-bold"
										}`}
									>
										{mail.subject || "(no subject)"}
									</span>
									{!mail.is_read && (
										<span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
									)}
								</div>
								<div className="text-[11px] opacity-70 truncate mt-0.5">
									{mail.from_address} → {mail.mailbox_address}
								</div>
							</button>
						))
					)}
				</div>
			</div>

			<div className="md:col-span-2 border rounded-lg p-4 min-h-[320px]">
				{activeEmail ? (
					<div className="space-y-3">
						<div>
							<h2 className="text-base font-semibold">
								{activeEmail.subject || "(no subject)"}
							</h2>
							<div className="text-xs opacity-75 mt-1">
								From: {activeEmail.from_address} | To: {activeEmail.to_address}
							</div>
							<div className="text-[11px] opacity-60">
								{new Date(activeEmail.created_at).toLocaleString()}
							</div>
						</div>
						<hr className="opacity-20" />
						<pre className="whitespace-pre-wrap break-words text-xs font-sans">
							{cleanEmailBody(activeEmail)}
						</pre>
					</div>
				) : (
					<div className="text-sm opacity-70">Select an email to read.</div>
				)}
			</div>
		</div>
	);
}
