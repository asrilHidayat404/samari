import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Briefcase,
    Download,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
    Upload,
} from 'lucide-react';
import { useState } from 'react';
import StaffMemberController from '@/actions/App/Http/Controllers/Master/StaffMemberController';
import { AsyncSelect, fetchOptionList } from '@/components/async-select';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import { DataTable, DataTableColumnHeader } from '@/components/data-table';
import { ExportCsvDialog } from '@/components/export-csv-dialog';
import { ImportCsvDialog } from '@/components/import-csv-dialog';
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
import { useServerTable } from '@/hooks/use-server-table';
import { employmentBadgeClass, statusBadgeClass } from '@/lib/school-badges';
import type {
    ImportLogItem,
    SchoolOption,
    StaffMemberItem,
    TablePagination,
    TableState,
} from '@/types/school';

type Props = {
    staffMembers: StaffMemberItem[];
    pagination: TablePagination;
    tableState: TableState;
    schools: SchoolOption[];
    importLogs: ImportLogItem[];
};

export default function StaffPage({
    staffMembers,
    pagination,
    tableState,
    schools,
    importLogs,
}: Props) {
    const [formOpen, setFormOpen] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [editing, setEditing] = useState<StaffMemberItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<StaffMemberItem | null>(
        null,
    );
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['staffMembers', 'pagination', 'tableState'],
        filterParams: { school_name: 'school_id' },
    });

    const defaultSchoolId = schools[0]?.id ? String(schools[0].id) : '';

    const form = useForm({
        school_id: defaultSchoolId,
        employee_code: '',
        name: '',
        gender: 'L' as 'L' | 'P',
        role_title: '',
        employment_status: 'GTY' as StaffMemberItem['employment_status'],
        phone: '',
        email: '',
        status: 'Aktif' as StaffMemberItem['status'],
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            school_id: defaultSchoolId,
            employee_code: '',
            name: '',
            gender: 'L',
            role_title: '',
            employment_status: 'GTY',
            phone: '',
            email: '',
            status: 'Aktif',
        });
        setFormOpen(true);
    };

    const openEdit = (item: StaffMemberItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            school_id: String(item.school_id),
            employee_code: item.employee_code,
            name: item.name,
            gender: item.gender,
            role_title: item.role_title,
            employment_status: item.employment_status,
            phone: item.phone,
            email: item.email ?? '',
            status: item.status,
        });
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            school_id: Number(data.school_id),
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        };

        if (editing) {
            form.put(StaffMemberController.update.url(editing.id), options);
        } else {
            form.post(StaffMemberController.store.url(), options);
        }
    };

    const columns: ColumnDef<StaffMemberItem>[] = [
        {
            accessorKey: 'employee_code',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Kode Staff" />
            ),
            cell: ({ row }) => (
                <span className="font-mono text-xs font-medium">
                    {row.original.employee_code}
                </span>
            ),
        },
        {
            accessorKey: 'name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nama Lengkap" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.name}</p>
                    <p className="text-xs text-muted-foreground">
                        {row.original.email || row.original.phone}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'school_name',
            header: 'Madrasah',
        },
        {
            accessorKey: 'role_title',
            header: 'Jabatan / Bagian',
        },
        {
            accessorKey: 'employment_status',
            header: 'Kepegawaian',
            cell: ({ row }) => (
                <Badge
                    variant="outline"
                    className={employmentBadgeClass(
                        row.original.employment_status,
                    )}
                >
                    {row.original.employment_status}
                </Badge>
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
                        <DropdownMenuLabel>Aksi Staff</DropdownMenuLabel>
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
            <Head title="Master Staff" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Data Staff & Tenaga Kependidikan"
                    description="Kelola staf tata usaha, bendahara, operator EMIS/SIMPATIKA, dan petugas layanan madrasah."
                    badge="Data Master"
                    actions={
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                className="border-emerald-600/30 bg-emerald-500/[0.06] text-emerald-700 hover:bg-emerald-500/15 dark:border-emerald-400/30 dark:text-emerald-300"
                                onClick={() => setImportOpen(true)}
                                disabled={schools.length === 0}
                            >
                                <Upload className="size-4" />
                                <span>Import Excel / CSV</span>
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setExportOpen(true)}
                            >
                                <Download className="size-4" />
                                <span>Export</span>
                            </Button>
                            <Button
                                onClick={openCreate}
                                disabled={schools.length === 0}
                            >
                                <Plus className="size-4" />
                                <span>Tambah Staff</span>
                            </Button>
                        </>
                    }
                />

                <DataTable
                    columns={columns}
                    data={staffMembers}
                    searchPlaceholder="Cari kode staff, nama, jabatan, madrasah..."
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
                            school_name: tableState.school_id
                                ? String(tableState.school_id)
                                : undefined,
                            employment_status: tableState.employment_status
                                ? String(tableState.employment_status)
                                : undefined,
                        },
                    }}
                    onServerStateChange={applyServerTableState}
                    isLoading={isLoading}
                    filters={[
                        {
                            columnId: 'school_name',
                            label: 'Madrasah',
                            options: schools.map((s) => ({
                                label: s.name,
                                value: String(s.id),
                            })),
                        },
                        {
                            columnId: 'employment_status',
                            label: 'Kepegawaian',
                            options: [
                                { label: 'PNS', value: 'PNS' },
                                { label: 'PPPK', value: 'PPPK' },
                                { label: 'GTY', value: 'GTY' },
                                { label: 'Honorer', value: 'Honorer' },
                            ],
                        },
                    ]}
                />

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Briefcase className="size-4" />
                                <span>
                                    {editing
                                        ? 'Edit Data Staff'
                                        : 'Tambah Staff'}
                                </span>
                            </DialogTitle>
                            <DialogDescription>
                                Lengkapi profil staf dan penempatannya di
                                madrasah.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label>Madrasah</Label>
                                    <AsyncSelect
                                        value={form.data.school_id}
                                        onChange={(val) =>
                                            form.setData('school_id', val)
                                        }
                                        placeholder="Pilih madrasah"
                                        initialOptions={schools.map((s) => ({
                                            value: String(s.id),
                                            label: `${s.level} — ${s.name}`,
                                        }))}
                                        loadOptions={(search) =>
                                            fetchOptionList(
                                                '/master/options/schools',
                                                { search },
                                            )
                                        }
                                    />
                                    <InputError
                                        message={form.errors.school_id}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="employee_code">
                                        Kode Staff
                                    </Label>
                                    <Input
                                        id="employee_code"
                                        value={form.data.employee_code}
                                        onChange={(e) =>
                                            form.setData(
                                                'employee_code',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="STF-MI-002"
                                        required
                                    />
                                    <InputError
                                        message={form.errors.employee_code}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Jenis Kelamin</Label>
                                    <Select
                                        value={form.data.gender}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'gender',
                                                val as 'L' | 'P',
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="L">
                                                Laki-laki (L)
                                            </SelectItem>
                                            <SelectItem value="P">
                                                Perempuan (P)
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError message={form.errors.gender} />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="name">Nama & Gelar</Label>
                                    <Input
                                        id="name"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.name} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="role_title">
                                        Jabatan / Tugas
                                    </Label>
                                    <Input
                                        id="role_title"
                                        value={form.data.role_title}
                                        onChange={(e) =>
                                            form.setData(
                                                'role_title',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Kepala TU / Bendahara"
                                        required
                                    />
                                    <InputError
                                        message={form.errors.role_title}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Status Kepegawaian</Label>
                                    <Select
                                        value={form.data.employment_status}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'employment_status',
                                                val as StaffMemberItem['employment_status'],
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="PNS">
                                                PNS
                                            </SelectItem>
                                            <SelectItem value="PPPK">
                                                PPPK
                                            </SelectItem>
                                            <SelectItem value="GTY">
                                                GTY
                                            </SelectItem>
                                            <SelectItem value="Honorer">
                                                Honorer
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={form.errors.employment_status}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="phone">No. HP</Label>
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

                <ImportCsvDialog
                    open={importOpen}
                    onOpenChange={setImportOpen}
                    type="staff_members"
                    title="Import Data Staff (Async Job)"
                    description="Unduh contoh template Excel (.xlsx) atau CSV lalu unggah untuk memproses data staff secara asynchronous melalui Laravel Queue Job."
                    columnsGuide={[
                        'jenjang_madrasah',
                        'kode_staff',
                        'nama_lengkap',
                        'jenis_kelamin',
                        'jabatan',
                        'status_kepegawaian',
                        'no_hp',
                        'email',
                        'status',
                    ]}
                    initialLogs={importLogs}
                    reloadPropKey="staffMembers"
                />

                <ExportCsvDialog
                    open={exportOpen}
                    onOpenChange={setExportOpen}
                    type="staff_members"
                    title="Export Data Staff (Async Job)"
                    description="Export data staff ke Excel (.xlsx) atau CSV secara asynchronous melalui Laravel Queue Job. Filter yang dipilih akan direkam di riwayat export."
                    statusOptions={['Aktif', 'Cuti', 'Nonaktif']}
                    showGender
                    schools={schools.map((s) => ({
                        id: s.id,
                        label: `${s.level} — ${s.name}`,
                    }))}
                    searchPlaceholder="Cari nama, kode staff, email..."
                />

                <ConfirmDeleteDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => !open && setDeleteTarget(null)}
                    itemLabel={deleteTarget?.name}
                    onConfirm={() => {
                        if (!deleteTarget) return;
                        router.delete(
                            StaffMemberController.destroy.url(deleteTarget.id),
                            { preserveScroll: true },
                        );
                    }}
                />
            </div>
        </>
    );
}

StaffPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Data Master', href: '/master/staff' },
        { title: 'Staff', href: '/master/staff' },
    ],
};
