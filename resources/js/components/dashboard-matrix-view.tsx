import {
    BarChart3,
    CheckCircle2,
    PieChart,
    TrendingUp,
    Users,
    Wallet,
} from 'lucide-react';
import {
    DataSourceBadge,
    DonutChart,
    HorizontalBarMatrix,
    MiniSparkline,
    VerticalBarChart,
} from '@/components/dashboard-charts';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

export type DashboardStats = {
    schools_count: number;
    classes_count: number;
    teachers_count: number;
    staff_count: number;
    students_count: number;
    student_parents_count: number;
};

export type SchoolSummary = {
    id: number;
    name: string;
    level: string;
    status: string;
    has_headmaster: boolean;
    classes_count: number;
    classes_capacity: number;
    teachers_count: number;
    staff_members_count: number;
    students_count: number;
};

export type DashboardMatrixData = {
    governance: {
        schools_total: number;
        schools_with_headmaster: number;
        classes_total: number;
        classes_with_homeroom: number;
        total_capacity: number;
        students_total: number;
        students_with_class: number;
        students_with_parent: number;
    };
    student_gender: { label: string; value: number }[];
    student_status: { label: string; value: number }[];
    teacher_gender: { label: string; value: number }[];
    employment_breakdown: { label: string; teachers: number; staff: number }[];
};

const LEVEL_COLORS: Record<string, string> = {
    RA: '#d97706',
    MI: '#1e9e44',
    MTS: '#0284c7',
    MA: '#7c3aed',
};

const DUMMY_ATTENDANCE_TREND = [
    {
        label: 'Sen',
        values: [
            { key: 'hadir', label: 'Hadir (%)', value: 96, color: '#1e9e44' },
            {
                key: 'izin',
                label: 'Izin/Sakit (%)',
                value: 4,
                color: '#d97706',
            },
        ],
    },
    {
        label: 'Sel',
        values: [
            { key: 'hadir', label: 'Hadir (%)', value: 95, color: '#1e9e44' },
            {
                key: 'izin',
                label: 'Izin/Sakit (%)',
                value: 5,
                color: '#d97706',
            },
        ],
    },
    {
        label: 'Rab',
        values: [
            { key: 'hadir', label: 'Hadir (%)', value: 97, color: '#1e9e44' },
            {
                key: 'izin',
                label: 'Izin/Sakit (%)',
                value: 3,
                color: '#d97706',
            },
        ],
    },
    {
        label: 'Kam',
        values: [
            { key: 'hadir', label: 'Hadir (%)', value: 94, color: '#1e9e44' },
            {
                key: 'izin',
                label: 'Izin/Sakit (%)',
                value: 6,
                color: '#d97706',
            },
        ],
    },
    {
        label: 'Jum',
        values: [
            { key: 'hadir', label: 'Hadir (%)', value: 98, color: '#1e9e44' },
            {
                key: 'izin',
                label: 'Izin/Sakit (%)',
                value: 2,
                color: '#d97706',
            },
        ],
    },
    {
        label: 'Sab',
        values: [
            { key: 'hadir', label: 'Hadir (%)', value: 93, color: '#1e9e44' },
            {
                key: 'izin',
                label: 'Izin/Sakit (%)',
                value: 7,
                color: '#d97706',
            },
        ],
    },
];

