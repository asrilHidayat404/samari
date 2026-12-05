export type AcademicYear = {
    id: string;
    kode: string;
    tahunAjaran: string;
    semester: 'Ganjil' | 'Genap';
    tanggalMulai: string;
    tanggalSelesai: string;
    kurikulum: 'Kurikulum Merdeka' | 'K13';
    status: 'Aktif' | 'Selesai' | 'Akan Datang';
};

export type Student = {
    id: string;
    nis: string;
    nisn: string;
    nama: string;
    jenisKelamin: 'L' | 'P';
    kelas: string;
    angkatan: string;
    waliMurid: string;
    noHpWali: string;
    alamat: string;
    status: 'Aktif' | 'Pindah' | 'Alumni' | 'Cuti';
};

export type StaffMember = {
    id: string;
    nip: string;
    nama: string;
    kategori: 'Guru' | 'Tendik';
    jabatan: string;
    mapelAmpuan: string;
    statusKepegawaian: 'PNS' | 'PPPK' | 'GTY' | 'Honorer';
    noHp: string;
    email: string;
    status: 'Aktif' | 'Cuti' | 'Nonaktif';
};

export type SchoolClass = {
    id: string;
    kode: string;
    nama: string;
    tingkat: 'X' | 'XI' | 'XII';
    jurusan: 'IPA' | 'IPS' | 'Umum';
    waliKelas: string;
    ruangan: string;
    kapasitas: number;
    jumlahSiswa: number;
};

export type Subject = {
    id: string;
    kode: string;
    nama: string;
    kelompok: 'Wajib' | 'Peminatan' | 'Muatan Lokal';
    tingkat: string;
    kkm: number;
    jamPerMinggu: number;
    koordinator: string;
};

export type Room = {
    id: string;
    kode: string;
    nama: string;
    jenis: 'Ruang Kelas' | 'Laboratorium' | 'Perpustakaan' | 'Aula' | 'Kantor';
    gedung: string;
    kapasitas: number;
    kondisi: 'Baik' | 'Perlu Perbaikan' | 'Rusak Berat';
    status: 'Digunakan' | 'Tersedia' | 'Perawatan';
};

export type PpdbApplicant = {
    id: string;
    noPendaftaran: string;
    nama: string;
    asalSekolah: string;
    jalur: 'Zonasi' | 'Prestasi' | 'Afirmasi' | 'Perpindahan';
    pilihanJurusan: 'IPA' | 'IPS';
    nilaiRataRata: number;
    tanggalDaftar: string;
    noHpOrtu: string;
    berkasLengkap: boolean;
    status:
        | 'Menunggu Verifikasi'
        | 'Terverifikasi'
        | 'Diterima'
        | 'Cadangan'
        | 'Ditolak';
};

export type SchoolLetter = {
    id: string;
    nomorSurat: string;
    jenis: 'Surat Masuk' | 'Surat Keluar';
    perihal: string;
    pihakTerkait: string;
    kategori:
        | 'Dinas'
        | 'Undangan'
        | 'Keterangan Siswa'
        | 'Keputusan'
        | 'Lainnya';
    tanggalSurat: string;
    status: 'Baru' | 'Diproses' | 'Terkirim' | 'Diarsipkan';
};

export type TuitionBill = {
    id: string;
    kodeTagihan: string;
    nis: string;
    namaSiswa: string;
    kelas: string;
    jenisPembayaran:
        | 'SPP Bulanan'
        | 'Uang Praktikum'
        | 'Seragam'
        | 'Kegiatan OSIS';
    periode: string;
    nominal: number;
    jatuhTempo: string;
    tanggalBayar: string;
    metode: 'Transfer Bank' | 'Virtual Account' | 'Tunai' | '-';
    status: 'Lunas' | 'Belum Lunas' | 'Menunggu Verifikasi';
};

export type AttendanceRecord = {
    id: string;
    tanggal: string;
    nis: string;
    namaSiswa: string;
    kelas: string;
    status: 'Hadir' | 'Izin' | 'Sakit' | 'Alpa';
    jamMasuk: string;
    keterangan: string;
};

export type ScheduleItem = {
    id: string;
    hari: 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat';
    jamKe: string;
    waktu: string;
    kelas: string;
    mataPelajaran: string;
    guru: string;
    ruangan: string;
};

