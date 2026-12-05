import { Head } from '@inertiajs/react';
import { Building2, School } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { schoolLevelBadgeClass, statusBadgeClass } from '@/lib/school-badges';

type Props = {
    studentName: string;
    school: {
        name: string;
        level: string;
        nsm: string;
        npsn: string | null;
        phone: string;
        email: string | null;
        address: string;
        status: string;
        headmaster_name: string | null;
    } | null;
    schoolClass: {
        code: string;
        name: string;
        grade_level: string;
        academic_year: string;
        capacity: number;
        students_count: number;
        homeroom_teacher: string | null;
        homeroom_phone: string | null;
        homeroom_subject: string | null;
    } | null;
};

export default function StudentClassroomPage({
    studentName,
    school,
    schoolClass,
}: Props) {
    return (
        <>
            <Head title="Kelas & Madrasah Saya" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Kelas & Madrasah Saya"
                    description={`Informasi kelas dan unit madrasah untuk ${studentName} (Mode Baca).`}
                    badge="Portal Murid"
                />

                <div className="grid gap-6 md:grid-cols-2">
                    <Card className="border-t-2 border-t-teal-500">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <School className="size-4 text-teal-600" />
                                <span>Data Kelas / Rombel</span>
                            </CardTitle>
                            <CardDescription>
                                Informasi rombongan belajar dan wali kelas
                                pengampu.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {schoolClass ? (
                                <div className="grid gap-4 text-sm sm:grid-cols-2">
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Nama Kelas
                                        </p>
                                        <p className="font-semibold">
                                            {schoolClass.name}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Kode / Tingkat
                                        </p>
                                        <p className="font-mono text-xs font-medium">
                                            {schoolClass.code} • Tingkat{' '}
                                            {schoolClass.grade_level}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Tahun Ajaran
                                        </p>
                                        <p>{schoolClass.academic_year}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Jumlah Murid Aktif
                                        </p>
                                        <p>
                                            {schoolClass.students_count} /{' '}
                                            {schoolClass.capacity} kursi
                                        </p>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <p className="text-xs text-muted-foreground">
                                            Wali Kelas
                                        </p>
                                        <p className="font-medium">
                                            {schoolClass.homeroom_teacher ??
                                                'Belum ditetapkan'}
                                        </p>
                                        {schoolClass.homeroom_teacher && (
                                            <p className="text-xs text-muted-foreground">
                                                {schoolClass.homeroom_subject} •{' '}
                                                {schoolClass.homeroom_phone}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Anda belum ditempatkan di kelas mana pun.
                                </p>
                            )}
                        </CardContent>
                    </Card>

                    <Card className="border-t-2 border-t-[#1e9e44]">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <Building2 className="size-4 text-[#1e9e44]" />
                                <span>Profil Unit Madrasah</span>
                            </CardTitle>
                            <CardDescription>
                                Identitas resmi madrasah tempat Anda belajar.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {school ? (
                                <div className="grid gap-4 text-sm sm:grid-cols-2">
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Nama Madrasah
                                        </p>
                                        <p className="font-semibold">
                                            {school.name}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <Badge
                                            variant="outline"
                                            className={schoolLevelBadgeClass(
                                                school.level,
                                            )}
                                        >
                                            {school.level}
                                        </Badge>
                                        <Badge
                                            variant="outline"
                                            className={statusBadgeClass(
                                                school.status,
                                            )}
                                        >
                                            {school.status}
                                        </Badge>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            NSM / NPSN
                                        </p>
                                        <p className="font-mono text-xs">
                                            {school.nsm} / {school.npsn ?? '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Kepala Madrasah
                                        </p>
                                        <p className="font-medium">
                                            {school.headmaster_name ??
                                                'Belum ditetapkan'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Kontak Resmi
                                        </p>
                                        <p className="text-xs">
                                            {school.phone} •{' '}
                                            {school.email ?? '-'}
                                        </p>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <p className="text-xs text-muted-foreground">
                                            Alamat
                                        </p>
                                        <p>{school.address}</p>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">
                                    Profil madrasah belum tersedia.
                                </p>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

StudentClassroomPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Portal Murid', href: '/portal/kelas-madrasah' },
        { title: 'Kelas & Madrasah', href: '/portal/kelas-madrasah' },
    ],
};
