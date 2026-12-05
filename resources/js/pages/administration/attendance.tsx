import { Head } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    CheckCircle2,
    ClipboardCheck,
    FileWarning,
    MoreHorizontal,
    Pencil,
    Plus,
    Thermometer,
    UserX,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { DataTable, DataTableColumnHeader } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
} from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { initialAttendance } from '@/data/school-dummy-data';
import type { AttendanceRecord } from '@/data/school-dummy-data';

type AttendanceForm = Omit<AttendanceRecord, 'id'>;

const emptyForm: AttendanceForm = {
    tanggal: '2026-11-30',
    nis: '',
    namaSiswa: '',
    kelas: 'X IPA 1',
    status: 'Hadir',
    jamMasuk: '06:55',
    keterangan: '',
};

function statusBadgeVariant(status: AttendanceRecord['status']) {
    switch (status) {
        case 'Hadir':
            return 'default';
        case 'Alpa':
            return 'destructive';
        case 'Izin':
        case 'Sakit':
            return 'secondary';
    }
}

export default function PresensiPage() {
    const [records, setRecords] =
        useState<AttendanceRecord[]>(initialAttendance);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<AttendanceRecord | null>(null);
    const [form, setForm] = useState<AttendanceForm>(emptyForm);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(true);
    };

    const openEdit = (item: AttendanceRecord) => {
        setEditing(item);
        const { id: _id, ...rest } = item;
        setForm(rest);
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.namaSiswa.trim() || !form.nis.trim()) {
            toast.error('NIS dan nama siswa wajib diisi.');
            return;
        }
        if (editing) {
            setRecords((prev) =>
                prev.map((row) =>
                    row.id === editing.id ? { ...form, id: row.id } : row,
                ),
            );
            toast.success(`Presensi ${form.namaSiswa} diperbarui.`);
        } else {
            setRecords((prev) => [
                { ...form, id: `att-${Date.now()}` },
                ...prev,
            ]);
            toast.success(`Presensi ${form.namaSiswa} ditambahkan.`);
        }
        setFormOpen(false);
    };

    const hadirCount = records.filter((r) => r.status === 'Hadir').length;
    const izinCount = records.filter((r) => r.status === 'Izin').length;
    const sakitCount = records.filter((r) => r.status === 'Sakit').length;
    const alpaCount = records.filter((r) => r.status === 'Alpa').length;

    const columns: ColumnDef<AttendanceRecord>[] = [
        {
            accessorKey: 'tanggal',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Tanggal" />
            ),
        },
        {
            accessorKey: 'namaSiswa',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nama Siswa" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.namaSiswa}</p>
                    <p className="text-xs text-muted-foreground">
                        NIS: {row.original.nis}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'kelas',
            header: 'Kelas',
        },
        {
            accessorKey: 'jamMasuk',
            header: 'Jam Masuk',
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge variant={statusBadgeVariant(row.original.status)}>
                    {row.original.status}
                </Badge>
            ),
        },
        {
            accessorKey: 'keterangan',
            header: 'Keterangan',
            cell: ({ row }) => (
                <span className="text-xs text-muted-foreground">
                    {row.original.keterangan || '-'}
                </span>
            ),
        },
        {
            id: 'actions',
            enableHiding: false,
            cell: ({ row }) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="size-8">
                            <MoreHorizontal className="size-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Aksi Presensi</DropdownMenuLabel>
                        <DropdownMenuItem
                            onClick={() => openEdit(row.original)}
                        >
                            <Pencil className="size-4" />
                            <span>Ubah Status / Catatan</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ];

    return (
        <>
            <Head title="Presensi & Izin" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Presensi & Perizinan Siswa"
                    description="Pemantauan kehadiran harian, surat izin, sakit, dan ketidakhadiran siswa per rombel."
                    badge="Administrasi"
                    actions={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            <span>Input Presensi</span>
                        </Button>
                    }
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Hadir
                            </CardDescription>
                            <CheckCircle2 className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">{hadirCount}</p>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Izin
                            </CardDescription>
                            <FileWarning className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">{izinCount}</p>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Sakit
                            </CardDescription>
                            <Thermometer className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">{sakitCount}</p>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Alpa
                            </CardDescription>
                            <UserX className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">{alpaCount}</p>
                        </CardContent>
                    </Card>
                </div>

                <DataTable
                    columns={columns}
                    data={records}
                    searchPlaceholder="Cari nama siswa, NIS, kelas..."
                    filters={[
                        {
                            columnId: 'status',
                            label: 'Status',
                            options: [
                                { label: 'Hadir', value: 'Hadir' },
                                { label: 'Izin', value: 'Izin' },
                                { label: 'Sakit', value: 'Sakit' },
                                { label: 'Alpa', value: 'Alpa' },
                            ],
                        },
                        {
                            columnId: 'kelas',
                            label: 'Kelas',
                            options: [
                                { label: 'X IPA 1', value: 'X IPA 1' },
                                { label: 'X IPA 2', value: 'X IPA 2' },
                                { label: 'XI IPA 1', value: 'XI IPA 1' },
                                { label: 'XI IPS 1', value: 'XI IPS 1' },
                                { label: 'XII IPA 1', value: 'XII IPA 1' },
                                { label: 'XII IPS 1', value: 'XII IPS 1' },
                            ],
                        },
                    ]}
                />

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <ClipboardCheck className="size-4" />
                                <span>
                                    {editing
                                        ? 'Ubah Presensi Siswa'
                                        : 'Input Presensi Manual'}
                                </span>
                            </DialogTitle>
                            <DialogDescription>
                                Catat kehadiran atau keterangan izin siswa.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="nis">NIS</Label>
                                    <Input
                                        id="nis"
                                        value={form.nis}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                nis: e.target.value,
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="kelas">Kelas</Label>
                                    <Input
                                        id="kelas"
                                        value={form.kelas}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                kelas: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="namaSiswa">
                                        Nama Siswa
                                    </Label>
                                    <Input
                                        id="namaSiswa"
                                        value={form.namaSiswa}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                namaSiswa: e.target.value,
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Status Kehadiran</Label>
                                    <Select
                                        value={form.status}
                                        onValueChange={(val) =>
                                            setForm({
                                                ...form,
                                                status: val as AttendanceRecord['status'],
                                            })
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Hadir">
                                                Hadir
                                            </SelectItem>
                                            <SelectItem value="Izin">
                                                Izin
                                            </SelectItem>
                                            <SelectItem value="Sakit">
                                                Sakit
                                            </SelectItem>
                                            <SelectItem value="Alpa">
                                                Alpa
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="jamMasuk">Jam Masuk</Label>
                                    <Input
                                        id="jamMasuk"
                                        value={form.jamMasuk}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                jamMasuk: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="keterangan">
                                        Keterangan
                                    </Label>
                                    <Textarea
                                        id="keterangan"
                                        value={form.keterangan}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                keterangan: e.target.value,
                                            })
                                        }
                                        placeholder="Catatan kehadiran / surat izin..."
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setFormOpen(false)}
                                >
                                    Batal
                                </Button>
                                <Button type="submit">Simpan</Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

PresensiPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Administrasi', href: '/administrasi/presensi' },
        { title: 'Presensi & Izin', href: '/administrasi/presensi' },
    ],
};
