import { NextResponse } from "next/server";
import supabase from "@/lib/db";

export async function POST(req) {
  try {
    const d = await req.json();
    const areaMap = {
      "3204": "Kabupaten Bandung",
      "3217": "Kabupaten Bandung Barat",
      "3273": "Kota Bandung",
      "3277": "Kota Cimahi",
    };
    const kabupatenId = String(d.kabupaten_id || "");
    const kabupaten = areaMap[kabupatenId];

    if (!kabupaten) {
      return NextResponse.json({ error: "Wilayah kabupaten/kota hanya tersedia untuk area Bandung Raya." }, { status: 400 });
    }

    const required = ["nama_lengkap", "nomor_pensiun", "no_wa", "tanggal_lahir", "alamat_lengkap", "kode_pos", "kecamatan", "kelurahan"];
    for (const key of required) {
      if (!String(d[key] || "").trim()) {
        return NextResponse.json({ error: "Semua kolom bertanda wajib harus diisi." }, { status: 400 });
      }
    }

    if (!/^\d{5}$/.test(String(d.kode_pos))) {
      return NextResponse.json({ error: "Kode pos harus terdiri dari 5 angka." }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.tanggal_lahir))) {
      return NextResponse.json({ error: "Tanggal lahir tidak valid." }, { status: 400 });
    }

    const nama = String(d.nama_lengkap).trim();
    const nomorPensiun = String(d.nomor_pensiun).trim();
    const nomorKta = String(d.nomor_kta || "").trim() || null;
    const noWa = String(d.no_wa).trim();

    if (nomorKta) {
      const { data, error } = await supabase.from("members").select("id").eq("nomor_anggota", nomorKta).limit(1);
      if (error) throw error;
      if (data.length) {
        return NextResponse.json({ error: "Nomor KTA tersebut sudah terdaftar sebagai nomor anggota." }, { status: 409 });
      }
    }

    const { data: existingPensiun, error: pensiunError } = await supabase
      .from("members")
      .select("id")
      .eq("nomor_pensiun", nomorPensiun)
      .limit(1);
    if (pensiunError) throw pensiunError;
    if (existingPensiun.length) {
      return NextResponse.json({ error: "Nomor pensiun tersebut sudah terdaftar." }, { status: 409 });
    }

    const { data: member, error } = await supabase
      .from("members")
      .insert({
        nomor_anggota: nomorKta,
        nama,
        no_wa: noWa,
        email: null,
        status_kta: nomorKta ? "Sudah" : "Belum",
        status_data_ulang: "BLMDU",
        nomor_pensiun: nomorPensiun,
        tanggal_lahir: d.tanggal_lahir,
        alamat_lengkap: String(d.alamat_lengkap).trim(),
        kode_pos: String(d.kode_pos).trim(),
        kabupaten_id: kabupatenId,
        kabupaten,
        kecamatan_id: d.kecamatan_id ? String(d.kecamatan_id) : null,
        kecamatan: String(d.kecamatan).trim(),
        kelurahan_id: d.kelurahan_id ? String(d.kelurahan_id) : null,
        kelurahan: String(d.kelurahan).trim(),
      })
      .select("id")
      .single();
    if (error) throw error;

    return NextResponse.json({
      success: true,
      member_id: member.id,
      message: "Pendaftaran berhasil. Data Anda sudah tersimpan sebagai anggota HIMPANA Cabang Bandung dengan status BLMDU.",
    }, { status: 201 });
  } catch (error) {
    console.error("Register member error:", error);
    if (error?.code === "23505") {
      return NextResponse.json({ error: "Nomor KTA atau nomor pensiun tersebut sudah terdaftar." }, { status: 409 });
    }
    return NextResponse.json({ error: "Pendaftaran belum dapat disimpan. Silakan coba kembali." }, { status: 500 });
  }
}
