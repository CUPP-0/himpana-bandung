import { NextResponse } from "next/server";
import supabase from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function PATCH(req, { params }) {
  try {
    await requireAdmin();
    const { id } = await params;
    const d = await req.json();
    const tanggal = String(d.tanggal_bayar || "");
    const tanggalValid = /^\d{4}-\d{2}-\d{2}$/.test(tanggal) && !Number.isNaN(Date.parse(tanggal));
    if (!tanggalValid || Number(d.nominal) <= 0) {
      return NextResponse.json({ error: "Tanggal dan nominal wajib diisi dengan benar." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("payments")
      .update({
        bulan: Number(tanggal.slice(5, 7)),
        tahun: Number(tanggal.slice(0, 4)),
        nominal: d.nominal,
        metode: d.metode || "Tunai",
        tanggal_bayar: tanggal,
        ...(d.bukti_path ? { bukti_path: d.bukti_path } : {}),
        catatan: d.catatan || null,
      })
      .eq("id", id)
      .select("id");
    if (error) throw error;
    if (!data.length) return NextResponse.json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e?.code === "23505" ? "Periode pembayaran tersebut sudah digunakan anggota ini." : e?.message === "UNAUTHORIZED" ? "Sesi login berakhir." : "Gagal memperbarui pembayaran." },
      { status: e?.message === "UNAUTHORIZED" ? 401 : 500 }
    );
  }
}
