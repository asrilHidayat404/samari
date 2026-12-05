import { router } from '@inertiajs/react';
import { Check, Search, UserCheck, UserMinus } from 'lucide-react';
import { useEffect, useState } from 'react';
import TeacherController from '@/actions/App/Http/Controllers/Master/TeacherController';
import InputError from '@/components/input-error';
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
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { schoolLevelBadgeClass } from '@/lib/school-badges';
import { cn } from '@/lib/utils';
import type { AssignableTeacher } from '@/types/school';

type AssignTeacherDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    mode: 'headmaster' | 'homeroom';
    schoolId: number | null;
    targetId: number | null;
    targetAcademicYear?: string;
    currentTeacherId: number | null;
    actionUrl: string | null;
};

function getTeacherOccupancy(
    teacher: AssignableTeacher,
    mode: 'headmaster' | 'homeroom',
    targetId: number | null,
    targetAcademicYear?: string,
): {
    isCurrent: boolean;
    occupiedLabel: string | null;
    secondaryLabel: string | null;
    disabled: boolean;
} {
    const isCurrent =
        (mode === 'headmaster' && teacher.headmaster_school_id === targetId) ||
        (mode === 'homeroom' && teacher.homeroom_class_id === targetId);

    const otherRoleLabel =
        mode === 'headmaster'
            ? teacher.homeroom_class_id !== null
                ? `Wali Kelas ${teacher.homeroom_class_name ?? '-'}`
                : null
            : teacher.headmaster_school_id !== null
              ? `Kepala ${teacher.headmaster_school_name ?? '-'}`
              : null;

    if (isCurrent) {
        return {
            isCurrent: true,
            occupiedLabel: null,
            secondaryLabel: otherRoleLabel,
            disabled: false,
        };
    }

    if (mode === 'headmaster' && teacher.headmaster_school_id !== null) {
        return {
            isCurrent: false,
            occupiedLabel: `Kepala ${teacher.headmaster_school_name ?? '-'}`,
            secondaryLabel: null,
            disabled: true,
        };
    }

    if (
        mode === 'homeroom' &&
        teacher.homeroom_class_id !== null &&
        (!targetAcademicYear ||
            teacher.homeroom_academic_year === targetAcademicYear)
    ) {
        return {
            isCurrent: false,
            occupiedLabel: `Wali Kelas ${teacher.homeroom_class_name ?? '-'}`,
            secondaryLabel: null,
            disabled: true,
        };
    }

    return {
        isCurrent: false,
        occupiedLabel: null,
        secondaryLabel: otherRoleLabel,
        disabled: false,
    };
}

