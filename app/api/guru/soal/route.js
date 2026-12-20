import { prisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";

export async function GET(req) {
  try {
    // 1. Cek Token dan Identifikasi Guru
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return Response.json({ message: "Unauthorized" }, { status: 401 });
    }
    
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret_dev");

    // Cari data guru berdasarkan ID dari token JWT
    // Catatan: Jika di database userId tipenya Integer, gunakan parseInt(decoded.id)
    const guru = await prisma.guru.findUnique({ 
      where: { userId: decoded.id } 
    });
    
    if (!guru) {
      return Response.json({ message: "Akses ditolak" }, { status: 403 });
    }

    // Ambil parameter pencarian (search) dari URL
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";

    // 2. Fetch paket mapel yang diajarkan Guru ini, termasuk yang belum ada soal.
    const whereClause = { guruId: guru.id };
    if (search.trim()) {
      whereClause.namaMapel = { contains: search };
    }

    const mapels = await prisma.mapel.findMany({
      where: whereClause,
      include: {
        _count: { select: { soal: true } },
      },
      orderBy: { id: "desc" },
    });

    // 3. Konversi paket mapel menjadi daftar soal untuk tampilan guru
    const formattedSoals = mapels.map((mapel) => ({
      id: mapel.id,
      mapelId: mapel.id,
      mapel: mapel.namaMapel,
      totalSoal: mapel._count.soal,
      tanggal: "-", // Mapel tidak menyimpan createdAt di schema
      status: mapel._count.soal > 0 ? "Aktif" : "Draft",
    }));

    // 4. Kembalikan response sukses ke frontend
    return Response.json({
      message: "Soal retrieved successfully",
      data: formattedSoals,
    });
    
  } catch (error) {
    console.error("Error fetching soal:", error);
    return Response.json({ message: "Terjadi kesalahan server" }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return Response.json({ message: "Unauthorized" }, { status: 401 });
    }
    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret_dev");

    const guru = await prisma.guru.findUnique({ where: { userId: decoded.id } });
    if (!guru) {
      return Response.json({ message: "Akses ditolak" }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = parseInt(searchParams.get("id") || "", 10);
    if (isNaN(id)) {
      return Response.json({ message: "ID paket soal tidak valid" }, { status: 400 });
    }

    const mapel = await prisma.mapel.findUnique({ where: { id } });
    if (!mapel || mapel.guruId !== guru.id) {
      return Response.json({ message: "Paket soal tidak ditemukan atau tidak berada di bawah hak akses Anda" }, { status: 404 });
    }

    await prisma.mapel.delete({ where: { id } });
    return Response.json({ success: true, message: "Paket soal berhasil dihapus" });
  } catch (error) {
    console.error("Error deleting soal:", error);
    return Response.json({ message: "Terjadi kesalahan server saat menghapus paket soal" }, { status: 500 });
  }
}