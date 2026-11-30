/*
 * Konfigurasi Kantor AI Bekhu Gatua.
 * AMAN untuk repository publik: file ini TIDAK berisi URL webhook, ID scenario, API key, atau kredensial.
 * URL webhook dimasukkan pengguna lewat menu Pengaturan dan hanya disimpan di localStorage browser itu sendiri.
 *
 * "catatan" = catatan hasil pemeriksaan di Make.com pada tanggal yang tertulis. Itu bukan status langsung
 * dan tidak mengubah status koneksi dashboard. Status koneksi dashboard hanya berubah setelah uji nyata dari browser.
 */
window.BEKHU_CONFIG = {
  versi: "1.0.0",
  zona: "Asia/Jayapura",
  batasWaktuDetik: 120,
  agen: [
    {
      id: "CORDINS", nama: "CORDINS", peran: "Koordinator",
      deskripsi: "Mengatur pembagian tugas antar agen.",
      peranKantor: "rencana",
      catatan: { tingkat: "belum", tanggal: "29 Nov 2026", teks: "Scenario ada di Make (tipe sesuai permintaan, bukan webhook). Belum diuji ujung ke ujung dan belum terhubung ke agen lain." }
    },
    {
      id: "FLOWER", nama: "FLOWER", peran: "Riset & Strategi",
      deskripsi: "Meriset informasi dan peluang, memakai alat RSS.",
      peranKantor: "riset",
      catatan: { tingkat: "ok", tanggal: "29 Nov 2026", teks: "Menjawab dengan benar saat dipanggil dari PINTA (3 kali) dan dari gerbang KANTOR. Field masukan: pertanyaan. Saat pemeriksaan terakhir, FLOWER dinonaktifkan karena batas 2 scenario aktif di paket Make Free. Respons FLOWER belum membawa header CORS, jadi tidak bisa dipanggil langsung dari browser." }
    },
    {
      id: "PINTA", nama: "PINTA", peran: "Perencana & Pelaksana",
      deskripsi: "Menyusun rencana kerja lalu meneruskannya ke FLOWER.",
      peranKantor: "rencana",
      catatan: { tingkat: "ok", tanggal: "29 Nov 2026", teks: "Versi baru (webhook, agen, HTTP ke FLOWER, respons) sukses 3 kali sampai FLOWER. Respons membawa header CORS, jadi cocok dipanggil dari browser. Saat pemeriksaan terakhir statusnya nonaktif di Make." }
    },
    {
      id: "KITTY", nama: "KITTY", peran: "Kreatif & Produksi",
      deskripsi: "Ide, naskah, caption, dan materi konten.",
      peranKantor: "konten",
      catatan: { tingkat: "belum", tanggal: "29 Nov 2026", teks: "Scenario lama (webhook, agen) ada di Make tanpa respons keluar. Belum diuji ujung ke ujung. Fungsi konten sudah terbukti lewat gerbang KANTOR, bukan lewat scenario KITTY." }
    },
    {
      id: "WINCAH", nama: "WINCAH", peran: "Integrasi & Pemasaran",
      deskripsi: "Menghubungkan alur dan membantu pemasaran.",
      peranKantor: "pemasaran",
      catatan: { tingkat: "belum", tanggal: "29 Nov 2026", teks: "Scenario lama (webhook, agen, respons) ada di Make. Belum diuji ujung ke ujung. Fungsi pemasaran sudah terbukti lewat gerbang KANTOR, bukan lewat scenario WINCAH." }
    }
  ],
  /* Baris Status Sistem sesuai gambar referensi. "agen" menunjuk agen yang menentukan status dashboard-nya. */
  statusBaris: [
    { nama: "Webhook (Penerima Pesan)", agen: "*" },
    { nama: "AI Agent (Otak AI)", agen: "*" },
    { nama: "Agen Riset Tren", agen: "FLOWER" },
    { nama: "Agen Ide Konten", agen: "KITTY" },
    { nama: "Agen Produksi Konten", agen: "KITTY" },
    { nama: "Agen Publikasi (TikTok, Shopee)", agen: null, belumDibuat: true },
    { nama: "Agen Analisis & Laporan", agen: "WINCAH" }
  ],
  /* Contoh dari gambar referensi. Hanya tampil bila "Mode demo" dinyalakan, selalu diberi label DEMO. */
  demo: {
    aktivitas: [
      ["10:21", "Pesan masuk: \"Ide konten fashion pria?\""],
      ["10:22", "Agen Riset: Tren & produk terlaris ditemukan"],
      ["10:23", "Agen Konten: 5 konsep video + prompt siap"],
      ["10:24", "Agen Publikasi: Dijadwalkan (07:00, 10:00, 13:00, 16:30, 19:30)"]
    ],
    output: ["Video promo AI (10s, 9:16)", "Caption + Hashtag", "Jadwal posting: 16:30 WIT", "Produk affiliate: Polo Pria"],
    kinerja: [["Konten Diproduksi", "5 / hari"], ["Posting Otomatis", "5 / hari"], ["Produk Affiliate Aktif", "12"], ["Riset Tren Hari Ini", "3 topik"], ["Laporan Otomatis Harian", "Aktif"]]
  },
  laporanHarian: { jadwal: "Setiap hari 07:00 WIT", catatan: "Scenario terjadwal di Make. Uji manual sukses 29 Nov 2026. Eksekusi terjadwal pertama belum terbukti. Hasilnya tidak dibaca oleh dashboard ini." }
};
