import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Download,
    MoreHorizontal,
    Pencil,
    Plus,
    School,
    Trash2,
    UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import SchoolClassController from '@/actions/App/Http/Controllers/Master/SchoolClassController';
import { AssignTeacherDialog } from '@/components/assign-teacher-dialog';
import { AsyncSelect, fetchOptionList } from '@/components/async-select';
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
import { Spinner } from '@/components/ui/spinner';
import { usePermission } from '@/hooks/use-permission';
import { useServerTable } from '@/hooks/use-server-table';
import { capacityBadgeClass, schoolLevelBadgeClass } from '@/lib/school-badges';
import type {
    SchoolClassItem,
    SchoolOption,
    TablePagination,
    TableState,
} from '@/types/school';

type Props = {
    classes: SchoolClassItem[];
    pagination: TablePagination;
    tableState: TableState;
    schools: SchoolOption[];
};

export default function KelasPage({
    classes,
    pagination,
    tableState,
    schools,
}: Props) {
    const { can } = usePermission();
    const canManage = can('classes.manage');
    const canAssignHomeroom = can('classes.assign_homeroom');
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['classes', 'pagination', 'tableState'],
        filterParams: { school_name: 'school_id' },
    });

    const [formOpen, setFormOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [editing, setEditing] = useState<SchoolClassItem | null>(null);
    const [assignTarget, setAssignTarget] = useState<SchoolClassItem | null>(
        null,
    );
    const [deleteTarget, setDeleteTarget] = useState<SchoolClassItem | null>(
        null,
    );

    const defaultSchoolId = schools[0]?.id ? String(schools[0].id) : '';

    const form = useForm({
        school_id: defaultSchoolId,
        code: '',
        name: '',
        grade_level: '',
        academic_year: '2026/2027',
        capacity: 32,
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            school_id: defaultSchoolId,
            code: '',
            name: '',
            grade_level: '',
            academic_year: '2026/2027',
            capacity: 32,
        });
        setFormOpen(true);
    };

    const openEdit = (item: SchoolClassItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            school_id: String(item.school_id),
            code: item.code,
            name: item.name,
            grade_level: item.grade_level,
            academic_year: item.academic_year,
            capacity: item.capacity,
        });
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            school_id: Number(data.school_id),
            capacity: Number(data.capacity),
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        };

        if (editing) {
            form.put(SchoolClassController.update.url(editing.id), options);
        } else {
            form.post(SchoolClassController.store.url(), options);
        }
    };

    const columns: ColumnDef<SchoolClassItem>[] = [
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
                <DataTableColumnHeader column={column} title="Nama Kelas" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.name}</p>
                    <p className="text-xs text-muted-foreground">
                        Tingkat {row.original.grade_level} •{' '}
                        {row.original.academic_year}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'school_name',
            header: 'Madrasah',
            cell: ({ row }) => (
                <div className="flex items-center gap-1.5">
                    <Badge
                        variant="outline"
                        className={schoolLevelBadgeClass(
                            row.original.school_level,
                        )}
                    >
                        {row.original.school_level}
                    </Badge>
                    <span className="text-sm">{row.original.school_name}</span>
                </div>
            ),
        },
        {
            accessorKey: 'teacher_name',
            header: 'Wali Kelas',
            cell: ({ row }) => {
                const item = row.original;
                if (item.teacher_name) {
                    return (
                        <div className="flex items-center gap-2">
                            <span className="size-2 shrink-0 rounded-full bg-teal-500" />
                            <span className="text-sm font-medium">
                                {item.teacher_name}
                            </span>
                        </div>
                    );
                }
                if (canAssignHomeroom) {
                    return (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 gap-1.5 border-amber-500/35 bg-amber-500/10 text-xs text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
                            onClick={() => setAssignTarget(item)}
                        >
                            <UserCheck className="size-3.5" />
                            <span>Assign Wali</span>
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
            id: 'kuota',
            header: 'Murid / Kapasitas',
            cell: ({ row }) => (
                <Badge
                    variant="outline"
                    className={capacityBadgeClass(
                        row.original.students_count,
                        row.original.capacity,
                    )}
                >
                    {row.original.students_count} / {row.original.capacity}
                </Badge>
            ),
        },
        ...(canManage || canAssignHomeroom
            ? [
                  {
                      id: 'actions',
                      enableHiding: false,
                      cell: ({ row }) => (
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
                                  <DropdownMenuLabel>
                                      Aksi Kelas
                                  </DropdownMenuLabel>
                                  {canAssignHomeroom && (
                                      <DropdownMenuItem
                                          onClick={() =>
                                              setAssignTarget(row.original)
                                          }
                                      >
                                          <UserCheck className="size-4" />
                                          <span>Assign Wali Kelas</span>
                                      </DropdownMenuItem>
                                  )}
                                  {canManage && (
                                      <>
                                          <DropdownMenuItem
                                              onClick={() =>
                                                  openEdit(row.original)
                                              }
                                          >
                                              <Pencil className="size-4" />
                                              <span>Edit Kelas</span>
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
                                      </>
                                  )}
                              </DropdownMenuContent>
                          </DropdownMenu>
                      ),
                  } satisfies ColumnDef<SchoolClassItem>,
              ]
            : []),
    ];

    return (
        <>
            <Head title="Master Kelas" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Master Kelas"
                    description="Kelola rombongan belajar per unit madrasah (RA, MI, MTs, MA) dan penugasan Wali Kelas dari data guru."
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
                                    <span>Tambah Kelas</span>
                                </Button>
                            )}
                        </>
                    }
                />

                <DataTable
                    columns={columns}
                    data={classes}
                    searchPlaceholder="Cari kode, nama kelas, madrasah, wali kelas..."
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
                    ]}
                />

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <School className="size-4" />
                                <span>
                                    {editing ? 'Edit Kelas' : 'Tambah Kelas'}
                                </span>
                            </DialogTitle>
                            <DialogDescription>
                                Wali kelas bersifat opsional saat pembuatan dan
                                dapat di-assign dari data guru.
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
                                    <Label htmlFor="code">Kode Kelas</Label>
                                    <Input
                                        id="code"
                                        value={form.data.code}
                                        onChange={(e) =>
                                            form.setData('code', e.target.value)
                                        }
                                        placeholder="VII-A"
                                        required
                                    />
                                    <InputError message={form.errors.code} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="name">Nama Kelas</Label>
                                    <Input
                                        id="name"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        placeholder="VII-A Ibnu Sina"
                                        required
                                    />
                                    <InputError message={form.errors.name} />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="grade_level">Tingkat</Label>
                                    <Input
                                        id="grade_level"
                                        value={form.data.grade_level}
                                        onChange={(e) =>
                                            form.setData(
                                                'grade_level',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="A-B / 1-6 / 7-9 / 10-12"
                                        required
                                    />
                                    <InputError
                                        message={form.errors.grade_level}
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="academic_year">
                                        Tahun Ajaran
                                    </Label>
                                    <Input
                                        id="academic_year"
                                        value={form.data.academic_year}
                                        onChange={(e) =>
                                            form.setData(
                                                'academic_year',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={form.errors.academic_year}
                                    />
                                </div>
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="capacity">Kapasitas</Label>
                                    <Input
                                        id="capacity"
                                        type="number"
                                        min={1}
                                        max={100}
                                        value={form.data.capacity}
                                        onChange={(e) =>
                                            form.setData(
                                                'capacity',
                                                Number(e.target.value) || 1,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={form.errors.capacity}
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
                    title={`Assign Wali Kelas — ${assignTarget?.name ?? ''}`}
                    description="Menampilkan guru aktif pada madrasah yang dipilih. Hanya guru yang belum menjabat Wali Kelas yang dapat dipilih (Kepala Madrasah tetap dapat merangkap)."
                    mode="homeroom"
                    schoolId={assignTarget?.school_id ?? null}
                    targetId={assignTarget?.id ?? null}
                    targetAcademicYear={assignTarget?.academic_year}
                    currentTeacherId={assignTarget?.teacher_id ?? null}
                    actionUrl={
                        assignTarget
                            ? SchoolClassController.assignHomeroomTeacher.url(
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
                            SchoolClassController.destroy.url(deleteTarget.id),
                            { preserveScroll: true },
                        );
                    }}
                />

                <ExportCsvDialog
                    open={exportOpen}
                    onOpenChange={setExportOpen}
                    type="classes"
                    title="Export Data Kelas (Async Job)"
                    description="Export data kelas ke Excel (.xlsx) atau CSV secara asynchronous melalui Laravel Queue Job. Filter yang dipilih akan direkam di riwayat export."
                    yearLabel="Tahun Ajaran"
                    schools={schools.map((s) => ({
                        id: s.id,
                        label: `${s.level} — ${s.name}`,
                    }))}
                    searchPlaceholder="Cari kode / nama kelas..."
                />
            </div>
        </>
    );
}

KelasPage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Data Master', href: '/master/kelas' },
        { title: 'Kelas', href: '/master/kelas' },
    ],
};
