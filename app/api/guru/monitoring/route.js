import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const ujianSiswa = await prisma.ujianSiswa.findMany({
      where: {
        status: {
          in: ["SEDANG_MENGERJAKAN", "SELESAI"],
        },
      },
      include: {
        siswa: {
          include: {
            user: true,
          },
        },
        sesi: {
          include: {
            mapel: {
              include: {
                soal: true,
              },
            },
          },
        },
        jawaban: true,
      },
    });

    const totalPeserta = ujianSiswa.length;
    const active = ujianSiswa.filter(
      (item) => item.status === "SEDANG_MENGERJAKAN",
    ).length;
    const completed = ujianSiswa.filter(
      (item) => item.status === "SELESAI",
    ).length;

    const students = ujianSiswa.map((item) => {
      const totalSoal = item.sesi.mapel.soal.length || 0;
      const answered = item.jawaban.length;
      return {
        id: item.id,
        nis: item.siswa.nis,
        nama: item.siswa.nama,
        status:
          item.status === "SEDANG_MENGERJAKAN"
            ? "ONLINE"
            : item.status === "SELESAI"
              ? "SELESAI"
              : "OFFLINE",
        progress: `${answered}/${totalSoal}`,
        pelanggaran: 0,
        lastActive:
          item.status === "SEDANG_MENGERJAKAN" ? "Baru saja" : "5 menit lalu",
      };
    });

    const ujianSiswaLogs = ujianSiswa.map((item) => {
      const mapelName = item.sesi?.mapel?.namaMapel || "Mapel tidak diketahui";
      const date = item.status === "SELESAI" ? item.selesai || new Date() : item.mulai || new Date();
      const time = date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      const action = item.status === "SELESAI"
        ? `${item.siswa.nama} telah menyelesaikan ujian ${mapelName}`
        : `${item.siswa.nama} sedang mengerjakan ujian ${mapelName}`;
      return {
        date,
        time: time || "-",
        user: item.siswa.nama,
        action,
        type: item.status === "SELESAI" ? "success" : "info",
      };
    });

    const systemLogs = await prisma.aktivitasLog.findMany({
      take: 5,
      orderBy: {
        waktu: "desc",
      },
      include: {
        user: true,
      },
    });

    const systemActivityLogs = systemLogs.map((log) => ({
      date: log.waktu,
      time: log.waktu.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      user: log.user?.username || "Unknown",
      action: log.aktivitas,
      type: log.aktivitas.toLowerCase().includes("peringatan") ? "danger" : "info",
    }));

    const logs = [...ujianSiswaLogs, ...systemActivityLogs]
      .sort((a, b) => b.date - a.date)
      .map(({ date, ...rest }) => rest);

    return Response.json({
      stats: {
        totalPeserta,
        active,
        completed,
        warnings: systemLogs.filter((log) =>
          log.aktivitas.toLowerCase().includes("peringatan"),
        ).length,
      },
      students,
      logs,
    });
  } catch (error) {
    console.error("Error fetching monitoring data:", error);
    return Response.json(
      { message: "Terjadi kesalahan server" },
      { status: 500 },
    );
  }
}
