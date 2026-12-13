import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Download,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
    UserCheck,
    X,
} from 'lucide-react';
import { useState } from 'react';
import StudentParentController from '@/actions/App/Http/Controllers/Master/StudentParentController';
import { AsyncSelect, fetchOptionList } from '@/components/async-select';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import { DataTable, DataTableColumnHeader } from '@/components/data-table';
import { ExportCsvDialog } from '@/components/export-csv-dialog';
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
import { useServerTable } from '@/hooks/use-server-table';
import type {
    StudentOption,
    StudentParentItem,
    TablePagination,
    TableState,
} from '@/types/school';

type Props = {
    studentParents: StudentParentItem[];
    pagination: TablePagination;
    tableState: TableState;
    students: StudentOption[];
};

type StudentLinkRow = {
    student_id: string;
    relationship: 'Ayah' | 'Ibu' | 'Wali';
    is_primary: boolean;
};

export default function WaliMuridPage({
    studentParents,
    pagination,
    tableState,
    students,
}: Props) {
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['studentParents', 'pagination', 'tableState'],
    });
    const [formOpen, setFormOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [editing, setEditing] = useState<StudentParentItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<StudentParentItem | null>(
        null,
    );

    const form = useForm({
        nik: '',
        name: '',
        gender: 'L' as 'L' | 'P',
        occupation: '',
        phone: '',
        email: '',
        address: '',
        student_links: [] as StudentLinkRow[],
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            nik: '',
            name: '',
            gender: 'L',
            occupation: '',
            phone: '',
            email: '',
            address: '',
            student_links: [],
        });
        setFormOpen(true);
    };

    const openEdit = (item: StudentParentItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            nik: item.nik ?? '',
            name: item.name,
            gender: item.gender,
            occupation: item.occupation ?? '',
            phone: item.phone,
            email: item.email ?? '',
            address: item.address ?? '',
            student_links: item.student_links.map((link) => ({
                student_id: String(link.student_id),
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
            nik: data.nik.trim() || null,
            occupation: data.occupation.trim() || null,
            email: data.email.trim() || null,
            address: data.address.trim() || null,
            student_links: data.student_links
                .filter((row) => row.student_id !== '')
                .map((row) => ({
                    student_id: Number(row.student_id),
                    relationship: row.relationship,
                    is_primary: row.is_primary,
                })),
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        };

        if (editing) {
            form.put(StudentParentController.update.url(editing.id), options);
        } else {
            form.post(StudentParentController.store.url(), options);
        }
    };

    const addStudentLink = () => {
        const firstAvailable = students.find(
            (s) =>
                !form.data.student_links.some(
                    (l) => l.student_id === String(s.id),
                ),
        );
        if (!firstAvailable) return;
        form.setData('student_links', [
            ...form.data.student_links,
            {
                student_id: String(firstAvailable.id),
                relationship: form.data.gender === 'P' ? 'Ibu' : 'Ayah',
                is_primary: true,
            },
        ]);
    };

    const columns: ColumnDef<StudentParentItem>[] = [
        {
            accessorKey: 'name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Nama Wali" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                        NIK: {row.original.nik || '-'}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'occupation',
            header: 'Pekerjaan',
            cell: ({ row }) => row.original.occupation || '-',
        },
        {
            accessorKey: 'phone',
            header: 'Kontak',
            cell: ({ row }) => (
                <div className="text-xs">
                    <p>{row.original.phone}</p>
                    <p className="text-muted-foreground">
                        {row.original.email || '-'}
                    </p>
                </div>
            ),
        },
        {
            id: 'murid',
            header: 'Murid / Anak Terhubung',
            cell: ({ row }) => {
                const links = row.original.student_links;
                if (links.length === 0) {
                    return (
                        <span className="text-xs text-muted-foreground">
                            Belum terhubung ke murid
                        </span>
                    );
                }
                return (
                    <div className="flex flex-wrap gap-1">
                        {links.map((s) => (
                            <Badge
                                key={s.student_id}
                                variant="outline"
                                className="border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                            >
                                {s.name} ({s.relationship} • {s.class_name})
                            </Badge>
                        ))}
                    </div>
                );
            },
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
                        <DropdownMenuLabel>Aksi Wali Murid</DropdownMenuLabel>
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
            <Head title="Master Wali Murid" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Data Wali Murid"
                    description="Kelola data orang tua / wali murid beserta tautan ke satu atau lebih murid di madrasah."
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
                            <Button onClick={openCreate}>
                                <Plus className="size-4" />
                                <span>Tambah Wali Murid</span>
                            </Button>
                        </>
                    }
                />

                <DataTable
                    columns={columns}
                    data={studentParents}
                    searchPlaceholder="Cari NIK, nama wali, no. HP, pekerjaan..."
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
                    }}
                    onServerStateChange={applyServerTableState}
                    isLoading={isLoading}
                />

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <UserCheck className="size-4" />
                                <span>
                                    {editing
                                        ? 'Edit Wali Murid'
                                        : 'Tambah Wali Murid'}
                                </span>
                            </DialogTitle>
                            <DialogDescription>
                                Lengkapi data wali dan hubungkan dengan murid
                                terkait.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="nik">NIK</Label>
                                    <Input
                                        id="nik"
                                        value={form.data.nik}
                                        onChange={(e) =>
                                            form.setData('nik', e.target.value)
                                        }
                                    />
                                    <InputError message={form.errors.nik} />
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
                                    <Label htmlFor="occupation">
                                        Pekerjaan
                                    </Label>
                                    <Input
                                        id="occupation"
                                        value={form.data.occupation}
                                        onChange={(e) =>
                                            form.setData(
                                                'occupation',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    <InputError
                                        message={form.errors.occupation}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="phone">
                                        No. HP / WhatsApp
                                    </Label>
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
                                <div className="space-y-1.5 sm:col-span-2">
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
                                    />
                                    <InputError message={form.errors.address} />
                                </div>
                            </div>

                            <div className="space-y-2 rounded-lg border p-3">
                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-sm font-medium">
                                            Tautkan Murid / Anak
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            Satu wali murid dapat dihubungkan ke
                                            beberapa murid sekaligus.
                                        </p>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={addStudentLink}
                                        disabled={
                                            students.length === 0 ||
                                            form.data.student_links.length >=
                                                students.length
                                        }
                                    >
                                        <Plus className="size-3.5" />
                                        <span>Tambah Murid</span>
                                    </Button>
                                </div>

                                {form.data.student_links.map((link, idx) => (
                                    <div
                                        key={`${link.student_id}-${idx}`}
                                        className="grid items-center gap-2 rounded-md border bg-muted/30 p-2 sm:grid-cols-12"
                                    >
                                        <div className="sm:col-span-5">
                                            <AsyncSelect
                                                value={link.student_id}
                                                onChange={(val) => {
                                                    const next = [
                                                        ...form.data
                                                            .student_links,
                                                    ];
                                                    next[idx] = {
                                                        ...link,
                                                        student_id: val,
                                                    };
                                                    form.setData(
                                                        'student_links',
                                                        next,
                                                    );
                                                }}
                                                placeholder="Pilih murid"
                                                initialOptions={students.map(
                                                    (s) => ({
                                                        value: String(s.id),
                                                        label: `${s.name} (${s.nis})`,
                                                    }),
                                                )}
                                                loadOptions={(search) =>
                                                    fetchOptionList(
                                                        '/master/options/students',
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
                                                            .student_links,
                                                    ];
                                                    next[idx] = {
                                                        ...link,
                                                        relationship: val as
                                                            | 'Ayah'
                                                            | 'Ibu'
                                                            | 'Wali',
                                                    };
                                                    form.setData(
                                                        'student_links',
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
                                                id={`student-primary-${idx}`}
                                                checked={link.is_primary}
                                                onCheckedChange={(checked) => {
                                                    const next = [
                                                        ...form.data
                                                            .student_links,
                                                    ];
                                                    next[idx] = {
                                                        ...link,
                                                        is_primary: !!checked,
                                                    };
                                                    form.setData(
                                                        'student_links',
                                                        next,
                                                    );
                                                }}
                                            />
                                            <Label
                                                htmlFor={`student-primary-${idx}`}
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
                                                        'student_links',
                                                        form.data.student_links.filter(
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

                <ConfirmDeleteDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => !open && setDeleteTarget(null)}
                    itemLabel={deleteTarget?.name}
                    onConfirm={() => {
                        if (!deleteTarget) return;
                        router.delete(
                            StudentParentController.destroy.url(
                                deleteTarget.id,
                            ),
                            { preserveScroll: true },
                        );
                    }}
                />

                <ExportCsvDialog
                    open={exportOpen}
                    onOpenChange={setExportOpen}
                    type="student_parents"
                    title="Export Wali Murid (Async Job)"
                    description="Export data wali murid ke Excel (.xlsx) atau CSV secara asynchronous melalui Laravel Queue Job. Filter yang dipilih akan direkam di riwayat export."
                    showGender
                    searchPlaceholder="Cari nama, NIK, no. HP wali..."
                />
            </div>
        </>
    );
}

WaliMuridPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Data Master', href: '/master/wali-murid' },
        { title: 'Wali Murid', href: '/master/wali-murid' },
    ],
};