export const initialAcademicYears: AcademicYear[] = [
    {
        id: 'ta-1',
        kode: '2026-1',
        tahunAjaran: '2026/2027',
        semester: 'Ganjil',
        tanggalMulai: '2026-07-13',
        tanggalSelesai: '2026-12-19',
        kurikulum: 'Kurikulum Merdeka',
        status: 'Aktif',
    },
    {
        id: 'ta-2',
        kode: '2026-2',
        tahunAjaran: '2026/2027',
        semester: 'Genap',
        tanggalMulai: '2027-01-04',
        tanggalSelesai: '2027-06-18',
        kurikulum: 'Kurikulum Merdeka',
        status: 'Akan Datang',
    },
    {
        id: 'ta-3',
        kode: '2025-2',
        tahunAjaran: '2025/2026',
        semester: 'Genap',
        tanggalMulai: '2026-01-05',
        tanggalSelesai: '2026-06-20',
        kurikulum: 'Kurikulum Merdeka',
        status: 'Selesai',
    },
    {
        id: 'ta-4',
        kode: '2025-1',
        tahunAjaran: '2025/2026',
        semester: 'Ganjil',
        tanggalMulai: '2025-07-14',
        tanggalSelesai: '2025-12-20',
        kurikulum: 'Kurikulum Merdeka',
        status: 'Selesai',
    },
    {
        id: 'ta-5',
        kode: '2024-2',
        tahunAjaran: '2024/2025',
        semester: 'Genap',
        tanggalMulai: '2025-01-06',
        tanggalSelesai: '2025-06-21',
        kurikulum: 'K13',
        status: 'Selesai',
    },
];

export const initialStudents: Student[] = [
    {
        id: 'std-1',
        nis: '20261001',
        nisn: '0098451201',
        nama: 'Ahmad Fauzan Pratama',
        jenisKelamin: 'L',
        kelas: 'X IPA 1',
        angkatan: '2026',
        waliMurid: 'Budi Pratama',
        noHpWali: '0812-3456-7890',
        alamat: 'Jl. Merdeka No. 14, Bandung',
        status: 'Aktif',
    },
    {
        id: 'std-2',
        nis: '20261002',
        nisn: '0098451202',
        nama: 'Siti Aisyah Rahmawati',
        jenisKelamin: 'P',
        kelas: 'X IPA 1',
        angkatan: '2026',
        waliMurid: 'Hendra Wijaya',
        noHpWali: '0813-2233-4455',
        alamat: 'Jl. Diponegoro No. 27, Bandung',
        status: 'Aktif',
    },
    {
        id: 'std-3',
        nis: '20261003',
        nisn: '0098451203',
        nama: 'Muhammad Rizky Aditya',
        jenisKelamin: 'L',
        kelas: 'X IPA 2',
        angkatan: '2026',
        waliMurid: 'Suryanto',
        noHpWali: '0856-7788-9900',
        alamat: 'Komplek Griya Asri Blok B4',
        status: 'Aktif',
    },
    {
        id: 'std-4',
        nis: '20251014',
        nisn: '0087342114',
        nama: 'Nadia Putri Maharani',
        jenisKelamin: 'P',
        kelas: 'XI IPA 1',
        angkatan: '2025',
        waliMurid: 'Dedi Kurniawan',
        noHpWali: '0819-0011-2233',
        alamat: 'Jl. Asia Afrika No. 89, Bandung',
        status: 'Aktif',
    },
    {
        id: 'std-5',
        nis: '20251015',
        nisn: '0087342115',
        nama: 'Bagas Saputra',
        jenisKelamin: 'L',
        kelas: 'XI IPS 1',
        angkatan: '2025',
        waliMurid: 'Slamet Riyadi',
        noHpWali: '0821-4455-6677',
        alamat: 'Jl. Pajajaran No. 5, Bandung',
        status: 'Aktif',
    },
    {
        id: 'std-6',
        nis: '20241008',
        nisn: '0076231908',
        nama: 'Citra Dewi Lestari',
        jenisKelamin: 'P',
        kelas: 'XII IPA 1',
        angkatan: '2024',
        waliMurid: 'Agus Santoso',
        noHpWali: '0811-9988-7766',
        alamat: 'Jl. Soekarno Hatta No. 112',
        status: 'Aktif',
    },
    {
        id: 'std-7',
        nis: '20241009',
        nisn: '0076231909',
        nama: 'Dimas Arya Nugroho',
        jenisKelamin: 'L',
        kelas: 'XII IPS 1',
        angkatan: '2024',
        waliMurid: 'Eko Nugroho',
        noHpWali: '0878-1122-3344',
        alamat: 'Jl. Buah Batu No. 41',
        status: 'Cuti',
    },
    {
        id: 'std-8',
        nis: '20251016',
        nisn: '0087342116',
        nama: 'Putri Salsabila Az-Zahra',
        jenisKelamin: 'P',
        kelas: 'XI IPA 1',
        angkatan: '2025',
        waliMurid: 'Faisal Rahman',
        noHpWali: '0812-8877-6655',
        alamat: 'Jl. Setiabudi No. 63',
        status: 'Aktif',
    },
    {
        id: 'std-9',
        nis: '20231021',
        nisn: '0065123421',
        nama: 'Raka Pratama Putra',
        jenisKelamin: 'L',
        kelas: 'XII IPA 1',
        angkatan: '2023',
        waliMurid: 'Yudianto',
        noHpWali: '0852-3344-5566',
        alamat: 'Jl. Antapani No. 19',
        status: 'Alumni',
    },
    {
        id: 'std-10',
        nis: '20261004',
        nisn: '0098451204',
        nama: 'Zahra Khairunnisa',
        jenisKelamin: 'P',
        kelas: 'X IPS 1',
        angkatan: '2026',
        waliMurid: 'H. Ridwan Kamiluddin',
        noHpWali: '0815-6677-8899',
        alamat: 'Jl. Dago Pakar Barat No. 8',
        status: 'Pindah',
    },
];