const DUMMY_SPP_REVENUE = [
    {
        label: 'Jul',
        values: [
            {
                key: 'target',
                label: 'Target (Jt)',
                value: 185,
                color: '#94a3b8',
            },
            {
                key: 'realisasi',
                label: 'Realisasi (Jt)',
                value: 178,
                color: '#1e9e44',
            },
        ],
    },
    {
        label: 'Agu',
        values: [
            {
                key: 'target',
                label: 'Target (Jt)',
                value: 185,
                color: '#94a3b8',
            },
            {
                key: 'realisasi',
                label: 'Realisasi (Jt)',
                value: 181,
                color: '#1e9e44',
            },
        ],
    },
    {
        label: 'Sep',
        values: [
            {
                key: 'target',
                label: 'Target (Jt)',
                value: 190,
                color: '#94a3b8',
            },
            {
                key: 'realisasi',
                label: 'Realisasi (Jt)',
                value: 176,
                color: '#1e9e44',
            },
        ],
    },
    {
        label: 'Okt',
        values: [
            {
                key: 'target',
                label: 'Target (Jt)',
                value: 190,
                color: '#94a3b8',
            },
            {
                key: 'realisasi',
                label: 'Realisasi (Jt)',
                value: 184,
                color: '#1e9e44',
            },
        ],
    },
    {
        label: 'Nov',
        values: [
            {
                key: 'target',
                label: 'Target (Jt)',
                value: 195,
                color: '#94a3b8',
            },
            {
                key: 'realisasi',
                label: 'Realisasi (Jt)',
                value: 188,
                color: '#1e9e44',
            },
        ],
    },
    {
        label: 'Des',
        values: [
            {
                key: 'target',
                label: 'Target (Jt)',
                value: 195,
                color: '#94a3b8',
            },
            {
                key: 'realisasi',
                label: 'Realisasi (Jt)',
                value: 162,
                color: '#0284c7',
            },
        ],
    },
];

const DUMMY_SPP_DONUT = [
    { label: 'Lunas Tepat Waktu', value: 78, color: '#1e9e44' },
    { label: 'Proses / Cicilan', value: 15, color: '#0284c7' },
    { label: 'Jatuh Tempo', value: 7, color: '#e11d48' },
];

const DUMMY_PPDB_FUNNEL = [
    {
        label: 'Pendaftar Online',
        sublabel: 'RA, MI, MTs, MA',
        value: 420,
        max: 420,
        displayValue: '420 calon',
        barColor: '#4f46e5',
    },
    {
        label: 'Berkas Terverifikasi',
        sublabel: '84% lolos admin',
        value: 354,
        max: 420,
        displayValue: '354 calon',
        barColor: '#0284c7',
    },
    {
        label: 'Diterima Seleksi',
        sublabel: '74% kelulusan',
        value: 312,
        max: 420,
        displayValue: '312 calon',
        barColor: '#0d9488',
    },
    {
        label: 'Daftar Ulang Selesai',
        sublabel: '68% konversi',
        value: 286,
        max: 420,
        displayValue: '286 murid',
        barColor: '#1e9e44',
    },
];

function percentage(part: number, total: number): number {
    if (total <= 0) return 0;
    return Math.round((part / total) * 100);
}

