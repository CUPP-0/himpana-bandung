import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import supabase from "@/lib/db";

export const runtime = "nodejs";

const BUCKET = "payment-proofs";

const CONTENT_TYPES = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};

export async function GET(_req, { params }) {
  try {
    await requireAdmin();

    const { id } = await params;
    const { data: row, error: rowError } = await supabase
      .from("payments")
      .select("bukti_path")
      .eq("id", id)
      .maybeSingle();

    if (rowError) throw rowError;
    if (!row?.bukti_path) {
      return NextResponse.json({ error: "Bukti pembayaran tidak tersedia." }, { status: 404 });
    }

    // bukti_path berisi object path di bucket, bukan nama file lokal.
    const objectPath = String(row.bukti_path).replace(/^\/+/, "");
    if (!objectPath || objectPath.includes("..")) {
      return NextResponse.json({ error: "Lokasi bukti pembayaran tidak valid." }, { status: 400 });
    }

    const { data: file, error: downloadError } = await supabase.storage
      .from(BUCKET)
      .download(objectPath);

    if (downloadError) {
      if (downloadError.message?.toLowerCase().includes("not found")) {
        return NextResponse.json({ error: "File bukti tidak ditemukan di Supabase Storage." }, { status: 404 });
      }
      throw downloadError;
    }

    const bytes = Buffer.from(await file.arrayBuffer());
    const extension = objectPath.slice(objectPath.lastIndexOf(".")).toLowerCase();
    const contentType = CONTENT_TYPES[extension] || "application/octet-stream";

    return new NextResponse(bytes, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
    }
    console.error("Payment proof download error:", error);
    return NextResponse.json({ error: "Gagal membuka bukti pembayaran." }, { status: 500 });
  }
}