export const initialStaff: StaffMember[] = [
    {
        id: 'stf-1',
        nip: '197804122005011002',
        nama: 'Drs. Hendra Gunawan, M.Pd.',
        kategori: 'Guru',
        jabatan: 'Kepala Sekolah',
        mapelAmpuan: 'Pendidikan Pancasila',
        statusKepegawaian: 'PNS',
        noHp: '0812-1000-2001',
        email: 'hendra.gunawan@samari.sch.id',
        status: 'Aktif',
    },
    {
        id: 'stf-2',
        nip: '198506152010012008',
        nama: 'Sri Wahyuni, S.Pd., M.Si.',
        kategori: 'Guru',
        jabatan: 'Wakil Kepala Kurikulum',
        mapelAmpuan: 'Matematika',
        statusKepegawaian: 'PNS',
        noHp: '0812-1000-2002',
        email: 'sri.wahyuni@samari.sch.id',
        status: 'Aktif',
    },
    {
        id: 'stf-3',
        nip: '198903212019031004',
        nama: 'Rizki Ramadhan, S.Pd.',
        kategori: 'Guru',
        jabatan: 'Wali Kelas X IPA 1',
        mapelAmpuan: 'Fisika',
        statusKepegawaian: 'PPPK',
        noHp: '0813-1000-2003',
        email: 'rizki.ramadhan@samari.sch.id',
        status: 'Aktif',
    },
    {
        id: 'stf-4',
        nip: '199211052022022001',
        nama: 'Dewi Anggraini, S.S.',
        kategori: 'Guru',
        jabatan: 'Wali Kelas XI IPA 1',
        mapelAmpuan: 'Bahasa Inggris',
        statusKepegawaian: 'PPPK',
        noHp: '0815-1000-2004',
        email: 'dewi.anggraini@samari.sch.id',
        status: 'Aktif',
    },
    {
        id: 'stf-5',
        nip: '199502140000001012',
        nama: 'Fajar Nugraha, S.Kom.',
        kategori: 'Guru',
        jabatan: 'Pembina Ekstrakurikuler IT',
        mapelAmpuan: 'Informatika',
        statusKepegawaian: 'GTY',
        noHp: '0856-1000-2005',
        email: 'fajar.nugraha@samari.sch.id',
        status: 'Aktif',
    },
    {
        id: 'stf-6',
        nip: '198109182008011005',
        nama: 'Bambang Sudjatmiko, S.E.',
        kategori: 'Tendik',
        jabatan: 'Kepala Tata Usaha',
        mapelAmpuan: '-',
        statusKepegawaian: 'PNS',
        noHp: '0811-1000-2006',
        email: 'tu.bambang@samari.sch.id',
        status: 'Aktif',
    },
    {
        id: 'stf-7',
        nip: '199408120000002019',
        nama: 'Lina Marlina, A.Md.',
        kategori: 'Tendik',
        jabatan: 'Staf Keuangan & SPP',
        mapelAmpuan: '-',
        statusKepegawaian: 'Honorer',
        noHp: '0878-1000-2007',
        email: 'lina.keuangan@samari.sch.id',
        status: 'Aktif',
    },
    {
        id: 'stf-8',
        nip: '199004252018012003',
        nama: 'Ratna Sari, S.Pd.',
        kategori: 'Guru',
        jabatan: 'Guru BK',
        mapelAmpuan: 'Bimbingan Konseling',
        statusKepegawaian: 'PNS',
        noHp: '0821-1000-2008',
        email: 'ratna.bk@samari.sch.id',
        status: 'Cuti',
    },
];

