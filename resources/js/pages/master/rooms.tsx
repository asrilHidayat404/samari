import { Head } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import { Building2, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import { DataTable, DataTableColumnHeader } from '@/components/data-table';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import { initialRooms } from '@/data/school-dummy-data';
import type { Room } from '@/data/school-dummy-data';

type RoomForm = Omit<Room, 'id'>;

const emptyForm: RoomForm = {
    kode: '',
    nama: '',
    jenis: 'Ruang Kelas',
    gedung: 'Gedung A Lt. 1',
    kapasitas: 36,
    kondisi: 'Baik',
    status: 'Tersedia',
};

export default function RuanganPage() {
    const [records, setRecords] = useState<Room[]>(initialRooms);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Room | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<Room | null>(null);
    const [form, setForm] = useState<RoomForm>(emptyForm);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm);
        setFormOpen(true);
    };

    const openEdit = (item: Room) => {
        setEditing(item);
        const { id: _id, ...rest } = item;
        setForm(rest);
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.kode.trim() || !form.nama.trim()) {
            toast.error('Kode dan nama ruangan wajib diisi.');
            return;
        }
        if (editing) {
            setRecords((prev) =>
                prev.map((row) =>
                    row.id === editing.id ? { ...form, id: row.id } : row,
                ),
            );
            toast.success(`Ruangan "${form.nama}" berhasil diperbarui.`);
        } else {
            setRecords((prev) => [
                { ...form, id: `rm-${Date.now()}` },
                ...prev,
            ]);
            toast.success(`Ruangan "${form.nama}" berhasil ditambahkan.`);
        }
        setFormOpen(false);
    };

    const columns: ColumnDef<Room>[] = [
        {
            accessorKey: 'kode',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Kode" />
            ),
            cell: ({ row }) => (
                <span className="font-mono text-xs font-medium">
                    {row.original.kode}
                </span>
            ),
        },
        {
            accessorKey: 'nama',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nama Ruangan" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.nama}</p>
                    <p className="text-xs text-muted-foreground">
                        {row.original.gedung}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'jenis',
            header: 'Jenis',
            cell: ({ row }) => (
                <Badge variant="outline">{row.original.jenis}</Badge>
            ),
        },
        {
            accessorKey: 'kapasitas',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Kapasitas" />
            ),
            cell: ({ row }) => <span>{row.original.kapasitas} orang</span>,
        },
        {
            accessorKey: 'kondisi',
            header: 'Kondisi',
            cell: ({ row }) => (
                <Badge
                    variant={
                        row.original.kondisi === 'Baik'
                            ? 'secondary'
                            : 'destructive'
                    }
                >
                    {row.original.kondisi}
                </Badge>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    variant={
                        row.original.status === 'Tersedia'
                            ? 'default'
                            : 'outline'
                    }
                >
                    {row.original.status}
                </Badge>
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
                        <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                        <DropdownMenuItem
                            onClick={() => openEdit(row.original)}
                        >
                            <Pencil className="size-4" />
                            <span>Edit</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            variant="destructive"
                            onClick={() => setDeleteTarget(row.original)}
                        >
                            <Trash2 className="size-4" />
                            <span>Hapus</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ];

    return (
        <>
            <Head title="Master Ruang & Fasilitas" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Master Ruang & Fasilitas"
                    description="Pendataan ruang kelas, laboratorium, perpustakaan, aula, dan kondisi sarana prasarana."
                    badge="Data Master"
                    actions={
                        <Button onClick={openCreate}>
                            <Plus className="size-4" />
                            <span>Tambah Ruangan</span>
                        </Button>
                    }
                />

                <DataTable
                    columns={columns}
                    data={records}
                    searchPlaceholder="Cari kode, nama ruangan, gedung..."
                    filters={[
                        {
                            columnId: 'jenis',
                            label: 'Jenis',
                            options: [
                                { label: 'Ruang Kelas', value: 'Ruang Kelas' },
                                {
                                    label: 'Laboratorium',
                                    value: 'Laboratorium',
                                },
                                {
                                    label: 'Perpustakaan',
                                    value: 'Perpustakaan',
                                },
                                { label: 'Aula', value: 'Aula' },
                                { label: 'Kantor', value: 'Kantor' },
                            ],
                        },
                        {
                            columnId: 'kondisi',
                            label: 'Kondisi',
                            options: [
                                { label: 'Baik', value: 'Baik' },
                                {
                                    label: 'Perlu Perbaikan',
                                    value: 'Perlu Perbaikan',
                                },
                                { label: 'Rusak Berat', value: 'Rusak Berat' },
                            ],
                        },
                    ]}
                />

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Building2 className="size-4" />
                                <span>
                                    {editing
                                        ? 'Edit Ruangan'
                                        : 'Tambah Ruangan'}
                                </span>
                            </DialogTitle>
                            <DialogDescription>
                                Lengkapi informasi ruang dan kondisi fasilitas.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="kode">Kode Ruang</Label>
                                    <Input
                                        id="kode"
                                        value={form.kode}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                kode: e.target.value,
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Jenis Ruangan</Label>
                                    <Select
                                        value={form.jenis}
                                        onValueChange={(val) =>
                                            setForm({
                                                ...form,
                                                jenis: val as Room['jenis'],
                                            })
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Ruang Kelas">
                                                Ruang Kelas
                                            </SelectItem>
                                            <SelectItem value="Laboratorium">
                                                Laboratorium
                                            </SelectItem>
                                            <SelectItem value="Perpustakaan">
                                                Perpustakaan
                                            </SelectItem>
                                            <SelectItem value="Aula">
                                                Aula
                                            </SelectItem>
                                            <SelectItem value="Kantor">
                                                Kantor
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="nama">Nama Ruangan</Label>
                                    <Input
                                        id="nama"
                                        value={form.nama}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                nama: e.target.value,
                                            })
                                        }
                                        required
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="gedung">
                                        Lokasi / Gedung
                                    </Label>
                                    <Input
                                        id="gedung"
                                        value={form.gedung}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                gedung: e.target.value,
                                            })
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="kapasitas">Kapasitas</Label>
                                    <Input
                                        id="kapasitas"
                                        type="number"
                                        value={form.kapasitas}
                                        onChange={(e) =>
                                            setForm({
                                                ...form,
                                                kapasitas:
                                                    Number(e.target.value) || 0,
                                            })
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Kondisi</Label>
                                    <Select
                                        value={form.kondisi}
                                        onValueChange={(val) =>
                                            setForm({
                                                ...form,
                                                kondisi: val as Room['kondisi'],
                                            })
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Baik">
                                                Baik
                                            </SelectItem>
                                            <SelectItem value="Perlu Perbaikan">
                                                Perlu Perbaikan
                                            </SelectItem>
                                            <SelectItem value="Rusak Berat">
                                                Rusak Berat
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Status</Label>
                                    <Select
                                        value={form.status}
                                        onValueChange={(val) =>
                                            setForm({
                                                ...form,
                                                status: val as Room['status'],
                                            })
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Tersedia">
                                                Tersedia
                                            </SelectItem>
                                            <SelectItem value="Digunakan">
                                                Digunakan
                                            </SelectItem>
                                            <SelectItem value="Perawatan">
                                                Perawatan
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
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
                    itemLabel={deleteTarget?.nama}
                    onConfirm={() => {
                        if (!deleteTarget) return;
                        setRecords((prev) =>
                            prev.filter((r) => r.id !== deleteTarget.id),
                        );
                        toast.success('Ruangan berhasil dihapus.');
                    }}
                />
            </div>
        </>
    );
}

RuanganPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Data Master', href: '/master/ruangan' },
        { title: 'Ruang & Fasilitas', href: '/master/ruangan' },
    ],
};
