import "server-only";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const globalForSupabase = globalThis;

function getClient() {
  if (!supabaseUrl) {
    throw new Error(
      "SUPABASE_URL belum diisi. Isi dengan Project URL dari Supabase (contoh: https://xxxxxxxx.supabase.co) di .env.local atau Environment Variables hosting."
    );
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(supabaseUrl);
  } catch {
    throw new Error(
      "SUPABASE_URL tidak valid. Gunakan URL lengkap dari Supabase, misalnya https://xxxxxxxx.supabase.co (bukan hanya project ref atau teks placeholder)."
    );
  }

  if (
    !["http:", "https:"].includes(parsedUrl.protocol) ||
    !parsedUrl.hostname ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    throw new Error(
      "SUPABASE_URL harus berupa URL HTTP/HTTPS yang valid dari Supabase, misalnya https://xxxxxxxx.supabase.co."
    );
  }

  if (!serviceRoleKey) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY belum diisi. Ambil secret/service_role key dari Supabase Project Settings > API."
    );
  }

  if (!globalForSupabase.supabaseClient) {
    globalForSupabase.supabaseClient = createClient(parsedUrl.toString().replace(/\\/$/, ""), serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return globalForSupabase.supabaseClient;
}

const supabase = new Proxy({}, {
  get(_target, property) {
    const client = getClient();
    const value = Reflect.get(client, property, client);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export default supabase;