export const initialClasses: SchoolClass[] = [
    {
        id: 'cls-1',
        kode: 'X-IPA-1',
        nama: 'X IPA 1',
        tingkat: 'X',
        jurusan: 'IPA',
        waliKelas: 'Rizki Ramadhan, S.Pd.',
        ruangan: 'R-101',
        kapasitas: 36,
        jumlahSiswa: 34,
    },
    {
        id: 'cls-2',
        kode: 'X-IPA-2',
        nama: 'X IPA 2',
        tingkat: 'X',
        jurusan: 'IPA',
        waliKelas: 'Fajar Nugraha, S.Kom.',
        ruangan: 'R-102',
        kapasitas: 36,
        jumlahSiswa: 33,
    },
    {
        id: 'cls-3',
        kode: 'X-IPS-1',
        nama: 'X IPS 1',
        tingkat: 'X',
        jurusan: 'IPS',
        waliKelas: 'Ratna Sari, S.Pd.',
        ruangan: 'R-103',
        kapasitas: 36,
        jumlahSiswa: 32,
    },
    {
        id: 'cls-4',
        kode: 'XI-IPA-1',
        nama: 'XI IPA 1',
        tingkat: 'XI',
        jurusan: 'IPA',
        waliKelas: 'Dewi Anggraini, S.S.',
        ruangan: 'R-201',
        kapasitas: 36,
        jumlahSiswa: 35,
    },
    {
        id: 'cls-5',
        kode: 'XI-IPS-1',
        nama: 'XI IPS 1',
        tingkat: 'XI',
        jurusan: 'IPS',
        waliKelas: 'Sri Wahyuni, S.Pd., M.Si.',
        ruangan: 'R-202',
        kapasitas: 36,
        jumlahSiswa: 31,
    },
    {
        id: 'cls-6',
        kode: 'XII-IPA-1',
        nama: 'XII IPA 1',
        tingkat: 'XII',
        jurusan: 'IPA',
        waliKelas: 'Drs. Hendra Gunawan, M.Pd.',
        ruangan: 'R-301',
        kapasitas: 34,
        jumlahSiswa: 34,
    },
    {
        id: 'cls-7',
        kode: 'XII-IPS-1',
        nama: 'XII IPS 1',
        tingkat: 'XII',
        jurusan: 'IPS',
        waliKelas: 'Dewi Anggraini, S.S.',
        ruangan: 'R-302',
        kapasitas: 34,
        jumlahSiswa: 30,
    },
];

export const initialSubjects: Subject[] = [
    {
        id: 'sub-1',
        kode: 'MTK-W',
        nama: 'Matematika Wajib',
        kelompok: 'Wajib',
        tingkat: 'X, XI, XII',
        kkm: 75,
        jamPerMinggu: 4,
        koordinator: 'Sri Wahyuni, S.Pd., M.Si.',
    },
    {
        id: 'sub-2',
        kode: 'BIN-W',
        nama: 'Bahasa Indonesia',
        kelompok: 'Wajib',
        tingkat: 'X, XI, XII',
        kkm: 78,
        jamPerMinggu: 4,
        koordinator: 'Dewi Anggraini, S.S.',
    },
    {
        id: 'sub-3',
        kode: 'BIG-W',
        nama: 'Bahasa Inggris',
        kelompok: 'Wajib',
        tingkat: 'X, XI, XII',
        kkm: 76,
        jamPerMinggu: 3,
        koordinator: 'Dewi Anggraini, S.S.',
    },
    {
        id: 'sub-4',
        kode: 'FIS-P',
        nama: 'Fisika',
        kelompok: 'Peminatan',
        tingkat: 'X, XI, XII (IPA)',
        kkm: 75,
        jamPerMinggu: 4,
        koordinator: 'Rizki Ramadhan, S.Pd.',
    },
    {
        id: 'sub-5',
        kode: 'KIM-P',
        nama: 'Kimia',
        kelompok: 'Peminatan',
        tingkat: 'X, XI, XII (IPA)',
        kkm: 75,
        jamPerMinggu: 3,
        koordinator: 'Rizki Ramadhan, S.Pd.',
    },
    {
        id: 'sub-6',
        kode: 'EKO-P',
        nama: 'Ekonomi',
        kelompok: 'Peminatan',
        tingkat: 'X, XI, XII (IPS)',
        kkm: 76,
        jamPerMinggu: 4,
        koordinator: 'Sri Wahyuni, S.Pd., M.Si.',
    },
    {
        id: 'sub-7',
        kode: 'INF-W',
        nama: 'Informatika',
        kelompok: 'Wajib',
        tingkat: 'X, XI',
        kkm: 78,
        jamPerMinggu: 2,
        koordinator: 'Fajar Nugraha, S.Kom.',
    },
    {
        id: 'sub-8',
        kode: 'BSU-M',
        nama: 'Bahasa Sunda',
        kelompok: 'Muatan Lokal',
        tingkat: 'X, XI, XII',
        kkm: 75,
        jamPerMinggu: 2,
        koordinator: 'Drs. Hendra Gunawan, M.Pd.',
    },
];

