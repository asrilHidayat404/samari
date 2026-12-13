import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Download,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
    Upload,
    UserCog,
} from 'lucide-react';
import { useState } from 'react';
import TeacherController from '@/actions/App/Http/Controllers/Master/TeacherController';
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
import {
    employmentBadgeClass,
    statusBadgeClass,
    structuralRoleBadgeClass,
} from '@/lib/school-badges';
import type {
    ImportLogItem,
    SchoolOption,
    TablePagination,
    TableState,
    TeacherItem,
} from '@/types/school';

type Props = {
    teachers: TeacherItem[];
    pagination: TablePagination;
    tableState: TableState;
    schools: SchoolOption[];
    importLogs: ImportLogItem[];
};

export default function GuruPage({
    teachers,
    pagination,
    tableState,
    schools,
    importLogs,
}: Props) {
    const [formOpen, setFormOpen] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [editing, setEditing] = useState<TeacherItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<TeacherItem | null>(null);
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['teachers', 'pagination', 'tableState'],
        filterParams: { school_name: 'school_id' },
    });

    const defaultSchoolId = schools[0]?.id ? String(schools[0].id) : '';

    const form = useForm({
        school_id: defaultSchoolId,
        nip_nuptk: '',
        name: '',
        gender: 'L' as 'L' | 'P',
        subject_specialty: '',
        employment_status: 'GTY' as TeacherItem['employment_status'],
        phone: '',
        email: '',
        status: 'Aktif' as TeacherItem['status'],
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            school_id: defaultSchoolId,
            nip_nuptk: '',
            name: '',
            gender: 'L',
            subject_specialty: '',
            employment_status: 'GTY',
            phone: '',
            email: '',
            status: 'Aktif',
        });
        setFormOpen(true);
    };

    const openEdit = (item: TeacherItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            school_id: String(item.school_id),
            nip_nuptk: item.nip_nuptk ?? '',
            name: item.name,
            gender: item.gender,
            subject_specialty: item.subject_specialty,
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
            nip_nuptk: data.nip_nuptk.trim() || null,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        };

        if (editing) {
            form.put(TeacherController.update.url(editing.id), options);
        } else {
            form.post(TeacherController.store.url(), options);
        }
    };

    const columns: ColumnDef<TeacherItem>[] = [
        {
            accessorKey: 'nip_nuptk',
            header: 'NIP / NUPTK',
            cell: ({ row }) => (
                <span className="font-mono text-xs">
                    {row.original.nip_nuptk || '-'}
                </span>
            ),
        },
        {
            accessorKey: 'name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nama Guru" />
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
            accessorKey: 'subject_specialty',
            header: 'Bidang / Mapel Ampuan',
        },
        {
            accessorKey: 'structural_role',
            header: 'Jabatan',
            cell: ({ row }) =>
                row.original.structural_role ? (
                    <Badge
                        variant="outline"
                        className={structuralRoleBadgeClass(
                            row.original.structural_role,
                        )}
                    >
                        {row.original.structural_role}
                    </Badge>
                ) : (
                    <span className="text-xs text-muted-foreground">
                        Belum menjabat
                    </span>
                ),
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
                        <DropdownMenuLabel>Aksi Guru</DropdownMenuLabel>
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
            <Head title="Master Guru" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Data Guru / Pendidik"
                    description="Kelola data guru madrasah, NUPTK/NIP, bidang studi ampuan, dan penugasan wali kelas."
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
                                <span>Tambah Guru</span>
                            </Button>
                        </>
                    }
                />

                <DataTable
                    columns={columns}
                    data={teachers}
                    searchPlaceholder="Cari NIP/NUPTK, nama guru, mapel, madrasah..."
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
                                <UserCog className="size-4" />
                                <span>
                                    {editing ? 'Edit Data Guru' : 'Tambah Guru'}
                                </span>
                            </DialogTitle>
                            <DialogDescription>
                                Lengkapi profil tenaga pendidik di madrasah.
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
                                    <Label htmlFor="nip_nuptk">
                                        NIP / NUPTK
                                    </Label>
                                    <Input
                                        id="nip_nuptk"
                                        value={form.data.nip_nuptk}
                                        onChange={(e) =>
                                            form.setData(
                                                'nip_nuptk',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <InputError
                                        message={form.errors.nip_nuptk}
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
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="subject_specialty">
                                        Bidang Studi / Mapel Ampuan
                                    </Label>
                                    <Input
                                        id="subject_specialty"
                                        value={form.data.subject_specialty}
                                        onChange={(e) =>
                                            form.setData(
                                                'subject_specialty',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Contoh: Fiqih & Bahasa Arab"
                                        required
                                    />
                                    <InputError
                                        message={form.errors.subject_specialty}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label>Status Kepegawaian</Label>
                                    <Select
                                        value={form.data.employment_status}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'employment_status',
                                                val as TeacherItem['employment_status'],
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
                                    <Label>Status Aktif</Label>
                                    <Select
                                        value={form.data.status}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'status',
                                                val as TeacherItem['status'],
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
                                            <SelectItem value="Cuti">
                                                Cuti
                                            </SelectItem>
                                            <SelectItem value="Nonaktif">
                                                Nonaktif
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError message={form.errors.status} />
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
                    type="teachers"
                    title="Import Data Guru (Async Job)"
                    description="Unduh contoh template Excel (.xlsx) atau CSV lalu unggah untuk memproses data guru secara asynchronous melalui Laravel Queue Job."
                    columnsGuide={[
                        'jenjang_madrasah',
                        'nip_nuptk',
                        'nama_lengkap',
                        'jenis_kelamin',
                        'bidang_studi',
                        'status_kepegawaian',
                        'no_hp',
                        'email',
                        'status',
                    ]}
                    initialLogs={importLogs}
                    reloadPropKey="teachers"
                />

                <ExportCsvDialog
                    open={exportOpen}
                    onOpenChange={setExportOpen}
                    type="teachers"
                    title="Export Data Guru (Async Job)"
                    description="Export data guru ke Excel (.xlsx) atau CSV secara asynchronous melalui Laravel Queue Job. Filter yang dipilih akan direkam di riwayat export."
                    statusOptions={['Aktif', 'Cuti', 'Nonaktif']}
                    showGender
                    schools={schools.map((s) => ({
                        id: s.id,
                        label: `${s.level} — ${s.name}`,
                    }))}
                    searchPlaceholder="Cari nama, NIP/NUPTK, email..."
                />

                <ConfirmDeleteDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => !open && setDeleteTarget(null)}
                    itemLabel={deleteTarget?.name}
                    onConfirm={() => {
                        if (!deleteTarget) return;
                        router.delete(
                            TeacherController.destroy.url(deleteTarget.id),
                            { preserveScroll: true },
                        );
                    }}
                />
            </div>
        </>
    );
}

GuruPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Data Master', href: '/master/guru' },
        { title: 'Guru', href: '/master/guru' },
    ],
};
