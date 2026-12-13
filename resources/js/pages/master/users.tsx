import { Head, router, useForm, usePage } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    Download,
    LogIn,
    MoreHorizontal,
    Pencil,
    Plus,
    ShieldCheck,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import ImpersonationController from '@/actions/App/Http/Controllers/ImpersonationController';
import UserRoleController from '@/actions/App/Http/Controllers/Master/UserRoleController';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { useServerTable } from '@/hooks/use-server-table';
import type { AccessRole, Auth } from '@/types';
import type { SchoolOption, TablePagination, TableState } from '@/types/school';

type ManagedUserItem = {
    id: number;
    name: string;
    email: string;
    role: AccessRole;
    effective_role: AccessRole;
    role_label: string;
    school_id: number | null;
    school_name: string;
    teacher_id: number | null;
    teacher_name: string | null;
    student_id: number | null;
    student_name: string | null;
    staff_member_id: number | null;
    staff_member_name: string | null;
    student_parent_id: number | null;
    student_parent_name: string | null;
    created_at: string;
};

type RoleOption = {
    value: AccessRole;
    label: string;
};

type LinkOption = {
    id: number;
    school_id: number | null;
    user_id: number | null;
    label: string;
};

type Props = {
    users: ManagedUserItem[];
    pagination: TablePagination;
    tableState: TableState;
    roles: RoleOption[];
    schools: SchoolOption[];
    teachers: LinkOption[];
    students: LinkOption[];
    staffMembers: LinkOption[];
    studentParents: LinkOption[];
};

function roleBadgeClass(role: AccessRole): string {
    switch (role) {
        case 'superadmin':
            return 'border-violet-500/30 bg-violet-500/12 text-violet-700 dark:text-violet-300';
        case 'headmaster':
            return 'border-amber-500/30 bg-amber-500/12 text-amber-800 dark:text-amber-300';
        case 'teacher':
            return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
        case 'staff':
            return 'border-cyan-500/30 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300';
        case 'student':
            return 'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300';
        case 'student_parent':
            return 'border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300';
    }
}