export const initialRooms: Room[] = [
    {
        id: 'rm-1',
        kode: 'R-101',
        nama: 'Ruang Kelas X IPA 1',
        jenis: 'Ruang Kelas',
        gedung: 'Gedung A Lt. 1',
        kapasitas: 36,
        kondisi: 'Baik',
        status: 'Digunakan',
    },
    {
        id: 'rm-2',
        kode: 'R-102',
        nama: 'Ruang Kelas X IPA 2',
        jenis: 'Ruang Kelas',
        gedung: 'Gedung A Lt. 1',
        kapasitas: 36,
        kondisi: 'Baik',
        status: 'Digunakan',
    },
    {
        id: 'rm-3',
        kode: 'R-201',
        nama: 'Ruang Kelas XI IPA 1',
        jenis: 'Ruang Kelas',
        gedung: 'Gedung A Lt. 2',
        kapasitas: 36,
        kondisi: 'Baik',
        status: 'Digunakan',
    },
    {
        id: 'rm-4',
        kode: 'LAB-KOM-1',
        nama: 'Laboratorium Komputer 1',
        jenis: 'Laboratorium',
        gedung: 'Gedung B Lt. 1',
        kapasitas: 40,
        kondisi: 'Baik',
        status: 'Digunakan',
    },
    {
        id: 'rm-5',
        kode: 'LAB-IPA',
        nama: 'Laboratorium Fisika & Kimia',
        jenis: 'Laboratorium',
        gedung: 'Gedung B Lt. 2',
        kapasitas: 32,
        kondisi: 'Perlu Perbaikan',
        status: 'Perawatan',
    },
    {
        id: 'rm-6',
        kode: 'PERPUS',
        nama: 'Perpustakaan Utama Ki Hajar',
        jenis: 'Perpustakaan',
        gedung: 'Gedung C Lt. 1',
        kapasitas: 60,
        kondisi: 'Baik',
        status: 'Tersedia',
    },
    {
        id: 'rm-7',
        kode: 'AULA-UTAMA',
        nama: 'Aula Serbaguna Samari',
        jenis: 'Aula',
        gedung: 'Gedung Utama',
        kapasitas: 250,
        kondisi: 'Baik',
        status: 'Tersedia',
    },
    {
        id: 'rm-8',
        kode: 'KTR-TU',
        nama: 'Ruang Tata Usaha & Layanan',
        jenis: 'Kantor',
        gedung: 'Gedung Utama Lt. 1',
        kapasitas: 15,
        kondisi: 'Baik',
        status: 'Digunakan',
    },
];