export function AssignTeacherDialog({
    open,
    onOpenChange,
    title,
    description,
    mode,
    schoolId,
    targetId,
    targetAcademicYear,
    currentTeacherId,
    actionUrl,
}: AssignTeacherDialogProps) {
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [teachers, setTeachers] = useState<AssignableTeacher[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loadingTeachers, setLoadingTeachers] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [selectedId, setSelectedId] = useState<number | null>(
        currentTeacherId,
    );
    const [processing, setProcessing] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | undefined>();

    useEffect(() => {
        if (open) {
            setSearch('');
            setDebouncedSearch('');
            setTeachers([]);
            setTotalCount(0);
            setFetchError(null);
            setSelectedId(currentTeacherId);
            setErrorMessage(undefined);
        }
    }, [open, currentTeacherId, schoolId, targetId]);

    useEffect(() => {
        if (!open) {
            return;
        }

        const timer = window.setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 250);

        return () => window.clearTimeout(timer);
    }, [open, search]);

    useEffect(() => {
        if (!open || schoolId === null) {
            return;
        }

        const controller = new AbortController();
        setLoadingTeachers(true);
        setFetchError(null);

        const url = TeacherController.assignable.url({
            query: {
                school_id: schoolId,
                ...(debouncedSearch ? { search: debouncedSearch } : {}),
                ...(currentTeacherId !== null
                    ? { current_teacher_id: currentTeacherId }
                    : {}),
            },
        });

        fetch(url, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (response) => {
                if (!response.ok) {
                    throw new Error('Gagal memuat daftar guru.');
                }
                return (await response.json()) as {
                    teachers: AssignableTeacher[];
                    total: number;
                };
            })
            .then((json) => {
                setTeachers(json.teachers);
                setTotalCount(json.total);
            })
            .catch((err: unknown) => {
                if (err instanceof DOMException && err.name === 'AbortError') {
                    return;
                }
                setFetchError('Gagal memuat data guru untuk madrasah ini.');
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoadingTeachers(false);
                }
            });

        return () => controller.abort();
    }, [open, schoolId, debouncedSearch, currentTeacherId]);

    const submitAssignment = (teacherId: number | null) => {
        if (!actionUrl) return;
        setProcessing(true);
        setErrorMessage(undefined);

        router.patch(
            actionUrl,
            { teacher_id: teacherId },
            {
                preserveScroll: true,
                onSuccess: () => {
                    onOpenChange(false);
                },
                onError: (errors) => {
                    setErrorMessage(errors.teacher_id);
                },
                onFinish: () => {
                    setProcessing(false);
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <UserCheck className="size-4 text-primary" />
                        <span>{title}</span>
                    </DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                <div className="space-y-3">
                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama guru, NIP/NUPTK, atau mapel di madrasah ini..."
                            className="pr-9 pl-9"
                        />
                        {loadingTeachers && (
                            <Spinner className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-primary" />
                        )}
                    </div>

                    <InputError
                        message={errorMessage ?? fetchError ?? undefined}
                    />

                    {!loadingTeachers && !fetchError && totalCount > 0 && (
                        <p className="text-[11px] text-muted-foreground">
                            Menampilkan {teachers.length} dari {totalCount} guru
                            aktif pada madrasah ini
                            {totalCount > teachers.length
                                ? ' — ketik di pencarian untuk menyaring lebih spesifik.'
                                : '.'}
                        </p>
                    )}

                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                        {loadingTeachers && teachers.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-2 py-10 text-muted-foreground">
                                <Spinner className="size-6 text-primary" />
                                <p className="text-sm">
                                    Memuat data guru madrasah...
                                </p>
                            </div>
                        ) : teachers.length > 0 ? (
                            teachers.map((teacher) => {
                                const {
                                    isCurrent,
                                    occupiedLabel,
                                    secondaryLabel,
                                    disabled,
                                } = getTeacherOccupancy(
                                    teacher,
                                    mode,
                                    targetId,
                                    targetAcademicYear,
                                );
                                const isSelected = selectedId === teacher.id;

                                return (
                                    <button
                                        key={teacher.id}
                                        type="button"
                                        disabled={disabled || processing}
                                        onClick={() =>
                                            setSelectedId(teacher.id)
                                        }
                                        className={cn(
                                            'flex w-full items-center justify-between gap-3 rounded-lg border p-3 text-left transition-colors',
                                            disabled
                                                ? 'cursor-not-allowed bg-muted/40 opacity-60'
                                                : 'cursor-pointer hover:bg-muted/50',
                                            isSelected &&
                                                !disabled &&
                                                'border-primary bg-primary/5 ring-1 ring-primary',
                                        )}
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="truncate text-sm font-medium">
                                                    {teacher.name}
                                                </p>
                                                <Badge
                                                    variant="outline"
                                                    className={cn(
                                                        'text-[11px]',
                                                        schoolLevelBadgeClass(
                                                            teacher.school_level,
                                                        ),
                                                    )}
                                                >
                                                    {teacher.school_level}
                                                </Badge>
                                            </div>
                                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                                                {teacher.nip_nuptk ||
                                                    'Tanpa NIP'}{' '}
                                                • {teacher.subject_specialty}
                                            </p>
                                        </div>

                                        <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                                            {secondaryLabel && (
                                                <Badge
                                                    variant="outline"
                                                    className="border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-300"
                                                >
                                                    {secondaryLabel}
                                                </Badge>
                                            )}
                                            {isCurrent ? (
                                                <Badge variant="default">
                                                    Menjabat Saat Ini
                                                </Badge>
                                            ) : occupiedLabel ? (
                                                <Badge
                                                    variant="outline"
                                                    className="border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                                                >
                                                    {occupiedLabel}
                                                </Badge>
                                            ) : (
                                                <Badge
                                                    variant="outline"
                                                    className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                                                >
                                                    Tersedia
                                                </Badge>
                                            )}

                                            {isSelected && !disabled && (
                                                <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                                    <Check className="size-3" />
                                                </span>
                                            )}
                                        </div>
                                    </button>
                                );
                            })
                        ) : (
                            <p className="py-8 text-center text-sm text-muted-foreground">
                                Tidak ada guru aktif yang cocok pada madrasah
                                ini.
                            </p>
                        )}
                    </div>
                </div>

                <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
                    <div>
                        {currentTeacherId !== null && (
                            <Button
                                type="button"
                                variant="outline"
                                disabled={processing}
                                onClick={() => submitAssignment(null)}
                                className="w-full text-destructive hover:text-destructive sm:w-auto"
                            >
                                <UserMinus className="size-4" />
                                <span>Lepas Jabatan</span>
                            </Button>
                        )}
                    </div>
                    <div className="flex flex-col-reverse gap-2 sm:flex-row">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            disabled={
                                processing ||
                                loadingTeachers ||
                                selectedId === null ||
                                selectedId === currentTeacherId
                            }
                            onClick={() => submitAssignment(selectedId)}
                        >
                            {processing && <Spinner />}
                            <span>Simpan Penugasan</span>
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
