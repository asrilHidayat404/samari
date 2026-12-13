import { router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowDown,
    ArrowUp,
    Ban,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    ChevronsUpDown,
    Clock,
    Download,
    FileSpreadsheet,
    RefreshCw,
    Search,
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
import { ScrollArea } from '@/components/ui/scroll-area';
import { Spinner } from '@/components/ui/spinner';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

type TabValue = 'import' | 'history';

type SortKey =
    | 'file_name'
    | 'status'
    | 'total_rows'
    | 'success_rows'
    | 'failed_rows'
    | 'created_at';

type SortDirection = 'asc' | 'desc';

type Pagination = {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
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
        case 'cancelled':
            return { text: 'Dibatalkan', variant: 'outline' };
        default:
            return { text: 'Antrean', variant: 'outline' };
    }
}

function isActiveStatus(status: ImportLogItem['status']): boolean {
    return status === 'queued' || status === 'processing';
}

function LogCard({
    log,
    onCancel,
    cancelling = false,
}: {
    log: ImportLogItem;
    onCancel?: (log: ImportLogItem) => void;
    cancelling?: boolean;
}) {
    const badge = statusLabel(log.status);
    const processedRows = log.success_rows + log.failed_rows;
    const percent =
        log.total_rows > 0
            ? Math.round((processedRows / log.total_rows) * 100)
            : 0;
    const active = isActiveStatus(log.status);

    return (
        <div className="space-y-2 rounded-md border p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                    {log.status === 'completed' ? (
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                    ) : isActiveStatus(log.status) ? (
                        <Clock className="size-4 shrink-0 text-amber-500" />
                    ) : (
                        <AlertCircle className="size-4 shrink-0 text-destructive" />
                    )}
                    <span className="truncate font-medium">
                        {log.file_name}
                    </span>
                </div>
                <Badge variant={badge.variant}>{badge.text}</Badge>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                <span>Dibuat: {log.created_at}</span>
                <span>
                    Berhasil:{' '}
                    <strong className="text-foreground">
                        {log.success_rows}
                    </strong>{' '}
                    / {log.total_rows} baris
                    {log.failed_rows > 0 && (
                        <span className="ml-1 text-destructive">
                            ({log.failed_rows} gagal)
                        </span>
                    )}
                </span>
            </div>

            {(active || log.total_rows > 0) && (
                <div className="space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                            className={`h-full rounded-full transition-all duration-500 ${
                                log.status === 'failed'
                                    ? 'bg-destructive'
                                    : 'bg-primary'
                            } ${
                                log.total_rows === 0
                                    ? 'w-1/3 animate-pulse'
                                    : ''
                            }`}
                            style={
                                log.total_rows > 0
                                    ? { width: `${percent}%` }
                                    : undefined
                            }
                        />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>
                            {log.total_rows > 0 ? (
                                <>
                                    Diproses:{' '}
                                    <strong className="text-foreground">
                                        {processedRows}
                                    </strong>{' '}
                                    / {log.total_rows} baris
                                </>
                            ) : (
                                'Menyiapkan antrean...'
                            )}
                        </span>
                        {log.total_rows > 0 && (
                            <span className="font-medium text-foreground">
                                {percent}%
                            </span>
                        )}
                    </div>
                </div>
            )}

            {active && onCancel ? (
                <div className="flex justify-end">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-6 gap-1 px-2 text-[11px] text-destructive hover:text-destructive"
                        disabled={cancelling}
                        onClick={() => onCancel(log)}
                    >
                        <Ban className="size-3" />
                        <span>
                            {cancelling ? 'Membatalkan...' : 'Batalkan'}
                        </span>
                    </Button>
                </div>
            ) : null}

            {log.error_file_url && (
                <div className="flex items-center justify-between gap-2 rounded bg-destructive/5 px-2.5 py-1.5 text-[11px]">
                    <span className="text-destructive">
                        {log.failed_rows} baris gagal diproses.
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-6 gap-1 px-2 text-[11px]"
                        asChild
                    >
                        <a
                            href={log.error_file_url}
                            download={log.error_file_name ?? undefined}
                        >
                            <Download className="size-3" />
                            <span>Unduh File Error</span>
                        </a>
                    </Button>
                </div>
            )}
        </div>
    );
}

function SortHeader({
    label,
    sortKey,
    activeKey,
    direction,
    onSort,
    className,
}: {
    label: string;
    sortKey: SortKey;
    activeKey: SortKey;
    direction: SortDirection;
    onSort: (key: SortKey) => void;
    className?: string;
}) {
    const active = activeKey === sortKey;

    return (
        <TableHead className={className}>
            <button
                type="button"
                onClick={() => onSort(sortKey)}
                className={`inline-flex items-center gap-1 transition-colors hover:text-foreground ${
                    active ? 'text-foreground' : 'text-muted-foreground'
                }`}
            >
                <span>{label}</span>
                {active ? (
                    direction === 'asc' ? (
                        <ArrowUp className="size-3.5" />
                    ) : (
                        <ArrowDown className="size-3.5" />
                    )
                ) : (
                    <ChevronsUpDown className="size-3.5 opacity-50" />
                )}
            </button>
        </TableHead>
    );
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
    const [tab, setTab] = useState<TabValue>('import');
    const [logs, setLogs] = useState<ImportLogItem[]>(initialLogs);
    const [justFinishedIds, setJustFinishedIds] = useState<number[]>([]);
    const [polling, setPolling] = useState(false);
    const [cancellingId, setCancellingId] = useState<number | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const hadActiveJobRef = useRef(false);

    const [historyLogs, setHistoryLogs] = useState<ImportLogItem[]>([]);
    const [historyPage, setHistoryPage] = useState(1);
    const [historyLastPage, setHistoryLastPage] = useState(1);
    const [historyTotal, setHistoryTotal] = useState(0);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const [historySearch, setHistorySearch] = useState('');
    const [historySort, setHistorySort] = useState<SortKey>('created_at');
    const [historyDirection, setHistoryDirection] =
        useState<SortDirection>('desc');

    const form = useForm({
        type,
        file: null as File | null,
    });

    useEffect(() => {
        setLogs(initialLogs);
    }, [initialLogs]);

    const hasActiveJob = logs.some((log) => isActiveStatus(log.status));

    const markJustFinished = (ids: number[]) => {
        if (ids.length === 0) return;
        setJustFinishedIds((prev) => Array.from(new Set([...prev, ...ids])));
        window.setTimeout(() => {
            setJustFinishedIds((prev) =>
                prev.filter((id) => !ids.includes(id)),
            );
        }, 3000);
    };

    const fetchHistory = async (page: number) => {
        setHistoryLoading(true);
        try {
            const query: Record<string, string | number> = {
                page,
                sort: historySort,
                direction: historyDirection,
            };
            if (historySearch !== '') {
                query.search = historySearch;
            }

            const response = await fetch(
                MasterImportController.status.url(type, { query }),
                { headers: { Accept: 'application/json' } },
            );
            if (!response.ok) return;
            const json = (await response.json()) as {
                data: ImportLogItem[];
                pagination: Pagination;
            };
            setHistoryLogs(json.data);
            setHistoryPage(json.pagination.current_page);
            setHistoryLastPage(json.pagination.last_page);
            setHistoryTotal(json.pagination.total);
        } finally {
            setHistoryLoading(false);
        }
    };

    const toggleSort = (key: SortKey) => {
        if (historySort === key) {
            setHistoryDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setHistorySort(key);
            setHistoryDirection(key === 'created_at' ? 'desc' : 'asc');
        }
        setHistoryPage(1);
    };

    const fetchStatus = async () => {
        setPolling(true);
        try {
            const response = await fetch(
                MasterImportController.status.url(type),
                { headers: { Accept: 'application/json' } },
            );
            if (!response.ok) return;
            const json = (await response.json()) as { logs: ImportLogItem[] };

            const prevActiveIds = logs
                .filter((log) => isActiveStatus(log.status))
                .map((log) => log.id);

            setLogs(json.logs);

            const stillActive = json.logs.some((log) =>
                isActiveStatus(log.status),
            );
            if (hadActiveJobRef.current && !stillActive) {
                hadActiveJobRef.current = false;

                const finishedIds = prevActiveIds.filter(
                    (id) =>
                        !json.logs.some(
                            (log) =>
                                log.id === id && isActiveStatus(log.status),
                        ),
                );
                markJustFinished(finishedIds);

                router.reload({ only: [reloadPropKey, 'importLogs'] });
                void fetchHistory(historyPage);
            }
        } finally {
            setPolling(false);
        }
    };

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setHistorySearch(searchInput);
            setHistoryPage(1);
        }, 350);

        return () => window.clearTimeout(timer);
    }, [searchInput]);

    useEffect(() => {
        if (tab === 'history') {
            void fetchHistory(historyPage);
        }
    }, [tab, historyPage, historySearch, historySort, historyDirection]);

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

    const handleCancel = (log: ImportLogItem) => {
        setCancellingId(log.id);
        router.post(
            MasterImportController.cancel.url(log.id),
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    void fetchStatus();
                    if (tab === 'history') {
                        void fetchHistory(historyPage);
                    }
                },
                onFinish: () => setCancellingId(null),
            },
        );
    };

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
                setTab('import');
                void fetchStatus();
            },
        });
    };

    const visibleImportLogs = logs.filter(
        (log) => isActiveStatus(log.status) || justFinishedIds.includes(log.id),
    );

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="flex h-[90vh] flex-col overflow-hidden sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <FileSpreadsheet className="size-4 text-primary-foreground" />
                        <span>{title}</span>
                    </DialogTitle>
                    <DialogDescription>{description}</DialogDescription>
                </DialogHeader>

                <Tabs
                    value={tab}
                    onValueChange={(value) => setTab(value as TabValue)}
                    className="min-h-0 flex-1 gap-4"
                >
                    <TabsList>
                        <TabsTrigger value="import">Import</TabsTrigger>
                        <TabsTrigger value="history">
                            Riwayat Import
                            {historyTotal > 0 && (
                                <span className="ml-1 text-xs text-muted-foreground">
                                    ({historyTotal})
                                </span>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent
                        value="import"
                        className="min-h-0 flex-1 overflow-hidden"
                    >
                        <ScrollArea className="h-full pr-2">
                            <div className="space-y-4">
                                <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3">
                                    <div className="space-y-1">
                                        <p className="flex items-center gap-2 text-sm font-medium">
                                            <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                                1
                                            </span>
                                            <span>
                                                Unduh Contoh Template (Excel /
                                                CSV)
                                            </span>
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
                                            asChild
                                        >
                                            <a
                                                href={MasterImportController.template.url(
                                                    type,
                                                    {
                                                        query: {
                                                            format: 'xlsx',
                                                        },
                                                    },
                                                )}
                                                download
                                            >
                                                <Download className="size-4" />
                                                <span>
                                                    Template Excel (.xlsx)
                                                </span>
                                            </a>
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            asChild
                                        >
                                            <a
                                                href={MasterImportController.template.url(
                                                    type,
                                                    {
                                                        query: {
                                                            format: 'csv',
                                                        },
                                                    },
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
                                    className="space-y-3 rounded-lg border border-border bg-muted/30 p-3"
                                >
                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor={`import-file-${type}`}
                                            className="flex items-center gap-2"
                                        >
                                            <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                                2
                                            </span>
                                            <span>
                                                Upload File Excel (.xlsx) atau
                                                CSV (.csv)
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
                                            message={
                                                form.errors.file ??
                                                form.errors.type
                                            }
                                        />
                                    </div>
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs text-muted-foreground">
                                            Hanya mendukung format .xlsx dan
                                            .csv (maks. 5 MB). Diproses async
                                            via Queue Job.
                                        </p>
                                        <Button
                                            type="submit"
                                            size="sm"
                                            disabled={
                                                form.processing ||
                                                !form.data.file
                                            }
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
                                            Proses Import Aktif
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

                                    {visibleImportLogs.length > 0 ? (
                                        <div className="space-y-2">
                                            {visibleImportLogs.map((log) => (
                                                <LogCard
                                                    key={log.id}
                                                    log={log}
                                                    onCancel={handleCancel}
                                                    cancelling={
                                                        cancellingId === log.id
                                                    }
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="rounded-md border border-dashed py-6 text-center text-xs text-muted-foreground">
                                            Tidak ada proses import yang sedang
                                            berjalan.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </ScrollArea>
                    </TabsContent>

                    <TabsContent
                        value="history"
                        className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden"
                    >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="relative min-w-[200px] flex-1">
                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    type="search"
                                    value={searchInput}
                                    onChange={(e) =>
                                        setSearchInput(e.target.value)
                                    }
                                    placeholder="Cari nama file import..."
                                    className="h-9 pl-8"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">
                                    Total {historyTotal} data
                                </span>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 gap-1.5 text-xs"
                                    onClick={() =>
                                        void fetchHistory(historyPage)
                                    }
                                    disabled={historyLoading}
                                >
                                    <RefreshCw
                                        className={`size-3.5 ${historyLoading ? 'animate-spin' : ''}`}
                                    />
                                    <span>Refresh</span>
                                </Button>
                            </div>
                        </div>

                        {historyLoading && historyLogs.length === 0 ? (
                            <div className="flex flex-1 items-center justify-center gap-2 py-8 text-xs text-muted-foreground">
                                <Spinner />
                                <span>Memuat riwayat...</span>
                            </div>
                        ) : historyLogs.length > 0 ? (
                            <>
                                <ScrollArea className="min-h-0 flex-1 pr-2">
                                    <div className="overflow-hidden rounded-md border">
                                        <Table className="text-xs [&_td]:p-1.5 [&_th]:p-1.5">
                                            <TableHeader>
                                                <TableRow>
                                                    <SortHeader
                                                        label="Nama File"
                                                        sortKey="file_name"
                                                        activeKey={historySort}
                                                        direction={
                                                            historyDirection
                                                        }
                                                        onSort={toggleSort}
                                                    />
                                                    <SortHeader
                                                        label="Status"
                                                        sortKey="status"
                                                        activeKey={historySort}
                                                        direction={
                                                            historyDirection
                                                        }
                                                        onSort={toggleSort}
                                                    />
                                                    <SortHeader
                                                        label="Total"
                                                        sortKey="total_rows"
                                                        activeKey={historySort}
                                                        direction={
                                                            historyDirection
                                                        }
                                                        onSort={toggleSort}
                                                        className="text-right"
                                                    />
                                                    <SortHeader
                                                        label="Berhasil"
                                                        sortKey="success_rows"
                                                        activeKey={historySort}
                                                        direction={
                                                            historyDirection
                                                        }
                                                        onSort={toggleSort}
                                                        className="text-right"
                                                    />
                                                    <SortHeader
                                                        label="Gagal"
                                                        sortKey="failed_rows"
                                                        activeKey={historySort}
                                                        direction={
                                                            historyDirection
                                                        }
                                                        onSort={toggleSort}
                                                        className="text-right"
                                                    />
                                                    <SortHeader
                                                        label="Dibuat"
                                                        sortKey="created_at"
                                                        activeKey={historySort}
                                                        direction={
                                                            historyDirection
                                                        }
                                                        onSort={toggleSort}
                                                    />
                                                    <TableHead className="text-right">
                                                        File Error
                                                    </TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {historyLogs.map((log) => {
                                                    const badge = statusLabel(
                                                        log.status,
                                                    );
                                                    return (
                                                        <TableRow key={log.id}>
                                                            <TableCell className="max-w-[160px]">
                                                                {log.original_file_url ? (
                                                                    <a
                                                                        href={
                                                                            log.original_file_url
                                                                        }
                                                                        download={
                                                                            log.original_file_name ??
                                                                            undefined
                                                                        }
                                                                        title={`Unduh file asli: ${log.file_name}`}
                                                                        className="block truncate font-medium text-primary underline-offset-4 hover:underline"
                                                                    >
                                                                        {
                                                                            log.file_name
                                                                        }
                                                                    </a>
                                                                ) : (
                                                                    <span
                                                                        className="block truncate font-medium"
                                                                        title={
                                                                            log.file_name
                                                                        }
                                                                    >
                                                                        {
                                                                            log.file_name
                                                                        }
                                                                    </span>
                                                                )}
                                                            </TableCell>
                                                            <TableCell>
                                                                <div className="flex flex-col items-start gap-1.5">
                                                                    <Badge
                                                                        variant={
                                                                            badge.variant
                                                                        }
                                                                    >
                                                                        {
                                                                            badge.text
                                                                        }
                                                                    </Badge>
                                                                    {isActiveStatus(
                                                                        log.status,
                                                                    ) ? (
                                                                        <Button
                                                                            type="button"
                                                                            variant="outline"
                                                                            size="sm"
                                                                            className="h-6 gap-1 px-2 text-[11px] text-destructive hover:text-destructive"
                                                                            disabled={
                                                                                cancellingId ===
                                                                                log.id
                                                                            }
                                                                            onClick={() =>
                                                                                handleCancel(
                                                                                    log,
                                                                                )
                                                                            }
                                                                        >
                                                                            <Ban className="size-3" />
                                                                            <span>
                                                                                {cancellingId ===
                                                                                log.id
                                                                                    ? 'Membatalkan...'
                                                                                    : 'Batalkan'}
                                                                            </span>
                                                                        </Button>
                                                                    ) : null}
                                                                </div>
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                {log.total_rows}
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                {
                                                                    log.success_rows
                                                                }
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                {log.failed_rows >
                                                                0 ? (
                                                                    <span className="text-destructive">
                                                                        {
                                                                            log.failed_rows
                                                                        }
                                                                    </span>
                                                                ) : (
                                                                    log.failed_rows
                                                                )}
                                                            </TableCell>
                                                            <TableCell className="text-muted-foreground">
                                                                {log.created_at}
                                                            </TableCell>
                                                            <TableCell className="text-right">
                                                                {log.error_file_url ? (
                                                                    <Button
                                                                        type="button"
                                                                        variant="outline"
                                                                        size="sm"
                                                                        className="h-7 gap-1 px-2 text-xs text-destructive hover:text-destructive"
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
                                                                            <Download className="size-3.5" />
                                                                            <span>
                                                                                Unduh
                                                                            </span>
                                                                        </a>
                                                                    </Button>
                                                                ) : (
                                                                    <span className="text-xs text-muted-foreground">
                                                                        -
                                                                    </span>
                                                                )}
                                                            </TableCell>
                                                        </TableRow>
                                                    );
                                                })}
                                            </TableBody>
                                        </Table>
                                    </div>
                                </ScrollArea>

                                <div className="flex items-center justify-between gap-2">
                                    <p className="text-xs text-muted-foreground">
                                        Halaman {historyPage} dari{' '}
                                        {historyLastPage}
                                    </p>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-7 gap-1 px-2 text-xs"
                                            disabled={
                                                historyLoading ||
                                                historyPage <= 1
                                            }
                                            onClick={() =>
                                                setHistoryPage(historyPage - 1)
                                            }
                                        >
                                            <ChevronLeft className="size-3.5" />
                                            <span>Sebelumnya</span>
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="h-7 gap-1 px-2 text-xs"
                                            disabled={
                                                historyLoading ||
                                                historyPage >= historyLastPage
                                            }
                                            onClick={() =>
                                                setHistoryPage(historyPage + 1)
                                            }
                                        >
                                            <span>Berikutnya</span>
                                            <ChevronRight className="size-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            </>
                        ) : (
                            <p className="rounded-md border border-dashed py-6 text-center text-xs text-muted-foreground">
                                Tidak ada riwayat import yang cocok.
                            </p>
                        )}
                    </TabsContent>
                </Tabs>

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
