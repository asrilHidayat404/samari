import { Head, router, useForm } from '@inertiajs/react';
import type { ColumnDef } from '@tanstack/react-table';
import {
    CalendarRange,
    CheckCircle2,
    ClipboardCheck,
    Copy,
    ExternalLink,
    GraduationCap,
    MoreHorizontal,
    Pencil,
    Plus,
    Trash2,
    UserPlus,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import AdmissionApplicantController from '@/actions/App/Http/Controllers/Administration/AdmissionApplicantController';
import AdmissionPeriodController from '@/actions/App/Http/Controllers/Administration/AdmissionPeriodController';
import { AsyncSelect, fetchOptionList } from '@/components/async-select';
import { ConfirmDeleteDialog } from '@/components/confirm-delete-dialog';
import { DataTable, DataTableColumnHeader } from '@/components/data-table';
import InputError from '@/components/input-error';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
} from '@/components/ui/card';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useServerTable } from '@/hooks/use-server-table';
import type { TablePagination, TableState } from '@/types/school';

type ApplicantItem = {
    id: number;
    admission_period_id: number;
    period_name: string;
    academic_year_name: string;
    required_documents: string[];
    school_id: number;
    school_name: string;
    school_level: string;
    registration_number: string;
    track: string;
    full_name: string;
    gender: 'L' | 'P';
    nik: string | null;
    nisn: string | null;
    birth_place: string | null;
    birth_date: string | null;
    previous_school: string;
    average_score: number | null;
    address: string | null;
    parent_name: string;
    parent_phone: string;
    parent_occupation: string | null;
    document_checklist: Record<string, boolean>;
    documents_complete: boolean;
    administration_status: 'Belum Lunas' | 'Lunas';
    administration_verified_at: string | null;
    administration_notes: string | null;
    selection_status:
        | 'Menunggu Verifikasi'
        | 'Terverifikasi'
        | 'Diterima'
        | 'Cadangan'
        | 'Ditolak';
    converted_student_id: number | null;
    converted_student_nis: string | null;
    converted_at: string | null;
    submitted_via: 'public' | 'internal';
    created_at: string;
};

