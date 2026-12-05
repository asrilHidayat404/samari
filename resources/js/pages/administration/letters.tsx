import { Head } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    FileText,
    Inbox,
    MoreHorizontal,
    Pencil,
    Plus,
    Send,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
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
    DropdownMenuSeparator,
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
import { initialLetters } from '@/data/school-dummy-data';
import type { SchoolLetter } from '@/data/school-dummy-data';

type LetterForm = Omit<SchoolLetter, 'id'>;

const emptyForm: LetterForm = {
    nomorSurat: '',
    jenis: 'Surat Keluar',
    perihal: '',
    pihakTerkait: '',
    kategori: 'Dinas',
    tanggalSurat: '2026-11-30',
    status: 'Baru',
};

export default function PersuratanPage() {
    const [records, setRecords] = useState<SchoolLetter[]>(initialLetters);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<SchoolLetter | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<SchoolLetter | null>(null);
    const [form, setForm] = useState<LetterForm>(emptyForm);

    const openCreate = () => {
        setEditing(null);
        setForm({
            ...emptyForm,
            nomorSurat: `09${records.length + 1}/SM-SAMARI/XI/2026`,
        });
        setFormOpen(true);
    };

    const openEdit = (item: SchoolLetter) => {
        setEditing(item);
        const { id: _id, ...rest } = item;
        setForm(rest);
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.nomorSurat.trim() || !form.perihal.trim()) {
            toast.error('Nomor surat dan perihal wajib diisi.');
            return;
        }
        if (editing) {
            setRecords((prev) =>
                prev.map((row) =>
                    row.id === editing.id ? { ...form, id: row.id } : row,
                ),
            );
            toast.success('Data surat berhasil diperbarui.');
        } else {
            setRecords((prev) => [
                { ...form, id: `srt-${Date.now()}` },
                ...prev,
            ]);
            toast.success('Surat baru berhasil dicatat.');
        }
        setFormOpen(false);
    };

    const columns: ColumnDef<SchoolLetter>[] = [
        {
            accessorKey: 'nomorSurat',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nomor Surat" />
            ),
            cell: ({ row }) => (
                <span className="font-mono text-xs font-medium">
                    {row.original.nomorSurat}
                </span>
            ),
        },
        {
            accessorKey: 'jenis',
            header: 'Jenis',
            cell: ({ row }) => (
                <Badge
                    variant={
                        row.original.jenis === 'Surat Masuk'
                            ? 'secondary'
                            : 'outline'
                    }
                >
                    {row.original.jenis}
                </Badge>
            ),
        },
        {
            accessorKey: 'perihal',
            header: 'Perihal',
            cell: ({ row }) => (
                <div className="max-w-xs">
                    <p className="truncate font-medium">
                        {row.original.perihal}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                        {row.original.pihakTerkait}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'kategori',
            header: 'Kategori',
        },
        {
            accessorKey: 'tanggalSurat',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Tanggal" />
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    variant={
                        row.original.status === 'Terkirim' ||
                        row.original.status === 'Diarsipkan'
                            ? 'default'
                            : 'secondary'
                    }
                >
                    {row.original.status}
                </Badge>
            ),
        },
        {
            id: 'actions',
            enableHiding: false,
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-8"
                            >
                                <MoreHorizontal className="size-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => openEdit(item)}>
                                <Pencil className="size-4" />
                                <span>Edit Surat</span>
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                                variant="destructive"
                                onClick={() => setDeleteTarget(item)}
                            >
                                <Trash2 className="size-4" />
                                <span>Hapus</span>
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];

    const masukCount = records.filter((r) => r.jenis === 'Surat Masuk').length;
    const keluarCount = records.filter(
        (r) => r.jenis === 'Surat Keluar',
    ).length;

    return (
        <>
            <Head title="Persuratan Sekolah" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Administrasi Persuratan"
                    description="Pencatatan agenda surat masuk, surat keluar, dan arsip dokumen tata usaha sekolah."
                    badge="Administrasi"
                    actions={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            <span>Catat Surat</span>
                        </Button>
                    }
                />

                <div className="grid gap-3 sm:grid-cols-3">
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Total Arsip Surat
                            </CardDescription>
                            <FileText className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">
                                {records.length}
                            </p>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Surat Masuk
                            </CardDescription>
                            <Inbox className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">{masukCount}</p>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 py-3">
                        <CardHeader className="flex flex-row items-center justify-between px-4 pb-0">
                            <CardDescription className="text-xs">
                                Surat Keluar
                            </CardDescription>
                            <Send className="size-3.5 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="px-4">
                            <p className="text-xl font-bold">{keluarCount}</p>
                        </CardContent>
                    </Card>
                </div>

                <DataTable
                    columns={columns}
                    data={records}
                    searchPlaceholder="Cari nomor surat, perihal, instansi..."
                    filters={[
                        {
                            columnId: 'jenis',
                            label: 'Jenis',
                            options: [
                                { label: 'Surat Masuk', value: 'Surat Masuk' },
                                {
                                    label: 'Surat Keluar',
                                    value: 'Surat Keluar',
                                },
                            ],
                        },
                        {
                            columnId: 'kategori',
                            label: 'Kategori',
                            options: [
                                { label: 'Dinas', value: 'Dinas' },
                                { label: 'Undangan', value: 'Undangan' },
                                {
                                    label: 'Keterangan Siswa',
                                    value: 'Keterangan Siswa',
                                },
                                { label: 'Keputusan', value: 'Keputusan' },
                            ],
                        },
                    ]}
                />

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>
                                {editing
                                    ? 'Edit Data Surat'
                                    : 'Catat Surat Baru'}
                            </DialogTitle>
                            <DialogDescription>
                                Kelola rincian surat masuk atau surat keluar
                                tata usaha.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="nomorSurat">
                                        Nomor Surat
                                    </Label>
                                    <Input
                                        id="nomorSurat"
                                        value={form.nomorSurat}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                nomorSurat: e.target.value,
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="tanggalSurat">
                                        Tanggal Surat
                                    </Label>
                                    <Input
                                        id="tanggalSurat"
                                        type="date"
                                        value={form.tanggalSurat}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                tanggalSurat: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Jenis Surat</Label>
                                    <Select
                                        value={form.jenis}
                                        onValueChange={(val) =>
                                            setForm({
                                                ...form,
                                                jenis: val as SchoolLetter['jenis'],
                                            })
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Surat Masuk">
                                                Surat Masuk
                                            </SelectItem>
                                            <SelectItem value="Surat Keluar">
                                                Surat Keluar
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Kategori</Label>
                                    <Select
                                        value={form.kategori}
                                        onValueChange={(val) =>
                                            setForm({
                                                ...form,
                                                kategori:
                                                    val as SchoolLetter['kategori'],
                                            })
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Dinas">
                                                Dinas
                                            </SelectItem>
                                            <SelectItem value="Undangan">
                                                Undangan
                                            </SelectItem>
                                            <SelectItem value="Keterangan Siswa">
                                                Keterangan Siswa
                                            </SelectItem>
                                            <SelectItem value="Keputusan">
                                                Keputusan
                                            </SelectItem>
                                            <SelectItem value="Lainnya">
                                                Lainnya
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="perihal">Perihal</Label>
                                    <Input
                                        id="perihal"
                                        value={form.perihal}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                perihal: e.target.value,
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="pihakTerkait">
                                        Asal / Tujuan Surat
                                    </Label>
                                    <Input
                                        id="pihakTerkait"
                                        value={form.pihakTerkait}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                pihakTerkait: e.target.value,
                                            })
                                        }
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

                <ConfirmDeleteDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => !open && setDeleteTarget(null)}
                    itemLabel={deleteTarget?.nomorSurat}
                    onConfirm={() => {
                        if (!deleteTarget) return;
                        setRecords((prev) =>
                            prev.filter((r) => r.id !== deleteTarget.id),
                        );
                        toast.success('Surat berhasil dihapus.');
                    }}
                />
            </div>
        </>
    );
}

PersuratanPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Administrasi', href: '/administrasi/persuratan' },
        { title: 'Persuratan', href: '/administrasi/persuratan' },
    ],
};