export const initialPpdbApplicants: PpdbApplicant[] = [
    {
        id: 'ppdb-1',
        noPendaftaran: 'PPDB-2026-001',
        nama: 'Alya Nabila Putri',
        asalSekolah: 'SMPN 2 Bandung',
        jalur: 'Prestasi',
        pilihanJurusan: 'IPA',
        nilaiRataRata: 92.4,
        tanggalDaftar: '2026-06-15',
        noHpOrtu: '0812-9001-1101',
        berkasLengkap: true,
        status: 'Diterima',
    },
    {
        id: 'ppdb-2',
        noPendaftaran: 'PPDB-2026-002',
        nama: 'Bima Sakti Wicaksono',
        asalSekolah: 'SMPN 5 Bandung',
        jalur: 'Zonasi',
        pilihanJurusan: 'IPA',
        nilaiRataRata: 86.5,
        tanggalDaftar: '2026-06-15',
        noHpOrtu: '0813-9001-1102',
        berkasLengkap: true,
        status: 'Terverifikasi',
    },
    {
        id: 'ppdb-3',
        noPendaftaran: 'PPDB-2026-003',
        nama: 'Clara Monica Wijaya',
        asalSekolah: 'SMP Santo Aloysius',
        jalur: 'Prestasi',
        pilihanJurusan: 'IPS',
        nilaiRataRata: 90.1,
        tanggalDaftar: '2026-06-16',
        noHpOrtu: '0815-9001-1103',
        berkasLengkap: true,
        status: 'Diterima',
    },
    {
        id: 'ppdb-4',
        noPendaftaran: 'PPDB-2026-004',
        nama: 'Daffa Alamsyah',
        asalSekolah: 'MTsN 1 Bandung',
        jalur: 'Afirmasi',
        pilihanJurusan: 'IPS',
        nilaiRataRata: 82.0,
        tanggalDaftar: '2026-06-16',
        noHpOrtu: '0856-9001-1104',
        berkasLengkap: false,
        status: 'Menunggu Verifikasi',
    },
    {
        id: 'ppdb-5',
        noPendaftaran: 'PPDB-2026-005',
        nama: 'Elsa Novita Sari',
        asalSekolah: 'SMPN 14 Bandung',
        jalur: 'Zonasi',
        pilihanJurusan: 'IPA',
        nilaiRataRata: 84.8,
        tanggalDaftar: '2026-06-17',
        noHpOrtu: '0819-9001-1105',
        berkasLengkap: true,
        status: 'Cadangan',
    },
    {
        id: 'ppdb-6',
        noPendaftaran: 'PPDB-2026-006',
        nama: 'Farhan Hakim',
        asalSekolah: 'SMPN 1 Cimahi',
        jalur: 'Perpindahan',
        pilihanJurusan: 'IPA',
        nilaiRataRata: 88.2,
        tanggalDaftar: '2026-06-18',
        noHpOrtu: '0821-9001-1106',
        berkasLengkap: true,
        status: 'Menunggu Verifikasi',
    },
    {
        id: 'ppdb-7',
        noPendaftaran: 'PPDB-2026-007',
        nama: 'Gita Permata Indah',
        asalSekolah: 'SMPN 9 Bandung',
        jalur: 'Zonasi',
        pilihanJurusan: 'IPS',
        nilaiRataRata: 76.5,
        tanggalDaftar: '2026-06-19',
        noHpOrtu: '0878-9001-1107',
        berkasLengkap: false,
        status: 'Ditolak',
    },
];

export const initialLetters: SchoolLetter[] = [
    {
        id: 'srt-1',
        nomorSurat: '421.3/104/DISDIK/2026',
        jenis: 'Surat Masuk',
        perihal: 'Edaran Kalender Pendidikan Tahun Ajaran 2026/2027',
        pihakTerkait: 'Dinas Pendidikan Provinsi Jawa Barat',
        kategori: 'Dinas',
        tanggalSurat: '2026-11-18',
        status: 'Diarsipkan',
    },
    {
        id: 'srt-2',
        nomorSurat: '088/SM-SAMARI/XI/2026',
        jenis: 'Surat Keluar',
        perihal: 'Undangan Rapat Komite & Wali Murid Semester Ganjil',
        pihakTerkait: 'Seluruh Orang Tua / Wali Siswa',
        kategori: 'Undangan',
        tanggalSurat: '2026-11-22',
        status: 'Terkirim',
    },
    {
        id: 'srt-3',
        nomorSurat: '089/SM-SAMARI/XI/2026',
        jenis: 'Surat Keluar',
        perihal: 'Surat Keterangan Aktif Siswa a.n. Nadia Putri Maharani',
        pihakTerkait: 'Panitia Olimpiade Sains Nasional',
        kategori: 'Keterangan Siswa',
        tanggalSurat: '2026-11-25',
        status: 'Diproses',
    },
    {
        id: 'srt-4',
        nomorSurat: '112/OSN-KAB/XI/2026',
        jenis: 'Surat Masuk',
        perihal: 'Pemberitahuan Jadwal Seleksi Tingkat Kota',
        pihakTerkait: 'MKKS SMA Kota Bandung',
        kategori: 'Undangan',
        tanggalSurat: '2026-11-26',
        status: 'Baru',
    },
    {
        id: 'srt-5',
        nomorSurat: '090/SM-SAMARI/XI/2026',
        jenis: 'Surat Keluar',
        perihal: 'SK Pembagian Tugas Mengajar Semester Ganjil 2026/2027',
        pihakTerkait: 'Internal Dewan Guru',
        kategori: 'Keputusan',
        tanggalSurat: '2026-11-28',
        status: 'Terkirim',
    },
];