type PeriodItem = {
    id: number;
    academic_year_id: number;
    academic_year_label: string;
    code: string;
    name: string;
    start_date: string;
    end_date: string;
    quota: number | null;
    applicants_count: number;
    tracks: string[];
    required_documents: string[];
    status: 'Draft' | 'Dibuka' | 'Ditutup';
    notes: string | null;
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

type AcademicYearOption = {
    id: number;
    label: string;
};
type Props = {
    applicants: ApplicantItem[];
    pagination: TablePagination;
    tableState: TableState;
    periods: PeriodItem[];
    schools: SchoolOption[];
    classes: ClassOption[];
    academicYears: AcademicYearOption[];
    canManagePeriods: boolean;
    publicRegistrationUrl: string;
};

function getSelectionVariant(status: ApplicantItem['selection_status']) {
    switch (status) {
        case 'Diterima':
            return 'default';
        case 'Ditolak':
            return 'destructive';
        case 'Terverifikasi':
            return 'secondary';
        default:
            return 'outline';
    }
}

export default function PpdbPage({
    applicants,
    pagination,
    tableState,
    periods,
    schools,
    classes,
    academicYears,
    canManagePeriods,
    publicRegistrationUrl,
}: Props) {
    const { isLoading, applyServerTableState } = useServerTable({
        only: ['applicants', 'pagination', 'tableState'],
    });
    const [activeTab, setActiveTab] = useState<'applicants' | 'periods'>(
        'applicants',
    );

    // Applicant CRUD modal state
    const [applicantOpen, setApplicantOpen] = useState(false);
    const [editingApplicant, setEditingApplicant] =
        useState<ApplicantItem | null>(null);
    const [deleteApplicant, setDeleteApplicant] =
        useState<ApplicantItem | null>(null);

    // Verification modal state
    const [verifyingApplicant, setVerifyingApplicant] =
        useState<ApplicantItem | null>(null);

    // Promote modal state
    const [promotingApplicant, setPromotingApplicant] =
        useState<ApplicantItem | null>(null);
    const [selectedIds, setSelectedIds] = useState<number[]>([]);
    const [bulkPromoteOpen, setBulkPromoteOpen] = useState(false);
    const [bulkClassId, setBulkClassId] = useState('');
    const [bulkSubmitting, setBulkSubmitting] = useState(false);

    // Period CRUD modal state
    const [periodOpen, setPeriodOpen] = useState(false);
    const [editingPeriod, setEditingPeriod] = useState<PeriodItem | null>(null);
    const [deletePeriod, setDeletePeriod] = useState<PeriodItem | null>(null);

    const applicantForm = useForm({
        admission_period_id: periods[0]?.id ? String(periods[0].id) : '',
        school_id: schools[0]?.id ? String(schools[0].id) : '',
        track: periods[0]?.tracks[0] ?? 'Zonasi',
        full_name: '',
        gender: 'L' as 'L' | 'P',
        nik: '',
        nisn: '',
        birth_place: '',
        birth_date: '',
        previous_school: '',
        average_score: '',
        address: '',
        parent_name: '',
        parent_phone: '',
        parent_occupation: '',
        selection_status:
            'Menunggu Verifikasi' as ApplicantItem['selection_status'],
    });

    const verifyForm = useForm({
        document_checklist: {} as Record<string, boolean>,
        administration_status: 'Belum Lunas' as 'Belum Lunas' | 'Lunas',
        administration_notes: '',
        selection_status:
            'Menunggu Verifikasi' as ApplicantItem['selection_status'],
    });

    const promoteForm = useForm({
        school_class_id: '',
        nis: '',
    });

    const periodForm = useForm({
        academic_year_id: academicYears[0]?.id
            ? String(academicYears[0].id)
            : '',
        code: '',
        name: '',
        start_date: '2026-06-01',
        end_date: '2026-07-10',
        quota: '',
        tracks_text: 'Zonasi, Prestasi, Afirmasi, Pindahan',
        required_documents_text:
            'Kartu Keluarga, Akta Kelahiran, Ijazah / SKL, Pas Foto 3x4',
        status: 'Draft' as PeriodItem['status'],
        notes: '',
    });

    const selectedPeriodForApplicant = periods.find(
        (p) => String(p.id) === applicantForm.data.admission_period_id,
    );

    const openCreateApplicant = () => {
        setEditingApplicant(null);
        applicantForm.clearErrors();
        const defaultPeriod =
            periods.find((p) => p.status === 'Dibuka') ?? periods[0];
        applicantForm.setData({
            admission_period_id: defaultPeriod ? String(defaultPeriod.id) : '',
            school_id: schools[0]?.id ? String(schools[0].id) : '',
            track: defaultPeriod?.tracks[0] ?? 'Zonasi',
            full_name: '',
            gender: 'L',
            nik: '',
            nisn: '',
            birth_place: '',
            birth_date: '',
            previous_school: '',
            average_score: '',
            address: '',
            parent_name: '',
            parent_phone: '',
            parent_occupation: '',
            selection_status: 'Menunggu Verifikasi',
        });
        setApplicantOpen(true);
    };

    const openEditApplicant = (item: ApplicantItem) => {
        setEditingApplicant(item);
        applicantForm.clearErrors();
        applicantForm.setData({
            admission_period_id: String(item.admission_period_id),
            school_id: String(item.school_id),
            track: item.track,
            full_name: item.full_name,
            gender: item.gender,
            nik: item.nik ?? '',
            nisn: item.nisn ?? '',
            birth_place: item.birth_place ?? '',
            birth_date: item.birth_date ?? '',
            previous_school: item.previous_school,
            average_score:
                item.average_score !== null ? String(item.average_score) : '',
            address: item.address ?? '',
            parent_name: item.parent_name,
            parent_phone: item.parent_phone,
            parent_occupation: item.parent_occupation ?? '',
            selection_status: item.selection_status,
        });
        setApplicantOpen(true);
    };

    const submitApplicant = (e: React.FormEvent) => {
        e.preventDefault();
        applicantForm.transform((data) => ({
            ...data,
            admission_period_id: Number(data.admission_period_id),
            school_id: Number(data.school_id),
            average_score: data.average_score
                ? Number(data.average_score)
                : null,
            birth_date: data.birth_date || null,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => setApplicantOpen(false),
        };

        if (editingApplicant) {
            applicantForm.put(
                AdmissionApplicantController.update.url(editingApplicant.id),
                options,
            );
        } else {
            applicantForm.post(
                AdmissionApplicantController.store.url(),
                options,
            );
        }
    };

    const openVerify = (item: ApplicantItem) => {
        setVerifyingApplicant(item);
        verifyForm.clearErrors();
        const initialChecklist: Record<string, boolean> = {};
        for (const doc of item.required_documents) {
            initialChecklist[doc] = Boolean(item.document_checklist?.[doc]);
        }
        verifyForm.setData({
            document_checklist: initialChecklist,
            administration_status: item.administration_status,
            administration_notes: item.administration_notes ?? '',
            selection_status: item.selection_status,
        });
    };

    const submitVerify = (e: React.FormEvent) => {
        e.preventDefault();
        if (!verifyingApplicant) return;
        verifyForm.patch(
            AdmissionApplicantController.verifyAdministration.url(
                verifyingApplicant.id,
            ),
            {
                preserveScroll: true,
                onSuccess: () => setVerifyingApplicant(null),
            },
        );
    };

    const openPromote = (item: ApplicantItem) => {
        setPromotingApplicant(item);
        promoteForm.clearErrors();
        promoteForm.setData({
            school_class_id: '',
            nis: '',
        });
    };

    const submitPromote = (e: React.FormEvent) => {
        e.preventDefault();
        if (!promotingApplicant) return;
        promoteForm.transform((data) => ({
            school_class_id: data.school_class_id
                ? Number(data.school_class_id)
                : null,
            nis: data.nis.trim() ? data.nis.trim() : null,
        }));
        promoteForm.post(
            AdmissionApplicantController.promote.url(promotingApplicant.id),
            {
                preserveScroll: true,
                onSuccess: () => setPromotingApplicant(null),
            },
        );
    };

    const openCreatePeriod = () => {
        setEditingPeriod(null);
        periodForm.clearErrors();
        periodForm.setData({
            academic_year_id: academicYears[0]?.id
                ? String(academicYears[0].id)
                : '',
            code: `PPDB-${new Date().getFullYear()}-G${periods.length + 1}`,
            name: `Gelombang ${periods.length + 1} PPDB`,
            start_date: '2026-06-01',
            end_date: '2026-07-10',
            quota: '120',
            tracks_text: 'Zonasi, Prestasi, Afirmasi, Pindahan',
            required_documents_text:
                'Kartu Keluarga, Akta Kelahiran, Ijazah / SKL, Pas Foto 3x4',
            status: 'Draft',
            notes: '',
        });
        setPeriodOpen(true);
    };

    const openEditPeriod = (item: PeriodItem) => {
        setEditingPeriod(item);
        periodForm.clearErrors();
        periodForm.setData({
            academic_year_id: String(item.academic_year_id),
            code: item.code,
            name: item.name,
            start_date: item.start_date,
            end_date: item.end_date,
            quota: item.quota !== null ? String(item.quota) : '',
            tracks_text: item.tracks.join(', '),
            required_documents_text: item.required_documents.join(', '),
            status: item.status,
            notes: item.notes ?? '',
        });
        setPeriodOpen(true);
    };

    const submitPeriod = (e: React.FormEvent) => {
        e.preventDefault();
        periodForm.transform((data) => ({
            academic_year_id: Number(data.academic_year_id),
            code: data.code,
            name: data.name,
            start_date: data.start_date,
            end_date: data.end_date,
            quota: data.quota ? Number(data.quota) : null,
            tracks: data.tracks_text
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            required_documents: data.required_documents_text
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            status: data.status,
            notes: data.notes || null,
        }));

        const options = {
            preserveScroll: true,
            onSuccess: () => setPeriodOpen(false),
        };

        if (editingPeriod) {
            periodForm.put(
                AdmissionPeriodController.update.url(editingPeriod.id),
                options,
            );
        } else {
            periodForm.post(AdmissionPeriodController.store.url(), options);
        }
    };

    const togglePeriodStatus = (
        item: PeriodItem,
        status: PeriodItem['status'],
    ) => {
        router.patch(
            AdmissionPeriodController.toggleStatus.url(item.id),
            { status },
            { preserveScroll: true },
        );
    };

    const copyPublicUrl = async () => {
        try {
            await navigator.clipboard.writeText(publicRegistrationUrl);
            toast.success('Link Portal PPDB Publik berhasil disalin.');
        } catch {
            toast.info(publicRegistrationUrl);
        }
    };

    const pendingCount = applicants.filter(
        (a) => a.selection_status === 'Menunggu Verifikasi',
    ).length;
    const paidCount = applicants.filter(
        (a) => a.administration_status === 'Lunas',
    ).length;
    const acceptedCount = applicants.filter(
        (a) => a.selection_status === 'Diterima',
    ).length;
    const convertedCount = applicants.filter(
        (a) => a.converted_student_id !== null,
    ).length;

    const promotableApplicants = applicants.filter(
        (a) =>
            a.selection_status === 'Diterima' &&
            a.administration_status === 'Lunas' &&
            !a.converted_student_id,
    );
    const promotableIds = promotableApplicants.map((a) => a.id);
    const allPromotableSelected =
        promotableIds.length > 0 &&
        promotableIds.every((id) => selectedIds.includes(id));

    const toggleSelectAllPromotable = (checked: boolean) => {
        setSelectedIds(checked ? promotableIds : []);
    };

    const toggleSelectRow = (id: number, checked: boolean) => {
        setSelectedIds((prev) =>
            checked
                ? [...new Set([...prev, id])]
                : prev.filter((x) => x !== id),
        );
    };

    const selectedApplicants = applicants.filter((a) =>
        selectedIds.includes(a.id),
    );
    const selectedSchoolIds = [
        ...new Set(selectedApplicants.map((a) => a.school_id)),
    ];
    const singleSelectedSchoolId =
        selectedSchoolIds.length === 1 ? selectedSchoolIds[0] : null;
    const availableClassesForBulk =
        singleSelectedSchoolId !== null
            ? classes.filter((c) => c.school_id === singleSelectedSchoolId)
            : [];

    const submitBulkPromote = (e: React.FormEvent) => {
        e.preventDefault();
        if (selectedIds.length === 0) return;
        setBulkSubmitting(true);
        router.post(
            AdmissionApplicantController.promoteBulk.url(),
            {
                applicant_ids: selectedIds,
                school_class_id: bulkClassId ? Number(bulkClassId) : null,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setBulkPromoteOpen(false);
                    setSelectedIds([]);
                    setBulkClassId('');
                },
                onFinish: () => setBulkSubmitting(false),
            },
        );
    };

    const applicantColumns: ColumnDef<ApplicantItem>[] = [
        {
            id: 'select',
            header: () => (
                <Checkbox
                    checked={allPromotableSelected}
                    disabled={promotableIds.length === 0}
                    onCheckedChange={(checked) =>
                        toggleSelectAllPromotable(Boolean(checked))
                    }
                    aria-label="Ceklis semua pendaftar siap promosi"
                    title="Ceklis semua pendaftar berstatus Diterima & Lunas"
                />
            ),
            cell: ({ row }) => {
                const canPromote =
                    row.original.selection_status === 'Diterima' &&
                    row.original.administration_status === 'Lunas' &&
                    !row.original.converted_student_id;

                return (
                    <Checkbox
                        checked={selectedIds.includes(row.original.id)}
                        disabled={!canPromote}
                        onCheckedChange={(checked) =>
                            toggleSelectRow(row.original.id, Boolean(checked))
                        }
                        aria-label={`Pilih ${row.original.full_name}`}
                        title={
                            canPromote
                                ? 'Pilih untuk dipromosikan ke Master Murid'
                                : 'Hanya pendaftar Diterima & Lunas yang bisa dipromosikan'
                        }
                    />
                );
            },
        },
        {
            accessorKey: 'registration_number',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="No. Daftar" />
            ),
            cell: ({ row }) => (
                <div>
                    <span className="font-mono text-xs font-medium">
                        {row.original.registration_number}
                    </span>
                    <div className="mt-0.5 flex items-center gap-1">
                        <Badge variant="outline" className="text-[10px]">
                            {row.original.submitted_via === 'public'
                                ? 'Online'
                                : 'Internal'}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground">
                            {row.original.period_name}
                        </span>
                    </div>
                </div>
            ),
        },
        {
            accessorKey: 'full_name',
            header: ({ column }) => (
                <DataTableColumnHeader column={column} title="Calon Murid" />
            ),
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.full_name}</p>
                    <p className="text-xs text-muted-foreground">
                        {row.original.previous_school} · Wali:{' '}
                        {row.original.parent_name} ({row.original.parent_phone})
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'school_name',
            header: 'Unit & Jalur',
            cell: ({ row }) => (
                <div>
                    <p className="text-xs font-medium">
                        {row.original.school_name}
                    </p>
                    <Badge variant="outline" className="mt-1">
                        {row.original.track}
                    </Badge>
                </div>
            ),
        },
        {
            accessorKey: 'administration_status',
            header: 'Berkas & Admin',
            cell: ({ row }) => (
                <div className="space-y-1">
                    <Badge
                        variant={
                            row.original.documents_complete
                                ? 'secondary'
                                : 'outline'
                        }
                        className="mr-1"
                    >
                        {row.original.documents_complete
                            ? 'Berkas Lengkap'
                            : 'Berkas Belum Lengkap'}
                    </Badge>
                    <Badge
                        variant={
                            row.original.administration_status === 'Lunas'
                                ? 'default'
                                : 'destructive'
                        }
                    >
                        {row.original.administration_status}
                    </Badge>
                </div>
            ),
        },
        {
            accessorKey: 'selection_status',
            header: 'Seleksi',
            cell: ({ row }) => (
                <div className="space-y-1">
                    <Badge
                        variant={getSelectionVariant(
                            row.original.selection_status,
                        )}
                    >
                        {row.original.selection_status}
                    </Badge>
                    {row.original.converted_student_id && (
                        <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                            Murid Aktif (NIS:{' '}
                            {row.original.converted_student_nis})
                        </p>
                    )}
                </div>
            ),
        },
        {
            id: 'actions',
            header: () => <span className="sr-only">Aksi</span>,
            cell: ({ row }) => {
                const canPromote =
                    row.original.selection_status === 'Diterima' &&
                    row.original.administration_status === 'Lunas' &&
                    !row.original.converted_student_id;

                return (
                    <div className="flex items-center justify-end gap-1.5">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon">
                                    <MoreHorizontal className="size-4" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuLabel>
                                    Administrasi & Seleksi
                                </DropdownMenuLabel>
                                <DropdownMenuItem
                                    onClick={() => openVerify(row.original)}
                                >
                                    <ClipboardCheck className="size-4" />
                                    <span>Verifikasi Berkas & Lunas</span>
                                </DropdownMenuItem>
                                {canPromote && (
                                    <DropdownMenuItem
                                        onClick={() =>
                                            openPromote(row.original)
                                        }
                                    >
                                        <GraduationCap className="size-4" />
                                        <span>Promosikan ke Master Murid</span>
                                    </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                    onClick={() =>
                                        openEditApplicant(row.original)
                                    }
                                >
                                    <Pencil className="size-4" />
                                    <span>Ubah Biodata</span>
                                </DropdownMenuItem>
                                {!row.original.converted_student_id && (
                                    <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem
                                            variant="destructive"
                                            onClick={() =>
                                                setDeleteApplicant(row.original)
                                            }
                                        >
                                            <Trash2 className="size-4" />
                                            <span>Hapus</span>
                                        </DropdownMenuItem>
                                    </>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                );
            },
        },
    ];

    const periodColumns: ColumnDef<PeriodItem>[] = [
        {
            accessorKey: 'code',
            header: 'Kode',
            cell: ({ row }) => (
                <span className="font-mono text-xs">{row.original.code}</span>
            ),
        },
        {
            accessorKey: 'name',
            header: 'Gelombang & Tahun Ajaran',
            cell: ({ row }) => (
                <div>
                    <p className="font-medium">{row.original.name}</p>
                    <p className="text-xs text-muted-foreground">
                        {row.original.academic_year_label}
                    </p>
                </div>
            ),
        },
        {
            accessorKey: 'start_date',
            header: 'Jadwal Pendaftaran',
            cell: ({ row }) => (
                <span className="text-xs text-muted-foreground">
                    {row.original.start_date} s.d. {row.original.end_date}
                </span>
            ),
        },
        {
            accessorKey: 'applicants_count',
            header: 'Pendaftar / Kuota',
            cell: ({ row }) => (
                <span className="text-xs font-medium">
                    {row.original.applicants_count} /{' '}
                    {row.original.quota ?? 'Tanpa Batas'}
                </span>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    variant={
                        row.original.status === 'Dibuka'
                            ? 'default'
                            : row.original.status === 'Draft'
                              ? 'secondary'
                              : 'outline'
                    }
                >
                    {row.original.status}
                </Badge>
            ),
        },
        ...(canManagePeriods
            ? [
                  {
                      id: 'actions',
                      header: () => <span className="sr-only">Aksi</span>,
                      cell: ({ row }: { row: { original: PeriodItem } }) => (
                          <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon">
                                      <MoreHorizontal className="size-4" />
                                  </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                  <DropdownMenuLabel>
                                      Kontrol Periode
                                  </DropdownMenuLabel>
                                  {row.original.status !== 'Dibuka' && (
                                      <DropdownMenuItem
                                          onClick={() =>
                                              togglePeriodStatus(
                                                  row.original,
                                                  'Dibuka',
                                              )
                                          }
                                      >
                                          <CheckCircle2 className="size-4" />
                                          <span>Buka Pendaftaran</span>
                                      </DropdownMenuItem>
                                  )}
                                  {row.original.status === 'Dibuka' && (
                                      <DropdownMenuItem
                                          onClick={() =>
                                              togglePeriodStatus(
                                                  row.original,
                                                  'Ditutup',
                                              )
                                          }
                                      >
                                          <CalendarRange className="size-4" />
                                          <span>Tutup Pendaftaran</span>
                                      </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem
                                      onClick={() =>
                                          openEditPeriod(row.original)
                                      }
                                  >
                                      <Pencil className="size-4" />
                                      <span>Ubah</span>
                                  </DropdownMenuItem>
                                  {row.original.applicants_count === 0 && (
                                      <>
                                          <DropdownMenuSeparator />
                                          <DropdownMenuItem
                                              variant="destructive"
                                              onClick={() =>
                                                  setDeletePeriod(row.original)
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
                  } satisfies ColumnDef<PeriodItem>,
              ]
            : []),
    ];

    const availableClassesForPromote = promotingApplicant
        ? classes.filter((c) => c.school_id === promotingApplicant.school_id)
        : [];

    return (
        <>
            <Head title="PPDB / Penerimaan Murid Baru" />
            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <PageHeader
                    title="PPDB & Registrasi Murid Baru"
                    description="Kelola periode pendaftaran terpusat, verifikasi berkas & status lunas administrasi, hingga promosi menjadi murid aktif."
                    badge="Administrasi"
                    actions={
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={copyPublicUrl}
                            >
                                <Copy className="size-4" />
                                <span>Salin Link Portal</span>
                            </Button>
                            <Button type="button" variant="outline" asChild>
                                <a
                                    href={publicRegistrationUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    <ExternalLink className="size-4" />
                                    <span>Portal Publik</span>
                                </a>
                            </Button>
                            {activeTab === 'periods' && canManagePeriods ? (
                                <Button onClick={openCreatePeriod}>
                                    <Plus className="size-4" />
                                    <span>Tambah Periode</span>
                                </Button>
                            ) : (
                                <Button
                                    onClick={openCreateApplicant}
                                    disabled={periods.length === 0}
                                >
                                    <UserPlus className="size-4" />
                                    <span>Tambah Pendaftar</span>
                                </Button>
                            )}
                        </div>
                    }
                />

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="gap-1 border-border/70 py-3">
                        <CardHeader className="px-4 pb-0">
                            <CardDescription className="text-xs">
                                Total Pendaftar
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-4">
                            <div className="text-xl font-semibold">
                                {applicants.length}
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 border-border/70 py-3">
                        <CardHeader className="px-4 pb-0">
                            <CardDescription className="text-xs">
                                Menunggu Verifikasi
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-4">
                            <div className="text-xl font-semibold text-amber-600 dark:text-amber-400">
                                {pendingCount}
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 border-border/70 py-3">
                        <CardHeader className="px-4 pb-0">
                            <CardDescription className="text-xs">
                                Administrasi Lunas
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-4">
                            <div className="text-xl font-semibold text-sky-600 dark:text-sky-400">
                                {paidCount}
                            </div>
                        </CardContent>
                    </Card>
                    <Card className="gap-1 border-border/70 py-3">
                        <CardHeader className="px-4 pb-0">
                            <CardDescription className="text-xs">
                                Diterima / Jadi Murid
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="px-4">
                            <div className="text-xl font-semibold text-emerald-600 dark:text-emerald-400">
                                {acceptedCount} / {convertedCount}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <Tabs
                    value={activeTab}
                    onValueChange={(v) =>
                        setActiveTab(v as 'applicants' | 'periods')
                    }
                    className="space-y-4"
                >
                    <TabsList>
                        <TabsTrigger value="applicants">
                            Pendaftar & Administrasi ({applicants.length})
                        </TabsTrigger>
                        <TabsTrigger value="periods">
                            Periode & Gelombang ({periods.length})
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="applicants" className="space-y-4">
                        {promotableIds.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 px-4 py-3">
                                <div className="flex flex-wrap items-center gap-2 text-sm">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                            toggleSelectAllPromotable(
                                                !allPromotableSelected,
                                            )
                                        }
                                    >
                                        <CheckCircle2 className="size-4" />
                                        <span>
                                            {allPromotableSelected
                                                ? 'Batal Ceklis All'
                                                : `Ceklis All Siap Promosi (${promotableIds.length})`}
                                        </span>
                                    </Button>
                                    {selectedIds.length > 0 && (
                                        <span className="text-xs font-medium text-muted-foreground">
                                            {selectedIds.length} pendaftar
                                            dipilih
                                        </span>
                                    )}
                                </div>
                                {selectedIds.length > 0 && (
                                    <div className="flex items-center gap-2">
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => setSelectedIds([])}
                                        >
                                            Reset Pilihan
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={() => {
                                                setBulkClassId('');
                                                setBulkPromoteOpen(true);
                                            }}
                                        >
                                            <GraduationCap className="size-4" />
                                            <span>
                                                Promosikan Terpilih (
                                                {selectedIds.length})
                                            </span>
                                        </Button>
                                    </div>
                                )}
                            </div>
                        )}
                        <DataTable
                            columns={applicantColumns}
                            data={applicants}
                            searchPlaceholder="Cari no. pendaftaran, nama calon murid, asal sekolah..."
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
                                    administration_status:
                                        tableState.administration_status
                                            ? String(
                                                  tableState.administration_status,
                                              )
                                            : undefined,
                                    selection_status:
                                        tableState.selection_status
                                            ? String(
                                                  tableState.selection_status,
                                              )
                                            : undefined,
                                },
                            }}
                            onServerStateChange={applyServerTableState}
                            isLoading={isLoading}
                            filters={[
                                {
                                    columnId: 'administration_status',
                                    label: 'Administrasi',
                                    options: [
                                        { label: 'Lunas', value: 'Lunas' },
                                        {
                                            label: 'Belum Lunas',
                                            value: 'Belum Lunas',
                                        },
                                    ],
                                },
                                {
                                    columnId: 'selection_status',
                                    label: 'Seleksi',
                                    options: [
                                        {
                                            label: 'Menunggu Verifikasi',
                                            value: 'Menunggu Verifikasi',
                                        },
                                        {
                                            label: 'Terverifikasi',
                                            value: 'Terverifikasi',
                                        },
                                        {
                                            label: 'Diterima',
                                            value: 'Diterima',
                                        },
                                        {
                                            label: 'Cadangan',
                                            value: 'Cadangan',
                                        },
                                        { label: 'Ditolak', value: 'Ditolak' },
                                    ],
                                },
                            ]}
                        />
                    </TabsContent>

                    <TabsContent value="periods">
                        <DataTable
                            columns={periodColumns}
                            data={periods}
                            searchPlaceholder="Cari kode atau nama gelombang PPDB..."
                            filters={[
                                {
                                    columnId: 'status',
                                    label: 'Status',
                                    options: [
                                        { label: 'Dibuka', value: 'Dibuka' },
                                        { label: 'Draft', value: 'Draft' },
                                        { label: 'Ditutup', value: 'Ditutup' },
                                    ],
                                },
                            ]}
                        />
                    </TabsContent>
                </Tabs>

                {/* Dialog Tambah / Ubah Pendaftar */}
                <Dialog open={applicantOpen} onOpenChange={setApplicantOpen}>
                    <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                        <DialogHeader>
                            <DialogTitle>
                                {editingApplicant
                                    ? 'Ubah Biodata Pendaftar'
                                    : 'Tambah Pendaftar PPDB'}
                            </DialogTitle>
                            <DialogDescription>
                                Daftarkan calon murid baru secara internal oleh
                                panitia PPDB / Staff TU.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={submitApplicant} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label>Periode / Gelombang</Label>
                                    <Select
                                        value={
                                            applicantForm.data
                                                .admission_period_id
                                        }
                                        onValueChange={(val) => {
                                            const p = periods.find(
                                                (x) => String(x.id) === val,
                                            );
                                            applicantForm.setData({
                                                ...applicantForm.data,
                                                admission_period_id: val,
                                                track:
                                                    p?.tracks[0] ??
                                                    applicantForm.data.track,
                                            });
                                        }}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Pilih periode" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {periods.map((p) => (
                                                <SelectItem
                                                    key={p.id}
                                                    value={String(p.id)}
                                                >
                                                    {p.name} ({p.status})
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={
                                            applicantForm.errors
                                                .admission_period_id
                                        }
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Unit Madrasah Tujuan</Label>
                                    <AsyncSelect
                                        value={applicantForm.data.school_id}
                                        onChange={(val) =>
                                            applicantForm.setData(
                                                'school_id',
                                                val,
                                            )
                                        }
                                        placeholder="Pilih unit"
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
                                        message={applicantForm.errors.school_id}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Jalur Pendaftaran</Label>
                                    <Select
                                        value={applicantForm.data.track}
                                        onValueChange={(val) =>
                                            applicantForm.setData('track', val)
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {(
                                                selectedPeriodForApplicant?.tracks ?? [
                                                    'Zonasi',
                                                    'Prestasi',
                                                    'Afirmasi',
                                                    'Pindahan',
                                                ]
                                            ).map((t) => (
                                                <SelectItem key={t} value={t}>
                                                    {t}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <InputError
                                        message={applicantForm.errors.track}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Jenis Kelamin</Label>
                                    <Select
                                        value={applicantForm.data.gender}
                                        onValueChange={(val) =>
                                            applicantForm.setData(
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
                                                Laki-laki
                                            </SelectItem>
                                            <SelectItem value="P">
                                                Perempuan
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="ppdb-full-name">
                                        Nama Lengkap Calon Murid
                                    </Label>
                                    <Input
                                        id="ppdb-full-name"
                                        value={applicantForm.data.full_name}
                                        onChange={(e) =>
                                            applicantForm.setData(
                                                'full_name',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={applicantForm.errors.full_name}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="ppdb-prev-school">
                                        Asal Sekolah / RA / TK
                                    </Label>
                                    <Input
                                        id="ppdb-prev-school"
                                        value={
                                            applicantForm.data.previous_school
                                        }
                                        onChange={(e) =>
                                            applicantForm.setData(
                                                'previous_school',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={
                                            applicantForm.errors.previous_school
                                        }
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="ppdb-score">
                                        Nilai Rata-rata (Opsional)
                                    </Label>
                                    <Input
                                        id="ppdb-score"
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        value={applicantForm.data.average_score}
                                        onChange={(e) =>
                                            applicantForm.setData(
                                                'average_score',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="ppdb-parent-name">
                                        Nama Orang Tua / Wali
                                    </Label>
                                    <Input
                                        id="ppdb-parent-name"
                                        value={applicantForm.data.parent_name}
                                        onChange={(e) =>
                                            applicantForm.setData(
                                                'parent_name',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={
                                            applicantForm.errors.parent_name
                                        }
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="ppdb-parent-phone">
                                        No. HP / WhatsApp Wali
                                    </Label>
                                    <Input
                                        id="ppdb-parent-phone"
                                        value={applicantForm.data.parent_phone}
                                        onChange={(e) =>
                                            applicantForm.setData(
                                                'parent_phone',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={
                                            applicantForm.errors.parent_phone
                                        }
                                    />
                                </div>
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setApplicantOpen(false)}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={applicantForm.processing}
                                >
                                    {editingApplicant ? 'Simpan' : 'Daftarkan'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                {/* Dialog Verifikasi Berkas & Administrasi */}
                <Dialog
                    open={Boolean(verifyingApplicant)}
                    onOpenChange={(open) =>
                        !open && setVerifyingApplicant(null)
                    }
                >
                    <DialogContent className="sm:max-w-lg">
                        <DialogHeader>
                            <DialogTitle>
                                Verifikasi Berkas & Administrasi
                            </DialogTitle>
                            <DialogDescription>
                                {verifyingApplicant
                                    ? `${verifyingApplicant.full_name} (${verifyingApplicant.registration_number})`
                                    : ''}
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={submitVerify} className="space-y-4">
                            <div className="space-y-2">
                                <Label>Checklist Kelengkapan Berkas</Label>
                                <div className="space-y-2 rounded-md border p-3">
                                    {(
                                        verifyingApplicant?.required_documents ??
                                        []
                                    ).map((doc) => (
                                        <label
                                            key={doc}
                                            className="flex cursor-pointer items-center gap-2.5 text-sm"
                                        >
                                            <Checkbox
                                                checked={Boolean(
                                                    verifyForm.data
                                                        .document_checklist[
                                                        doc
                                                    ],
                                                )}
                                                onCheckedChange={(checked) =>
                                                    verifyForm.setData(
                                                        'document_checklist',
                                                        {
                                                            ...verifyForm.data
                                                                .document_checklist,
                                                            [doc]: Boolean(
                                                                checked,
                                                            ),
                                                        },
                                                    )
                                                }
                                            />
                                            <span>{doc}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5">
                                    <Label>Status Administrasi</Label>
                                    <Select
                                        value={
                                            verifyForm.data
                                                .administration_status
                                        }
                                        onValueChange={(val) =>
                                            verifyForm.setData(
                                                'administration_status',
                                                val as 'Belum Lunas' | 'Lunas',
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Belum Lunas">
                                                Belum Lunas
                                            </SelectItem>
                                            <SelectItem value="Lunas">
                                                Lunas
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Status Seleksi</Label>
                                    <Select
                                        value={verifyForm.data.selection_status}
                                        onValueChange={(val) =>
                                            verifyForm.setData(
                                                'selection_status',
                                                val as ApplicantItem['selection_status'],
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Menunggu Verifikasi">
                                                Menunggu Verifikasi
                                            </SelectItem>
                                            <SelectItem value="Terverifikasi">
                                                Terverifikasi
                                            </SelectItem>
                                            <SelectItem value="Diterima">
                                                Diterima
                                            </SelectItem>
                                            <SelectItem value="Cadangan">
                                                Cadangan
                                            </SelectItem>
                                            <SelectItem value="Ditolak">
                                                Ditolak
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="admin-notes">
                                    Catatan Verifikasi (Opsional)
                                </Label>
                                <Textarea
                                    id="admin-notes"
                                    rows={2}
                                    value={verifyForm.data.administration_notes}
                                    onChange={(e) =>
                                        verifyForm.setData(
                                            'administration_notes',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Mis. Sudah menyerahkan KK & Akta asli."
                                />
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setVerifyingApplicant(null)}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={verifyForm.processing}
                                >
                                    Simpan Verifikasi
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                {/* Dialog Promosi ke Master Murid */}
                <Dialog
                    open={Boolean(promotingApplicant)}
                    onOpenChange={(open) =>
                        !open && setPromotingApplicant(null)
                    }
                >
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>
                                Promosikan ke Master Murid
                            </DialogTitle>
                            <DialogDescription>
                                Membuat data murid aktif dan wali murid untuk{' '}
                                <strong>{promotingApplicant?.full_name}</strong>{' '}
                                pada unit{' '}
                                <strong>
                                    {promotingApplicant?.school_name}
                                </strong>
                                .
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={submitPromote} className="space-y-4">
                            <div className="space-y-1.5">
                                <Label>Penempatan Kelas Awal (Opsional)</Label>
                                <AsyncSelect
                                    value={promoteForm.data.school_class_id}
                                    onChange={(val) =>
                                        promoteForm.setData(
                                            'school_class_id',
                                            val,
                                        )
                                    }
                                    placeholder="Pilih kelas"
                                    allowEmpty
                                    emptyLabel="Belum ditempatkan ke kelas"
                                    initialOptions={availableClassesForPromote.map(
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
                                                school_id: promotingApplicant
                                                    ? String(
                                                          promotingApplicant.school_id,
                                                      )
                                                    : undefined,
                                            },
                                        )
                                    }
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="promote-nis">
                                    NIS Khusus (Kosongkan untuk auto-generate)
                                </Label>
                                <Input
                                    id="promote-nis"
                                    value={promoteForm.data.nis}
                                    onChange={(e) =>
                                        promoteForm.setData(
                                            'nis',
                                            e.target.value,
                                        )
                                    }
                                    placeholder="Otomatis jika dikosongkan"
                                />
                                <InputError message={promoteForm.errors.nis} />
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setPromotingApplicant(null)}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={promoteForm.processing}
                                >
                                    Promosikan Sekarang
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                {/* Dialog Promosi Massal ke Master Murid */}
                <Dialog
                    open={bulkPromoteOpen}
                    onOpenChange={setBulkPromoteOpen}
                >
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>
                                Promosikan {selectedIds.length} Pendaftar ke
                                Master Murid
                            </DialogTitle>
                            <DialogDescription>
                                Seluruh pendaftar terpilih akan dibuatkan data
                                murid aktif (NIS otomatis) dan data wali murid
                                dalam satu langkah.
                            </DialogDescription>
                        </DialogHeader>

                        <form
                            onSubmit={submitBulkPromote}
                            className="space-y-4"
                        >
                            {singleSelectedSchoolId !== null ? (
                                <div className="space-y-1.5">
                                    <Label>
                                        Penempatan Kelas Awal untuk Semua
                                        Terpilih (Opsional)
                                    </Label>
                                    <AsyncSelect
                                        value={bulkClassId}
                                        onChange={setBulkClassId}
                                        placeholder="Pilih kelas"
                                        allowEmpty
                                        emptyLabel="Belum ditempatkan ke kelas"
                                        initialOptions={availableClassesForBulk.map(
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
                                                        singleSelectedSchoolId
                                                            ? String(
                                                                  singleSelectedSchoolId,
                                                              )
                                                            : undefined,
                                                },
                                            )
                                        }
                                    />
                                </div>
                            ) : (
                                <p className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
                                    Pendaftar terpilih berasal dari lebih dari
                                    satu unit madrasah. Penempatan kelas awal
                                    dapat diatur kemudian di Master Murid.
                                </p>
                            )}

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setBulkPromoteOpen(false)}
                                >
                                    Batal
                                </Button>
                                <Button type="submit" disabled={bulkSubmitting}>
                                    {bulkSubmitting
                                        ? 'Memproses...'
                                        : `Promosikan ${selectedIds.length} Pendaftar`}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                {/* Dialog Tambah / Ubah Periode PPDB */}
                <Dialog open={periodOpen} onOpenChange={setPeriodOpen}>
                    <DialogContent className="sm:max-w-xl">
                        <DialogHeader>
                            <DialogTitle>
                                {editingPeriod
                                    ? 'Ubah Periode PPDB'
                                    : 'Tambah Periode / Gelombang PPDB'}
                            </DialogTitle>
                            <DialogDescription>
                                Periode PPDB berlaku terpusat untuk semua unit
                                madrasah pada tahun ajaran terkait.
                            </DialogDescription>
                        </DialogHeader>

                        <form onSubmit={submitPeriod} className="space-y-4">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label>Tahun Ajaran Induk</Label>
                                    <Select
                                        value={periodForm.data.academic_year_id}
                                        onValueChange={(val) =>
                                            periodForm.setData(
                                                'academic_year_id',
                                                val,
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Pilih tahun ajaran" />
                                        </SelectTrigger>
                                        <SelectContent>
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
                                    <InputError
                                        message={
                                            periodForm.errors.academic_year_id
                                        }
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="period-code">
                                        Kode Gelombang
                                    </Label>
                                    <Input
                                        id="period-code"
                                        value={periodForm.data.code}
                                        onChange={(e) =>
                                            periodForm.setData(
                                                'code',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={periodForm.errors.code}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label>Status</Label>
                                    <Select
                                        value={periodForm.data.status}
                                        onValueChange={(val) =>
                                            periodForm.setData(
                                                'status',
                                                val as PeriodItem['status'],
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Draft">
                                                Draft
                                            </SelectItem>
                                            <SelectItem value="Dibuka">
                                                Dibuka
                                            </SelectItem>
                                            <SelectItem value="Ditutup">
                                                Ditutup
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="period-name">
                                        Nama Gelombang
                                    </Label>
                                    <Input
                                        id="period-name"
                                        value={periodForm.data.name}
                                        onChange={(e) =>
                                            periodForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                    <InputError
                                        message={periodForm.errors.name}
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="period-start">
                                        Tanggal Buka
                                    </Label>
                                    <Input
                                        id="period-start"
                                        type="date"
                                        value={periodForm.data.start_date}
                                        onChange={(e) =>
                                            periodForm.setData(
                                                'start_date',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="period-end">
                                        Tanggal Tutup
                                    </Label>
                                    <Input
                                        id="period-end"
                                        type="date"
                                        value={periodForm.data.end_date}
                                        onChange={(e) =>
                                            periodForm.setData(
                                                'end_date',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                </div>

                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="period-quota">
                                        Kuota Total (Kosongkan jika tanpa batas)
                                    </Label>
                                    <Input
                                        id="period-quota"
                                        type="number"
                                        min="1"
                                        value={periodForm.data.quota}
                                        onChange={(e) =>
                                            periodForm.setData(
                                                'quota',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>

                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="period-tracks">
                                        Jalur Pendaftaran (pisahkan dengan koma)
                                    </Label>
                                    <Input
                                        id="period-tracks"
                                        value={periodForm.data.tracks_text}
                                        onChange={(e) =>
                                            periodForm.setData(
                                                'tracks_text',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                </div>

                                <div className="space-y-1.5 sm:col-span-2">
                                    <Label htmlFor="period-docs">
                                        Syarat Berkas (pisahkan dengan koma)
                                    </Label>
                                    <Input
                                        id="period-docs"
                                        value={
                                            periodForm.data
                                                .required_documents_text
                                        }
                                        onChange={(e) =>
                                            periodForm.setData(
                                                'required_documents_text',
                                                e.target.value,
                                            )
                                        }
                                        required
                                    />
                                </div>
                            </div>

                            <DialogFooter>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setPeriodOpen(false)}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={periodForm.processing}
                                >
                                    {editingPeriod ? 'Simpan' : 'Buat Periode'}
                                </Button>
                            </DialogFooter>
                        </form>
                    </DialogContent>
                </Dialog>

                <ConfirmDeleteDialog
                    open={Boolean(deleteApplicant)}
                    onOpenChange={(open) => !open && setDeleteApplicant(null)}
                    itemLabel={deleteApplicant?.full_name}
                    onConfirm={() => {
                        if (deleteApplicant) {
                            router.delete(
                                AdmissionApplicantController.destroy.url(
                                    deleteApplicant.id,
                                ),
                                {
                                    preserveScroll: true,
                                    onSuccess: () => setDeleteApplicant(null),
                                },
                            );
                        }
                    }}
                />

                <ConfirmDeleteDialog
                    open={Boolean(deletePeriod)}
                    onOpenChange={(open) => !open && setDeletePeriod(null)}
                    itemLabel={deletePeriod?.name}
                    onConfirm={() => {
                        if (deletePeriod) {
                            router.delete(
                                AdmissionPeriodController.destroy.url(
                                    deletePeriod.id,
                                ),
                                {
                                    preserveScroll: true,
                                    onSuccess: () => setDeletePeriod(null),
                                },
                            );
                        }
                    }}
                />
            </div>
        </>
    );
}
