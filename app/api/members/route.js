import { NextResponse } from "next/server";
import supabase from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

function searchValue(value) {
  return value.replace(/[(),\\"']/g, " ").trim();
}

export async function GET(req) {
  try {
    await requireAdmin();
    const u = new URL(req.url);
    const q = searchValue(u.searchParams.get("q") || "");
    const kta = u.searchParams.get("kta") || "";
    const ulang = u.searchParams.get("ulang") || "";
    let query = supabase.from("members").select("*").order("nama").limit(1500);
    if (q) query = query.or(`nama.ilike.%${q}%,nomor_anggota.ilike.%${q}%,no_wa.ilike.%${q}%`);
    if (kta) query = query.eq("status_kta", kta);
    if (ulang) query = query.eq("status_data_ulang", ulang);
    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ data });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Tidak dapat mengambil anggota" }, { status: e?.message === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function POST(req) {
  try {
    await requireAdmin();
    const d = await req.json();
    if (!d.nama?.trim()) return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });
    const { data, error } = await supabase
      .from("members")
      .insert({
        nomor_anggota: d.nomor_anggota || null,
        nama: d.nama.trim(),
        no_wa: d.no_wa || null,
        email: d.email || null,
        status_kta: d.status_kta || "Belum",
        status_data_ulang: d.status_data_ulang || "BLMDU",
      })
      .select("id")
      .single();
    if (error) throw error;
    return NextResponse.json({ success: true, id: data.id });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal menyimpan anggota. Periksa kemungkinan nomor anggota duplikat." }, { status: e?.message === "UNAUTHORIZED" ? 401 : 500 });
  }
}