export const initialTuitionBills: TuitionBill[] = [
    {
        id: 'spp-1',
        kodeTagihan: 'INV-202611-001',
        nis: '20261001',
        namaSiswa: 'Ahmad Fauzan Pratama',
        kelas: 'X IPA 1',
        jenisPembayaran: 'SPP Bulanan',
        periode: 'November 2026',
        nominal: 450000,
        jatuhTempo: '2026-11-10',
        tanggalBayar: '2026-11-06',
        metode: 'Virtual Account',
        status: 'Lunas',
    },
    {
        id: 'spp-2',
        kodeTagihan: 'INV-202611-002',
        nis: '20261002',
        namaSiswa: 'Siti Aisyah Rahmawati',
        kelas: 'X IPA 1',
        jenisPembayaran: 'SPP Bulanan',
        periode: 'November 2026',
        nominal: 450000,
        jatuhTempo: '2026-11-10',
        tanggalBayar: '2026-11-09',
        metode: 'Transfer Bank',
        status: 'Lunas',
    },
    {
        id: 'spp-3',
        kodeTagihan: 'INV-202611-003',
        nis: '20261003',
        namaSiswa: 'Muhammad Rizky Aditya',
        kelas: 'X IPA 2',
        jenisPembayaran: 'SPP Bulanan',
        periode: 'November 2026',
        nominal: 450000,
        jatuhTempo: '2026-11-10',
        tanggalBayar: '-',
        metode: '-',
        status: 'Belum Lunas',
    },
    {
        id: 'spp-4',
        kodeTagihan: 'INV-202611-004',
        nis: '20251014',
        namaSiswa: 'Nadia Putri Maharani',
        kelas: 'XI IPA 1',
        jenisPembayaran: 'Uang Praktikum',
        periode: 'Semester Ganjil',
        nominal: 300000,
        jatuhTempo: '2026-11-20',
        tanggalBayar: '2026-11-28',
        metode: 'Transfer Bank',
        status: 'Menunggu Verifikasi',
    },
    {
        id: 'spp-5',
        kodeTagihan: 'INV-202611-005',
        nis: '20251015',
        namaSiswa: 'Bagas Saputra',
        kelas: 'XI IPS 1',
        jenisPembayaran: 'SPP Bulanan',
        periode: 'November 2026',
        nominal: 450000,
        jatuhTempo: '2026-11-10',
        tanggalBayar: '2026-11-08',
        metode: 'Tunai',
        status: 'Lunas',
    },
    {
        id: 'spp-6',
        kodeTagihan: 'INV-202611-006',
        nis: '20241008',
        namaSiswa: 'Citra Dewi Lestari',
        kelas: 'XII IPA 1',
        jenisPembayaran: 'SPP Bulanan',
        periode: 'November 2026',
        nominal: 500000,
        jatuhTempo: '2026-11-10',
        tanggalBayar: '2026-11-05',
        metode: 'Virtual Account',
        status: 'Lunas',
    },
    {
        id: 'spp-7',
        kodeTagihan: 'INV-202611-007',
        nis: '20241009',
        namaSiswa: 'Dimas Arya Nugroho',
        kelas: 'XII IPS 1',
        jenisPembayaran: 'SPP Bulanan',
        periode: 'November 2026',
        nominal: 500000,
        jatuhTempo: '2026-11-10',
        tanggalBayar: '-',
        metode: '-',
        status: 'Belum Lunas',
    },
];

