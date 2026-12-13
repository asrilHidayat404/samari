import { Head, router, useForm, usePage } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    CalendarClock,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import ScheduleController from '@/actions/App/Http/Controllers/Academic/ScheduleController';
import { AsyncSelect, fetchOptionList } from '@/components/async-select';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import { DataTable, DataTableColumnHeader } from '@/components/data-table';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { usePermission } from '@/hooks/use-permission';
import { useServerTable } from '@/hooks/use-server-table';
import type { TablePagination, TableState } from '@/types/school';

type DayOfWeek = 'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu';

type ScheduleRow = {
    id: number;
    school_id: number;
    school_name: string;
    school_level: string;
    academic_year_id: number | null;
    academic_year_label: string;
    school_class_id: number;
    class_name: string;
    subject_id: number;
    subject_name: string;
    subject_code: string;
    teacher_id: number;
    teacher_name: string;
    day_of_week: DayOfWeek;
    period_label: string;
    start_time: string;
    end_time: string;
    room_name: string | null;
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

type SubjectOption = {
    id: number;
    school_id: number;
    code: string;
    name: string;
};

type TeacherOption = {
    id: number;
    school_id: number;
    name: string;
};

type AcademicYearOption = {
    id: number;
    label: string;
    is_active: boolean;
};

type ClassSubjectTeacher = {
    school_class_id: number;
    subject_id: number;
    teacher_id: number;
};

type Props = {
    schedules: ScheduleRow[];
    pagination: TablePagination;
    tableState: TableState;
    schools: SchoolOption[];
    classes: ClassOption[];
    subjects: SubjectOption[];
    teachers: TeacherOption[];
    academicYears: AcademicYearOption[];
    classSubjectTeachers: ClassSubjectTeacher[];
};

const days: DayOfWeek[] = [
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu',
];

export default function JadwalPage({
    schedules,
    pagination,
    tableState,
    schools,
    classes,
    subjects,
    teachers,
    academicYears,
    classSubjectTeachers,
}: Props) {
    const { can } = usePermission();
    const page = usePage();
    const canManage = can('schedules.manage');
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['schedules', 'pagination', 'tableState'],
        filterParams: { class_name: 'class_id' },
    });

    const initialDay = tableState.day_of_week;
    const [activeDay, setActiveDay] = useState<'Semua' | DayOfWeek>(
        initialDay && days.includes(initialDay as DayOfWeek)
            ? (initialDay as DayOfWeek)
            : 'Semua',
    );
    const [dayLoading, setDayLoading] = useState(false);

    const changeDay = (day: 'Semua' | DayOfWeek) => {
        setActiveDay(day);
        setDayLoading(true);
        router.get(
            page.url.split('?')[0] ?? page.url,
            {
                page: 1,
                per_page: tableState.per_page ?? 10,
                search: tableState.search ?? undefined,
                sort: tableState.sort ?? undefined,
                direction: tableState.direction ?? undefined,
                day_of_week: day === 'Semua' ? undefined : day,
                class_id: tableState.class_id ?? undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only: ['schedules', 'pagination', 'tableState'],
                onFinish: () => setDayLoading(false),
            },
        );
    };
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<ScheduleRow | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<ScheduleRow | null>(null);

    const activeYear =
        academicYears.find((y) => y.is_active) ?? academicYears[0];

    const form = useForm({
        school_id: schools[0]?.id ? String(schools[0].id) : '',
        academic_year_id: activeYear ? String(activeYear.id) : '',
        school_class_id: '',
        subject_id: '',
        teacher_id: '',
        day_of_week: 'Senin' as DayOfWeek,
        period_label: '1-2',
        start_time: '07:00',
        end_time: '08:30',
        room_name: '',
    });

    const suggestTeacher = (classId: string, subjectId: string): string => {
        if (!classId || !subjectId) return '';
        const match = classSubjectTeachers.find(
            (x) =>
                String(x.school_class_id) === classId &&
                String(x.subject_id) === subjectId,
        );
        return match ? String(match.teacher_id) : '';
    };

    const openCreate = () => {
        setEditing(null);
        form.clearErrors();
        const defaultSchoolId = schools[0]?.id ? String(schools[0].id) : '';
        const firstClass = classes.find(
            (c) => String(c.school_id) === defaultSchoolId,
        );
        const firstSubject = subjects.find(
            (s) => String(s.school_id) === defaultSchoolId,
        );
        const firstClassId = firstClass ? String(firstClass.id) : '';
        const firstSubjectId = firstSubject ? String(firstSubject.id) : '';
        const suggestedTeacher = suggestTeacher(firstClassId, firstSubjectId);
        const fallbackTeacher = teachers.find(
            (t) => String(t.school_id) === defaultSchoolId,
        );

        form.setData({
            school_id: defaultSchoolId,
            academic_year_id: activeYear ? String(activeYear.id) : '',
            school_class_id: firstClassId,
            subject_id: firstSubjectId,
            teacher_id:
                suggestedTeacher ||
                (fallbackTeacher ? String(fallbackTeacher.id) : ''),
            day_of_week: activeDay === 'Semua' ? 'Senin' : activeDay,
            period_label: '1-2',
            start_time: '07:00',
            end_time: '08:30',
            room_name: '',
        });
        setFormOpen(true);
    };

    const openEdit = (item: ScheduleRow) => {
        setEditing(item);
        form.clearErrors();
        form.setData({
            school_id: String(item.school_id),
            academic_year_id: item.academic_year_id
                ? String(item.academic_year_id)
                : '',
            school_class_id: String(item.school_class_id),
            subject_id: String(item.subject_id),
            teacher_id: String(item.teacher_id),
            day_of_week: item.day_of_week,
            period_label: item.period_label,
            start_time: item.start_time,
            end_time: item.end_time,
            room_name: item.room_name ?? '',
        });
        setFormOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.transform((data) => ({
            ...data,
            school_id: Number(data.school_id),
            academic_year_id: data.academic_year_id
                ? Number(data.academic_year_id)
                : null,
            school_class_id: Number(data.school_class_id),
            subject_id: Number(data.subject_id),
            teacher_id: Number(data.teacher_id),
            room_name: data.room_name.trim() ? data.room_name.trim() : null,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => setFormOpen(false),
        };

        if (editing) {
            form.put(ScheduleController.update.url(editing.id), options);
        } else {
            form.post(ScheduleController.store.url(), options);
        }
    };

    const uniqueClasses = classes.map((c) => ({
        label: c.name,
        value: String(c.id),
    }));

    const columns: ColumnDef<ScheduleRow>[] = [
        {
            accessorKey: 'day_of_week',
            header: 'Hari',
            cell: ({ row }) => (
                <Badge variant="outline">{row.original.day_of_week}</Badge>
            ),
        },
        {
            accessorKey: 'start_time',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Waktu" />
            ),
            cell: ({ row }) => (
                <div className="flex items-center gap-1.5 text-xs">
                    <CalendarClock className="size-3.5 text-muted-foreground" />
                    <div>
                        <p className="font-medium">
                            {row.original.start_time} - {row.original.end_time}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                            Jam ke-{row.original.period_label}
                        </p>
                    </div>
                </div>
            ),
        },
        {
            accessorKey: 'class_name',
            header: 'Kelas',
            cell: ({ row }) => (
                <div>
                    <Badge variant="secondary">{row.original.class_name}</Badge>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {row.original.school_name}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'subject_name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Mata Pelajaran" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.subject_name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">
                        {row.original.subject_code}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'teacher_name',
            header: 'Guru Pengampu',
        },
        {
            accessorKey: 'room_name',
            header: 'Ruangan',
            cell: ({ row }) => (
                <span className="font-mono text-xs">
                    {row.original.room_name ?? '-'}
                </span>
            ),
        },
        ...(canManage
            ? [
                  {
                      id: 'actions',
                      enableHiding: false,
                      cell: ({ row }: { row: { original: ScheduleRow } }) => (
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
                  } satisfies ColumnDef<ScheduleRow>,
              ]
            : []),
    ];

    const classesInSchool = classes.filter(
        (c) => String(c.school_id) === form.data.school_id,
    );
    const subjectsInSchool = subjects.filter(
        (s) => String(s.school_id) === form.data.school_id,
    );
    const teachersInSchool = teachers.filter(
        (t) => String(t.school_id) === form.data.school_id,
    );

    return (
        <>
            <Head title="Jadwal Pelajaran" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="Jadwal Pelajaran"
                    description="Susun dan pantau jadwal tatap muka per kelas, mata pelajaran, guru pengampu, dan ruangan dengan validasi anti-bentrok."
                    badge="Akademik"
                    actions={
                        canManage ? (
                            <Button
                                onClick={openCreate}
                                disabled={
                                    schools.length === 0 ||
                                    classes.length === 0 ||
                                    subjects.length === 0 ||
                                    teachers.length === 0
                                }
                            >
                                <Plus className="size-4" />
                                <span>Tambah Jadwal</span>
                            </Button>
                        ) : undefined
                    }
                />

                <Tabs
                    value={activeDay}
                    onValueChange={(v) => changeDay(v as 'Semua' | DayOfWeek)}
                    className="space-y-4"
                >
                    <TabsList>
                        <TabsTrigger value="Semua">Semua Hari</TabsTrigger>
                        {days.map((day) => (
                            <TabsTrigger key={day} value={day}>
                                {day}
                            </TabsTrigger>
                        ))}
                    </TabsList>

                    <TabsContent value={activeDay} className="mt-0">
                        <DataTable
                            key={activeDay}
                            columns={columns}
                            data={schedules}
                            searchPlaceholder="Cari mapel, guru, kelas, atau ruangan..."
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
                                    day_of_week: tableState.day_of_week
                                        ? String(tableState.day_of_week)
                                        : undefined,
                                },
                            }}
                            onServerStateChange={applyServerTableState}
                            isLoading={isLoading || dayLoading}
                            filters={[
                                {
                                    columnId: 'class_name',
                                    label: 'Kelas',
                                    options: uniqueClasses,
                                },
                            ]}
                        />
                    </TabsContent>
                </Tabs>

                <Dialog open={formOpen} onOpenChange={setFormOpen}>
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>
                                {editing
                                    ? 'Edit Jadwal Pelajaran'
                                    : 'Tambah Jadwal Pelajaran'}
                            </DialogTitle>
                            <DialogDescription>
                                Sistem otomatis menolak jadwal apabila kelas
                                atau guru sudah terjadwal pada waktu tersebut.
                            </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label>Unit Madrasah</Label>
                                    <AsyncSelect
                                        value={form.data.school_id}
                                        onChange={(val) => {
                                            const c = classes.find(
                                                (x) =>
                                                    String(x.school_id) === val,
                                            );
                                            const s = subjects.find(
                                                (x) =>
                                                    String(x.school_id) === val,
                                            );
                                            const t = teachers.find(
                                                (x) =>
                                                    String(x.school_id) === val,
                                            );
                                            const cId = c ? String(c.id) : '';
                                            const sId = s ? String(s.id) : '';
                                            form.setData({
                                                ...form.data,
                                                school_id: val,
                                                school_class_id: cId,
                                                subject_id: sId,
                                                teacher_id:
                                                    suggestTeacher(cId, sId) ||
                                                    (t ? String(t.id) : ''),
                                            });
                                        }}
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
                                    <Label>Hari</Label>
                                    <Select
                                        value={form.data.day_of_week}
                                        onValueChange={(val) =>
                                            form.setData(
                                                'day_of_week',
                                                val as DayOfWeek,
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {days.map((d) => (
                                                <SelectItem key={d} value={d}>
                                                    {d}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="jam-ke">Jam Ke</Label>
                                    <Input
                                        id="jam-ke"
                                        value={form.data.period_label}
                                        onChange={(e) =>
                                            form.setData(
                                                'period_label',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="1-2"
                                        required
                                    />
                                    <InputError
                                        message={form.errors.period_label}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="start-time">
                                        Jam Mulai
                                    </Label>
                                    <Input
                                        id="start-time"
                                        type="time"
                                        value={form.data.start_time}
                                        onChange={(e) =>
                                            form.setData(
                                                'start_time',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={form.errors.start_time}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="end-time">
                                        Jam Selesai
                                    </Label>
                                    <Input
                                        id="end-time"
                                        type="time"
                                        value={form.data.end_time}
                                        onChange={(e) =>
                                            form.setData(
                                                'end_time',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={form.errors.end_time}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Kelas</Label>
                                    <AsyncSelect
                                        value={form.data.school_class_id}
                                        onChange={(val) => {
                                            const suggested = suggestTeacher(
                                                val,
                                                form.data.subject_id,
                                            );
                                            form.setData({
                                                ...form.data,
                                                school_class_id: val,
                                                teacher_id:
                                                    suggested ||
                                                    form.data.teacher_id,
                                            });
                                        }}
                                        placeholder="Pilih kelas"
                                        initialOptions={classesInSchool.map(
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
                                    <Label>Mata Pelajaran</Label>
                                    <AsyncSelect
                                        value={form.data.subject_id}
                                        onChange={(val) => {
                                            const suggested = suggestTeacher(
                                                form.data.school_class_id,
                                                val,
                                            );
                                            form.setData({
                                                ...form.data,
                                                subject_id: val,
                                                teacher_id:
                                                    suggested ||
                                                    form.data.teacher_id,
                                            });
                                        }}
                                        placeholder="Pilih mapel"
                                        initialOptions={subjectsInSchool.map(
                                            (s) => ({
                                                value: String(s.id),
                                                label: `${s.code} — ${s.name}`,
                                            }),
                                        )}
                                        loadOptions={(search) =>
                                            fetchOptionList(
                                                '/master/options/subjects',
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
                                        message={form.errors.subject_id}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Guru Pengampu</Label>
                                    <AsyncSelect
                                        value={form.data.teacher_id}
                                        onChange={(val) =>
                                            form.setData('teacher_id', val)
                                        }
                                        placeholder="Pilih guru"
                                        initialOptions={teachersInSchool.map(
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
                                                        form.data.school_id ||
                                                        undefined,
                                                },
                                            )
                                        }
                                    />
                                    <InputError
                                        message={form.errors.teacher_id}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="ruangan">
                                        Ruangan (Opsional)
                                    </Label>
                                    <Input
                                        id="ruangan"
                                        value={form.data.room_name}
                                        onChange={(e) =>
                                            form.setData(
                                                'room_name',
                                                e.target.value,
                                            )
                                        }
                                        placeholder="R-101"
                                    />
                                    <InputError
                                        message={form.errors.room_name}
                                    />
                                </div>

                                {academicYears.length > 0 && (
                                    <div className="space-y-1.5 sm:col-span-2">
                                        <Label>Tahun Ajaran</Label>
                                        <Select
                                            value={
                                                form.data.academic_year_id ||
                                                'NONE'
                                            }
                                            onValueChange={(val) =>
                                                form.setData(
                                                    'academic_year_id',
                                                    val === 'NONE' ? '' : val,
                                                )
                                            }
                                        >
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Pilih tahun ajaran" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="NONE">
                                                    Tidak ditentukan
                                                </SelectItem>
                                                {academicYears.map((y) => (
                                                    <SelectItem
                                                        key={y.id}
                                                        value={String(y.id)}
                                                    >
                                                        {y.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}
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
                            ? `${deleteTarget.subject_name} (${deleteTarget.class_name})`
                            : undefined
                    }
                    onConfirm={() => {
                        if (deleteTarget) {
                            router.delete(
                                ScheduleController.destroy.url(deleteTarget.id),
                                {
                                    preserveScroll: true,
                                    onSuccess: () => setDeleteTarget(null),
                                },
                            );
                        }
                    }}
                />
            </div>
        </>
    );
}
