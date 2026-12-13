import { router } from '@inertiajs/react';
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
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import MasterExportController from '@/actions/App/Http/Controllers/Master/MasterExportController';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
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
import type { ExportLogItem, ExportType } from '@/types/school';

type SchoolOptionLite = { id: number; label: string };

type ExportCsvDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    type: ExportType;
    title: string;
    description: string;
    statusOptions?: string[];
    showGender?: boolean;
    yearLabel?: string;
    schools?: SchoolOptionLite[];
    searchPlaceholder?: string;
};

type TabValue = 'export' | 'history';

type SortKey =
    | 'file_name'
    | 'status'
    | 'total_rows'
    | 'success_rows'
    | 'created_at';
type SortDirection = 'asc' | 'desc';

type Pagination = {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
};

const ALL = '__all__';

function statusLabel(status: ExportLogItem['status']): {
    text: string;
    variant: 'default' | 'secondary' | 'destructive' | 'outline';
} {
    switch (status) {
        case 'completed':
            return { text: 'Selesai', variant: 'default' };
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

function isActiveStatus(status: ExportLogItem['status']): boolean {
    return status === 'queued' || status === 'processing';
}

function LogCard({
    log,
    onCancel,
    cancelling = false,
}: {
    log: ExportLogItem;
    onCancel?: (log: ExportLogItem) => void;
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
                    <strong className="text-foreground">
                        {log.success_rows}
                    </strong>{' '}
                    / {log.total_rows} baris
                </span>
            </div>

            <p
                className="truncate text-[11px] text-muted-foreground"
                title={log.filters_summary}
            >
                Filter: {log.filters_summary}
            </p>

            {(active || log.total_rows > 0) && (
                <div className="space-y-1">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                        <div
                            className={`h-full rounded-full transition-all duration-500 ${
                                log.status === 'failed'
                                    ? 'bg-destructive'
                                    : 'bg-primary'
                            } ${log.total_rows === 0 ? 'w-1/3 animate-pulse' : ''}`}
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

            {log.status === 'completed' && log.download_url && (
                <div className="flex items-center justify-between gap-2 rounded bg-primary/5 px-2.5 py-1.5 text-[11px]">
                    <span className="text-muted-foreground">
                        File export siap diunduh.
                    </span>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-6 gap-1 px-2 text-[11px]"
                        asChild
                    >
                        <a
                            href={log.download_url}
                            download={log.download_name ?? undefined}
                        >
                            <Download className="size-3" />
                            <span>Unduh Hasil</span>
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

export function ExportCsvDialog({
    open,
    onOpenChange,
    type,
    title,
    description,
    statusOptions,
    showGender = false,
    yearLabel,
    schools,
    searchPlaceholder = 'Cari data...',
}: ExportCsvDialogProps) {
    const [tab, setTab] = useState<TabValue>('export');
    const [logs, setLogs] = useState<ExportLogItem[]>([]);
    const [justFinishedIds, setJustFinishedIds] = useState<number[]>([]);
    const [polling, setPolling] = useState(false);
    const [cancellingId, setCancellingId] = useState<number | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const hadActiveJobRef = useRef(false);
    const seenIdsRef = useRef<Set<number>>(new Set());
    const justFinishedRef = useRef<Set<number>>(new Set());

    const [format, setFormat] = useState<'xlsx' | 'csv'>('xlsx');
    const [filterSearch, setFilterSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState(ALL);
    const [filterGender, setFilterGender] = useState(ALL);
    const [filterYear, setFilterYear] = useState('');
    const [filterSchoolId, setFilterSchoolId] = useState(ALL);

    const [historyLogs, setHistoryLogs] = useState<ExportLogItem[]>([]);
    const [historyPage, setHistoryPage] = useState(1);
    const [historyLastPage, setHistoryLastPage] = useState(1);
    const [historyTotal, setHistoryTotal] = useState(0);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [searchInput, setSearchInput] = useState('');
    const [historySearch, setHistorySearch] = useState('');
    const [historySort, setHistorySort] = useState<SortKey>('created_at');
    const [historyDirection, setHistoryDirection] =
        useState<SortDirection>('desc');

    const hasActiveJob = logs.some((log) => isActiveStatus(log.status));

    const markJustFinished = (ids: number[]) => {
        if (ids.length === 0) return;
        ids.forEach((id) => justFinishedRef.current.add(id));
        setJustFinishedIds(Array.from(justFinishedRef.current));
        window.setTimeout(() => {
            ids.forEach((id) => justFinishedRef.current.delete(id));
            setJustFinishedIds(Array.from(justFinishedRef.current));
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
                MasterExportController.status.url(type, { query }),
                { headers: { Accept: 'application/json' } },
            );
            if (!response.ok) return;
            const json = (await response.json()) as {
                data: ExportLogItem[];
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

    const fetchStatus = async (initial = false) => {
        setPolling(true);
        try {
            const response = await fetch(
                MasterExportController.status.url(type),
                {
                    headers: { Accept: 'application/json' },
                },
            );
            if (!response.ok) return;
            const json = (await response.json()) as { logs: ExportLogItem[] };
            const fetched = json.logs;

            const prevActiveIds = logs
                .filter((log) => isActiveStatus(log.status))
                .map((log) => log.id);

            // Newly-appeared, already-finished logs (e.g. the job finished
            // before the first poll) should still flash in the Export tab.
            const unseenFinished = fetched
                .filter(
                    (log) =>
                        !seenIdsRef.current.has(log.id) &&
                        !isActiveStatus(log.status),
                )
                .map((log) => log.id);
            if (!initial && unseenFinished.length > 0) {
                markJustFinished(unseenFinished);
            }

            setLogs(fetched);

            const stillActive = fetched.some((log) =>
                isActiveStatus(log.status),
            );
            if (hadActiveJobRef.current && !stillActive) {
                hadActiveJobRef.current = false;

                const finishedIds = prevActiveIds.filter(
                    (id) =>
                        !fetched.some(
                            (log) =>
                                log.id === id && isActiveStatus(log.status),
                        ),
                );
                if (finishedIds.length > 0) {
                    markJustFinished(finishedIds);
                }

                if (tab === 'history') {
                    void fetchHistory(historyPage);
                }
            }

            // Remember what we've shown so old completed logs don't re-flash.
            const keep = new Set<number>([
                ...fetched.map((log) => log.id),
                ...justFinishedRef.current,
            ]);
            seenIdsRef.current = keep;
        } finally {
            setPolling(false);
        }
    };

    // Load recent logs when the dialog opens.
    useEffect(() => {
        if (open) {
            void fetchStatus(true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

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

    const toggleSort = (key: SortKey) => {
        if (historySort === key) {
            setHistoryDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
        } else {
            setHistorySort(key);
            setHistoryDirection(key === 'created_at' ? 'desc' : 'asc');
        }
        setHistoryPage(1);
    };

    const handleCancel = (log: ExportLogItem) => {
        setCancellingId(log.id);
        router.post(
            MasterExportController.cancel.url(log.id),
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

    const handleStartExport = () => {
        const filters: Record<string, string> = {};

        if (filterSearch.trim() !== '') {
            filters.search = filterSearch.trim();
        }
        if (filterStatus !== ALL) {
            filters.status = filterStatus;
        }
        if (showGender && filterGender !== ALL) {
            filters.gender = filterGender;
        }
        if (yearLabel && filterYear.trim() !== '') {
            filters.year = filterYear.trim();
        }
        if (schools && schools.length > 0 && filterSchoolId !== ALL) {
            filters.school_id = filterSchoolId;
        }

        setSubmitting(true);
        router.post(
            MasterExportController.store.url(),
            { type, format, filters },
            {
                preserveState: true,
                preserveScroll: true,
                onSuccess: () => {
                    hadActiveJobRef.current = true;
                    setTab('export');
                    void fetchStatus();
                },
                onFinish: () => setSubmitting(false),
            },
        );
    };

    const visibleLogs = logs.filter(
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
                        <TabsTrigger value="export">Export</TabsTrigger>
                        <TabsTrigger value="history">
                            Riwayat Export
                            {historyTotal > 0 && (
                                <span className="ml-1 text-xs text-muted-foreground">
                                    ({historyTotal})
                                </span>
                            )}
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent
                        value="export"
                        className="min-h-0 flex-1 overflow-hidden"
                    >
                        <ScrollArea className="h-full pr-2">
                            <div className="space-y-4">
                                <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 p-3">
                                    <p className="flex items-center gap-2 text-sm font-medium">
                                        <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                                            1
                                        </span>
                                        <span>Pilih Format &amp; Filter</span>
                                    </p>

                                    <div className="space-y-1.5">
                                        <Label>Format File</Label>
                                        <div className="flex gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={
                                                    format === 'xlsx'
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                                onClick={() =>
                                                    setFormat('xlsx')
                                                }
                                            >
                                                Excel (.xlsx)
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant={
                                                    format === 'csv'
                                                        ? 'default'
                                                        : 'outline'
                                                }
                                                onClick={() => setFormat('csv')}
                                            >
                                                CSV (.csv)
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor={`export-search-${type}`}
                                            >
                                                Pencarian
                                            </Label>
                                            <div className="relative">
                                                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                                                <Input
                                                    id={`export-search-${type}`}
                                                    type="search"
                                                    value={filterSearch}
                                                    onChange={(e) =>
                                                        setFilterSearch(
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder={
                                                        searchPlaceholder
                                                    }
                                                    className="h-9 pl-8"
                                                />
                                            </div>
                                        </div>

                                        {statusOptions &&
                                            statusOptions.length > 0 && (
                                                <div className="space-y-1.5">
                                                    <Label>Status</Label>
                                                    <Select
                                                        value={filterStatus}
                                                        onValueChange={
                                                            setFilterStatus
                                                        }
                                                    >
                                                        <SelectTrigger className="w-full">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem
                                                                value={ALL}
                                                            >
                                                                Semua Status
                                                            </SelectItem>
                                                            {statusOptions.map(
                                                                (opt) => (
                                                                    <SelectItem
                                                                        key={
                                                                            opt
                                                                        }
                                                                        value={
                                                                            opt
                                                                        }
                                                                    >
                                                                        {opt}
                                                                    </SelectItem>
                                                                ),
                                                            )}
                                                        </SelectContent>
                                                    </Select>
                                                </div>
                                            )}

                                        {showGender && (
                                            <div className="space-y-1.5">
                                                <Label>Jenis Kelamin</Label>
                                                <Select
                                                    value={filterGender}
                                                    onValueChange={
                                                        setFilterGender
                                                    }
                                                >
                                                    <SelectTrigger className="w-full">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value={ALL}>
                                                            Semua
                                                        </SelectItem>
                                                        <SelectItem value="L">
                                                            Laki-laki
                                                        </SelectItem>
                                                        <SelectItem value="P">
                                                            Perempuan
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}

                                        {yearLabel && (
                                            <div className="space-y-1.5">
                                                <Label
                                                    htmlFor={`export-year-${type}`}
                                                >
                                                    {yearLabel}
                                                </Label>
                                                <Input
                                                    id={`export-year-${type}`}
                                                    type="text"
                                                    value={filterYear}
                                                    onChange={(e) =>
                                                        setFilterYear(
                                                            e.target.value,
                                                        )
                                                    }
                                                    placeholder={`cth: ${yearLabel.includes('Masuk') ? '2026' : '2026/2027'}`}
                                                    className="h-9"
                                                />
                                            </div>
                                        )}

                                        {schools && schools.length > 0 && (
                                            <div className="space-y-1.5">
                                                <Label>Madrasah</Label>
                                                <Select
                                                    value={filterSchoolId}
                                                    onValueChange={
                                                        setFilterSchoolId
                                                    }
                                                >
                                                    <SelectTrigger className="w-full">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value={ALL}>
                                                            Semua Madrasah
                                                        </SelectItem>
                                                        {schools.map(
                                                            (school) => (
                                                                <SelectItem
                                                                    key={
                                                                        school.id
                                                                    }
                                                                    value={String(
                                                                        school.id,
                                                                    )}
                                                                >
                                                                    {
                                                                        school.label
                                                                    }
                                                                </SelectItem>
                                                            ),
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-xs text-muted-foreground">
                                            Filter yang dipilih akan direkam di
                                            riwayat export. Data diexport secara
                                            async via Queue Job.
                                        </p>
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={handleStartExport}
                                            disabled={submitting}
                                        >
                                            {submitting ? (
                                                <Spinner />
                                            ) : (
                                                <Download className="size-4" />
                                            )}
                                            <span>Mulai Export</span>
                                        </Button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between">
                                        <p className="text-sm font-medium">
                                            Proses Export Aktif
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

                                    {visibleLogs.length > 0 ? (
                                        <div className="space-y-2">
                                            {visibleLogs.map((log) => (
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
                                            Tidak ada proses export yang sedang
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
                                    placeholder="Cari nama file export..."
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
                                                    <TableHead>
                                                        Filter
                                                    </TableHead>
                                                    <SortHeader
                                                        label="Dibuat"
                                                        sortKey="created_at"
                                                        activeKey={historySort}
                                                        direction={
                                                            historyDirection
                                                        }
                                                        onSort={toggleSort}
                                                    />
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {historyLogs.map((log) => {
                                                    const badge = statusLabel(
                                                        log.status,
                                                    );
                                                    return (
                                                        <TableRow key={log.id}>
                                                            <TableCell className="max-w-[180px]">
                                                                {log.download_url ? (
                                                                    <a
                                                                        href={
                                                                            log.download_url
                                                                        }
                                                                        download={
                                                                            log.download_name ??
                                                                            undefined
                                                                        }
                                                                        title={`Unduh: ${log.file_name}`}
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
                                                            <TableCell
                                                                className="max-w-[200px] truncate text-muted-foreground"
                                                                title={
                                                                    log.filters_summary
                                                                }
                                                            >
                                                                {
                                                                    log.filters_summary
                                                                }
                                                            </TableCell>
                                                            <TableCell className="text-muted-foreground">
                                                                {log.created_at}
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
                                Tidak ada riwayat export yang cocok.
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