export const initialAttendance: AttendanceRecord[] = [
    {
        id: 'att-1',
        tanggal: '2026-11-30',
        nis: '20261001',
        namaSiswa: 'Ahmad Fauzan Pratama',
        kelas: 'X IPA 1',
        status: 'Hadir',
        jamMasuk: '06:54',
        keterangan: 'Tepat waktu',
    },
    {
        id: 'att-2',
        tanggal: '2026-11-30',
        nis: '20261002',
        namaSiswa: 'Siti Aisyah Rahmawati',
        kelas: 'X IPA 1',
        status: 'Hadir',
        jamMasuk: '06:58',
        keterangan: 'Tepat waktu',
    },
    {
        id: 'att-3',
        tanggal: '2026-11-30',
        nis: '20261003',
        namaSiswa: 'Muhammad Rizky Aditya',
        kelas: 'X IPA 2',
        status: 'Izin',
        jamMasuk: '-',
        keterangan: 'Izin acara keluarga (surat wali)',
    },
    {
        id: 'att-4',
        tanggal: '2026-11-30',
        nis: '20251014',
        namaSiswa: 'Nadia Putri Maharani',
        kelas: 'XI IPA 1',
        status: 'Hadir',
        jamMasuk: '06:49',
        keterangan: 'Tepat waktu',
    },
    {
        id: 'att-5',
        tanggal: '2026-11-30',
        nis: '20251015',
        namaSiswa: 'Bagas Saputra',
        kelas: 'XI IPS 1',
        status: 'Sakit',
        jamMasuk: '-',
        keterangan: 'Demam, surat dokter terlampir',
    },
    {
        id: 'att-6',
        tanggal: '2026-11-30',
        nis: '20241008',
        namaSiswa: 'Citra Dewi Lestari',
        kelas: 'XII IPA 1',
        status: 'Hadir',
        jamMasuk: '06:55',
        keterangan: 'Tepat waktu',
    },
    {
        id: 'att-7',
        tanggal: '2026-11-30',
        nis: '20241009',
        namaSiswa: 'Dimas Arya Nugroho',
        kelas: 'XII IPS 1',
        status: 'Alpa',
        jamMasuk: '-',
        keterangan: 'Belum ada konfirmasi dari wali murid',
    },
    {
        id: 'att-8',
        tanggal: '2026-11-30',
        nis: '20251016',
        namaSiswa: 'Putri Salsabila Az-Zahra',
        kelas: 'XI IPA 1',
        status: 'Hadir',
        jamMasuk: '07:02',
        keterangan: 'Terlambat 2 menit',
    },
];

export const initialSchedules: ScheduleItem[] = [
    {
        id: 'sch-1',
        hari: 'Senin',
        jamKe: '1-2',
        waktu: '07:30 - 09:00',
        kelas: 'X IPA 1',
        mataPelajaran: 'Matematika Wajib',
        guru: 'Sri Wahyuni, S.Pd., M.Si.',
        ruangan: 'R-101',
    },
    {
        id: 'sch-2',
        hari: 'Senin',
        jamKe: '3-4',
        waktu: '09:15 - 10:45',
        kelas: 'X IPA 1',
        mataPelajaran: 'Fisika',
        guru: 'Rizki Ramadhan, S.Pd.',
        ruangan: 'LAB-IPA',
    },
    {
        id: 'sch-3',
        hari: 'Selasa',
        jamKe: '1-2',
        waktu: '07:00 - 08:30',
        kelas: 'X IPA 1',
        mataPelajaran: 'Bahasa Inggris',
        guru: 'Dewi Anggraini, S.S.',
        ruangan: 'R-101',
    },
    {
        id: 'sch-4',
        hari: 'Selasa',
        jamKe: '3-4',
        waktu: '08:45 - 10:15',
        kelas: 'XI IPA 1',
        mataPelajaran: 'Informatika',
        guru: 'Fajar Nugraha, S.Kom.',
        ruangan: 'LAB-KOM-1',
    },
    {
        id: 'sch-5',
        hari: 'Rabu',
        jamKe: '1-2',
        waktu: '07:00 - 08:30',
        kelas: 'XI IPS 1',
        mataPelajaran: 'Ekonomi',
        guru: 'Sri Wahyuni, S.Pd., M.Si.',
        ruangan: 'R-202',
    },
    {
        id: 'sch-6',
        hari: 'Kamis',
        jamKe: '1-2',
        waktu: '07:00 - 08:30',
        kelas: 'XII IPA 1',
        mataPelajaran: 'Kimia',
        guru: 'Rizki Ramadhan, S.Pd.',
        ruangan: 'R-301',
    },
    {
        id: 'sch-7',
        hari: 'Jumat',
        jamKe: '1-2',
        waktu: '07:30 - 09:00',
        kelas: 'X IPA 2',
        mataPelajaran: 'Bahasa Indonesia',
        guru: 'Dewi Anggraini, S.S.',
        ruangan: 'R-102',
    },
];

export function formatRupiah(amount: number): string {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
    }).format(amount);
}
