import { Head } from '@inertiajs/react';
import { User, Users } from 'lucide-react';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { genderBadgeClass, statusBadgeClass } from '@/lib/school-badges';

type StudentProfile = {
    id: number;
    nis: string;
    nisn: string | null;
    nik: string | null;
    name: string;
    gender: string;
    birth_place: string | null;
    birth_date: string | null;
    entry_year: string;
    address: string | null;
    status: string;
    school_name: string;
    school_level: string;
    class_name: string;
    homeroom_teacher: string | null;
    parents: {
        id: number;
        name: string;
        phone: string;
        occupation: string | null;
        relationship: string;
        is_primary: boolean;
    }[];
};

export default function StudentProfilePage({
    student,
}: {
    student: StudentProfile | null;
}) {
    return (
        <>
            <Head title="Data Pribadi Murid" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Data Pribadi Murid"
                    description="Informasi biodata induk murid dan data orang tua / wali (Mode Baca)."
                    badge="Portal Murid"
                />

                {student === null ? (
                    <Card>
                        <CardHeader>
                            <CardTitle>Profil Belum Ditautkan</CardTitle>
                            <CardDescription>
                                Akun ini belum ditautkan ke biodata murid oleh
                                Admin / Tata Usaha.
                            </CardDescription>
                        </CardHeader>
                    </Card>
                ) : (
                    <div className="grid gap-6 lg:grid-cols-3">
                        <Card className="lg:col-span-2">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <User className="size-4 text-primary" />
                                    <span>Biodata Murid</span>
                                </CardTitle>
                                <CardDescription>
                                    Data akademik & identitas resmi yang
                                    tercatat di madrasah.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Nama Lengkap
                                    </p>
                                    <p className="font-medium">
                                        {student.name}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Status / Jenis Kelamin
                                    </p>
                                    <div className="mt-0.5 flex gap-1.5">
                                        <Badge
                                            variant="outline"
                                            className={statusBadgeClass(
                                                student.status,
                                            )}
                                        >
                                            {student.status}
                                        </Badge>
                                        <Badge
                                            variant="outline"
                                            className={genderBadgeClass(
                                                student.gender,
                                            )}
                                        >
                                            {student.gender === 'L'
                                                ? 'Laki-laki'
                                                : 'Perempuan'}
                                        </Badge>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        NIS / NISN
                                    </p>
                                    <p className="font-mono text-xs font-medium">
                                        {student.nis} / {student.nisn ?? '-'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        NIK
                                    </p>
                                    <p className="font-mono text-xs font-medium">
                                        {student.nik ?? '-'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Tempat, Tanggal Lahir
                                    </p>
                                    <p>
                                        {student.birth_place ?? '-'},{' '}
                                        {student.birth_date ?? '-'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Tahun Masuk
                                    </p>
                                    <p>{student.entry_year}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Madrasah & Kelas
                                    </p>
                                    <p className="font-medium">
                                        {student.school_name} •{' '}
                                        {student.class_name}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Wali Kelas
                                    </p>
                                    <p>{student.homeroom_teacher ?? '-'}</p>
                                </div>
                                <div className="sm:col-span-2">
                                    <p className="text-xs text-muted-foreground">
                                        Alamat Tempat Tinggal
                                    </p>
                                    <p>{student.address ?? '-'}</p>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Users className="size-4 text-sky-600" />
                                    <span>Orang Tua / Wali</span>
                                </CardTitle>
                                <CardDescription>
                                    Data wali murid yang terhubung ke akun ini.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {student.parents.length > 0 ? (
                                    student.parents.map((parent) => (
                                        <div
                                            key={parent.id}
                                            className="rounded-lg border p-3 text-sm"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <p className="font-medium">
                                                    {parent.name}
                                                </p>
                                                <Badge variant="outline">
                                                    {parent.relationship}
                                                </Badge>
                                            </div>
                                            <p className="mt-1 text-xs text-muted-foreground">
                                                {parent.phone} •{' '}
                                                {parent.occupation ?? '-'}
                                            </p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-muted-foreground">
                                        Belum ada data wali murid tertaut.
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}
            </div>
        </>
    );
}

StudentProfilePage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Portal Murid', href: '/portal/profil' },
        { title: 'Data Pribadi', href: '/portal/profil' },
    ],
};
