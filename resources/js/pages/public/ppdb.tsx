import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    CalendarRange,
    CheckCircle2,
    FileCheck2,
    GraduationCap,
    Search,
    Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import PublicAdmissionController from '@/actions/App/Http/Controllers/PublicAdmissionController';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { home, login } from '@/routes';

type OpenPeriod = {
    id: number;
    code: string;
    name: string;
    academic_year_label: string;
    start_date: string;
    end_date: string;
    quota: number | null;
    applicants_count: number;
    remaining_quota: number | null;
    tracks: string[];
    required_documents: string[];
    notes: string | null;
};

type SchoolOption = {
    id: number;
    name: string;
    level: string;
};

type LookupResult = {
    registration_number: string;
    full_name: string;
    school_name: string;
    period_name: string;
    track: string;
    documents_complete: boolean;
    administration_status: string;
    selection_status: string;
    administration_notes: string | null;
    converted_at: string | null;
    created_at: string;
};

type Receipt = {
    registration_number: string;
    full_name: string;
    parent_phone: string;
    school_name: string;
    period_name: string;
    track: string;
};

type Props = {
    openPeriods: OpenPeriod[];
    schools: SchoolOption[];
    lookupFilters: {
        registration_number: string;
        parent_phone: string;
    };
    lookupResult: LookupResult | null;
    lookupNotFound: boolean;
    receipt: Receipt | null;
};

