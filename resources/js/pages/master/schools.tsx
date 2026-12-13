import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Building2,
    Download,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
    UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import SchoolController from '@/actions/App/Http/Controllers/Master/SchoolController';
import { AssignTeacherDialog } from '@/components/assign-teacher-dialog';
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
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { usePermission } from '@/hooks/use-permission';
import { useServerTable } from '@/hooks/use-server-table';
import { schoolLevelBadgeClass, statusBadgeClass } from '@/lib/school-badges';
import type { SchoolItem, TablePagination, TableState } from '@/types/school';

type Props = {
    schools: SchoolItem[];
    pagination: TablePagination;
    tableState: TableState;
};

const emptyForm = {
    nsm: '',
    npsn: '',
    name: '',
    level: 'MI' as SchoolItem['level'],
    phone: '',
    email: '',
    address: '',
    status: 'Aktif' as SchoolItem['status'],
};

export default function MadrasahPage({
    schools,
    pagination,
    tableState,
}: Props) {
    const { can } = usePermission();
    const canCreate = can('schools.create');
    const canUpdate = can('schools.update');
    const canDelete = can('schools.delete');
    const canAssignHeadmaster = can('schools.assign_headmaster');
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['schools', 'pagination', 'tableState'],
    });

    const [formOpen, setFormOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [editing, setEditing] = useState<SchoolItem | null>(null);
    const [assignTarget, setAssignTarget] = useState<SchoolItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<SchoolItem | null>(null);

    const form = useForm(emptyForm);

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData(emptyForm);
        setFormOpen(true);
    };

    const openEdit = (item: SchoolItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            nsm: item.nsm,
            npsn: item.npsn ?? '',
            name: item.name,
            level: item.level,
            phone: item.phone,
            email: item.email ?? '',
            address: item.address,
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
            form.put(SchoolController.update.url(editing.id), options);
        } else {
            form.post(SchoolController.store.url(), options);
        }
    };

    const columns: ColumnDef<SchoolItem>[] = [
        {
            accessorKey: 'nsm',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="NSM / NPSN" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-mono text-xs font-medium">
                        {row.original.nsm}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                        NPSN: {row.original.npsn || '-'}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nama Madrasah" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.name}</p>
                    <p className="text-xs text-muted-foreground">
                        {row.original.phone}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'level',
            header: 'Jenjang',
            cell: ({ row }) => (
                <Badge
                    variant="outline"
                    className={schoolLevelBadgeClass(row.original.level)}
                >
                    {row.original.level}
                </Badge>
            ),
        },
        {
            accessorKey: 'headmaster_name',
            header: 'Kepala Madrasah',
            cell: ({ row }) => {
                const item = row.original;
                if (item.headmaster_name) {
                    return (
                        <div className="flex items-center gap-2">
                            <span className="size-2 shrink-0 rounded-full bg-emerald-500" />
                            <span className="text-sm font-medium">
                                {item.headmaster_name}
                            </span>
                        </div>
                    );
                }
                if (canAssignHeadmaster) {
                    return (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 gap-1.5 border-amber-500/35 bg-amber-500/10 text-xs text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
                            onClick={() => setAssignTarget(item)}
                        >
                            <UserCheck className="size-3.5" />
                            <span>Assign Kepala</span>
                        </Button>
                    );
                }

                return (
                    <span className="text-xs text-muted-foreground">
                        Belum ditetapkan
                    </span>
                );
            },
        },
        {
            id: 'ringkasan',
            header: 'Statistik Unit',
            cell: ({ row }) => (
                <div className="flex flex-wrap gap-1.5 text-xs">
                    <Badge
                        variant="outline"
                        className="border-teal-500/25 bg-teal-500/10 text-teal-700 dark:text-teal-300"
                    >
                        {row.original.classes_count} Kelas
                    </Badge>
                    <Badge
                        variant="outline"
                        className="border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300"
                    >
                        {row.original.teachers_count} Guru
                    </Badge>
                    <Badge
                        variant="outline"
                        className="border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                    >
                        {row.original.students_count} Murid
                    </Badge>
                </div>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    variant="outline"
                    className={statusBadgeClass(row.original.status)}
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
                        <DropdownMenuLabel>Aksi Madrasah</DropdownMenuLabel>
                        {canAssignHeadmaster && (
                            <DropdownMenuItem
                                onClick={() => setAssignTarget(row.original)}
                            >
                                <UserCheck className="size-4" />
                                <span>Assign Kepala Madrasah</span>
                            </DropdownMenuItem>
                        )}
                        {canUpdate && (
                            <DropdownMenuItem
                                onClick={() => openEdit(row.original)}
                            >
                                <Pencil className="size-4" />
                                <span>Edit Madrasah</span>
                            </DropdownMenuItem>
                        )}
                        {canDelete && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() =>
                                        setDeleteTarget(row.original)
                                    }
                                >
                                    <Trash2 className="size-4" />
                                    <span>Hapus</span>
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            ),
        },
    ];

    return (
        <>
            <Head title="Master Madrasah" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Data Madrasah — Raudhatul Ihsan"
                    description="Kelola unit madrasah (RA, MI, MTs, MA) dan penugasan Kepala Madrasah dari data guru."
                    badge="Data Master"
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
                            {canCreate && (
                                <Button onClick={openCreate}>
                                    <Plus className="size-4" />
                                    <span>Tambah Madrasah</span>
                                </Button>
                            )}
                        </>
                    }
                />

                <DataTable
                    columns={columns}
                    data={schools}
                    searchPlaceholder="Cari NSM, NPSN, nama madrasah, kepala..."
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
                            level: tableState.level
                                ? String(tableState.level)
                                : undefined,
                            status: tableState.status
                                ? String(tableState.status)
                                : undefined,
                        },
                    }}
                    onServerStateChange={applyServerTableState}
                    isLoading={isLoading}
                    filters={[
                        {
                            columnId: 'level',
                            label: 'Jenjang',
                            options: [
                                { label: 'RA', value: 'RA' },
                                { label: 'MI', value: 'MI' },
                                { label: 'MTs', value: 'MTs' },
                                { label: 'MA', value: 'MA' },
                                { label: 'Diniyah', value: 'Diniyah' },
                            ],
                        },
                        {
                            columnId: 'status',
                            label: 'Status',
                            options: [
                                { label: 'Aktif', value: 'Aktif' },
                                { label: 'Nonaktif', value: 'Nonaktif' },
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
                                        ? 'Edit Data Madrasah'
                                        : 'Tambah Madrasah Baru'}
                                </span>
                            </DialogTitle>
                            <DialogDescription>
                                Kepala madrasah bersifat opsional saat pembuatan
                                dan dapat di-assign dari data guru.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="nsm">NSM</Label>
                                    <Input
                                        id="nsm"
                                        value={form.data.nsm}
                                        onChange={(e) =>
                                            form.setData('nsm', e.target.value)
                                        }
                                        placeholder="111232730002"
                                        required
                                    />
                                    <InputError message={form.errors.nsm} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="npsn">NPSN</Label>
                                    <Input
                                        id="npsn"
                                        value={form.data.npsn}
                                        onChange={(e) =>
                                            form.setData('npsn', e.target.value)
                                        }
                                        placeholder="60708902"
                                    />
                                    <InputError message={form.errors.npsn} />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="name">Nama Madrasah</Label>
                                    <Input
                                        id="name"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        placeholder="Contoh: MI Raudhatul Ihsan"
                                        required
                                    />
                                    <InputError message={form.errors.name} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Jenjang</Label>
                                    <Select
                                        value={form.data.level}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'level',
                                                val as SchoolItem['level'],
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="RA">
                                                RA
                                            </SelectItem>
                                            <SelectItem value="MI">
                                                MI
                                            </SelectItem>
                                            <SelectItem value="MTs">
                                                MTs
                                            </SelectItem>
                                            <SelectItem value="MA">
                                                MA
                                            </SelectItem>
                                            <SelectItem value="Diniyah">
                                                Diniyah
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError message={form.errors.level} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Status</Label>
                                    <Select
                                        value={form.data.status}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'status',
                                                val as SchoolItem['status'],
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
                                            <SelectItem value="Nonaktif">
                                                Nonaktif
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError message={form.errors.status} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="phone">No. Telepon</Label>
                                    <Input
                                        id="phone"
                                        value={form.data.phone}
                                        onChange={(e) =>
                                            form.setData(
                                                'phone',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.phone} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={form.data.email}
                                        onChange={(e) =>
                                            form.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <InputError message={form.errors.email} />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="address">Alamat</Label>
                                    <Textarea
                                        id="address"
                                        value={form.data.address}
                                        onChange={(e) =>
                                            form.setData(
                                                'address',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.address} />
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
                                    {form.processing && <Spinner />}
                                    <span>Simpan</span>
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                <AssignTeacherDialog
                    open={!!assignTarget}
                    onOpenChange={(open) => !open && setAssignTarget(null)}
                    title={`Assign Kepala Madrasah — ${assignTarget?.name ?? ''}`}
                    description="Menampilkan guru aktif pada madrasah yang dipilih. Hanya guru yang belum menjabat Kepala Madrasah yang dapat dipilih (Wali Kelas tetap dapat merangkap)."
                    mode="headmaster"
                    schoolId={assignTarget?.id ?? null}
                    targetId={assignTarget?.id ?? null}
                    currentTeacherId={
                        assignTarget?.headmaster_teacher_id ?? null
                    }
                    actionUrl={
                        assignTarget
                            ? SchoolController.assignHeadmaster.url(
                                  assignTarget.id,
                              )
                            : null
                    }
                />

                <ConfirmDeleteDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => !open && setDeleteTarget(null)}
                    itemLabel={deleteTarget?.name}
                    onConfirm={() => {
                        if (!deleteTarget) return;
                        router.delete(
                            SchoolController.destroy.url(deleteTarget.id),
                            { preserveScroll: true },
                        );
                    }}
                />

                <ExportCsvDialog
                    open={exportOpen}
                    onOpenChange={setExportOpen}
                    type="schools"
                    title="Export Data Madrasah (Async Job)"
                    description="Export data madrasah ke Excel (.xlsx) atau CSV secara asynchronous melalui Laravel Queue Job. Filter yang dipilih akan direkam di riwayat export."
                    statusOptions={['Aktif', 'Nonaktif']}
                    searchPlaceholder="Cari NSM, NPSN, nama madrasah..."
                />
            </div>
        </>
    );
}

MadrasahPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Data Master', href: '/master/madrasah' },
        { title: 'Madrasah', href: '/master/madrasah' },
    ],
};
