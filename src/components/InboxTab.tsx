import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import {
	fetchInbox,
	getUserMailContext,
	markEmailRead,
	type EmailRow,
	type MailContext,
} from "../lib/mail";

interface OutgoingAttachment {
	filename: string;
	content: string; // base64 without data-URL prefix
	size: number;
}

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB per file

function fileToBase64(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const result = String(reader.result ?? "");
			const commaIdx = result.indexOf(",");
			resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
		};
		reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
		reader.readAsDataURL(file);
	});
}

function decodeHtmlEntities(input: string): string {
	return input
		.replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
		.replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
		.replace(/&nbsp;/gi, " ")
		.replace(/&amp;/gi, "&")
		.replace(/&lt;/gi, "<")
		.replace(/&gt;/gi, ">")
		.replace(/&quot;/gi, '"')
		.replace(/&#39;/gi, "'");
}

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
	const stripped = html
		.replace(/<style[\s\S]*?<\/style>/gi, " ")
		.replace(/<script[\s\S]*?<\/script>/gi, " ")
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
		.replace(/<[^>]+>/g, " ")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
	return decodeHtmlEntities(stripped);
}

function extractBodies(mail: EmailRow): { text: string; html: string | null } {
	const directText = (mail.text_body ?? "").trim();
	const directHtml = (mail.html_body ?? "").trim();
	const source = directText || directHtml;
	if (!source) return { text: "(empty body)", html: null };

	const boundaryMatch = source.match(/--([A-Za-z0-9'()+_,-./:=? ]{3,})/);
	if (boundaryMatch || /Content-Type:\s*multipart\//i.test(source)) {
		const boundary = boundaryMatch?.[1]?.trim();
		const parts = boundary ? source.split(`--${boundary}`) : [source];
		let plainText = "";
		let htmlContent = "";

		for (const part of parts) {
			const trimmed = part.trim();
			if (!trimmed || trimmed === "--") continue;
			const cleanPart = trimmed.endsWith("--") ? trimmed.slice(0, -2).trim() : trimmed;
			const split = cleanPart.match(/\r?\n\r?\n/);
			const headers = split ? cleanPart.slice(0, split.index) : "";
			const body = split ? cleanPart.slice((split.index ?? 0) + split[0].length) : cleanPart;
			const decoded = decodePart(body, headers).trim();

			if (/text\/plain/i.test(headers) && !plainText) {
				plainText = decodeHtmlEntities(decoded);
			} else if (/text\/html/i.test(headers) && !htmlContent) {
				htmlContent = decoded;
			}
		}

		return {
			text: plainText || (htmlContent ? stripHtmlToText(htmlContent) : source),
			html: htmlContent || null,
		};
	}

	if (directHtml) {
		return {
			text: directText ? decodeHtmlEntities(directText) : stripHtmlToText(directHtml),
			html: directHtml,
		};
	}

	return { text: decodeHtmlEntities(directText), html: null };
}

export function InboxTab() {
	const [ctx, setCtx] = useState<MailContext | null>(null);
	const [selectedMailbox, setSelectedMailbox] = useState<string>("ALL");
	const [emails, setEmails] = useState<EmailRow[]>([]);
	const [activeEmail, setActiveEmail] = useState<EmailRow | null>(null);
	const [viewMode, setViewMode] = useState<"html" | "text">("html");
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	// Compose state
	const [showCompose, setShowCompose] = useState(false);
	const [composeFrom, setComposeFrom] = useState("");
	const [composeTo, setComposeTo] = useState("");
	const [composeSubject, setComposeSubject] = useState("");
	const [composeBody, setComposeBody] = useState("");
	const [attachments, setAttachments] = useState<OutgoingAttachment[]>([]);
	const [sending, setSending] = useState(false);
	const [sendStatus, setSendStatus] = useState<string | null>(null);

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
				setComposeFrom(context.mailboxes[0] ?? "");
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

	async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
		const files = Array.from(e.target.files ?? []);
		if (files.length === 0) return;

		setSendStatus(null);
		const nextFiles: OutgoingAttachment[] = [];

		for (const file of files) {
			if (file.size > MAX_ATTACHMENT_BYTES) {
				setSendStatus(`"${file.name}" 10 MB limit se bada hai.`);
				continue;
			}
			const content = await fileToBase64(file);
			nextFiles.push({
				filename: file.name,
				content,
				size: file.size,
			});
		}

		setAttachments((prev) => [...prev, ...nextFiles]);
		e.target.value = "";
	}

	function removeAttachment(index: number) {
		setAttachments((prev) => prev.filter((_, i) => i !== index));
	}

	async function handleSendEmail(e: React.FormEvent) {
		e.preventDefault();
		if (!composeTo.trim() || !composeFrom.trim()) return;
		setSending(true);
		setSendStatus(null);

		try {
			const { data: sessionData } = await supabase.auth.getSession();
			const token = sessionData.session?.access_token;
			if (!token) {
				throw new Error("Session expired — please sign in again.");
			}

			const endpoint =
                	import.meta.env.VITE_SEND_EMAIL_URL ||
                	"https://api.xenopias.com/send-email";
			const res = await fetch(endpoint, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({
					from: composeFrom,
					to: composeTo.trim(),
					subject: composeSubject.trim() || "(no subject)",
					text: composeBody,
					attachments: attachments.map(({ filename, content }) => ({
						filename,
						content,
					})),
				}),
			});

			if (!res.ok) {
				const errText = await res.text();
				throw new Error(errText || "Failed to send email");
			}

			setSendStatus("Email sent successfully!");
			setComposeTo("");
			setComposeSubject("");
			setComposeBody("");
			setAttachments([]);
			setTimeout(() => {
				setShowCompose(false);
				setSendStatus(null);
			}, 1200);
		} catch (err) {
			setSendStatus(err instanceof Error ? err.message : "Send failed");
		} finally {
			setSending(false);
		}
	}

	const activeParsed = activeEmail ? extractBodies(activeEmail) : null;

	if (loading && !ctx) return <div className="p-4 text-sm">Loading inbox...</div>;
	if (error) return <div className="p-4 text-sm text-red-500">{error}</div>;

	return (
		<div className="space-y-3 p-4">
			<div className="flex items-center justify-end">
				<button
					type="button"
					onClick={() => setShowCompose(true)}
					className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-xs font-medium hover:bg-blue-500"
				>
					+ Compose
				</button>
			</div>

			<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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

				<div className="md:col-span-2 border rounded-lg p-4 min-h-[360px]">
					{activeEmail && activeParsed ? (
						<div className="space-y-3">
							<div className="flex items-start justify-between gap-2">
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
								{activeParsed.html && (
									<div className="flex items-center gap-1 border rounded p-0.5 text-[11px]">
										<button
											type="button"
											onClick={() => setViewMode("html")}
											className={`px-2 py-0.5 rounded ${
												viewMode === "html" ? "bg-white/15 font-medium" : "opacity-70"
											}`}
										>
											HTML
										</button>
										<button
											type="button"
											onClick={() => setViewMode("text")}
											className={`px-2 py-0.5 rounded ${
												viewMode === "text" ? "bg-white/15 font-medium" : "opacity-70"
											}`}
										>
											Text
										</button>
									</div>
								)}
							</div>
							<hr className="opacity-20" />
							{activeParsed.html && viewMode === "html" ? (
								<iframe
									title="email-preview"
									sandbox=""
									srcDoc={activeParsed.html}
									className="w-full min-h-[420px] rounded bg-white border-0"
								/>
							) : (
								<pre className="whitespace-pre-wrap break-words text-xs font-sans">
									{activeParsed.text}
								</pre>
							)}
						</div>
					) : (
						<div className="text-sm opacity-70">Select an email to read.</div>
					)}
				</div>
			</div>

			{showCompose && (
				<div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50">
					<form
						onSubmit={handleSendEmail}
						className="w-full max-w-lg rounded-lg border bg-zinc-900 p-4 space-y-3"
					>
						<div className="flex items-center justify-between">
							<h3 className="text-sm font-semibold">Compose Email</h3>
							<button
								type="button"
								onClick={() => setShowCompose(false)}
								className="text-xs opacity-70 hover:opacity-100"
							>
								Close
							</button>
						</div>

						<select
							value={composeFrom}
							onChange={(e) => setComposeFrom(e.target.value)}
							className="w-full border rounded px-2 py-1.5 text-xs bg-zinc-950"
							required
						>
							{(ctx?.mailboxes ?? []).map((addr) => (
								<option key={addr} value={addr}>
									From: {addr}
								</option>
							))}
						</select>

						<input
							type="email"
							placeholder="To: recipient@example.com"
							value={composeTo}
							onChange={(e) => setComposeTo(e.target.value)}
							className="w-full border rounded px-2 py-1.5 text-xs bg-zinc-950"
							required
						/>

						<input
							type="text"
							placeholder="Subject"
							value={composeSubject}
							onChange={(e) => setComposeSubject(e.target.value)}
							className="w-full border rounded px-2 py-1.5 text-xs bg-zinc-950"
						/>

						<textarea
							placeholder="Write your message..."
							value={composeBody}
							onChange={(e) => setComposeBody(e.target.value)}
							rows={6}
							className="w-full border rounded px-2 py-1.5 text-xs bg-zinc-950"
							required
						/>

						<div className="space-y-2">
							<label className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded border text-xs cursor-pointer hover:bg-white/5">
								<span>Attach PDF / Document</span>
								<input
									type="file"
									multiple
									accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp,.zip"
									onChange={handleFileChange}
									className="hidden"
								/>
							</label>

							{attachments.length > 0 && (
								<div className="flex flex-wrap gap-1.5">
									{attachments.map((file, idx) => (
										<span
											key={`${file.filename}-${idx}`}
											className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-zinc-800 text-[11px]"
										>
											<span className="truncate max-w-[200px]">{file.filename}</span>
											<button
												type="button"
												onClick={() => removeAttachment(idx)}
												className="opacity-70 hover:opacity-100"
											>
												×
											</button>
										</span>
									))}
								</div>
							)}
						</div>

						{sendStatus && (
							<div className="text-xs text-blue-400">{sendStatus}</div>
						)}

						<div className="flex justify-end gap-2">
							<button
								type="button"
								onClick={() => setShowCompose(false)}
								className="px-3 py-1.5 rounded text-xs border opacity-80"
							>
								Cancel
							</button>
							<button
								type="submit"
								disabled={sending}
								className="px-3 py-1.5 rounded text-xs bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50"
							>
								{sending ? "Sending..." : "Send"}
							</button>
						</div>
					</form>
				</div>
			)}
		</div>
	);
}
