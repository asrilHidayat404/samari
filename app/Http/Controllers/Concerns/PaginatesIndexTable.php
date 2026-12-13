<?php

namespace App\Http\Controllers\Concerns;

use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;

trait PaginatesIndexTable
{
    protected function tablePerPage(Request $request): int
    {
        return min(100, max(1, (int) $request->query('per_page', 10)));
    }

    /**
     * @return array{current_page: int, per_page: int, total: int, last_page: int, from: int|null, to: int|null}
     */
    protected function tablePagination(LengthAwarePaginator $paginator): array
    {
        return [
            'current_page' => $paginator->currentPage(),
            'per_page' => $paginator->perPage(),
            'total' => $paginator->total(),
            'last_page' => $paginator->lastPage(),
            'from' => $paginator->firstItem(),
            'to' => $paginator->lastItem(),
        ];
    }

    /**
     * Echo the active index-table query state back to Inertia so the
     * frontend can restore search, sort, and filter controls.
     *
     * @param  list<string>  $filterKeys
     * @return array<string, string|int|null>
     */
    protected function tableState(Request $request, array $filterKeys = []): array
    {
        $state = [
            'search' => trim((string) $request->query('search', '')) ?: null,
            'sort' => $request->query('sort') ? (string) $request->query('sort') : null,
            'direction' => $request->query('direction') ? (string) $request->query('direction') : null,
            'per_page' => $this->tablePerPage($request),
        ];

        foreach ($filterKeys as $key) {
            $value = $request->query($key);
            $state[$key] = is_scalar($value) && $value !== '' ? (string) $value : null;
        }

        return $state;
    }

    protected function tableSearch(Request $request): string
    {
        return trim((string) $request->query('search', ''));
    }

    protected function tableDirection(Request $request): string
    {
        return strtolower((string) $request->query('direction', 'desc')) === 'asc'
            ? 'asc'
            : 'desc';
    }
}