export function DashboardMatrixView({
    stats,
    schools,
    matrix,
}: {
    stats: DashboardStats;
    schools: SchoolSummary[];
    matrix: DashboardMatrixData;
}) {
    const { governance } = matrix;

    const studentRatio =
        stats.teachers_count > 0
            ? (stats.students_count / stats.teachers_count).toFixed(1)
            : '0.0';

    const capacityPct = percentage(
        governance.students_with_class,
        governance.total_capacity,
    );
    const parentLinkPct = percentage(
        governance.students_with_parent,
        governance.students_total,
    );
    const leadershipFilled =
        governance.schools_with_headmaster + governance.classes_with_homeroom;
    const leadershipTotal = governance.schools_total + governance.classes_total;
    const leadershipPct = percentage(leadershipFilled, leadershipTotal);

    const studentsByUnitSegments = schools.map((school, idx) => ({
        label: `${school.level} (${school.name})`,
        value: school.students_count,
        color:
            LEVEL_COLORS[school.level.toUpperCase()] ??
            ['#1e9e44', '#0284c7', '#d97706', '#7c3aed'][idx % 4],
    }));

    const studentGenderSegments = [
        {
            label: 'Laki-laki',
            value: matrix.student_gender[0]?.value ?? 0,
            color: '#0284c7',
        },
        {
            label: 'Perempuan',
            value: matrix.student_gender[1]?.value ?? 0,
            color: '#e11d48',
        },
    ];

    const studentStatusSegments = [
        {
            label: 'Aktif',
            value: matrix.student_status[0]?.value ?? 0,
            color: '#1e9e44',
        },
        {
            label: 'Cuti',
            value: matrix.student_status[1]?.value ?? 0,
            color: '#d97706',
        },
        {
            label: 'Lulus',
            value: matrix.student_status[2]?.value ?? 0,
            color: '#0284c7',
        },
        {
            label: 'Pindah',
            value: matrix.student_status[3]?.value ?? 0,
            color: '#e11d48',
        },
    ];

    const unitComparisonBars = schools.map((school) => ({
        label: school.level,
        values: [
            {
                key: 'students',
                label: 'Murid',
                value: school.students_count,
                color: '#0284c7',
            },
            {
                key: 'teachers',
                label: 'Guru',
                value: school.teachers_count,
                color: '#7c3aed',
            },
            {
                key: 'classes',
                label: 'Kelas',
                value: school.classes_count,
                color: '#1e9e44',
            },
            {
                key: 'staff',
                label: 'Staff',
                value: school.staff_members_count,
                color: '#d97706',
            },
        ],
    }));

    const employmentBars = matrix.employment_breakdown.map((row) => ({
        label: row.label,
        values: [
            {
                key: 'teachers',
                label: 'Guru',
                value: row.teachers,
                color: '#1e9e44',
            },
            {
                key: 'staff',
                label: 'Staff',
                value: row.staff,
                color: '#0284c7',
            },
        ],
    }));

    const readinessMatrixItems = [
        {
            label: 'Penugasan Kepala Madrasah',
            sublabel: `${governance.schools_with_headmaster} dari ${governance.schools_total} unit`,
            value: governance.schools_with_headmaster,
            max: Math.max(governance.schools_total, 1),
            displayValue: `${percentage(governance.schools_with_headmaster, governance.schools_total)}%`,
            barColor: '#1e9e44',
        },
        {
            label: 'Penugasan Wali Kelas',
            sublabel: `${governance.classes_with_homeroom} dari ${governance.classes_total} rombel`,
            value: governance.classes_with_homeroom,
            max: Math.max(governance.classes_total, 1),
            displayValue: `${percentage(governance.classes_with_homeroom, governance.classes_total)}%`,
            barColor: '#0d9488',
        },
        {
            label: 'Murid Ditempatkan ke Kelas',
            sublabel: `${governance.students_with_class} dari ${governance.students_total} murid`,
            value: governance.students_with_class,
            max: Math.max(governance.students_total, 1),
            displayValue: `${percentage(governance.students_with_class, governance.students_total)}%`,
            barColor: '#0284c7',
        },
        {
            label: 'Tautan Akun Wali Murid',
            sublabel: `${governance.students_with_parent} dari ${governance.students_total} murid`,
            value: governance.students_with_parent,
            max: Math.max(governance.students_total, 1),
            displayValue: `${parentLinkPct}%`,
            barColor: '#7c3aed',
        },
    ];

    const unitOccupancyItems = schools.map((school) => ({
        label: `${school.level} — ${school.name}`,
        sublabel: `${school.classes_count} kelas`,
        value: school.students_count,
        max: Math.max(school.classes_capacity, 1),
        displayValue: `${school.students_count} / ${school.classes_capacity} (${percentage(school.students_count, school.classes_capacity)}%)`,
        barColor: LEVEL_COLORS[school.level.toUpperCase()] ?? '#1e9e44',
    }));

    return (
        <div className="space-y-6">
            {/* Top KPI Matriks Strip */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Card className="border-t-2 border-t-[#1e9e44]">
                    <CardHeader className="pb-2">
                        <div className="flex items-center justify-between gap-2">
                            <CardDescription>
                                Kelengkapan Struktural
                            </CardDescription>
                            <DataSourceBadge source="real" />
                        </div>
                        <CardTitle className="text-2xl font-bold">
                            {leadershipPct}%
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <p className="text-xs text-muted-foreground">
                            {leadershipFilled} dari {leadershipTotal} posisi
                            Kepala & Wali terisi
                        </p>
                        <MiniSparkline
                            points={[45, 58, 62, 74, 82, leadershipPct || 12]}
                            color="#1e9e44"
                        />
                    </CardContent>
                </Card>

                <Card className="border-t-2 border-t-sky-500">
                    <CardHeader className="pb-2">
                        <div className="flex items-center justify-between gap-2">
                            <CardDescription>
                                Okupansi Kursi Kelas
                            </CardDescription>
                            <DataSourceBadge source="real" />
                        </div>
                        <CardTitle className="text-2xl font-bold">
                            {capacityPct}%
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <p className="text-xs text-muted-foreground">
                            {governance.students_with_class} murid menempati{' '}
                            {governance.total_capacity} total kursi
                        </p>
                        <MiniSparkline
                            points={[60, 66, 72, 70, 78, capacityPct || 15]}
                            color="#0284c7"
                        />
                    </CardContent>
                </Card>

                <Card className="border-t-2 border-t-violet-500">
                    <CardHeader className="pb-2">
                        <div className="flex items-center justify-between gap-2">
                            <CardDescription>
                                Rasio Murid : Guru
                            </CardDescription>
                            <DataSourceBadge source="real" />
                        </div>
                        <CardTitle className="text-2xl font-bold">
                            {studentRatio} : 1
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <p className="text-xs text-muted-foreground">
                            {stats.students_count} murid aktif /{' '}
                            {stats.teachers_count} guru aktif
                        </p>
                        <MiniSparkline
                            points={[14, 16, 15, 18, 17, Number(studentRatio)]}
                            color="#7c3aed"
                        />
                    </CardContent>
                </Card>

                <Card className="border-t-2 border-t-amber-500">
                    <CardHeader className="pb-2">
                        <div className="flex items-center justify-between gap-2">
                            <CardDescription>
                                Rata-rata Kehadiran Mingguan
                            </CardDescription>
                            <DataSourceBadge source="dummy" />
                        </div>
                        <CardTitle className="text-2xl font-bold">
                            95,5%
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                        <p className="text-xs text-muted-foreground">
                            +1,2% dibanding minggu sebelumnya
                        </p>
                        <MiniSparkline
                            points={[92, 94, 93, 96, 95, 97]}
                            color="#d97706"
                        />
                    </CardContent>
                </Card>
            </div>

            {/* Real Data Donuts Row */}
            <div className="grid gap-6 lg:grid-cols-3">
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <PieChart className="size-4 text-[#1e9e44]" />
                                <span>Sebaran Murid per Unit</span>
                            </CardTitle>
                            <DataSourceBadge source="real" />
                        </div>
                        <CardDescription>
                            Proporsi murid pada setiap jenjang madrasah.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <DonutChart
                            segments={studentsByUnitSegments}
                            centerLabel="Total Murid"
                            centerValue={governance.students_total}
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Users className="size-4 text-sky-600" />
                                <span>Demografi Gender Murid</span>
                            </CardTitle>
                            <DataSourceBadge source="real" />
                        </div>
                        <CardDescription>
                            Perbandingan murid laki-laki & perempuan.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <DonutChart
                            segments={studentGenderSegments}
                            centerLabel="Murid Tercatat"
                            centerValue={governance.students_total}
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <CheckCircle2 className="size-4 text-emerald-600" />
                                <span>Status Akademik Murid</span>
                            </CardTitle>
                            <DataSourceBadge source="real" />
                        </div>
                        <CardDescription>
                            Distribusi status aktif, cuti, lulus, & pindah.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <DonutChart
                            segments={studentStatusSegments}
                            centerLabel="Aktif"
                            centerValue={`${percentage(stats.students_count, governance.students_total)}%`}
                        />
                    </CardContent>
                </Card>
            </div>

            {/* Real Data Bar Charts & Readiness Matrix */}
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <BarChart3 className="size-4 text-sky-600" />
                                <span>
                                    Perbandingan SDM & Murid per Jenjang
                                </span>
                            </CardTitle>
                            <DataSourceBadge source="real" />
                        </div>
                        <CardDescription>
                            Perbandingan jumlah murid, guru, kelas, dan staff di
                            tiap unit madrasah.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {unitComparisonBars.length > 0 ? (
                            <VerticalBarChart data={unitComparisonBars} />
                        ) : (
                            <p className="py-12 text-center text-xs text-muted-foreground">
                                Belum ada unit madrasah terdaftar.
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <BarChart3 className="size-4 text-[#1e9e44]" />
                                <span>Komposisi Status Kepegawaian</span>
                            </CardTitle>
                            <DataSourceBadge source="real" />
                        </div>
                        <CardDescription>
                            Distribusi Guru vs Staff berdasarkan status (GTY,
                            PNS, PPPK, Honorer).
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <VerticalBarChart data={employmentBars} />
                    </CardContent>
                </Card>
            </div>

            {/* Horizontal Matrix: Readiness & Class Capacity */}
            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                            <CardTitle className="text-base">
                                Matriks Kesiapan Data Master
                            </CardTitle>
                            <DataSourceBadge source="real" />
                        </div>
                        <CardDescription>
                            Persentase kelengkapan tata kelola jabatan dan
                            relasi data inti.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <HorizontalBarMatrix items={readinessMatrixItems} />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                            <CardTitle className="text-base">
                                Matriks Okupansi Kapasitas per Madrasah
                            </CardTitle>
                            <DataSourceBadge source="real" />
                        </div>
                        <CardDescription>
                            Keterisian murid terhadap daya tampung kursi tiap
                            unit.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {unitOccupancyItems.length > 0 ? (
                            <HorizontalBarMatrix items={unitOccupancyItems} />
                        ) : (
                            <p className="py-8 text-center text-xs text-muted-foreground">
                                Belum ada data kapasitas kelas.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Dummy Operational Analytics Section */}
            <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
                    <div>
                        <h2 className="text-sm font-semibold tracking-tight">
                            Metrik Operasional & Administrasi Lanjutan
                        </h2>
                        <p className="text-xs text-muted-foreground">
                            Simulasi grafik untuk modul Presensi, Keuangan/SPP,
                            dan PPDB sebelum model database diaktifkan.
                        </p>
                    </div>
                    <Badge
                        variant="outline"
                        className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    >
                        Simulasi Data Dummy
                    </Badge>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between gap-2">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <TrendingUp className="size-4 text-emerald-600" />
                                    <span>Tren Presensi Mingguan</span>
                                </CardTitle>
                                <DataSourceBadge source="dummy" />
                            </div>
                            <CardDescription>
                                Persentase kehadiran vs izin/sakit 6 hari
                                belajar.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <VerticalBarChart
                                data={DUMMY_ATTENDANCE_TREND}
                                valueFormatter={(v) => `${v}%`}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between gap-2">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Wallet className="size-4 text-sky-600" />
                                    <span>Realisasi SPP 6 Bulan</span>
                                </CardTitle>
                                <DataSourceBadge source="dummy" />
                            </div>
                            <CardDescription>
                                Perbandingan target & realisasi penerimaan (Juta
                                Rp).
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <VerticalBarChart
                                data={DUMMY_SPP_REVENUE}
                                valueFormatter={(v) => `${v} Jt`}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between gap-2">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <PieChart className="size-4 text-amber-600" />
                                    <span>Status Tagihan SPP</span>
                                </CardTitle>
                                <DataSourceBadge source="dummy" />
                            </div>
                            <CardDescription>
                                Rasio pembayaran SPP bulan berjalan.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <DonutChart
                                segments={DUMMY_SPP_DONUT}
                                centerLabel="Kelunasan"
                                centerValue="78%"
                                valueFormatter={(v) => `${v}%`}
                            />
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between gap-2">
                            <CardTitle className="text-base">
                                Corong Penerimaan PPDB Tahun Ajaran 2026/2027
                            </CardTitle>
                            <DataSourceBadge source="dummy" />
                        </div>
                        <CardDescription>
                            Progres konversi calon murid dari pendaftaran hingga
                            daftar ulang lintas unit.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <HorizontalBarMatrix items={DUMMY_PPDB_FUNNEL} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
