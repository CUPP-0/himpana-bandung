import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/auth";
import supabase from "@/lib/db";

export const runtime = "nodejs";

const BUCKET = "payment-proofs";
const MAX_FILE_SIZE = 8 * 1024 * 1024;
const ALLOWED_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

export async function POST(req) {
  try {
    await requireAdmin();

    const form = await req.formData();
    const file = form.get("file");

    if (!file || typeof file.arrayBuffer !== "function" || !ALLOWED_TYPES[file.type]) {
      return NextResponse.json(
        { error: "Bukti harus berupa JPG, PNG, WebP, atau PDF." },
        { status: 400 },
      );
    }

    if (file.size <= 0) {
      return NextResponse.json({ error: "File bukti pembayaran kosong." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "Ukuran bukti maksimal 8 MB." }, { status: 413 });
    }

    const objectPath = `${new Date().getFullYear()}/${randomUUID()}${ALLOWED_TYPES[file.type]}`;
    const bytes = Buffer.from(await file.arrayBuffer());

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(objectPath, bytes, {
        contentType: file.type,
        cacheControl: "3600",
        upsert: false,
      });

    if (error) throw error;

    // Simpan object path ini ke kolom payments.bukti_path.
    return NextResponse.json({ success: true, bukti_path: objectPath });
  } catch (error) {
    console.error("Payment proof upload error:", error);
    const unauthorized = error?.message === "UNAUTHORIZED";
    return NextResponse.json(
      { error: unauthorized ? "Sesi login berakhir." : "Gagal mengunggah bukti pembayaran ke Supabase Storage." },
      { status: unauthorized ? 401 : 500 },
    );
  }
}
