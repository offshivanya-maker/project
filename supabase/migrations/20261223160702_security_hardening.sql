/*
# Security hardening

1. Purpose
- Fix advisor findings: set a fixed search_path on set_updated_at, and
  revoke direct RPC execution of the SECURITY DEFINER helper functions
  (handle_new_user runs only via its trigger; is_admin is only referenced
  inside policies, which does not need a direct EXECUTE grant).

2. Changes
- ALTER FUNCTION public.set_updated_at SET search_path = public.
- REVOKE EXECUTE on public.handle_new_user() and public.is_admin()
  FROM PUBLIC, anon and authenticated. Trigger and policy internals
  still work because they run with the function owner's privileges.

3. Notes
- No data changes; policies themselves are untouched.
*/

ALTER FUNCTION public.set_updated_at() SET search_path = public;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon, authenticated;