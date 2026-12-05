import { router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    Download,
    FileSpreadsheet,
    RefreshCw,
    Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import MasterImportController from '@/actions/App/Http/Controllers/Master/MasterImportController';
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
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import type { ImportLogItem } from '@/types/school';

type ImportCsvDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    type: 'teachers' | 'staff_members' | 'students';
    title: string;
    description: string;
    columnsGuide: string[];
    initialLogs: ImportLogItem[];
    reloadPropKey: 'teachers' | 'staffMembers' | 'students';
};

function statusLabel(status: ImportLogItem['status']): {
    text: string;
    variant: 'default' | 'secondary' | 'destructive' | 'outline';
} {
    switch (status) {
        case 'completed':
            return { text: 'Selesai', variant: 'default' };
        case 'completed_with_errors':
            return { text: 'Sebagian Gagal', variant: 'secondary' };
        case 'failed':
            return { text: 'Gagal', variant: 'destructive' };
        case 'processing':
            return { text: 'Diproses', variant: 'secondary' };
        default:
            return { text: 'Antrean', variant: 'outline' };
    }
}

export function ImportCsvDialog({
    open,
    onOpenChange,
    type,
    title,
    description,
    columnsGuide,
    initialLogs,
    reloadPropKey,
}: ImportCsvDialogProps) {
    const [logs, setLogs] = useState<ImportLogItem[]>(initialLogs);
    const [polling, setPolling] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const hadActiveJobRef = useRef(false);

    const form = useForm({
        type,
        file: null as File | null,
    });

    useEffect(() => {
        setLogs(initialLogs);
    }, [initialLogs]);

    const hasActiveJob = logs.some(
        (log) => log.status === 'queued' || log.status === 'processing',
    );

    const fetchStatus = async () => {
        setPolling(true);
        try {
            const response = await fetch(
                MasterImportController.status.url(type),
                {
                    headers: { Accept: 'application/json' },
                },
            );
            if (!response.ok) return;
            const json = (await response.json()) as { logs: ImportLogItem[] };
            setLogs(json.logs);

            const stillActive = json.logs.some(
                (log) => log.status === 'queued' || log.status === 'processing',
            );
            if (hadActiveJobRef.current && !stillActive) {
                hadActiveJobRef.current = false;
                router.reload({
                    only: [reloadPropKey, 'importLogs'],
                });
            }
        } finally {
            setPolling(false);
        }
    };

    useEffect(() => {
        if (!open || !hasActiveJob) {
            return;
        }

        hadActiveJobRef.current = true;
        const interval = window.setInterval(() => {
            void fetchStatus();
        }, 2000);

        return () => window.clearInterval(interval);
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(MasterImportController.store.url(), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                hadActiveJobRef.current = true;
                form.reset('file');
                if (fileInputRef.current) {
                    fileInputRef.current.value = '';
                }
                void fetchStatus();
            },
        });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FileSpreadsheet className="size-4 text-primary" />
                        <span>{title}</span>
                    </DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="flex flex-col gap-3 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] p-3">
                        <div className="space-y-1">
                            <p className="flex items-center gap-2 text-sm font-medium">
                                <span className="inline-flex size-5 items-center justify-center rounded-full bg-emerald-500/15 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                                    1
                                </span>
                                <span>Unduh Contoh Template (Excel / CSV)</span>
                            </p>
                            <p className="text-xs text-muted-foreground">
                                Kolom template:{' '}
                                <span className="font-mono">
                                    {columnsGuide.join(', ')}
                                </span>
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="border-emerald-600/30 text-emerald-700 hover:bg-emerald-500/10 dark:border-emerald-400/30 dark:text-emerald-300"
                                asChild
                            >
                                <a
                                    href={MasterImportController.template.url(
                                        type,
                                        { query: { format: 'xlsx' } },
                                    )}
                                    download
                                >
                                    <Download className="size-4" />
                                    <span>Template Excel (.xlsx)</span>
                                </a>
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="border-sky-600/30 text-sky-700 hover:bg-sky-500/10 dark:border-sky-400/30 dark:text-sky-300"
                                asChild
                            >
                                <a
                                    href={MasterImportController.template.url(
                                        type,
                                        { query: { format: 'csv' } },
                                    )}
                                    download
                                >
                                    <Download className="size-4" />
                                    <span>Template CSV (.csv)</span>
                                </a>
                            </Button>
                        </div>
                    </div>

                    <form
                        onSubmit={handleSubmit}
                        className="space-y-3 rounded-lg border border-sky-500/20 bg-sky-500/[0.03] p-3"
                    >
                        <div className="space-y-1.5">
                            <Label
                                htmlFor={`import-file-${type}`}
                                className="flex items-center gap-2"
                            >
                                <span className="inline-flex size-5 items-center justify-center rounded-full bg-sky-500/15 text-xs font-semibold text-sky-700 dark:text-sky-300">
                                    2
                                </span>
                                <span>
                                    Upload File Excel (.xlsx) atau CSV (.csv)
                                </span>
                            </Label>
                            <Input
                                ref={fileInputRef}
                                id={`import-file-${type}`}
                                type="file"
                                accept=".csv,.xlsx"
                                onChange={(e) =>
                                    form.setData(
                                        'file',
                                        e.target.files?.[0] ?? null,
                                    )
                                }
                                required
                            />
                            <InputError
                                message={form.errors.file ?? form.errors.type}
                            />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-muted-foreground">
                                Hanya mendukung format .xlsx dan .csv (maks. 5
                                MB). Diproses async via Queue Job.
                            </p>
                            <Button
                                type="submit"
                                size="sm"
                                disabled={form.processing || !form.data.file}
                            >
                                {form.processing ? (
                                    <Spinner />
                                ) : (
                                    <Upload className="size-4" />
                                )}
                                <span>Mulai Import</span>
                            </Button>
                        </div>
                    </form>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <p className="text-sm font-medium">
                                Riwayat & Status Job Import
                            </p>
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 gap-1.5 text-xs"
                                onClick={() => void fetchStatus()}
                                disabled={polling}
                            >
                                <RefreshCw
                                    className={`size-3.5 ${polling ? 'animate-spin' : ''}`}
                                />
                                <span>Refresh Status</span>
                            </Button>
                        </div>

                        {logs.length > 0 ? (
                            <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                                {logs.map((log) => {
                                    const badge = statusLabel(log.status);
                                    return (
                                        <div
                                            key={log.id}
                                            className="space-y-2 rounded-md border p-2.5 text-xs"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex min-w-0 items-center gap-2">
                                                    {log.status ===
                                                    'completed' ? (
                                                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                                                    ) : log.status ===
                                                          'queued' ||
                                                      log.status ===
                                                          'processing' ? (
                                                        <Clock className="size-4 shrink-0 text-amber-500" />
                                                    ) : (
                                                        <AlertCircle className="size-4 shrink-0 text-destructive" />
                                                    )}
                                                    <span className="truncate font-medium">
                                                        {log.file_name}
                                                    </span>
                                                </div>
                                                <Badge variant={badge.variant}>
                                                    {badge.text}
                                                </Badge>
                                            </div>

                                            <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                                                <span>
                                                    Dibuat: {log.created_at}
                                                </span>
                                                <span>
                                                    Berhasil:{' '}
                                                    <strong className="text-foreground">
                                                        {log.success_rows}
                                                    </strong>{' '}
                                                    / {log.total_rows} baris
                                                    {log.failed_rows > 0 && (
                                                        <span className="ml-1 text-destructive">
                                                            ({log.failed_rows}{' '}
                                                            gagal)
                                                        </span>
                                                    )}
                                                </span>
                                            </div>

                                            {log.error_file_url && (
                                                <div className="flex items-center justify-between gap-2 rounded bg-destructive/5 px-2.5 py-1.5 text-[11px]">
                                                    <span className="text-destructive">
                                                        {log.failed_rows} baris
                                                        gagal diproses.
                                                    </span>
                                                    <Button
                                                        type="button"
                                                        variant="outline"
                                                        size="sm"
                                                        className="h-6 gap-1 px-2 text-[11px]"
                                                        asChild
                                                    >
                                                        <a
                                                            href={
                                                                log.error_file_url
                                                            }
                                                            download={
                                                                log.error_file_name ??
                                                                undefined
                                                            }
                                                        >
                                                            <Download className="size-3" />
                                                            <span>
                                                                Unduh File Error
                                                            </span>
                                                        </a>
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <p className="rounded-md border border-dashed py-6 text-center text-xs text-muted-foreground">
                                Belum ada riwayat import.
                            </p>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Tutup
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