export default function PublicPpdbPage({
    openPeriods,
    schools,
    lookupFilters,
    lookupResult,
    lookupNotFound,
    receipt,
}: Props) {
    const [activeTab, setActiveTab] = useState<'register' | 'status'>(
        lookupFilters.registration_number ? 'status' : 'register',
    );
    const [regNo, setRegNo] = useState(lookupFilters.registration_number);
    const [phone, setPhone] = useState(lookupFilters.parent_phone);

    const firstPeriod = openPeriods[0];
    const form = useForm({
        admission_period_id: firstPeriod ? String(firstPeriod.id) : '',
        school_id: schools[0]?.id ? String(schools[0].id) : '',
        track: firstPeriod?.tracks[0] ?? 'Zonasi',
        full_name: '',
        gender: 'L' as 'L' | 'P',
        nik: '',
        nisn: '',
        birth_place: '',
        birth_date: '',
        previous_school: '',
        average_score: '',
        address: '',
        parent_name: '',
        parent_phone: '',
        parent_occupation: '',
    });

    const selectedPeriod = openPeriods.find(
        (p) => String(p.id) === form.data.admission_period_id,
    );

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            admission_period_id: Number(data.admission_period_id),
            school_id: Number(data.school_id),
            average_score: data.average_score
                ? Number(data.average_score)
                : null,
            birth_date: data.birth_date || null,
        }));
        form.post(PublicAdmissionController.store.url(), {
            preserveScroll: true,
            onSuccess: () =>
                form.reset(
                    'full_name',
                    'nik',
                    'nisn',
                    'previous_school',
                    'average_score',
                    'address',
                    'parent_name',
                    'parent_phone',
                    'parent_occupation',
                ),
        });
    };

    const handleLookup = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            PublicAdmissionController.index.url(),
            {
                registration_number: regNo.trim(),
                parent_phone: phone.trim(),
            },
            { preserveScroll: true, preserveState: true },
        );
    };

    return (
        <>
            <Head title="PPDB Online — SAMARI" />
            <div className="min-h-screen bg-muted/30">
                <header className="border-b bg-background/95 backdrop-blur">
                    <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
                        <Link
                            href={home()}
                            className="flex items-center gap-2.5 font-semibold"
                        >
                            <GraduationCap className="size-6 text-primary" />
                            <span>SAMARI — Portal PPDB Online</span>
                        </Link>
                        <Button variant="outline" size="sm" asChild>
                            <Link href={login()}>Masuk Staff / Admin</Link>
                        </Button>
                    </div>
                </header>

                <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
                    <div className="space-y-2">
                        <Badge variant="secondary" className="gap-1">
                            <Sparkles className="size-3.5" />
                            <span>Penerimaan Murid Baru</span>
                        </Badge>
                        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
                            Pendaftaran Murid Baru Yayasan Raudhatul Ihsan
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Daftarkan calon murid secara online pada gelombang
                            yang sedang dibuka, lalu pantau verifikasi berkas
                            dan administrasi menggunakan nomor pendaftaran.
                        </p>
                    </div>

                    {receipt && (
                        <Card className="border-emerald-500/40 bg-emerald-500/5">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                                    <CheckCircle2 className="size-5" />
                                    <span>Pendaftaran Berhasil Dikirim!</span>
                                </CardTitle>
                                <CardDescription>
                                    Simpan nomor pendaftaran berikut untuk cek
                                    status dan verifikasi berkas di madrasah.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Nomor Pendaftaran
                                    </p>
                                    <p className="font-mono text-lg font-bold">
                                        {receipt.registration_number}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Calon Murid
                                    </p>
                                    <p className="font-medium">
                                        {receipt.full_name}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Unit Madrasah & Jalur
                                    </p>
                                    <p className="font-medium">
                                        {receipt.school_name} ({receipt.track})
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-muted-foreground">
                                        Gelombang
                                    </p>
                                    <p className="font-medium">
                                        {receipt.period_name}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    <Tabs
                        value={activeTab}
                        onValueChange={(v) =>
                            setActiveTab(v as 'register' | 'status')
                        }
                        className="space-y-4"
                    >
                        <TabsList>
                            <TabsTrigger value="register">
                                Formulir Pendaftaran
                            </TabsTrigger>
                            <TabsTrigger value="status">
                                Cek Status Pendaftaran
                            </TabsTrigger>
                        </TabsList>

                        <TabsContent value="register" className="space-y-6">
                            {openPeriods.length === 0 ? (
                                <Card>
                                    <CardContent className="py-10 text-center text-sm text-muted-foreground">
                                        Saat ini belum ada gelombang pendaftaran
                                        PPDB yang dibuka. Silakan hubungi
                                        panitia madrasah.
                                    </CardContent>
                                </Card>
                            ) : (
                                <div className="grid gap-6 lg:grid-cols-3">
                                    <div className="space-y-4 lg:col-span-1">
                                        <Card>
                                            <CardHeader>
                                                <CardTitle className="flex items-center gap-2 text-base">
                                                    <CalendarRange className="size-4 text-primary" />
                                                    <span>
                                                        Info Gelombang Aktif
                                                    </span>
                                                </CardTitle>
                                            </CardHeader>
                                            <CardContent className="space-y-3 text-sm">
                                                {selectedPeriod && (
                                                    <>
                                                        <div>
                                                            <p className="font-medium">
                                                                {
                                                                    selectedPeriod.name
                                                                }
                                                            </p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {
                                                                    selectedPeriod.academic_year_label
                                                                }
                                                            </p>
                                                        </div>
                                                        <p className="text-xs text-muted-foreground">
                                                            Jadwal:{' '}
                                                            {
                                                                selectedPeriod.start_date
                                                            }{' '}
                                                            s.d.{' '}
                                                            {
                                                                selectedPeriod.end_date
                                                            }
                                                        </p>
                                                        {selectedPeriod.quota !==
                                                            null && (
                                                            <Badge variant="outline">
                                                                Sisa Kuota:{' '}
                                                                {
                                                                    selectedPeriod.remaining_quota
                                                                }{' '}
                                                                /{' '}
                                                                {
                                                                    selectedPeriod.quota
                                                                }
                                                            </Badge>
                                                        )}
                                                        <div className="space-y-1.5 pt-2">
                                                            <p className="flex items-center gap-1.5 text-xs font-medium">
                                                                <FileCheck2 className="size-3.5 text-primary" />
                                                                <span>
                                                                    Berkas yang
                                                                    Disiapkan:
                                                                </span>
                                                            </p>
                                                            <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                                                                {selectedPeriod.required_documents.map(
                                                                    (doc) => (
                                                                        <li
                                                                            key={
                                                                                doc
                                                                            }
                                                                        >
                                                                            {
                                                                                doc
                                                                            }
                                                                        </li>
                                                                    ),
                                                                )}
                                                            </ul>
                                                        </div>
                                                    </>
                                                )}
                                            </CardContent>
                                        </Card>
                                    </div>

                                    <Card className="lg:col-span-2">
                                        <CardHeader>
                                            <CardTitle className="text-base">
                                                Isi Biodata Calon Murid & Wali
                                            </CardTitle>
                                            <CardDescription>
                                                Pastikan nomor WhatsApp wali
                                                aktif untuk pengecekan status.
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <form
                                                onSubmit={handleSubmit}
                                                className="space-y-4"
                                            >
                                                <div className="grid gap-4 sm:grid-cols-2">
                                                    <div className="space-y-1.5">
                                                        <Label>
                                                            Gelombang PPDB
                                                        </Label>
                                                        <Select
                                                            value={
                                                                form.data
                                                                    .admission_period_id
                                                            }
                                                            onValueChange={(
                                                                val,
                                                            ) => {
                                                                const p =
                                                                    openPeriods.find(
                                                                        (x) =>
                                                                            String(
                                                                                x.id,
                                                                            ) ===
                                                                            val,
                                                                    );
                                                                form.setData({
                                                                    ...form.data,
                                                                    admission_period_id:
                                                                        val,
                                                                    track:
                                                                        p
                                                                            ?.tracks[0] ??
                                                                        form
                                                                            .data
                                                                            .track,
                                                                });
                                                            }}
                                                        >
                                                            <SelectTrigger className="w-full">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {openPeriods.map(
                                                                    (p) => (
                                                                        <SelectItem
                                                                            key={
                                                                                p.id
                                                                            }
                                                                            value={String(
                                                                                p.id,
                                                                            )}
                                                                        >
                                                                            {
                                                                                p.name
                                                                            }
                                                                        </SelectItem>
                                                                    ),
                                                                )}
                                                            </SelectContent>
                                                        </Select>
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .admission_period_id
                                                            }
                                                        />
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <Label>
                                                            Unit Madrasah Tujuan
                                                        </Label>
                                                        <Select
                                                            value={
                                                                form.data
                                                                    .school_id
                                                            }
                                                            onValueChange={(
                                                                val,
                                                            ) =>
                                                                form.setData(
                                                                    'school_id',
                                                                    val,
                                                                )
                                                            }
                                                        >
                                                            <SelectTrigger className="w-full">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {schools.map(
                                                                    (s) => (
                                                                        <SelectItem
                                                                            key={
                                                                                s.id
                                                                            }
                                                                            value={String(
                                                                                s.id,
                                                                            )}
                                                                        >
                                                                            {
                                                                                s.name
                                                                            }{' '}
                                                                            (
                                                                            {
                                                                                s.level
                                                                            }
                                                                            )
                                                                        </SelectItem>
                                                                    ),
                                                                )}
                                                            </SelectContent>
                                                        </Select>
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .school_id
                                                            }
                                                        />
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <Label>
                                                            Jalur Pendaftaran
                                                        </Label>
                                                        <Select
                                                            value={
                                                                form.data.track
                                                            }
                                                            onValueChange={(
                                                                val,
                                                            ) =>
                                                                form.setData(
                                                                    'track',
                                                                    val,
                                                                )
                                                            }
                                                        >
                                                            <SelectTrigger className="w-full">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {(
                                                                    selectedPeriod?.tracks ?? [
                                                                        'Zonasi',
                                                                    ]
                                                                ).map((t) => (
                                                                    <SelectItem
                                                                        key={t}
                                                                        value={
                                                                            t
                                                                        }
                                                                    >
                                                                        {t}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .track
                                                            }
                                                        />
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <Label>
                                                            Jenis Kelamin
                                                        </Label>
                                                        <Select
                                                            value={
                                                                form.data.gender
                                                            }
                                                            onValueChange={(
                                                                val,
                                                            ) =>
                                                                form.setData(
                                                                    'gender',
                                                                    val as
                                                                        | 'L'
                                                                        | 'P',
                                                                )
                                                            }
                                                        >
                                                            <SelectTrigger className="w-full">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="L">
                                                                    Laki-laki
                                                                </SelectItem>
                                                                <SelectItem value="P">
                                                                    Perempuan
                                                                </SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    </div>

                                                    <div className="space-y-1.5 sm:col-span-2">
                                                        <Label htmlFor="pub-name">
                                                            Nama Lengkap Calon
                                                            Murid
                                                        </Label>
                                                        <Input
                                                            id="pub-name"
                                                            value={
                                                                form.data
                                                                    .full_name
                                                            }
                                                            onChange={(e) =>
                                                                form.setData(
                                                                    'full_name',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            required
                                                        />
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .full_name
                                                            }
                                                        />
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="pub-prev">
                                                            Asal Sekolah / TK /
                                                            RA
                                                        </Label>
                                                        <Input
                                                            id="pub-prev"
                                                            value={
                                                                form.data
                                                                    .previous_school
                                                            }
                                                            onChange={(e) =>
                                                                form.setData(
                                                                    'previous_school',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            required
                                                        />
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .previous_school
                                                            }
                                                        />
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="pub-nisn">
                                                            NISN (Opsional)
                                                        </Label>
                                                        <Input
                                                            id="pub-nisn"
                                                            value={
                                                                form.data.nisn
                                                            }
                                                            onChange={(e) =>
                                                                form.setData(
                                                                    'nisn',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                        />
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="pub-parent">
                                                            Nama Orang Tua /
                                                            Wali
                                                        </Label>
                                                        <Input
                                                            id="pub-parent"
                                                            value={
                                                                form.data
                                                                    .parent_name
                                                            }
                                                            onChange={(e) =>
                                                                form.setData(
                                                                    'parent_name',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            required
                                                        />
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .parent_name
                                                            }
                                                        />
                                                    </div>

                                                    <div className="space-y-1.5">
                                                        <Label htmlFor="pub-phone">
                                                            No. HP / WhatsApp
                                                            Wali
                                                        </Label>
                                                        <Input
                                                            id="pub-phone"
                                                            value={
                                                                form.data
                                                                    .parent_phone
                                                            }
                                                            onChange={(e) =>
                                                                form.setData(
                                                                    'parent_phone',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            required
                                                        />
                                                        <InputError
                                                            message={
                                                                form.errors
                                                                    .parent_phone
                                                            }
                                                        />
                                                    </div>

                                                    <div className="space-y-1.5 sm:col-span-2">
                                                        <Label htmlFor="pub-address">
                                                            Alamat Lengkap
                                                            (Opsional)
                                                        </Label>
                                                        <Textarea
                                                            id="pub-address"
                                                            rows={2}
                                                            value={
                                                                form.data
                                                                    .address
                                                            }
                                                            onChange={(e) =>
                                                                form.setData(
                                                                    'address',
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                </div>

                                                <Button
                                                    type="submit"
                                                    disabled={form.processing}
                                                >
                                                    Kirim Pendaftaran
                                                </Button>
                                            </form>
                                        </CardContent>
                                    </Card>
                                </div>
                            )}
                        </TabsContent>

                        <TabsContent value="status" className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-base">
                                        Lacak Status Pendaftaran
                                    </CardTitle>
                                    <CardDescription>
                                        Masukkan nomor pendaftaran dan nomor HP
                                        wali yang digunakan saat mendaftar.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <form
                                        onSubmit={handleLookup}
                                        className="grid gap-3 sm:grid-cols-3"
                                    >
                                        <Input
                                            placeholder="No. Daftar (mis. PPDB-2026-0001)"
                                            value={regNo}
                                            onChange={(e) =>
                                                setRegNo(e.target.value)
                                            }
                                            required
                                        />
                                        <Input
                                            placeholder="No. HP / WhatsApp Wali"
                                            value={phone}
                                            onChange={(e) =>
                                                setPhone(e.target.value)
                                            }
                                            required
                                        />
                                        <Button type="submit">
                                            <Search className="size-4" />
                                            <span>Cek Status</span>
                                        </Button>
                                    </form>

                                    {lookupNotFound && (
                                        <p className="text-sm text-destructive">
                                            Data pendaftaran tidak ditemukan.
                                            Pastikan nomor pendaftaran dan nomor
                                            HP wali sesuai.
                                        </p>
                                    )}

                                    {lookupResult && (
                                        <div className="grid gap-3 rounded-lg border p-4 text-sm sm:grid-cols-2">
                                            <div>
                                                <p className="text-xs text-muted-foreground">
                                                    Calon Murid
                                                </p>
                                                <p className="font-medium">
                                                    {lookupResult.full_name}
                                                </p>
                                                <p className="font-mono text-xs text-muted-foreground">
                                                    {
                                                        lookupResult.registration_number
                                                    }
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground">
                                                    Unit Tujuan & Gelombang
                                                </p>
                                                <p className="font-medium">
                                                    {lookupResult.school_name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {lookupResult.period_name} (
                                                    {lookupResult.track})
                                                </p>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground">
                                                    Berkas & Administrasi
                                                </p>
                                                <div className="mt-1 flex flex-wrap gap-1.5">
                                                    <Badge variant="outline">
                                                        {lookupResult.documents_complete
                                                            ? 'Berkas Lengkap'
                                                            : 'Berkas Belum Lengkap'}
                                                    </Badge>
                                                    <Badge
                                                        variant={
                                                            lookupResult.administration_status ===
                                                            'Lunas'
                                                                ? 'default'
                                                                : 'destructive'
                                                        }
                                                    >
                                                        {
                                                            lookupResult.administration_status
                                                        }
                                                    </Badge>
                                                </div>
                                            </div>
                                            <div>
                                                <p className="text-xs text-muted-foreground">
                                                    Status Seleksi
                                                </p>
                                                <Badge className="mt-1">
                                                    {
                                                        lookupResult.selection_status
                                                    }
                                                </Badge>
                                            </div>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </main>
            </div>
        </>
    );
}
