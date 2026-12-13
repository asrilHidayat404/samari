import {
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
} from '@tanstack/react-table';
import type {
    Column,
    ColumnDef,
    ColumnFiltersState,
    PaginationState,
    SortingState,
    Updater,
    VisibilityState,
} from '@tanstack/react-table';
import {
    ArrowDown,
    ArrowUp,
    ArrowUpDown,
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight,
    Inbox,
    Search,
    SlidersHorizontal,
} from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export type DataTableFilterOption = {
    label: string;
    value: string;
};

export type DataTableFilterConfig = {
    columnId: string;
    label: string;
    options: DataTableFilterOption[];
};

export type ServerPagination = {
    page: number;
    perPage: number;
    total: number;
    lastPage: number;
};

export type ServerTableState = {
    page: number;
    perPage: number;
    search: string;
    sorting: SortingState;
    filters: Record<string, string | undefined>;
};

export type ServerInitialState = {
    search?: string;
    sort?: string;
    direction?: string;
    filters?: Record<string, string | undefined>;
};

type DataTableProps<TData, TValue> = {
    columns: ColumnDef<TData, TValue>[];
    data: TData[];
    searchPlaceholder?: string;
    searchColumnId?: string;
    filters?: DataTableFilterConfig[];
    toolbarActions?: React.ReactNode;
    emptyTitle?: string;
    emptyDescription?: string;
    pageSizeOptions?: number[];
    serverPagination?: ServerPagination;
    serverInitialState?: ServerInitialState;
    onServerStateChange?: (state: ServerTableState) => void;
    isLoading?: boolean;
};

export function DataTableColumnHeader<TData, TValue>({
    column,
    title,
    className,
}: {
    column: Column<TData, TValue>;
    title: string;
    className?: string;
}) {
    if (!column.getCanSort()) {
        return <div className={cn(className)}>{title}</div>;
    }

    const sorted = column.getIsSorted();

    return (
        <Button
            type="button"
            variant="ghost"
            size="sm"
            className={cn(
                '-ml-3 h-8 font-medium data-[state=open]:bg-accent',
                className,
            )}
            onClick={() => column.toggleSorting(sorted === 'asc')}
        >
            <span>{title}</span>
            {sorted === 'desc' ? (
                <ArrowDown className="ml-1.5 size-3.5 text-primary" />
            ) : sorted === 'asc' ? (
                <ArrowUp className="ml-1.5 size-3.5 text-primary" />
            ) : (
                <ArrowUpDown className="ml-1.5 size-3.5 text-muted-foreground/70" />
            )}
        </Button>
    );
}

