import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    BookOpen,
    Download,
    Layers,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import SubjectController from '@/actions/App/Http/Controllers/Master/SubjectController';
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
import { usePermission } from '@/hooks/use-permission';
import { useServerTable } from '@/hooks/use-server-table';
import type { TablePagination, TableState } from '@/types/school';

type ClassAssignment = {
    school_class_id: number;
    class_name: string;
    grade_level: string;
    teacher_id: number | null;
    teacher_name: string | null;
};

type SubjectItem = {
    id: number;
    school_id: number;
    school_name: string;
    school_level: string;
    code: string;
    name: string;
    category: 'Wajib' | 'Peminatan' | 'Muatan Lokal' | 'Keagamaan';
    grade_levels: string;
    kkm: number;
    hours_per_week: number;
    status: 'Aktif' | 'Nonaktif';
    class_assignments: ClassAssignment[];
};

type SchoolOption = {
    id: number;
    name: string;
    level: string;
};

type ClassOption = {
    id: number;
    school_id: number;
    name: string;
    grade_level: string;
};

type TeacherOption = {
    id: number;
    school_id: number;
    name: string;
    subject_specialty: string;
};

type Props = {
    subjects: SubjectItem[];
    pagination: TablePagination;
    tableState: TableState;
    schools: SchoolOption[];
    classes: ClassOption[];
    teachers: TeacherOption[];
};

