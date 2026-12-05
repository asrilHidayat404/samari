import { Link } from '@inertiajs/react';
import {
    Building2,
    CalendarClock,
    GraduationCap,
    School,
    User,
} from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { initialSchedules } from '@/data/school-dummy-data';
import { schoolLevelBadgeClass, statusBadgeClass } from '@/lib/school-badges';

export type StudentDashboardOverview = {
    linked: boolean;
    student_name: string;
    nis: string | null;
    nisn: string | null;
    status: string | null;
    school_name: string | null;
    school_level: string | null;
    class_name: string | null;
    homeroom_teacher: string | null;
};

export function StudentDashboardView({
    overview,
}: {
    overview: StudentDashboardOverview;
}) {
    const todaySchedules = initialSchedules.slice(0, 4);

    return (
        <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
            <PageHeader
                title={`Selamat Datang, ${overview.student_name}`}
                description="Portal Informasi Murid — lihat biodata pribadi, kelas, madrasah, dan jadwal pelajaran aktif Anda."
                badge="Portal Murid (Mode Baca)"
                actions={
                    <>
                        <Button variant="outline" asChild>
                            <Link href="/portal/profil">
                                <User className="size-4" />
                                <span>Data Pribadi</span>
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href="/akademik/jadwal">
                                <CalendarClock className="size-4" />
                                <span>Lihat Jadwal</span>
                            </Link>
                        </Button>
                    </>
                }
            />

            {!overview.linked && (
                <Card className="border-amber-500/35 bg-amber-500/10">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base text-amber-800 dark:text-amber-300">
                            Akun Belum Ditautkan ke Data Induk Murid
                        </CardTitle>
                        <CardDescription>
                            Hubungi Superadmin / Tata Usaha untuk menautkan akun
                            Anda ke profil biodata murid di menu Manajemen Role.
                        </CardDescription>
                    </CardHeader>
                </Card>
            )}

            <div className="grid gap-4 md:grid-cols-3">
                <Card className="border-t-2 border-t-[#1e9e44]">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Identitas Murid</CardDescription>
                        <span className="flex size-8 items-center justify-center rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-300">
                            <GraduationCap className="size-4" />
                        </span>
                    </CardHeader>
                    <CardContent className="space-y-1.5">
                        <div className="text-lg font-semibold">
                            {overview.student_name}
                        </div>
                        <p className="font-mono text-xs text-muted-foreground">
                            NIS: {overview.nis ?? '-'} • NISN:{' '}
                            {overview.nisn ?? '-'}
                        </p>
                        {overview.status && (
                            <Badge
                                variant="outline"
                                className={statusBadgeClass(overview.status)}
                            >
                                {overview.status}
                            </Badge>
                        )}
                    </CardContent>
                </Card>

                <Card className="border-t-2 border-t-teal-500">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Kelas & Wali Kelas</CardDescription>
                        <span className="flex size-8 items-center justify-center rounded-md bg-teal-500/12 text-teal-600 dark:text-teal-300">
                            <School className="size-4" />
                        </span>
                    </CardHeader>
                    <CardContent className="space-y-1.5">
                        <div className="text-lg font-semibold">
                            {overview.class_name ?? 'Belum ditempatkan'}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Wali Kelas: {overview.homeroom_teacher ?? '-'}
                        </p>
                        <Button
                            variant="link"
                            size="sm"
                            className="h-auto p-0 text-xs"
                            asChild
                        >
                            <Link href="/portal/kelas-madrasah">
                                Detail Kelas & Madrasah →
                            </Link>
                        </Button>
                    </CardContent>
                </Card>

                <Card className="border-t-2 border-t-sky-500">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardDescription>Unit Madrasah</CardDescription>
                        <span className="flex size-8 items-center justify-center rounded-md bg-sky-500/12 text-sky-600 dark:text-sky-300">
                            <Building2 className="size-4" />
                        </span>
                    </CardHeader>
                    <CardContent className="space-y-1.5">
                        <div className="text-lg font-semibold">
                            {overview.school_name ?? '-'}
                        </div>
                        {overview.school_level && (
                            <Badge
                                variant="outline"
                                className={schoolLevelBadgeClass(
                                    overview.school_level,
                                )}
                            >
                                Jenjang {overview.school_level}
                            </Badge>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Jadwal Pelajaran Terdekat</CardTitle>
                        <CardDescription>
                            Cuplikan jadwal pelajaran mingguan Anda (Mode Baca).
                        </CardDescription>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                        <Link href="/akademik/jadwal">Semua Jadwal</Link>
                    </Button>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2">
                    {todaySchedules.map((item) => (
                        <div
                            key={item.id}
                            className="flex items-center justify-between rounded-lg border p-3 text-sm"
                        >
                            <div>
                                <p className="font-medium">
                                    {item.mataPelajaran}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {item.guru} • Ruang {item.ruangan}
                                </p>
                            </div>
                            <div className="text-right">
                                <Badge variant="outline">{item.hari}</Badge>
                                <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                                    {item.waktu}
                                </p>
                            </div>
                        </div>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}
