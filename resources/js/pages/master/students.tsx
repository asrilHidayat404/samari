import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Download,
    Eye,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
    Upload,
    Users,
    X,
} from 'lucide-react';
import { useState } from 'react';
import StudentController from '@/actions/App/Http/Controllers/Master/StudentController';
import { AsyncSelect, fetchOptionList } from '@/components/async-select';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import { DataTable, DataTableColumnHeader } from '@/components/data-table';
import { ExportCsvDialog } from '@/components/export-csv-dialog';
import { ImportCsvDialog } from '@/components/import-csv-dialog';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { genderBadgeClass, statusBadgeClass } from '@/lib/school-badges';
import type {
    ImportLogItem,
    SchoolClassOption,
    SchoolOption,
    StudentItem,
    StudentParentOption,
    TablePagination,
    TableState,
} from '@/types/school';

type Props = {
    students: StudentItem[];
    pagination: TablePagination;
    tableState: TableState;
    schools: SchoolOption[];
    classes: SchoolClassOption[];
    studentParents: StudentParentOption[];
    importLogs: ImportLogItem[];
};

type ParentLinkRow = {
    student_parent_id: string;
    relationship: 'Ayah' | 'Ibu' | 'Wali';
    is_primary: boolean;
};

export default function MuridPage({
    students,
    pagination,
    tableState,
    schools,
    classes,
    studentParents,
    importLogs,
}: Props) {
    const { can } = usePermission();
    const canManage = can('students.manage');
    const canImport = can('students.import');
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['students', 'pagination', 'tableState'],
        filterParams: { class_name: 'class_id' },
    });

    const [formOpen, setFormOpen] = useState(false);
    const [importOpen, setImportOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [detailItem, setDetailItem] = useState<StudentItem | null>(null);
    const [editing, setEditing] = useState<StudentItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<StudentItem | null>(null);

    const defaultSchoolId = schools[0]?.id ? String(schools[0].id) : '';

    const form = useForm({
        school_id: defaultSchoolId,
        school_class_id: '',
        nis: '',
        nisn: '',
        nik: '',
        name: '',
        gender: 'L' as 'L' | 'P',
        birth_place: '',
        birth_date: '',
        entry_year: '2026',
        address: '',
        status: 'Aktif' as StudentItem['status'],
        parent_links: [] as ParentLinkRow[],
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            school_id: defaultSchoolId,
            school_class_id: '',
            nis: '',
            nisn: '',
            nik: '',
            name: '',
            gender: 'L',
            birth_place: '',
            birth_date: '',
            entry_year: '2026',
            address: '',
            status: 'Aktif',
            parent_links: [],
        });
        setFormOpen(true);
    };

    const openEdit = (item: StudentItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            school_id: String(item.school_id),
            school_class_id: item.school_class_id
                ? String(item.school_class_id)
                : '',
            nis: item.nis,
            nisn: item.nisn ?? '',
            nik: item.nik ?? '',
            name: item.name,
            gender: item.gender,
            birth_place: item.birth_place ?? '',
            birth_date: item.birth_date ?? '',
            entry_year: item.entry_year,
            address: item.address ?? '',
            status: item.status,
            parent_links: item.parent_links.map((link) => ({
                student_parent_id: String(link.student_parent_id),
                relationship: link.relationship,
                is_primary: link.is_primary,
            })),
        });
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            school_id: Number(data.school_id),
            school_class_id: data.school_class_id
                ? Number(data.school_class_id)
                : null,
            nisn: data.nisn.trim() || null,
            nik: data.nik.trim() || null,
            birth_place: data.birth_place.trim() || null,
            birth_date: data.birth_date || null,
            address: data.address.trim() || null,
            parent_links: data.parent_links
                .filter((row) => row.student_parent_id !== '')
                .map((row) => ({
                    student_parent_id: Number(row.student_parent_id),
                    relationship: row.relationship,
                    is_primary: row.is_primary,
                })),
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        };

        if (editing) {
            form.put(StudentController.update.url(editing.id), options);
        } else {
            form.post(StudentController.store.url(), options);
        }
    };

    const addParentLink = () => {
        const firstAvailable = studentParents.find(
            (p) =>
                !form.data.parent_links.some(
                    (l) => l.student_parent_id === String(p.id),
                ),
        );
        if (!firstAvailable) return;
        form.setData('parent_links', [
            ...form.data.parent_links,
            {
                student_parent_id: String(firstAvailable.id),
                relationship: 'Ayah',
                is_primary: form.data.parent_links.length === 0,
            },
        ]);
    };

    const filteredClasses = classes.filter(
        (c) => String(c.school_id) === form.data.school_id,
    );

    const columns: ColumnDef<StudentItem>[] = [
        {
            accessorKey: 'nis',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="NIS / NISN" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-mono text-xs font-medium">
                        {row.original.nis}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                        {row.original.nisn || '-'}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nama Murid" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.name}</p>
                    <p className="text-xs text-muted-foreground">
                        {row.original.school_name}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'gender',
            header: 'L/P',
            cell: ({ row }) => (
                <Badge
                    variant="outline"
                    className={genderBadgeClass(row.original.gender)}
                >
                    {row.original.gender}
                </Badge>
            ),
        },
        {
            accessorKey: 'class_name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Kelas" />
            ),
            cell: ({ row }) => (
                <Badge
                    variant="outline"
                    className="border-teal-500/25 bg-teal-500/10 text-teal-700 dark:text-teal-300"
                >
                    {row.original.class_name}
                </Badge>
            ),
        },
        {
            id: 'wali',
            header: 'Wali Murid',
            cell: ({ row }) => {
                const primary =
                    row.original.parent_links.find((p) => p.is_primary) ??
                    row.original.parent_links[0];
                if (!primary) {
                    return (
                        <span className="text-xs text-muted-foreground">
                            Belum ditautkan
                        </span>
                    );
                }
                return (
                    <div className="text-xs">
                        <p className="font-medium">
                            {primary.name} ({primary.relationship})
                        </p>
                        <p className="text-muted-foreground">{primary.phone}</p>
                    </div>
                );
            },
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
                            <DropdownMenuLabel>Aksi Murid</DropdownMenuLabel>
                            <DropdownMenuItem
                                onClick={() => setDetailItem(item)}
                            >
                                <Eye className="size-4" />
                                <span>Lihat Detail</span>
                            </DropdownMenuItem>
                            {canManage && (
                                <>
                                    <DropdownMenuItem
                                        onClick={() => openEdit(item)}
                                    >
                                        <Pencil className="size-4" />
                                        <span>Edit</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        variant="destructive"
                                        onClick={() => setDeleteTarget(item)}
                                    >
                                        <Trash2 className="size-4" />
                                        <span>Hapus</span>
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                );
            },
        },
    ];

    return (
        <>
            <Head title="Master Murid" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Data Induk Murid"
                    description="Kelola biodata murid, penempatan madrasah & kelas, serta keterkaitan dengan wali murid."
                    badge="Data Master"
                    actions={
                        canImport || canManage ? (
                            <>
                                {canImport && (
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
                                )}
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setExportOpen(true)}
                                >
                                    <Download className="size-4" />
                                    <span>Export</span>
                                </Button>
                                {canManage && (
                                    <Button
                                        onClick={openCreate}
                                        disabled={schools.length === 0}
                                    >
                                        <Plus className="size-4" />
                                        <span>Tambah Murid</span>
                                    </Button>
                                )}
                            </>
                        ) : undefined
                    }
                />

                <DataTable
                    columns={columns}
                    data={students}
                    searchPlaceholder="Cari NIS, NISN, nama murid, kelas..."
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
                            class_name: tableState.class_id
                                ? String(tableState.class_id)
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
                            columnId: 'class_name',
                            label: 'Kelas',
                            options: classes.map((c) => ({
                                label: c.name,
                                value: String(c.id),
                            })),
                        },
                        {
                            columnId: 'status',
                            label: 'Status',
                            options: [
                                { label: 'Aktif', value: 'Aktif' },
                                { label: 'Cuti', value: 'Cuti' },
                                { label: 'Pindah', value: 'Pindah' },
                                { label: 'Lulus', value: 'Lulus' },
                            ],
                        },
                    ]}
                />

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Users className="size-4" />
                                <span>
                                    {editing
                                        ? 'Edit Data Murid'
                                        : 'Tambah Murid Baru'}
                                </span>
                            </DialogTitle>
                            <DialogDescription>
                                Pilih madrasah, kelas, dan tautkan wali murid.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label>Madrasah</Label>
                                    <AsyncSelect
                                        value={form.data.school_id}
                                        onChange={(val) =>
                                            form.setData({
                                                ...form.data,
                                                school_id: val,
                                                school_class_id: '',
                                            })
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
                                    <Label>Kelas</Label>
                                    <AsyncSelect
                                        value={form.data.school_class_id}
                                        onChange={(val) =>
                                            form.setData('school_class_id', val)
                                        }
                                        placeholder="Pilih kelas"
                                        allowEmpty
                                        emptyLabel="Belum ditempatkan"
                                        initialOptions={filteredClasses.map(
                                            (c) => ({
                                                value: String(c.id),
                                                label: `${c.name} (Tingkat ${c.grade_level})`,
                                            }),
                                        )}
                                        loadOptions={(search) =>
                                            fetchOptionList(
                                                '/master/options/classes',
                                                {
                                                    search,
                                                    school_id:
                                                        form.data.school_id ||
                                                        undefined,
                                                },
                                            )
                                        }
                                    />
                                    <InputError
                                        message={form.errors.school_class_id}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="nis">NIS</Label>
                                    <Input
                                        id="nis"
                                        value={form.data.nis}
                                        onChange={(e) =>
                                            form.setData('nis', e.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.nis} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="nisn">NISN</Label>
                                    <Input
                                        id="nisn"
                                        value={form.data.nisn}
                                        onChange={(e) =>
                                            form.setData('nisn', e.target.value)
                                        }
                                    />
                                    <InputError message={form.errors.nisn} />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="name">Nama Lengkap</Label>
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
                                <div className="space-y-1.5">
                                    <Label>Status</Label>
                                    <Select
                                        value={form.data.status}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'status',
                                                val as StudentItem['status'],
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
                                            <SelectItem value="Pindah">
                                                Pindah
                                            </SelectItem>
                                            <SelectItem value="Lulus">
                                                Lulus
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError message={form.errors.status} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="birth_place">
                                        Tempat Lahir
                                    </Label>
                                    <Input
                                        id="birth_place"
                                        value={form.data.birth_place}
                                        onChange={(e) =>
                                            form.setData(
                                                'birth_place',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="birth_date">
                                        Tanggal Lahir
                                    </Label>
                                    <Input
                                        id="birth_date"
                                        type="date"
                                        value={form.data.birth_date}
                                        onChange={(e) =>
                                            form.setData(
                                                'birth_date',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="nik">NIK Murid</Label>
                                    <Input
                                        id="nik"
                                        value={form.data.nik}
                                        onChange={(e) =>
                                            form.setData('nik', e.target.value)
                                        }
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="entry_year">
                                        Tahun Masuk
                                    </Label>
                                    <Input
                                        id="entry_year"
                                        value={form.data.entry_year}
                                        onChange={(e) =>
                                            form.setData(
                                                'entry_year',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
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
                                    />
                                </div>
                            </div>

                            <div className="space-y-2 rounded-lg border p-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium">
                                            Wali Murid
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Tautkan murid dengan satu atau lebih
                                            wali murid.
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={addParentLink}
                                        disabled={
                                            studentParents.length === 0 ||
                                            form.data.parent_links.length >=
                                                studentParents.length
                                        }
                                    >
                                        <Plus className="size-3.5" />
                                        <span>Tambah Wali</span>
                                    </Button>
                                </div>

                                {form.data.parent_links.map((link, idx) => (
                                    <div
                                        key={`${link.student_parent_id}-${idx}`}
                                        className="grid items-center gap-2 rounded-md border bg-muted/30 p-2 sm:grid-cols-12"
                                    >
                                        <div className="sm:col-span-5">
                                            <AsyncSelect
                                                value={link.student_parent_id}
                                                onChange={(val) => {
                                                    const next = [
                                                        ...form.data
                                                            .parent_links,
                                                    ];
                                                    next[idx] = {
                                                        ...link,
                                                        student_parent_id: val,
                                                    };
                                                    form.setData(
                                                        'parent_links',
                                                        next,
                                                    );
                                                }}
                                                placeholder="Pilih wali"
                                                initialOptions={studentParents.map(
                                                    (p) => ({
                                                        value: String(p.id),
                                                        label: `${p.name} (${p.phone})`,
                                                    }),
                                                )}
                                                loadOptions={(search) =>
                                                    fetchOptionList(
                                                        '/master/options/parents',
                                                        { search },
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="sm:col-span-3">
                                            <Select
                                                value={link.relationship}
                                                onValueChange={(val) => {
                                                    const next = [
                                                        ...form.data
                                                            .parent_links,
                                                    ];
                                                    next[idx] = {
                                                        ...link,
                                                        relationship: val as
                                                            | 'Ayah'
                                                            | 'Ibu'
                                                            | 'Wali',
                                                    };
                                                    form.setData(
                                                        'parent_links',
                                                        next,
                                                    );
                                                }}
                                            >
                                                <SelectTrigger className="w-full">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="Ayah">
                                                        Ayah
                                                    </SelectItem>
                                                    <SelectItem value="Ibu">
                                                        Ibu
                                                    </SelectItem>
                                                    <SelectItem value="Wali">
                                                        Wali
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="flex items-center gap-2 sm:col-span-3">
                                            <Checkbox
                                                id={`primary-${idx}`}
                                                checked={link.is_primary}
                                                onCheckedChange={(checked) => {
                                                    const next = [
                                                        ...form.data
                                                            .parent_links,
                                                    ];
                                                    next[idx] = {
                                                        ...link,
                                                        is_primary: !!checked,
                                                    };
                                                    form.setData(
                                                        'parent_links',
                                                        next,
                                                    );
                                                }}
                                            />
                                            <Label
                                                htmlFor={`primary-${idx}`}
                                                className="text-xs font-normal"
                                            >
                                                Kontak Utama
                                            </Label>
                                        </div>
                                        <div className="flex justify-end sm:col-span-1">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="icon"
                                                className="size-7"
                                                onClick={() => {
                                                    form.setData(
                                                        'parent_links',
                                                        form.data.parent_links.filter(
                                                            (_, i) => i !== idx,
                                                        ),
                                                    );
                                                }}
                                            >
                                                <X className="size-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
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

                <Dialog
                    open={!!detailItem}
                    onOpenChange={(open) => !open && setDetailItem(null)}
                >
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Detail Biodata Murid</DialogTitle>
                            <DialogDescription>
                                Informasi lengkap murid dan wali murid terkait.
                            </DialogDescription>
                        </DialogHeader>
                        {detailItem && (
                            <div className="space-y-4 text-sm">
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Nama Lengkap
                                        </p>
                                        <p className="font-medium">
                                            {detailItem.name}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Status
                                        </p>
                                        <Badge>{detailItem.status}</Badge>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            NIS / NISN
                                        </p>
                                        <p className="font-mono text-xs">
                                            {detailItem.nis} /{' '}
                                            {detailItem.nisn || '-'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground">
                                            Madrasah & Kelas
                                        </p>
                                        <p>
                                            {detailItem.school_name} (
                                            {detailItem.class_name})
                                        </p>
                                    </div>
                                    <div className="col-span-2">
                                        <p className="text-xs text-muted-foreground">
                                            Alamat
                                        </p>
                                        <p>{detailItem.address || '-'}</p>
                                    </div>
                                </div>
                                <div className="border-t pt-3">
                                    <p className="mb-2 text-xs font-medium text-muted-foreground">
                                        Wali Murid Terkait
                                    </p>
                                    {detailItem.parent_links.length > 0 ? (
                                        <div className="space-y-2">
                                            {detailItem.parent_links.map(
                                                (p) => (
                                                    <div
                                                        key={
                                                            p.student_parent_id
                                                        }
                                                        className="flex items-center justify-between rounded-md border p-2 text-xs"
                                                    >
                                                        <div>
                                                            <p className="font-medium">
                                                                {p.name} (
                                                                {p.relationship}
                                                                )
                                                            </p>
                                                            <p className="text-muted-foreground">
                                                                {p.phone}
                                                            </p>
                                                        </div>
                                                        {p.is_primary && (
                                                            <Badge variant="secondary">
                                                                Utama
                                                            </Badge>
                                                        )}
                                                    </div>
                                                ),
                                            )}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            Belum ada wali murid ditautkan.
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDetailItem(null)}
                            >
                                Tutup
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <ImportCsvDialog
                    open={importOpen}
                    onOpenChange={setImportOpen}
                    type="students"
                    title="Import Data Murid (Async Job)"
                    description="Unduh contoh template Excel (.xlsx) atau CSV lalu unggah untuk memproses data murid secara asynchronous melalui Laravel Queue Job."
                    columnsGuide={[
                        'jenjang_madrasah',
                        'kode_kelas',
                        'nis',
                        'nisn',
                        'nik',
                        'nama_lengkap',
                        'jenis_kelamin',
                        'tempat_lahir',
                        'tanggal_lahir',
                        'tahun_masuk',
                        'alamat',
                        'status',
                    ]}
                    initialLogs={importLogs}
                    reloadPropKey="students"
                />

                <ExportCsvDialog
                    open={exportOpen}
                    onOpenChange={setExportOpen}
                    type="students"
                    title="Export Data Murid (Async Job)"
                    description="Export data murid ke Excel (.xlsx) atau CSV secara asynchronous melalui Laravel Queue Job. Filter yang dipilih akan direkam di riwayat export."
                    statusOptions={['Aktif', 'Cuti', 'Pindah', 'Lulus']}
                    showGender
                    yearLabel="Tahun Masuk"
                    schools={schools.map((s) => ({
                        id: s.id,
                        label: `${s.level} — ${s.name}`,
                    }))}
                    searchPlaceholder="Cari nama, NIS, NISN, NIK..."
                />

                <ConfirmDeleteDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => !open && setDeleteTarget(null)}
                    itemLabel={deleteTarget?.name}
                    onConfirm={() => {
                        if (!deleteTarget) return;
                        router.delete(
                            StudentController.destroy.url(deleteTarget.id),
                            { preserveScroll: true },
                        );
                    }}
                />
            </div>
        </>
    );
}

MuridPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Data Master', href: '/master/murid' },
        { title: 'Murid', href: '/master/murid' },
    ],
};
