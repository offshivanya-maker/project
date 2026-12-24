import { useEffect, useState } from "react";
import {
	fetchInbox,
	getUserMailContext,
	markEmailRead,
	type EmailRow,
	type MailContext,
} from "../lib/mail";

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
							{activeEmail.text_body || "(empty body)"}
						</pre>
					</div>
				) : (
					<div className="text-sm opacity-70">Select an email to read.</div>
				)}
			</div>
		</div>
	);
}