export function DataTable<TData, TValue>({
    columns,
    data,
    searchPlaceholder = 'Cari data...',
    searchColumnId,
    filters = [],
    toolbarActions,
    emptyTitle = 'Belum ada data',
    emptyDescription = 'Data tidak ditemukan atau belum ditambahkan.',
    pageSizeOptions = [5, 10, 20, 50],
    serverPagination,
    serverInitialState,
    onServerStateChange,
    isLoading = false,
}: DataTableProps<TData, TValue>) {
    const isServer =
        serverPagination !== undefined && onServerStateChange !== undefined;
    const [sorting, setSorting] = React.useState<SortingState>(() =>
        serverInitialState?.sort
            ? [
                  {
                      id: serverInitialState.sort,
                      desc: serverInitialState.direction !== 'asc',
                  },
              ]
            : [],
    );
    const [columnFilters, setColumnFilters] =
        React.useState<ColumnFiltersState>(() =>
            Object.entries(serverInitialState?.filters ?? {})
                .filter(([, value]) => value)
                .map(([id, value]) => ({ id, value })),
        );
    const [globalFilter, setGlobalFilter] = React.useState(
        serverInitialState?.search ?? '',
    );
    const [columnVisibility, setColumnVisibility] =
        React.useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = React.useState({});
    const searchTimer = React.useRef<ReturnType<typeof setTimeout> | null>(
        null,
    );

    const notifyServer = React.useCallback(
        (
            overrides: Partial<ServerTableState> & {
                sorting?: SortingState;
                filters?: Record<string, string | undefined>;
            } = {},
        ) => {
            if (!isServer || !serverPagination || !onServerStateChange) {
                return;
            }

            const nextFilters: Record<string, string | undefined> = {
                ...Object.fromEntries(
                    columnFilters.map((filter) => [
                        filter.id,
                        filter.value as string | undefined,
                    ]),
                ),
                ...overrides.filters,
            };

            onServerStateChange({
                page: overrides.page ?? serverPagination.page,
                perPage: overrides.perPage ?? serverPagination.perPage,
                search: overrides.search ?? globalFilter,
                sorting: overrides.sorting ?? sorting,
                filters: nextFilters,
            });
        },
        [
            columnFilters,
            globalFilter,
            isServer,
            onServerStateChange,
            serverPagination,
            sorting,
        ],
    );

    const notifyRef = React.useRef(notifyServer);
    notifyRef.current = notifyServer;

    React.useEffect(
        () => () => {
            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
            }
        },
        [],
    );

    const handleSortingChange = React.useCallback(
        (updater: Updater<SortingState>) => {
            const next =
                typeof updater === 'function' ? updater(sorting) : updater;
            setSorting(next);

            if (isServer) {
                notifyRef.current({
                    page: 1,
                    sorting: next,
                    search: globalFilter,
                });
            }
        },
        [globalFilter, isServer, sorting],
    );

    const handleColumnFiltersChange = React.useCallback(
        (updater: Updater<ColumnFiltersState>) => {
            const next =
                typeof updater === 'function'
                    ? updater(columnFilters)
                    : updater;
            setColumnFilters(next);

            if (isServer) {
                notifyRef.current({
                    page: 1,
                    search: globalFilter,
                    sorting,
                    filters: Object.fromEntries(
                        next.map((filter) => [
                            filter.id,
                            filter.value as string | undefined,
                        ]),
                    ),
                });
            }
        },
        [columnFilters, globalFilter, isServer, sorting],
    );

    const handlePaginationChange = React.useCallback(
        (updater: Updater<PaginationState>) => {
            if (!isServer || !serverPagination) {
                return;
            }

            const previous: PaginationState = {
                pageIndex: serverPagination.page - 1,
                pageSize: serverPagination.perPage,
            };
            const next =
                typeof updater === 'function' ? updater(previous) : updater;

            notifyRef.current({
                page: next.pageIndex + 1,
                perPage: next.pageSize,
                search: globalFilter,
                sorting,
            });
        },
        [globalFilter, isServer, serverPagination, sorting],
    );

    const table = useReactTable({
        data,
        columns,
        state: {
            sorting,
            columnFilters,
            globalFilter: isServer || searchColumnId ? undefined : globalFilter,
            columnVisibility,
            rowSelection,
            ...(isServer
                ? {
                      pagination: {
                          pageIndex: serverPagination.page - 1,
                          pageSize: serverPagination.perPage,
                      },
                  }
                : {}),
        },
        onSortingChange: isServer ? handleSortingChange : setSorting,
        onColumnFiltersChange: isServer
            ? handleColumnFiltersChange
            : setColumnFilters,
        onPaginationChange: isServer ? handlePaginationChange : undefined,
        onGlobalFilterChange: setGlobalFilter,
        onColumnVisibilityChange: setColumnVisibility,
        onRowSelectionChange: setRowSelection,
        manualPagination: isServer,
        manualSorting: isServer,
        manualFiltering: isServer,
        pageCount: isServer ? serverPagination.lastPage : undefined,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: isServer ? undefined : getSortedRowModel(),
        getFilteredRowModel: isServer ? undefined : getFilteredRowModel(),
        getPaginationRowModel: isServer ? undefined : getPaginationRowModel(),
        initialState: {
            pagination: {
                pageSize: serverPagination?.perPage ?? pageSizeOptions[1] ?? 10,
            },
        },
    });

    const searchValue = isServer
        ? globalFilter
        : searchColumnId
          ? ((table.getColumn(searchColumnId)?.getFilterValue() as
                | string
                | undefined) ?? '')
          : globalFilter;

    const handleSearchChange = (value: string) => {
        if (isServer) {
            setGlobalFilter(value);

            if (searchTimer.current) {
                clearTimeout(searchTimer.current);
            }

            searchTimer.current = setTimeout(() => {
                notifyRef.current({ page: 1, search: value });
            }, 350);

            return;
        }

        if (searchColumnId) {
            table.getColumn(searchColumnId)?.setFilterValue(value);
        } else {
            setGlobalFilter(value);
        }
    };

    const selectedCount = isServer
        ? Object.keys(rowSelection).length
        : table.getFilteredSelectedRowModel().rows.length;
    const totalFiltered = isServer
        ? serverPagination.total
        : table.getFilteredRowModel().rows.length;

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-1 flex-wrap items-center gap-2">
                    <div className="relative w-full sm:w-72">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={searchValue}
                            onChange={(e) => handleSearchChange(e.target.value)}
                            placeholder={searchPlaceholder}
                            className="pl-9"
                        />
                    </div>

                    {filters.map((filter) => {
                        const col = table.getColumn(filter.columnId);
                        if (!col) return null;
                        const currentVal =
                            (col.getFilterValue() as string | undefined) ??
                            'ALL';
                        return (
                            <Select
                                key={filter.columnId}
                                value={currentVal}
                                onValueChange={(val) =>
                                    col.setFilterValue(
                                        val === 'ALL' ? undefined : val,
                                    )
                                }
                            >
                                <SelectTrigger className="w-full sm:w-44">
                                    <SelectValue placeholder={filter.label} />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">
                                        Semua {filter.label}
                                    </SelectItem>
                                    {filter.options.map((opt) => (
                                        <SelectItem
                                            key={opt.value}
                                            value={opt.value}
                                        >
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        );
                    })}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {toolbarActions}

                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm" className="h-9">
                                <SlidersHorizontal className="size-4" />
                                <span>Kolom</span>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuLabel>
                                Tampilkan Kolom
                            </DropdownMenuLabel>
                            <DropdownMenuSeparator />
                            {table
                                .getAllColumns()
                                .filter((column) => column.getCanHide())
                                .map((column) => (
                                    <DropdownMenuCheckboxItem
                                        key={column.id}
                                        className="capitalize"
                                        checked={column.getIsVisible()}
                                        onCheckedChange={(value) =>
                                            column.toggleVisibility(!!value)
                                        }
                                    >
                                        {column.id}
                                    </DropdownMenuCheckboxItem>
                                ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-border/90 bg-card shadow-2xs">
                <Table>
                    <TableHeader className="bg-emerald-500/[0.06] dark:bg-emerald-500/[0.08]">
                        {table.getHeaderGroups().map((headerGroup) => (
                            <TableRow
                                key={headerGroup.id}
                                className="hover:bg-transparent"
                            >
                                {headerGroup.headers.map((header) => (
                                    <TableHead
                                        key={header.id}
                                        className="font-semibold text-foreground/80"
                                    >
                                        {header.isPlaceholder
                                            ? null
                                            : flexRender(
                                                  header.column.columnDef
                                                      .header,
                                                  header.getContext(),
                                              )}
                                    </TableHead>
                                ))}
                            </TableRow>
                        ))}
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            Array.from({
                                length: Math.min(
                                    serverPagination?.perPage ?? 5,
                                    10,
                                ),
                            }).map((_, index) => (
                                <TableRow key={`skeleton-${index}`}>
                                    {columns.map((column, columnIndex) => (
                                        <TableCell key={columnIndex}>
                                            <Skeleton
                                                className={cn(
                                                    'h-4',
                                                    columnIndex === 0
                                                        ? 'w-24'
                                                        : 'w-full max-w-40',
                                                )}
                                            />
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : table.getRowModel().rows.length > 0 ? (
                            table.getRowModel().rows.map((row) => (
                                <TableRow
                                    key={row.id}
                                    data-state={
                                        row.getIsSelected() && 'selected'
                                    }
                                    className="transition-colors hover:bg-emerald-500/[0.04]"
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <TableCell key={cell.id}>
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext(),
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="h-36 text-center"
                                >
                                    <div className="flex flex-col items-center justify-center gap-1.5 text-muted-foreground">
                                        <span className="flex size-11 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                            <Inbox className="size-5" />
                                        </span>
                                        <p className="text-sm font-medium text-foreground">
                                            {emptyTitle}
                                        </p>
                                        <p className="text-xs">
                                            {emptyDescription}
                                        </p>
                                    </div>
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <div className="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
                <div>
                    {selectedCount > 0 ? (
                        <span>
                            {selectedCount} dari {totalFiltered} baris dipilih
                        </span>
                    ) : (
                        <span>Menampilkan {totalFiltered} data</span>
                    )}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span className="text-xs">Baris per halaman</span>
                        <Select
                            value={String(table.getState().pagination.pageSize)}
                            onValueChange={(value) =>
                                table.setPageSize(Number(value))
                            }
                        >
                            <SelectTrigger className="h-8 w-20">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent side="top">
                                {pageSizeOptions.map((size) => (
                                    <SelectItem key={size} value={String(size)}>
                                        {size}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="text-xs font-medium text-foreground">
                        Halaman {table.getState().pagination.pageIndex + 1} dari{' '}
                        {Math.max(table.getPageCount(), 1)}
                    </div>

                    <div className="flex items-center gap-1">
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-8"
                            onClick={() => table.setPageIndex(0)}
                            disabled={!table.getCanPreviousPage()}
                            aria-label="Halaman pertama"
                        >
                            <ChevronsLeft className="size-4" />
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-8"
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                            aria-label="Halaman sebelumnya"
                        >
                            <ChevronLeft className="size-4" />
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-8"
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                            aria-label="Halaman berikutnya"
                        >
                            <ChevronRight className="size-4" />
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="size-8"
                            onClick={() =>
                                table.setPageIndex(table.getPageCount() - 1)
                            }
                            disabled={!table.getCanNextPage()}
                            aria-label="Halaman terakhir"
                        >
                            <ChevronsRight className="size-4" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
