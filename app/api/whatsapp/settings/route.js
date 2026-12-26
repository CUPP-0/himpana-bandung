import { NextResponse } from "next/server";
import supabase from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await requireAdmin();
    const { data, error } = await supabase
      .from("whatsapp_settings")
      .select("setting_value")
      .eq("setting_key", "iuran_notification_group")
      .maybeSingle();
    if (error) throw error;
    return NextResponse.json(
      { success: true, selectedGroup: data?.setting_value || "" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    const unauthorized = e?.message === "UNAUTHORIZED";
    console.error("WhatsApp group setting:", e);
    return NextResponse.json(
      { error: unauthorized ? "Sesi login berakhir." : "Gagal mengambil pengaturan grup." },
      { status: unauthorized ? 401 : 500 }
    );
  }
}

export async function POST(req) {
  try {
    await requireAdmin();
    const { groupId } = await req.json();
    if (typeof groupId !== "string" || !/^\d+(?:-\d+)?@g\.us$/.test(groupId)) {
      return NextResponse.json({ error: "ID grup WhatsApp tidak valid." }, { status: 400 });
    }
    const { error } = await supabase.from("whatsapp_settings").upsert(
      { setting_key: "iuran_notification_group", setting_value: groupId },
      { onConflict: "setting_key" }
    );
    if (error) throw error;
    return NextResponse.json({ success: true, selectedGroup: groupId });
  } catch (e) {
    const unauthorized = e?.message === "UNAUTHORIZED";
    console.error("WhatsApp group setting:", e);
    return NextResponse.json(
      { error: unauthorized ? "Sesi login berakhir." : "Gagal menyimpan grup." },
      { status: unauthorized ? 401 : 500 }
    );
  }
}
