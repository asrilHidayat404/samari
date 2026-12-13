import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    BarChart3,
    Briefcase,
    Building2,
    ClipboardCheck,
    FileText,
    GraduationCap,
    LayoutGrid,
    School,
    UserCheck,
    UserCog,
    UserPlus,
    Users,
    Wallet,
} from 'lucide-react';
import { useState } from 'react';
import {
    DashboardMatrixView,
    type DashboardMatrixData,
    type DashboardStats,
    type SchoolSummary,
} from '@/components/dashboard-matrix-view';
import { PageHeader } from '@/components/page-header';
import {
    StudentDashboardView,
    type StudentDashboardOverview,
} from '@/components/student-dashboard-view';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/use-permission';
import { schoolLevelBadgeClass, statusBadgeClass } from '@/lib/school-badges';
import { dashboard } from '@/routes';

type RecentStudent = {
    id: number;
    nis: string;
    name: string;
    school_name: string;
    class_name: string;
    status: string;
};

type Props = {
    stats: DashboardStats;
    schools?: SchoolSummary[];
    recentStudents?: RecentStudent[];
    matrix?: DashboardMatrixData;
    studentOverview?: StudentDashboardOverview | null;
};

const quickMenus = [
    {
        title: 'Data Madrasah',
        description: 'Unit madrasah, jenjang, dan profil resmi',
        href: '/master/madrasah',
        icon: Building2,
        permission: 'schools.view',
        color: 'bg-[#1e9e44]/10 text-[#1e9e44] dark:bg-[#1e9e44]/20 dark:text-emerald-400',
    },
    {
        title: 'Master Kelas',
        description: 'Rombongan belajar dan wali kelas',
        href: '/master/kelas',
        icon: School,
        permission: 'classes.view',
        color: 'bg-teal-500/10 text-teal-600 dark:bg-teal-500/20 dark:text-teal-400',
    },
    {
        title: 'Data Staff',
        description: 'Tata usaha, bendahara, dan operator',
        href: '/master/staff',
        icon: Briefcase,
        permission: 'staff.view',
        color: 'bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400',
    },
    {
        title: 'Data Guru',
        description: 'Pendidik & pengampu mata pelajaran',
        href: '/master/guru',
        icon: UserCog,
        permission: 'teachers.view',
        color: 'bg-violet-500/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400',
    },
    {
        title: 'Data Murid',
        description: 'Biodata induk murid & penempatan kelas',
        href: '/master/murid',
        icon: Users,
        permission: 'students.view',
        color: 'bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400',
    },
    {
        title: 'Data Wali Murid',
        description: 'Orang tua / wali dan relasi anak asuh',
        href: '/master/wali-murid',
        icon: UserCheck,
        permission: 'parents.view',
        color: 'bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400',
    },
    {
        title: 'PPDB / Pendaftaran',
        description: 'Seleksi & verifikasi berkas siswa baru',
        href: '/administrasi/ppdb',
        icon: UserPlus,
        permission: 'admissions.manage',
        color: 'bg-indigo-500/10 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-400',
    },
    {
        title: 'Keuangan & SPP',
        description: 'Monitoring tagihan dan pembayaran',
        href: '/administrasi/keuangan',
        icon: Wallet,
        permission: 'finance.manage',
        color: 'bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400',
    },
];