export default function MataPelajaranPage({
    subjects,
    pagination,
    tableState,
    schools,
    classes,
    teachers,
}: Props) {
    const { can } = usePermission();
    const canManage = can('subjects.manage');
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['subjects', 'pagination', 'tableState'],
    });

    const [formOpen, setFormOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [editing, setEditing] = useState<SubjectItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<SubjectItem | null>(null);

    const [assigningSubject, setAssigningSubject] =
        useState<SubjectItem | null>(null);
    const [assignmentMap, setAssignmentMap] = useState<
        Record<number, { enabled: boolean; teacher_id: string }>
    >({});
    const [assignSubmitting, setAssignSubmitting] = useState(false);

    const form = useForm({
        school_id: schools[0]?.id ? String(schools[0].id) : '',
        code: '',
        name: '',
        category: 'Wajib' as SubjectItem['category'],
        grade_levels: '1, 2, 3',
        kkm: '75',
        hours_per_week: '2',
        status: 'Aktif' as SubjectItem['status'],
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            school_id: schools[0]?.id ? String(schools[0].id) : '',
            code: '',
            name: '',
            category: 'Wajib',
            grade_levels: '1, 2, 3',
            kkm: '75',
            hours_per_week: '2',
            status: 'Aktif',
        });
        setFormOpen(true);
    };

    const openEdit = (item: SubjectItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            school_id: String(item.school_id),
            code: item.code,
            name: item.name,
            category: item.category,
            grade_levels: item.grade_levels,
            kkm: String(item.kkm),
            hours_per_week: String(item.hours_per_week),
            status: item.status,
        });
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            school_id: Number(data.school_id),
            kkm: Number(data.kkm),
            hours_per_week: Number(data.hours_per_week),
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        };

        if (editing) {
            form.put(SubjectController.update.url(editing.id), options);
        } else {
            form.post(SubjectController.store.url(), options);
        }
    };

    const openAssignClasses = (item: SubjectItem) => {
        setAssigningSubject(item);
        const map: Record<number, { enabled: boolean; teacher_id: string }> =
            {};
        for (const cls of classes.filter(
            (c) => c.school_id === item.school_id,
        )) {
            const existing = item.class_assignments.find(
                (a) => a.school_class_id === cls.id,
            );
            map[cls.id] = {
                enabled: Boolean(existing),
                teacher_id: existing?.teacher_id
                    ? String(existing.teacher_id)
                    : '',
            };
        }
        setAssignmentMap(map);
    };

    const submitAssignClasses = (e: React.FormEvent) => {
        e.preventDefault();
        if (!assigningSubject) return;

        const assignments = Object.entries(assignmentMap)
            .filter(([, value]) => value.enabled)
            .map(([classId, value]) => ({
                school_class_id: Number(classId),
                teacher_id: value.teacher_id ? Number(value.teacher_id) : null,
            }));

        setAssignSubmitting(true);
        router.put(
            SubjectController.syncClasses.url(assigningSubject.id),
            { assignments },
            {
                preserveScroll: true,
                onSuccess: () => setAssigningSubject(null),
                onFinish: () => setAssignSubmitting(false),
            },
        );
    };

    const columns: ColumnDef<SubjectItem>[] = [
        {
            accessorKey: 'code',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Kode" />
            ),
            cell: ({ row }) => (
                <span className="font-mono text-xs font-medium">
                    {row.original.code}
                </span>
            ),
        },
        {
            accessorKey: 'name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Mata Pelajaran" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.name}</p>
                    <p className="text-xs text-muted-foreground">
                        {row.original.school_name} ({row.original.school_level})
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'category',
            header: 'Kelompok',
            cell: ({ row }) => (
                <Badge
                    variant={
                        row.original.category === 'Wajib'
                            ? 'secondary'
                            : 'outline'
                    }
                >
                    {row.original.category}
                </Badge>
            ),
        },
        {
            accessorKey: 'grade_levels',
            header: 'Tingkat',
        },
        {
            accessorKey: 'kkm',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="KKM" />
            ),
        },
        {
            accessorKey: 'hours_per_week',
            header: 'Jam / Minggu',
            cell: ({ row }) => <span>{row.original.hours_per_week} JP</span>,
        },
        {
            id: 'class_assignments',
            header: 'Kelas & Guru Pengampu',
            cell: ({ row }) => {
                const items = row.original.class_assignments;
                if (items.length === 0) {
                    return (
                        <span className="text-xs text-muted-foreground">
                            Belum ditugaskan
                        </span>
                    );
                }

                return (
                    <div className="flex flex-wrap gap-1">
                        {items.map((a) => (
                            <Badge
                                key={a.school_class_id}
                                variant="outline"
                                className="text-[11px]"
                            >
                                {a.class_name}
                                {a.teacher_name ? ` • ${a.teacher_name}` : ''}
                            </Badge>
                        ))}
                    </div>
                );
            },
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    variant={
                        row.original.status === 'Aktif' ? 'default' : 'outline'
                    }
                >
                    {row.original.status}
                </Badge>
            ),
        },
        ...(canManage
            ? [
                  {
                      id: 'actions',
                      enableHiding: false,
                      cell: ({ row }: { row: { original: SubjectItem } }) => (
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
                                  <DropdownMenuItem
                                      onClick={() =>
                                          openAssignClasses(row.original)
                                      }
                                  >
                                      <Layers className="size-4" />
                                      <span>Atur Kelas & Guru Pengampu</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                      onClick={() => openEdit(row.original)}
                                  >
                                      <Pencil className="size-4" />
                                      <span>Edit</span>
                                  </DropdownMenuItem>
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
                              </DropdownMenuContent>
                          </DropdownMenu>
                      ),
                  } satisfies ColumnDef<SubjectItem>,
              ]
            : []),
    ];

    const classesForAssign = assigningSubject
        ? classes.filter((c) => c.school_id === assigningSubject.school_id)
        : [];
    const teachersForAssign = assigningSubject
        ? teachers.filter((t) => t.school_id === assigningSubject.school_id)
        : [];

    return (
        <>
            <Head title="Master Mata Pelajaran" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Master Mata Pelajaran"
                    description="Kelola daftar mata pelajaran per madrasah, KKM, alokasi jam pelajaran, serta penugasan kelas dan guru pengampu."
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
                            {canManage && (
                                <Button
                                    onClick={openCreate}
                                    disabled={schools.length === 0}
                                >
                                    <Plus className="size-4" />
                                    <span>Tambah Mapel</span>
                                </Button>
                            )}
                        </>
                    }
                />

                <DataTable
                    columns={columns}
                    data={subjects}
                    searchPlaceholder="Cari kode, nama mapel, atau madrasah..."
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
                            category: tableState.category
                                ? String(tableState.category)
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
                            columnId: 'category',
                            label: 'Kelompok',
                            options: [
                                { label: 'Wajib', value: 'Wajib' },
                                { label: 'Peminatan', value: 'Peminatan' },
                                {
                                    label: 'Muatan Lokal',
                                    value: 'Muatan Lokal',
                                },
                                { label: 'Keagamaan', value: 'Keagamaan' },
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
                                <BookOpen className="size-4" />
                                <span>
                                    {editing
                                        ? 'Edit Mata Pelajaran'
                                        : 'Tambah Mata Pelajaran'}
                                </span>
                            </DialogTitle>
                            <DialogDescription>
                                Atur metadata kurikulum mata pelajaran pada unit
                                madrasah.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label>Unit Madrasah</Label>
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
                                    <Label htmlFor="kode">Kode Mapel</Label>
                                    <Input
                                        id="kode"
                                        value={form.data.code}
                                        onChange={(e) =>
                                            form.setData('code', e.target.value)
                                        }
                                        placeholder="MTK"
                                        required
                                    />
                                    <InputError message={form.errors.code} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Kelompok</Label>
                                    <Select
                                        value={form.data.category}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'category',
                                                val as SubjectItem['category'],
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Wajib">
                                                Wajib
                                            </SelectItem>
                                            <SelectItem value="Peminatan">
                                                Peminatan
                                            </SelectItem>
                                            <SelectItem value="Muatan Lokal">
                                                Muatan Lokal
                                            </SelectItem>
                                            <SelectItem value="Keagamaan">
                                                Keagamaan
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={form.errors.category}
                                    />
                                </div>

                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="nama">
                                        Nama Mata Pelajaran
                                    </Label>
                                    <Input
                                        id="nama"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        placeholder="Matematika"
                                        required
                                    />
                                    <InputError message={form.errors.name} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="tingkat">Tingkat</Label>
                                    <Input
                                        id="tingkat"
                                        value={form.data.grade_levels}
                                        onChange={(e) =>
                                            form.setData(
                                                'grade_levels',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="7, 8, 9"
                                        required
                                    />
                                    <InputError
                                        message={form.errors.grade_levels}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Status</Label>
                                    <Select
                                        value={form.data.status}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'status',
                                                val as SubjectItem['status'],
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
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="kkm">KKM</Label>
                                    <Input
                                        id="kkm"
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={form.data.kkm}
                                        onChange={(e) =>
                                            form.setData('kkm', e.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.kkm} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="jam">Jam / Minggu</Label>
                                    <Input
                                        id="jam"
                                        type="number"
                                        min={1}
                                        max={40}
                                        value={form.data.hours_per_week}
                                        onChange={(e) =>
                                            form.setData(
                                                'hours_per_week',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={form.errors.hours_per_week}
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

                <Dialog
                    open={Boolean(assigningSubject)}
                    onOpenChange={(open) => !open && setAssigningSubject(null)}
                >
                    <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
                        <DialogHeader>
                            <DialogTitle>
                                Atur Kelas & Guru Pengampu
                            </DialogTitle>
                            <DialogDescription>
                                {assigningSubject
                                    ? `${assigningSubject.name} (${assigningSubject.school_name})`
                                    : ''}
                            </DialogDescription>
                        </DialogHeader>

                        <form
                            onSubmit={submitAssignClasses}
                            className="space-y-4"
                        >
                            {classesForAssign.length === 0 ? (
                                <p className="rounded-md border p-4 text-sm text-muted-foreground">
                                    Belum ada kelas pada unit madrasah ini.
                                    Tambahkan kelas terlebih dahulu di Master
                                    Kelas.
                                </p>
                            ) : (
                                <div className="space-y-2.5">
                                    {classesForAssign.map((cls) => {
                                        const state = assignmentMap[cls.id] ?? {
                                            enabled: false,
                                            teacher_id: '',
                                        };
                                        return (
                                            <div
                                                key={cls.id}
                                                className="flex flex-col gap-2 rounded-md border p-3 sm:flex-row sm:items-center sm:justify-between"
                                            >
                                                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
                                                    <Checkbox
                                                        checked={state.enabled}
                                                        onCheckedChange={(
                                                            checked,
                                                        ) =>
                                                            setAssignmentMap(
                                                                (prev) => ({
                                                                    ...prev,
                                                                    [cls.id]: {
                                                                        ...state,
                                                                        enabled:
                                                                            Boolean(
                                                                                checked,
                                                                            ),
                                                                    },
                                                                }),
                                                            )
                                                        }
                                                    />
                                                    <span>
                                                        {cls.name} (Tingkat{' '}
                                                        {cls.grade_level})
                                                    </span>
                                                </label>

                                                <AsyncSelect
                                                    value={state.teacher_id}
                                                    disabled={!state.enabled}
                                                    onChange={(val) =>
                                                        setAssignmentMap(
                                                            (prev) => ({
                                                                ...prev,
                                                                [cls.id]: {
                                                                    ...state,
                                                                    teacher_id:
                                                                        val,
                                                                },
                                                            }),
                                                        )
                                                    }
                                                    placeholder="Pilih guru pengampu"
                                                    allowEmpty
                                                    emptyLabel="Belum ditentukan"
                                                    className="w-full sm:w-64"
                                                    initialOptions={teachersForAssign.map(
                                                        (t) => ({
                                                            value: String(t.id),
                                                            label: t.name,
                                                        }),
                                                    )}
                                                    loadOptions={(search) =>
                                                        fetchOptionList(
                                                            '/master/options/teachers',
                                                            {
                                                                search,
                                                                school_id:
                                                                    assigningSubject
                                                                        ? String(
                                                                              assigningSubject.school_id,
                                                                          )
                                                                        : undefined,
                                                            },
                                                        )
                                                    }
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            )}

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setAssigningSubject(null)}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={
                                        assignSubmitting ||
                                        classesForAssign.length === 0
                                    }
                                >
                                    {assignSubmitting
                                        ? 'Menyimpan...'
                                        : 'Simpan Penugasan'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                <ConfirmDeleteDialog
                    open={Boolean(deleteTarget)}
                    onOpenChange={(open) => !open && setDeleteTarget(null)}
                    itemLabel={deleteTarget?.name}
                    onConfirm={() => {
                        if (deleteTarget) {
                            router.delete(
                                SubjectController.destroy.url(deleteTarget.id),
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
                    type="subjects"
                    title="Export Mata Pelajaran (Async Job)"
                    description="Export data mata pelajaran ke Excel (.xlsx) atau CSV secara asynchronous melalui Laravel Queue Job. Filter yang dipilih akan direkam di riwayat export."
                    statusOptions={['Aktif', 'Nonaktif']}
                    schools={schools.map((s) => ({
                        id: s.id,
                        label: `${s.level} — ${s.name}`,
                    }))}
                    searchPlaceholder="Cari kode / nama mapel..."
                />
            </div>
        </>
    );
}
