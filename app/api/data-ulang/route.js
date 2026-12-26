import { NextResponse } from "next/server";
import supabase from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

const allowed = ["YO", "YWS", "YWAC", "YVKTR", "YVPOS", "YDPV", "BWDU", "BLMDU"];

function searchValue(value) {
  return value.replace(/[(),\\"']/g, " ").trim();
}

export async function GET(req) {
  try {
    await requireAdmin();
    const u = new URL(req.url);
    const q = searchValue(u.searchParams.get("q") || "");
    const status = u.searchParams.get("status") || "";
    let query = supabase
      .from("members")
      .select("id,nama,nomor_pensiun,nomor_anggota,no_wa,status_data_ulang,updated_at")
      .order("nama")
      .limit(2000);
    if (q) query = query.or(`nama.ilike.%${q}%,nomor_anggota.ilike.%${q}%,nomor_pensiun.ilike.%${q}%`);
    if (status) query = query.eq("status_data_ulang", status);
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ data });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal mengambil data" }, { status: e?.message === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function PATCH(req) {
  try {
    await requireAdmin();
    const d = await req.json();
    if (!allowed.includes(d.status)) return NextResponse.json({ error: "Status tidak valid" }, { status: 400 });

    const { data: member, error: memberError } = await supabase
      .from("members")
      .select("id,nama,no_wa,status_data_ulang")
      .eq("id", d.id)
      .maybeSingle();
    if (memberError) throw memberError;
    if (!member) return NextResponse.json({ error: "Anggota tidak ditemukan" }, { status: 404 });

    const { error: updateError } = await supabase
      .from("members")
      .update({ status_data_ulang: d.status })
      .eq("id", d.id);
    if (updateError) throw updateError;

    const { error: historyError } = await supabase.from("data_ulang_history").insert({
      member_id: member.id,
      status_sebelumnya: member.status_data_ulang,
      status_baru: d.status,
    });
    if (historyError) throw historyError;

    let wa = { sent: false };
    if (d.status === "YO" && member.status_data_ulang !== "YO" && member.no_wa) {
      const { sendWhatsApp, dataUlangMessage } = await import("@/lib/whatsapp");
      wa = await sendWhatsApp(member.no_wa, dataUlangMessage(member.nama));
      const { error: logError } = await supabase.from("whatsapp_logs").insert({
        member_id: member.id,
        jenis: "data_ulang_pribadi",
        target: member.no_wa,
        status: wa.sent ? "terkirim" : "gagal",
        response: wa.response || wa.reason || {},
      });
      if (logError) throw logError;
    }

    return NextResponse.json({ success: true, whatsapp: wa });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal memperbarui progres" }, { status: e?.message === "UNAUTHORIZED" ? 401 : 500 });
  }
}
