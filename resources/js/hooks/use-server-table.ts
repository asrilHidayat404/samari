import { router, usePage } from '@inertiajs/react';
import type { SortingState } from '@tanstack/react-table';
import { useCallback, useState } from 'react';

export type ServerTableState = {
    page: number;
    perPage: number;
    search: string;
    sorting: SortingState;
    filters: Record<string, string | undefined>;
};

type UseServerTableOptions = {
    only: string[];
    filterParams?: Record<string, string>;
};

export function useServerTable({
    only,
    filterParams = {},
}: UseServerTableOptions) {
    const page = usePage();
    const [isLoading, setIsLoading] = useState(false);

    const applyServerTableState = useCallback(
        (state: ServerTableState) => {
            const data: Record<string, string | number | undefined> = {
                page: state.page,
                per_page: state.perPage,
                search: state.search.trim() || undefined,
                sort: state.sorting[0]?.id,
                direction: state.sorting[0]
                    ? state.sorting[0].desc
                        ? 'desc'
                        : 'asc'
                    : undefined,
            };

            Object.entries(state.filters).forEach(([columnId, value]) => {
                if (value) {
                    data[filterParams[columnId] ?? columnId] = value;
                }
            });

            const url = page.url.split('?')[0] ?? page.url;

            router.get(url, data, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
                only,
                onStart: () => setIsLoading(true),
                onFinish: () => setIsLoading(false),
            });
        },
        [filterParams, only, page.url],
    );

    return { isLoading, applyServerTableState };
}
