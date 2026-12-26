import { NextResponse } from "next/server";
import supabase from "@/lib/db";

export async function POST(req) {
  try {
    const d = await req.json();
    const nomor = String(d.nomor || "").trim();
    if (!nomor) {
      return NextResponse.json({ error: "Nomor pensiun atau nomor KTA wajib diisi." }, { status: 400 });
    }

    const [byPension, byKta] = await Promise.all([
      supabase.from("members")
        .select("id,nama,nomor_pensiun,nomor_anggota,status_data_ulang,created_at,updated_at")
        .eq("nomor_pensiun", nomor)
        .limit(1)
        .maybeSingle(),
      supabase.from("members")
        .select("id,nama,nomor_pensiun,nomor_anggota,status_data_ulang,created_at,updated_at")
        .eq("nomor_anggota", nomor)
        .limit(1)
        .maybeSingle(),
    ]);
    if (byPension.error) throw byPension.error;
    if (byKta.error) throw byKta.error;
    const member = byPension.data || byKta.data;
    if (!member) {
      return NextResponse.json({ error: "Data tidak ditemukan. Periksa kembali nomor pensiun atau nomor KTA Anda." }, { status: 404 });
    }

    const { data: history, error: historyError } = await supabase
      .from("data_ulang_history")
      .select("status_sebelumnya,status_baru,catatan,changed_at")
      .eq("member_id", member.id)
      .order("changed_at")
      .order("id");
    if (historyError) throw historyError;

    return NextResponse.json({
      success: true,
      data: {
        nama: member.nama,
        nomor_pensiun: member.nomor_pensiun,
        nomor_anggota: member.nomor_anggota,
        status: member.status_data_ulang,
        created_at: member.created_at,
        updated_at: member.updated_at,
        history,
      },
    });
  } catch (error) {
    console.error("Track data ulang error:", error);
    return NextResponse.json({ error: "Tracking belum dapat dilakukan. Silakan coba kembali." }, { status: 500 });
  }
}
