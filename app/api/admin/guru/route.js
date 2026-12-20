import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export async function POST(req) {
    try {
        const authHeader = req.headers.get("authorization");
        if (!authHeader) return Response.json({ message: "Akses ditolak" }, { status: 401 });
        const token = authHeader.split(" ")[1];
        jwt.verify(token, process.env.JWT_SECRET || "secret_dev");

        const data = await req.json();

        const existingUser = await prisma.user.findUnique({ where: { username: data.nip } });
        if (existingUser) {
            return Response.json({ message: "NIP ini sudah terdaftar di sistem!" }, { status: 400 });
        }

        const passwordPlain = data.password || "123456";
        const hashedPassword = await bcrypt.hash(passwordPlain, 10);

        const newGuru = await prisma.user.create({
            data: {
                username: data.nip,
                password: hashedPassword,
                role: "GURU",
                guru: {
                    create: {
                        nama: data.nama,
                        nip: data.nip,
                        jk: data.jk,
                        jabatan: data.jabatan,
                        statusPegawai: data.statusPegawai,
                        email: data.email ? data.email : null,
                        mapelUtama: data.mapelName ? data.mapelName : null
                    }
                }
            },
            include: { guru: true }
        });
        // NOTE: Tidak lagi membuat/menautkan entri Mapel saat admin memilih Mata Pelajaran Utama.
        // Pilihan ini hanya disimpan sebagai informasi di `guru.mapelUtama`.

        return Response.json({ success: true, message: "Data guru berhasil ditambahkan!" });
    } catch (error) {
        console.error("Error tambah guru:", error);
        return Response.json({ message: "Terjadi kesalahan server saat menyimpan data" }, { status: 500 });
    }
}

// ... biarkan fungsi GET tetap ada di bawahnya seperti semula

// GET: Ambil semua data guru untuk tabel
export async function GET(req) {
    try {
        const gurus = await prisma.guru.findMany({
            orderBy: { nama: 'asc' },
            include: { 
                user: true,
                mapel: true // <-- TAMBAHAN: Tarik juga data relasi mata pelajaran
            }
        });
        return Response.json({ success: true, data: gurus });
    } catch (error) {
        return Response.json({ message: "Gagal mengambil data" }, { status: 500 });
    }
}