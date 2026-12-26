import { NextResponse } from "next/server";
import supabase from "@/lib/db";
import bcrypt from "bcryptjs";
import { createSession } from "@/lib/auth";

export async function POST(req) {
  try {
    const { username, password } = await req.json();
    if (!username || !password) {
      return NextResponse.json({ error: "Username dan password wajib diisi" }, { status: 400 });
    }

    const { data: admin, error } = await supabase
      .from("admins")
      .select("id,username,password_hash")
      .eq("username", username)
      .maybeSingle();
    if (error) throw error;

    if (!admin || !await bcrypt.compare(password, admin.password_hash)) {
      return NextResponse.json({ error: "Username atau password salah" }, { status: 401 });
    }

    await createSession(admin);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Database belum siap atau terjadi kesalahan server" }, { status: 500 });
  }
}