export default function UsersRolePage({
    users,
    pagination,
    tableState,
    roles,
    schools,
    teachers,
    students,
    staffMembers,
    studentParents,
}: Props) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['users', 'pagination', 'tableState'],
        filterParams: { role_label: 'role' },
    });
    const [formOpen, setFormOpen] = useState(false);
    const [exportOpen, setExportOpen] = useState(false);
    const [editing, setEditing] = useState<ManagedUserItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<ManagedUserItem | null>(
        null,
    );

    const form = useForm({
        name: '',
        email: '',
        role: 'teacher' as AccessRole,
        school_id: '',
        teacher_id: '',
        student_id: '',
        staff_member_id: '',
        student_parent_id: '',
        password: '',
    });

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        form.setData({
            name: '',
            email: '',
            role: 'teacher',
            school_id: schools[0]?.id ? String(schools[0].id) : '',
            teacher_id: '',
            student_id: '',
            staff_member_id: '',
            student_parent_id: '',
            password: '',
        });
        setFormOpen(true);
    };

    const openEdit = (item: ManagedUserItem) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            name: item.name,
            email: item.email,
            role: item.role,
            school_id: item.school_id ? String(item.school_id) : '',
            teacher_id: item.teacher_id ? String(item.teacher_id) : '',
            student_id: item.student_id ? String(item.student_id) : '',
            staff_member_id: item.staff_member_id
                ? String(item.staff_member_id)
                : '',
            student_parent_id: item.student_parent_id
                ? String(item.student_parent_id)
                : '',
            password: '',
        });
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            school_id:
                data.role === 'superadmin' ||
                data.role === 'student_parent' ||
                !data.school_id
                    ? null
                    : Number(data.school_id),
            teacher_id:
                (data.role === 'teacher' || data.role === 'headmaster') &&
                data.teacher_id
                    ? Number(data.teacher_id)
                    : null,
            student_id:
                data.role === 'student' && data.student_id
                    ? Number(data.student_id)
                    : null,
            staff_member_id:
                data.role === 'staff' && data.staff_member_id
                    ? Number(data.staff_member_id)
                    : null,
            student_parent_id:
                data.role === 'student_parent' && data.student_parent_id
                    ? Number(data.student_parent_id)
                    : null,
            password: data.password.trim() ? data.password : undefined,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        };

        if (editing) {
            form.put(UserRoleController.update.url(editing.id), options);
        } else {
            form.post(UserRoleController.store.url(), options);
        }
    };

    const filteredTeachers = teachers.filter(
        (t) =>
            (t.user_id === null || t.user_id === editing?.id) &&
            (!form.data.school_id ||
                String(t.school_id) === form.data.school_id),
    );

    const filteredStudents = students.filter(
        (s) =>
            (s.user_id === null || s.user_id === editing?.id) &&
            (!form.data.school_id ||
                String(s.school_id) === form.data.school_id),
    );

    const filteredStaffMembers = staffMembers.filter(
        (s) =>
            (s.user_id === null || s.user_id === editing?.id) &&
            (!form.data.school_id ||
                String(s.school_id) === form.data.school_id),
    );

    const filteredStudentParents = studentParents.filter(
        (p) => p.user_id === null || p.user_id === editing?.id,
    );

    const columns: ColumnDef<ManagedUserItem>[] = [
        {
            accessorKey: 'name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Akun Pengguna" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.name}</p>
                    <p className="text-xs text-muted-foreground">
                        {row.original.email}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'role_label',
            header: 'Role Akses',
            cell: ({ row }) => (
                <div className="flex flex-wrap items-center gap-1.5">
                    <Badge
                        variant="outline"
                        className={roleBadgeClass(row.original.effective_role)}
                    >
                        {row.original.role_label}
                    </Badge>
                    {row.original.effective_role !== row.original.role && (
                        <span className="text-[11px] text-muted-foreground">
                            (Otomatis dari Kepala Madrasah)
                        </span>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'school_name',
            header: 'Unit Madrasah',
        },
        {
            id: 'profile',
            header: 'Profil Tertaut',
            cell: ({ row }) => {
                if (row.original.teacher_name) {
                    return (
                        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                            Guru: {row.original.teacher_name}
                        </span>
                    );
                }
                if (row.original.student_name) {
                    return (
                        <span className="text-xs font-medium text-sky-700 dark:text-sky-300">
                            Murid: {row.original.student_name}
                        </span>
                    );
                }
                if (row.original.staff_member_name) {
                    return (
                        <span className="text-xs font-medium text-cyan-700 dark:text-cyan-300">
                            Staff: {row.original.staff_member_name}
                        </span>
                    );
                }
                if (row.original.student_parent_name) {
                    return (
                        <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                            Wali: {row.original.student_parent_name}
                        </span>
                    );
                }
                return <span className="text-xs text-muted-foreground">-</span>;
            },
        },
        {
            accessorKey: 'created_at',
            header: 'Dibuat',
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
                        <DropdownMenuLabel>Aksi Akun</DropdownMenuLabel>
                        {row.original.id !== auth.user?.id && (
                            <DropdownMenuItem
                                onClick={() =>
                                    router.post(
                                        ImpersonationController.start.url(
                                            row.original.id,
                                        ),
                                    )
                                }
                            >
                                <LogIn className="size-4" />
                                <span>Login Sebagai User Ini</span>
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                            onClick={() => openEdit(row.original)}
                        >
                            <Pencil className="size-4" />
                            <span>Ubah Role & Data</span>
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
            <Head title="Manajemen User & Role" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Manajemen User & Role"
                    description="Kelola akun pengguna, penetapan role akses (Superadmin, Kepala Madrasah, Guru, Staff / Tendik, Murid, Wali Murid), cakupan unit madrasah, dan penautan profil."
                    badge="Kontrol Akses"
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
                                <span>Tambah Akun</span>
                            </Button>
                        </>
                    }
                />

                <DataTable
                    columns={columns}
                    data={users}
                    searchPlaceholder="Cari nama akun, email, unit madrasah..."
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
                            role_label: tableState.role
                                ? String(tableState.role)
                                : undefined,
                        },
                    }}
                    onServerStateChange={applyServerTableState}
                    isLoading={isLoading}
                    filters={[
                        {
                            columnId: 'role_label',
                            label: 'Role',
                            options: roles.map((r) => ({
                                label: r.label,
                                value: r.value,
                            })),
                        },
                    ]}
                />

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <ShieldCheck className="size-4 text-primary" />
                                <span>
                                    {editing
                                        ? 'Ubah Akun & Role'
                                        : 'Tambah Akun Baru'}
                                </span>
                            </DialogTitle>
                            <DialogDescription>
                                Tentukan role pengguna, unit madrasah, dan
                                tautan biodata bila diperlukan.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="user-name">
                                        Nama Lengkap
                                    </Label>
                                    <Input
                                        id="user-name"
                                        value={form.data.name}
                                        onChange={(e) =>
                                            form.setData('name', e.target.value)
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.name} />
                                </div>

                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="user-email">Email</Label>
                                    <Input
                                        id="user-email"
                                        type="email"
                                        value={form.data.email}
                                        onChange={(e) =>
                                            form.setData(
                                                'email',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError message={form.errors.email} />
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Role</Label>
                                    <Select
                                        value={form.data.role}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'role',
                                                val as AccessRole,
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Pilih role" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {roles.map((role) => (
                                                <SelectItem
                                                    key={role.value}
                                                    value={role.value}
                                                >
                                                    {role.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError message={form.errors.role} />
                                </div>

                                {form.data.role !== 'superadmin' &&
                                    form.data.role !== 'student_parent' && (
                                        <div className="space-y-1.5">
                                            <Label>Unit Madrasah</Label>
                                            <AsyncSelect
                                                value={form.data.school_id}
                                                onChange={(val) =>
                                                    form.setData(
                                                        'school_id',
                                                        val,
                                                    )
                                                }
                                                placeholder="Pilih madrasah"
                                                initialOptions={schools.map(
                                                    (s) => ({
                                                        value: String(s.id),
                                                        label: `${s.level} — ${s.name}`,
                                                    }),
                                                )}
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
                                    )}

                                {(form.data.role === 'headmaster' ||
                                    form.data.role === 'teacher') && (
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <Label>
                                            Tautkan Profil Guru (Opsional)
                                        </Label>
                                        <AsyncSelect
                                            value={form.data.teacher_id}
                                            onChange={(val) =>
                                                form.setData('teacher_id', val)
                                            }
                                            placeholder="Pilih profil guru"
                                            allowEmpty
                                            emptyLabel="Tidak ditautkan"
                                            initialOptions={filteredTeachers.map(
                                                (t) => ({
                                                    value: String(t.id),
                                                    label: t.label,
                                                }),
                                            )}
                                            loadOptions={(search) =>
                                                fetchOptionList(
                                                    '/master/options/teachers',
                                                    {
                                                        search,
                                                        unlinked: '1',
                                                        school_id:
                                                            form.data
                                                                .school_id ||
                                                            undefined,
                                                    },
                                                )
                                            }
                                        />
                                        <InputError
                                            message={form.errors.teacher_id}
                                        />
                                    </div>
                                )}

                                {form.data.role === 'student' && (
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <Label>
                                            Tautkan Biodata Murid (Opsional)
                                        </Label>
                                        <AsyncSelect
                                            value={form.data.student_id}
                                            onChange={(val) =>
                                                form.setData('student_id', val)
                                            }
                                            placeholder="Pilih murid"
                                            allowEmpty
                                            emptyLabel="Tidak ditautkan"
                                            initialOptions={filteredStudents.map(
                                                (s) => ({
                                                    value: String(s.id),
                                                    label: s.label,
                                                }),
                                            )}
                                            loadOptions={(search) =>
                                                fetchOptionList(
                                                    '/master/options/students',
                                                    {
                                                        search,
                                                        unlinked: '1',
                                                        school_id:
                                                            form.data
                                                                .school_id ||
                                                            undefined,
                                                    },
                                                )
                                            }
                                        />
                                        <InputError
                                            message={form.errors.student_id}
                                        />
                                    </div>
                                )}

                                {form.data.role === 'staff' && (
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <Label>
                                            Tautkan Profil Staff / Tendik
                                            (Opsional)
                                        </Label>
                                        <AsyncSelect
                                            value={form.data.staff_member_id}
                                            onChange={(val) =>
                                                form.setData(
                                                    'staff_member_id',
                                                    val,
                                                )
                                            }
                                            placeholder="Pilih profil staff"
                                            allowEmpty
                                            emptyLabel="Tidak ditautkan"
                                            initialOptions={filteredStaffMembers.map(
                                                (s) => ({
                                                    value: String(s.id),
                                                    label: s.label,
                                                }),
                                            )}
                                            loadOptions={(search) =>
                                                fetchOptionList(
                                                    '/master/options/staff',
                                                    {
                                                        search,
                                                        unlinked: '1',
                                                        school_id:
                                                            form.data
                                                                .school_id ||
                                                            undefined,
                                                    },
                                                )
                                            }
                                        />
                                        <InputError
                                            message={
                                                form.errors.staff_member_id
                                            }
                                        />
                                    </div>
                                )}

                                {form.data.role === 'student_parent' && (
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <Label>
                                            Tautkan Profil Wali Murid (Opsional)
                                        </Label>
                                        <AsyncSelect
                                            value={form.data.student_parent_id}
                                            onChange={(val) =>
                                                form.setData(
                                                    'student_parent_id',
                                                    val,
                                                )
                                            }
                                            placeholder="Pilih wali murid"
                                            allowEmpty
                                            emptyLabel="Tidak ditautkan"
                                            initialOptions={filteredStudentParents.map(
                                                (p) => ({
                                                    value: String(p.id),
                                                    label: p.label,
                                                }),
                                            )}
                                            loadOptions={(search) =>
                                                fetchOptionList(
                                                    '/master/options/parents',
                                                    { search, unlinked: '1' },
                                                )
                                            }
                                        />
                                        <InputError
                                            message={
                                                form.errors.student_parent_id
                                            }
                                        />
                                    </div>
                                )}

                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="user-password">
                                        {editing
                                            ? 'Password Baru (Kosongkan jika tidak diubah)'
                                            : 'Password'}
                                    </Label>
                                    <Input
                                        id="user-password"
                                        type="password"
                                        value={form.data.password}
                                        onChange={(e) =>
                                            form.setData(
                                                'password',
                                                e.target.value,
                                            )
                                        }
                                        required={!editing}
                                    />
                                    <InputError
                                        message={form.errors.password}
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

                <ConfirmDeleteDialog
                    open={!!deleteTarget}
                    onOpenChange={(open) => !open && setDeleteTarget(null)}
                    itemLabel={deleteTarget?.name}
                    onConfirm={() => {
                        if (!deleteTarget) return;
                        router.delete(
                            UserRoleController.destroy.url(deleteTarget.id),
                            { preserveScroll: true },
                        );
                    }}
                />

                <ExportCsvDialog
                    open={exportOpen}
                    onOpenChange={setExportOpen}
                    type="users"
                    title="Export Data User (Async Job)"
                    description="Export data user ke Excel (.xlsx) atau CSV secara asynchronous melalui Laravel Queue Job. Filter yang dipilih akan direkam di riwayat export."
                    schools={schools.map((s) => ({
                        id: s.id,
                        label: `${s.level} — ${s.name}`,
                    }))}
                    searchPlaceholder="Cari nama / email user..."
                />
            </div>
        </>
    );
}

UsersRolePage.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: '/dashboard' },
        { title: 'Data Master', href: '/master/users' },
        { title: 'Manajemen Role', href: '/master/users' },
    ],
};
