import { prisma } from "@/lib/prisma";
import jwt from "jsonwebtoken";

export async function POST(req) {
    try {
        const authHeader = req.headers.get("authorization");
        if (!authHeader) return Response.json({ message: "Unauthorized" }, { status: 401 });
        
        const token = authHeader.split(" ")[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret_dev");

        const { sesiId, pesan, type } = await req.json();

        const siswa = await prisma.siswa.findUnique({
            where: { userId: decoded.id }
        });

        if (!siswa) return Response.json({ message: "Siswa tidak ditemukan" }, { status: 404 });

        const prefix = type === "warning" ? "Peringatan:" : type === "join" ? "Bergabung:" : "Info:";
        const aktivitas = `${prefix} ${siswa.nama} ${pesan || 'melakukan aksi tidak diketahui'} (Sesi ID: ${sesiId || 'Tidak diketahui'})`;

        await prisma.aktivitasLog.create({
            data: {
                userId: decoded.id,
                aktivitas,
            }
        });

        return Response.json({ success: true, message: "Log tersimpan" });
    } catch (error) {
        console.error("Error saving log:", error);
        return Response.json({ message: "Gagal menyimpan log" }, { status: 500 });
    }
}