export default function Dashboard({
    stats,
    schools,
    recentStudents,
    matrix,
    studentOverview = null,
}: Props) {
    const { can, hasRole } = usePermission();
    const [mode, setMode] = useState<'informatif' | 'matriks'>('informatif');
    const canViewMatrix = can('dashboard.matrix');

    if (hasRole('student') && studentOverview) {
        return (
            <>
                <Head title="Dashboard Murid" />
                <StudentDashboardView overview={studentOverview} />
            </>
        );
    }

    const visibleQuickMenus = quickMenus.filter((menu) => can(menu.permission));

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Dashboard Raudhatul Ihsan"
                    description="Ringkasan satuan pendidikan Raudhatul Ihsan (RA, MI, MTs, MA), kelas, staff, guru, murid, dan wali murid."
                    badge={
                        mode === 'informatif'
                            ? 'Mode Informatif'
                            : 'Mode Full Matriks'
                    }
                    actions={
                        can('schools.view') || can('students.view') ? (
                            <>
                                {can('schools.view') && (
                                    <Button variant="outline" asChild>
                                        <Link href="/master/madrasah">
                                            <Building2 className="size-4" />
                                            <span>Kelola Madrasah</span>
                                        </Link>
                                    </Button>
                                )}
                                {can('students.view') && (
                                    <Button asChild>
                                        <Link href="/master/murid">
                                            <GraduationCap className="size-4" />
                                            <span>Kelola Data Murid</span>
                                        </Link>
                                    </Button>
                                )}
                            </>
                        ) : undefined
                    }
                />

                <Tabs
                    value={canViewMatrix ? mode : 'informatif'}
                    onValueChange={(value) =>
                        setMode(value === 'matriks' ? 'matriks' : 'informatif')
                    }
                    className="space-y-4"
                >
                    {canViewMatrix && (
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <TabsList className="border border-border/80 bg-card p-1">
                                <TabsTrigger
                                    value="informatif"
                                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                                >
                                    <LayoutGrid className="size-4" />
                                    <span>Mode Informatif</span>
                                </TabsTrigger>
                                <TabsTrigger
                                    value="matriks"
                                    className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
                                >
                                    <BarChart3 className="size-4" />
                                    <span>Mode Full Matriks</span>
                                </TabsTrigger>
                            </TabsList>
                            <p className="text-xs text-muted-foreground">
                                {mode === 'informatif'
                                    ? 'Menampilkan ringkasan kartu, tabel unit, dan akses cepat modul.'
                                    : 'Menampilkan grafik donat, diagram batang, tren, & rasio metrik dari data aktual database.'}
                            </p>
                        </div>
                    )}

                    <TabsContent value="informatif" className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                            <Card className="gap-1.5 border-t-2 border-t-[#1e9e44] py-3">
                                <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                                    <CardDescription className="text-xs">
                                        Madrasah
                                    </CardDescription>
                                    <span className="flex size-7 items-center justify-center rounded-md bg-[#1e9e44]/10 text-[#1e9e44] dark:bg-[#1e9e44]/20 dark:text-emerald-400">
                                        <Building2 className="size-3.5" />
                                    </span>
                                </CardHeader>
                                <CardContent className="px-4">
                                    <div className="text-xl leading-tight font-bold">
                                        {stats.schools_count}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Unit aktif
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="gap-1.5 border-t-2 border-t-teal-500 py-3">
                                <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                                    <CardDescription className="text-xs">
                                        Kelas
                                    </CardDescription>
                                    <span className="flex size-7 items-center justify-center rounded-md bg-teal-500/10 text-teal-600 dark:bg-teal-500/20 dark:text-teal-400">
                                        <School className="size-3.5" />
                                    </span>
                                </CardHeader>
                                <CardContent className="px-4">
                                    <div className="text-xl leading-tight font-bold">
                                        {stats.classes_count}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Rombel terdaftar
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="gap-1.5 border-t-2 border-t-sky-500 py-3">
                                <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                                    <CardDescription className="text-xs">
                                        Staff
                                    </CardDescription>
                                    <span className="flex size-7 items-center justify-center rounded-md bg-sky-500/10 text-sky-600 dark:bg-sky-500/20 dark:text-sky-400">
                                        <Briefcase className="size-3.5" />
                                    </span>
                                </CardHeader>
                                <CardContent className="px-4">
                                    <div className="text-xl leading-tight font-bold">
                                        {stats.staff_count}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Tenaga kependidikan
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="gap-1.5 border-t-2 border-t-violet-500 py-3">
                                <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                                    <CardDescription className="text-xs">
                                        Guru
                                    </CardDescription>
                                    <span className="flex size-7 items-center justify-center rounded-md bg-violet-500/10 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400">
                                        <UserCog className="size-3.5" />
                                    </span>
                                </CardHeader>
                                <CardContent className="px-4">
                                    <div className="text-xl leading-tight font-bold">
                                        {stats.teachers_count}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Pendidik aktif
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="gap-1.5 border-t-2 border-t-blue-500 py-3">
                                <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                                    <CardDescription className="text-xs">
                                        Murid
                                    </CardDescription>
                                    <span className="flex size-7 items-center justify-center rounded-md bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
                                        <Users className="size-3.5" />
                                    </span>
                                </CardHeader>
                                <CardContent className="px-4">
                                    <div className="text-xl leading-tight font-bold">
                                        {stats.students_count}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Murid aktif
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="gap-1.5 border-t-2 border-t-amber-500 py-3">
                                <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                                    <CardDescription className="text-xs">
                                        Wali Murid
                                    </CardDescription>
                                    <span className="flex size-7 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
                                        <UserCheck className="size-3.5" />
                                    </span>
                                </CardHeader>
                                <CardContent className="px-4">
                                    <div className="text-xl leading-tight font-bold">
                                        {stats.student_parents_count}
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        Orang tua / wali
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="grid gap-6 lg:grid-cols-3">
                            <Card className="lg:col-span-2">
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle>
                                            Rekap Unit Madrasah
                                        </CardTitle>
                                        <CardDescription>
                                            Sebaran kelas, guru, staff, dan
                                            murid per madrasah.
                                        </CardDescription>
                                    </div>
                                    <Button variant="ghost" size="sm" asChild>
                                        <Link href="/master/madrasah">
                                            <span>Kelola</span>
                                            <ArrowRight className="size-4" />
                                        </Link>
                                    </Button>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Madrasah</TableHead>
                                                <TableHead>Jenjang</TableHead>
                                                <TableHead>Kelas</TableHead>
                                                <TableHead>Guru</TableHead>
                                                <TableHead>Staff</TableHead>
                                                <TableHead>Murid</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {schools === undefined ? (
                                                <SchoolsTableSkeleton />
                                            ) : (
                                                <>
                                                    {schools.map((school) => (
                                                        <TableRow
                                                            key={school.id}
                                                        >
                                                            <TableCell className="font-medium">
                                                                {school.name}
                                                            </TableCell>
                                                            <TableCell>
                                                                <Badge
                                                                    variant="outline"
                                                                    className={schoolLevelBadgeClass(
                                                                        school.level,
                                                                    )}
                                                                >
                                                                    {
                                                                        school.level
                                                                    }
                                                                </Badge>
                                                            </TableCell>
                                                            <TableCell>
                                                                <span className="font-medium text-teal-700 dark:text-teal-300">
                                                                    {
                                                                        school.classes_count
                                                                    }
                                                                </span>
                                                            </TableCell>
                                                            <TableCell>
                                                                <span className="font-medium text-violet-700 dark:text-violet-300">
                                                                    {
                                                                        school.teachers_count
                                                                    }
                                                                </span>
                                                            </TableCell>
                                                            <TableCell>
                                                                <span className="font-medium text-sky-700 dark:text-sky-300">
                                                                    {
                                                                        school.staff_members_count
                                                                    }
                                                                </span>
                                                            </TableCell>
                                                            <TableCell>
                                                                <span className="font-medium text-blue-700 dark:text-blue-300">
                                                                    {
                                                                        school.students_count
                                                                    }
                                                                </span>
                                                            </TableCell>
                                                        </TableRow>
                                                    ))}
                                                </>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle>Murid Terbaru</CardTitle>
                                        <CardDescription>
                                            Data murid terakhir yang tercatat.
                                        </CardDescription>
                                    </div>
                                    <Button variant="ghost" size="sm" asChild>
                                        <Link href="/master/murid">
                                            <ArrowRight className="size-4" />
                                        </Link>
                                    </Button>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {recentStudents === undefined ? (
                                        <RecentStudentsSkeleton />
                                    ) : (
                                        recentStudents.map((student) => (
                                            <div
                                                key={student.id}
                                                className="flex items-center justify-between rounded-md border p-2.5 text-sm"
                                            >
                                                <div className="min-w-0">
                                                    <p className="truncate font-medium">
                                                        {student.name}
                                                    </p>
                                                    <p className="truncate text-xs text-muted-foreground">
                                                        {student.nis} •{' '}
                                                        {student.school_name} (
                                                        {student.class_name})
                                                    </p>
                                                </div>
                                                <Badge
                                                    variant="outline"
                                                    className={statusBadgeClass(
                                                        student.status,
                                                    )}
                                                >
                                                    {student.status}
                                                </Badge>
                                            </div>
                                        ))
                                    )}
                                </CardContent>
                            </Card>
                        </div>

                        <div className="grid gap-6 lg:grid-cols-3">
                            <Card className="lg:col-span-2">
                                <CardHeader>
                                    <CardTitle>Akses Cepat Modul</CardTitle>
                                    <CardDescription>
                                        Navigasi langsung ke pengelolaan data
                                        master dan administrasi.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {visibleQuickMenus.map((menu) => (
                                            <Link
                                                key={menu.href}
                                                href={menu.href}
                                                className="flex items-start gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                                            >
                                                <div
                                                    className={`flex size-9 shrink-0 items-center justify-center rounded-md ${menu.color}`}
                                                >
                                                    <menu.icon className="size-4" />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className="text-sm font-medium">
                                                        {menu.title}
                                                    </p>
                                                    <p className="line-clamp-1 text-xs text-muted-foreground">
                                                        {menu.description}
                                                    </p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Modul Administrasi</CardTitle>
                                    <CardDescription>
                                        Tahap berikutnya setelah data inti siap.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <Link
                                        href="/administrasi/ppdb"
                                        className="flex items-center justify-between rounded-md border p-3 text-sm transition-colors hover:border-indigo-500/30 hover:bg-indigo-500/[0.04]"
                                    >
                                        <span className="flex items-center gap-2.5 font-medium">
                                            <span className="flex size-7 items-center justify-center rounded-md bg-indigo-500/12 text-indigo-600 dark:text-indigo-400">
                                                <UserPlus className="size-3.5" />
                                            </span>
                                            <span>PPDB / Pendaftaran</span>
                                        </span>
                                        <Badge
                                            variant="outline"
                                            className="border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300"
                                        >
                                            UI Dummy
                                        </Badge>
                                    </Link>
                                    <Link
                                        href="/administrasi/persuratan"
                                        className="flex items-center justify-between rounded-md border p-3 text-sm transition-colors hover:border-amber-500/30 hover:bg-amber-500/[0.04]"
                                    >
                                        <span className="flex items-center gap-2.5 font-medium">
                                            <span className="flex size-7 items-center justify-center rounded-md bg-amber-500/12 text-amber-600 dark:text-amber-400">
                                                <FileText className="size-3.5" />
                                            </span>
                                            <span>Persuratan</span>
                                        </span>
                                        <Badge
                                            variant="outline"
                                            className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                        >
                                            UI Dummy
                                        </Badge>
                                    </Link>
                                    <Link
                                        href="/administrasi/presensi"
                                        className="flex items-center justify-between rounded-md border p-3 text-sm transition-colors hover:border-emerald-500/30 hover:bg-emerald-500/[0.04]"
                                    >
                                        <span className="flex items-center gap-2.5 font-medium">
                                            <span className="flex size-7 items-center justify-center rounded-md bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
                                                <ClipboardCheck className="size-3.5" />
                                            </span>
                                            <span>Presensi & Izin</span>
                                        </span>
                                        <Badge
                                            variant="outline"
                                            className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                        >
                                            UI Dummy
                                        </Badge>
                                    </Link>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {canViewMatrix && (
                        <TabsContent value="matriks">
                            {matrix && schools ? (
                                <DashboardMatrixView
                                    stats={stats}
                                    schools={schools}
                                    matrix={matrix}
                                />
                            ) : (
                                <DashboardMatrixSkeleton />
                            )}
                        </TabsContent>
                    )}
                </Tabs>
            </div>
        </>
    );
}

function SchoolsTableSkeleton() {
    return (
        <>
            {Array.from({ length: 5 }).map((_, idx) => (
                <TableRow key={idx}>
                    <TableCell>
                        <Skeleton className="h-4 w-40" />
                    </TableCell>
                    <TableCell>
                        <Skeleton className="h-4 w-12" />
                    </TableCell>
                    <TableCell>
                        <Skeleton className="h-4 w-10" />
                    </TableCell>
                    <TableCell>
                        <Skeleton className="h-4 w-10" />
                    </TableCell>
                    <TableCell>
                        <Skeleton className="h-4 w-10" />
                    </TableCell>
                    <TableCell>
                        <Skeleton className="h-4 w-10" />
                    </TableCell>
                </TableRow>
            ))}
        </>
    );
}

function RecentStudentsSkeleton() {
    return (
        <>
            {Array.from({ length: 5 }).map((_, idx) => (
                <div
                    key={idx}
                    className="flex items-center justify-between rounded-md border p-2.5"
                >
                    <div className="min-w-0 space-y-2">
                        <Skeleton className="h-4 w-36" />
                        <Skeleton className="h-3 w-52" />
                    </div>
                </div>
            ))}
        </>
    );
}

function DashboardMatrixSkeleton() {
    return (
        <div className="space-y-6" aria-busy="true">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, idx) => (
                    <Card key={idx} className="py-3">
                        <CardHeader className="space-y-2 px-4 pb-0">
                            <Skeleton className="h-3 w-28" />
                            <Skeleton className="h-8 w-16" />
                        </CardHeader>
                        <CardContent className="space-y-2 px-4">
                            <Skeleton className="h-3 w-full" />
                            <Skeleton className="h-8 w-full" />
                        </CardContent>
                    </Card>
                ))}
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                    <Card key={idx}>
                        <CardHeader className="space-y-2">
                            <Skeleton className="h-4 w-40" />
                            <Skeleton className="h-3 w-56" />
                        </CardHeader>
                        <CardContent className="flex justify-center py-4">
                            <Skeleton className="size-40 rounded-full" />
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card>
                <CardHeader className="space-y-2">
                    <Skeleton className="h-4 w-52" />
                    <Skeleton className="h-3 w-72" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                </CardContent>
            </Card>
        </div>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
