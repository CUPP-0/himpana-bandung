import { NextResponse } from "next/server";
import supabase from "@/lib/db";
import { requireAdmin } from "@/lib/auth";

export async function GET(req) {
  try {
    await requireAdmin();
    const year = Number(new URL(req.url).searchParams.get("year") || new Date().getFullYear());
    const [{ data: payments, error: paymentsError }, { data: totalRow, error: totalError }] = await Promise.all([
      supabase
        .from("payments")
        .select("*,members!inner(nama,nomor_anggota,nomor_pensiun)")
        .eq("tahun", year)
        .order("tanggal_bayar", { ascending: false })
        .order("id", { ascending: false }),
      supabase.from("payments").select("nominal").eq("tahun", year).eq("status", "Sudah"),
    ]);
    if (paymentsError) throw paymentsError;
    if (totalError) throw totalError;
    const data = payments.map(({ members, ...payment }) => ({ ...payment, ...members }));
    const total = totalRow.reduce((sum, payment) => sum + Number(payment.nominal), 0);
    return NextResponse.json({ data, total });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Gagal mengambil transaksi" }, { status: e?.message === "UNAUTHORIZED" ? 401 : 500 });
  }
}

export async function POST(req) {
  try {
    await requireAdmin();
    const d = await req.json();
    const tanggal = String(d.tanggal_bayar || "");
    const tanggalValid = /^\d{4}-\d{2}-\d{2}$/.test(tanggal) && !Number.isNaN(Date.parse(tanggal));
    if (!d.member_id || !tanggalValid || Number(d.nominal) <= 0) {
      return NextResponse.json({ error: "Lengkapi anggota, tanggal pembayaran, dan nominal." }, { status: 400 });
    }
    const bulan = Number(tanggal.slice(5, 7));
    const tahun = Number(tanggal.slice(0, 4));
    const { data: payment, error: paymentError } = await supabase
      .from("payments")
      .insert({
        member_id: d.member_id,
        bulan,
        tahun,
        nominal: d.nominal,
        metode: d.metode || "Tunai",
        tanggal_bayar: tanggal,
        status: "Sudah",
        bukti_path: d.bukti_path || null,
        catatan: d.catatan || null,
      })
      .select("id")
      .single();
    if (paymentError) throw paymentError;

    const { data: member, error: memberError } = await supabase
      .from("members")
      .select("nama")
      .eq("id", d.member_id)
      .single();
    if (memberError) throw memberError;

    let wa = { sent: false, reason: "Notifikasi grup tidak diminta." };
    if (d.notify_group) {
      const { data: setting, error: settingError } = await supabase
        .from("whatsapp_settings")
        .select("setting_value")
        .eq("setting_key", "iuran_notification_group")
        .maybeSingle();
      if (settingError) throw settingError;
      const groupId = setting?.setting_value;
      if (!groupId) {
        wa = { sent: false, reason: "Belum ada grup notifikasi iuran yang dipilih." };
      } else {
        const { sendWhatsApp, paymentMessage } = await import("@/lib/whatsapp");
        wa = await sendWhatsApp(groupId, paymentMessage(member.nama, `${bulan} / ${tahun}`));
        const { error: logError } = await supabase.from("whatsapp_logs").insert({
          member_id: d.member_id,
          jenis: "iuran_grup",
          target: groupId,
          status: wa.sent ? "terkirim" : "gagal",
          response: wa.reason || wa.id || {},
        });
        if (logError) throw logError;
      }
    }
    return NextResponse.json({ success: true, id: payment.id, whatsapp: wa });
  } catch (e) {
    console.error(e);
    return NextResponse.json(
      { error: e?.code === "23505" ? "Anggota ini sudah memiliki pembayaran pada bulan dan tahun tersebut." : e?.message === "UNAUTHORIZED" ? "Sesi login berakhir." : "Pembayaran gagal disimpan." },
      { status: e?.message === "UNAUTHORIZED" ? 401 : 500 }
    );
  }
}
