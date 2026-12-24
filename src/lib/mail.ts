import { supabase } from "./supabase";

export interface EmailRow {
	id: string;
	mailbox_address: string;
	direction: "inbound" | "outbound" | string;
	from_address: string;
	to_address: string;
	subject: string | null;
	text_body: string | null;
	html_body: string | null;
	is_read: boolean | null;
	created_at: string;
}

export interface MailContext {
	userId: string;
	isAdmin: boolean;
	mailboxes: string[];
}

export async function getUserMailContext(): Promise<MailContext> {
	const {
		data: { user },
		error: authError,
	} = await supabase.auth.getUser();
	if (authError || !user) throw new Error("Not logged in");

	const { data: profile } = await supabase
		.from("profiles")
		.select("role")
		.eq("id", user.id)
		.single();

	const isAdmin = profile?.role === "admin";

	const { data: mailboxes, error: mbError } = await supabase
		.from("mailboxes")
		.select("address")
		.eq("user_id", user.id);

	if (mbError) throw mbError;

	return {
		userId: user.id,
		isAdmin,
		mailboxes: (mailboxes ?? []).map((m) => String(m.address).toLowerCase()),
	};
}

export async function fetchInbox(options?: {
	mailboxAddress?: string | null;
	isAdmin?: boolean;
	limit?: number;
}): Promise<EmailRow[]> {
	const isAdmin = options?.isAdmin ?? false;
	const mailboxAddress = options?.mailboxAddress ?? null;
	const limit = options?.limit ?? 50;

	let query = supabase
		.from("emails")
		.select(
			"id, mailbox_address, direction, from_address, to_address, subject, text_body, html_body, is_read, created_at"
		)
		.order("created_at", { ascending: false })
		.limit(limit);

	if (!isAdmin && mailboxAddress) {
		query = query.eq("mailbox_address", mailboxAddress.toLowerCase());
	}

	const { data, error } = await query;
	if (error) throw error;
	return (data ?? []) as EmailRow[];
}

export async function markEmailRead(emailId: string): Promise<void> {
	const { error } = await supabase
		.from("emails")
		.update({ is_read: true })
		.eq("id", emailId);
	if (error) throw error;
}
