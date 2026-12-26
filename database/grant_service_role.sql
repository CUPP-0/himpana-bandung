-- Jalankan sekali di Supabase SQL Editor untuk memperbaiki permission service_role.
GRANT ALL PRIVILEGES ON TABLE
  public.admins,
  public.members,
  public.payments,
  public.data_ulang_history,
  public.whatsapp_logs,
  public.whatsapp_settings,
  public.member_deaths
TO service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;
