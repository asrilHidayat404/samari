import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    CalendarRange,
    CheckCircle2,
    Download,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import AcademicYearController from '@/actions/App/Http/Controllers/Master/AcademicYearController';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import { DataTable, DataTableColumnHeader } from '@/components/data-table';
import { ExportCsvDialog } from '@/components/export-csv-dialog';
import InputError from '@/components/input-error';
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
import { useServerTable } from '@/hooks/use-server-table';
import type { TablePagination, TableState } from '@/types/school';

type AcademicYearItem = {
    id: number;
    code: string;
    name: string;
    semester: 'Ganjil' | 'Genap';
    start_date: string;
    end_date: string;
    curriculum: string;
    status: 'Akan Datang' | 'Aktif' | 'Selesai';
    admission_periods_count: number;
};

type Props = {
    academicYears: AcademicYearItem[];
    pagination: TablePagination;
    tableState: TableState;
};

export default function TahunAjaranPage({
    academicYears,
    pagination,
    tableState,
}: Props) {
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['academicYears', 'pagination', 'tableState'],
    });
    const [formOpen, setFormOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [editing, setEditing] = useState<AcademicYearItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<AcademicYearItem | null>(
        null,
    );

    const form = useForm({
        code: '',
        name: '2026/2027',
        semester: 'Ganjil' as AcademicYearItem['semester'],
        start_date: '2026-07-13',
        end_date: '2026-12-18',
        curriculum: 'Kurikulum Merdeka',
        status: 'Akan Datang' as AcademicYearItem['status'],
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            code: `TA-${new Date().getFullYear()}-${pagination.total + 1}`,
            name: '2026/2027',
            semester: 'Ganjil',
            start_date: '2026-07-13',
            end_date: '2026-12-18',
            curriculum: 'Kurikulum Merdeka',
            status: 'Akan Datang',
        });
        setFormOpen(true);
    };

    const openEdit = (item: AcademicYearItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            code: item.code,
            name: item.name,
            semester: item.semester,
            start_date: item.start_date,
            end_date: item.end_date,
            curriculum: item.curriculum,
            status: item.status,
        });
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const options = {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        };

        if (editing) {
            form.put(AcademicYearController.update.url(editing.id), options);
        } else {
            form.post(AcademicYearController.store.url(), options);
        }
    };

    const setAsActive = (item: AcademicYearItem) => {
        router.patch(
            AcademicYearController.activate.url(item.id),
            {},
            { preserveScroll: true },
        );
    };

    const columns: ColumnDef<AcademicYearItem>[] = [
        {
            accessorKey: 'code',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Kode" />
            ),
            cell: ({ row }) => (
                <span className="font-mono text-xs">{row.original.code}</span>
            ),
        },
        {
            accessorKey: 'name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Tahun Ajaran" />
            ),
            cell: ({ row }) => (
                <div className="flex items-center gap-2 font-medium">
                    <CalendarRange className="size-4 text-primary" />
                    <span>{row.original.name}</span>
                </div>
            ),
        },
        {
            accessorKey: 'semester',
            header: 'Semester',
            cell: ({ row }) => (
                <Badge variant="outline">{row.original.semester}</Badge>
            ),
        },
        {
            accessorKey: 'start_date',
            header: 'Periode',
            cell: ({ row }) => (
                <span className="text-xs text-muted-foreground">
                    {row.original.start_date} s.d. {row.original.end_date}
                </span>
            ),
        },
        {
            accessorKey: 'curriculum',
            header: 'Kurikulum',
        },
        {
            accessorKey: 'admission_periods_count',
            header: 'Gelombang PPDB',
            cell: ({ row }) => (
                <Badge variant="secondary">
                    {row.original.admission_periods_count} Gelombang
                </Badge>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    variant={
                        row.original.status === 'Aktif'
                            ? 'default'
                            : row.original.status === 'Akan Datang'
                              ? 'secondary'
                              : 'outline'
                    }
                >
                    {row.original.status}
                </Badge>
            ),
        },
        {
            id: 'actions',
            header: () => <span className="sr-only">Aksi</span>,
            cell: ({ row }) => (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <MoreHorizontal className="size-4" />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Aksi</DropdownMenuLabel>
                        {row.original.status !== 'Aktif' && (
                            <DropdownMenuItem
                                onClick={() => setAsActive(row.original)}
                            >
                                <CheckCircle2 className="size-4" />
                                <span>Aktifkan Tahun Ajaran</span>
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                            onClick={() => openEdit(row.original)}
                        >
                            <Pencil className="size-4" />
                            <span>Ubah</span>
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
            <Head title="Tahun Ajaran" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Tahun Ajaran & Semester"
                    description="Kelola kalender tahun ajaran aktif, semester berjalan, dan induk periode pendaftaran PPDB."
                    badge="Master Akademik"
                    actions={
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setExportOpen(true)}
                            >
                                <Download className="size-4" />
                                <span>Export</span>
                            </Button>
                            <Button onClick={openCreate}>
                                <Plus className="size-4" />
                                <span>Tambah Tahun Ajaran</span>
                            </Button>
                        </>
                    }
                />

                <DataTable
                    columns={columns}
                    data={academicYears}
                    searchPlaceholder="Cari kode, tahun ajaran, atau kurikulum..."
                    serverPagination={{
                        page: pagination.current_page,
                        perPage: pagination.per_page,
                        total: pagination.total,
                        lastPage: pagination.last_page,
                    }}
                    serverInitialState={{
                        search: tableState.search ?? undefined,
                        sort: tableState.sort ?? undefined,
                        direction: tableState.direction ?? undefined,
                        filters: {
                            status: tableState.status
                                ? String(tableState.status)
                                : undefined,
                        },
                    }}
                    onServerStateChange={applyServerTableState}
                    isLoading={isLoading}
                    filters={[
                        {
                            columnId: 'status',
                            label: 'Status',
                            options: [
                                { label: 'Aktif', value: 'Aktif' },
                                { label: 'Akan Datang', value: 'Akan Datang' },
                                { label: 'Selesai', value: 'Selesai' },
                            ],
                        },
                    ]}
                />

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>
                                {editing
                                    ? 'Ubah Tahun Ajaran'
                                    : 'Tambah Tahun Ajaran'}
                            </DialogTitle>
                            <DialogDescription>
                                Tetapkan rentang tanggal semester dan kurikulum
                                yang digunakan.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="ta-kode">Kode</Label>
                                    <Input
                                        id="ta-kode"
                                        value={form.data.code}
                                        onChange={(e) =>
                                            form.setData('code', e.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.code} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="ta-tahun">
                                        Tahun Ajaran
                                    </Label>
                                    <Input
                                        id="ta-tahun"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        placeholder="2026/2027"
                                        required
                                    />
                                    <InputError message={form.errors.name} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Semester</Label>
                                    <Select
                                        value={form.data.semester}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'semester',
                                                val as AcademicYearItem['semester'],
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Ganjil">
                                                Ganjil
                                            </SelectItem>
                                            <SelectItem value="Genap">
                                                Genap
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={form.errors.semester}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Status</Label>
                                    <Select
                                        value={form.data.status}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'status',
                                                val as AcademicYearItem['status'],
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Aktif">
                                                Aktif
                                            </SelectItem>
                                            <SelectItem value="Akan Datang">
                                                Akan Datang
                                            </SelectItem>
                                            <SelectItem value="Selesai">
                                                Selesai
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError message={form.errors.status} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="ta-mulai">
                                        Tanggal Mulai
                                    </Label>
                                    <Input
                                        id="ta-mulai"
                                        type="date"
                                        value={form.data.start_date}
                                        onChange={(e) =>
                                            form.setData(
                                                'start_date',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={form.errors.start_date}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="ta-selesai">
                                        Tanggal Selesai
                                    </Label>
                                    <Input
                                        id="ta-selesai"
                                        type="date"
                                        value={form.data.end_date}
                                        onChange={(e) =>
                                            form.setData(
                                                'end_date',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={form.errors.end_date}
                                    />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="ta-kurikulum">
                                        Kurikulum
                                    </Label>
                                    <Input
                                        id="ta-kurikulum"
                                        value={form.data.curriculum}
                                        onChange={(e) =>
                                            form.setData(
                                                'curriculum',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={form.errors.curriculum}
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
                                <Button
                                    type="submit"
                                    disabled={form.processing}
                                >
                                    {editing ? 'Simpan' : 'Tambah'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                <ConfirmDeleteDialog
                    open={Boolean(deleteTarget)}
                    onOpenChange={(open) => !open && setDeleteTarget(null)}
                    itemLabel={
                        deleteTarget
                            ? `${deleteTarget.name} (${deleteTarget.semester})`
                            : undefined
                    }
                    onConfirm={() => {
                        if (deleteTarget) {
                            router.delete(
                                AcademicYearController.destroy.url(
                                    deleteTarget.id,
                                ),
                                {
                                    preserveScroll: true,
                                    onSuccess: () => setDeleteTarget(null),
                                },
                            );
                        }
                    }}
                />

                <ExportCsvDialog
                    open={exportOpen}
                    onOpenChange={setExportOpen}
                    type="academic_years"
                    title="Export Tahun Ajaran (Async Job)"
                    description="Export data tahun ajaran ke Excel (.xlsx) atau CSV secara asynchronous melalui Laravel Queue Job. Filter yang dipilih akan direkam di riwayat export."
                    statusOptions={['Aktif', 'Akan Datang', 'Selesai']}
                    searchPlaceholder="Cari kode / nama tahun ajaran..."
                />
            </div>
        </>
    );
}
