import { ChevronDown, Search } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';

export type AsyncOption = {
    value: string;
    label: string;
};

type AsyncSelectProps = {
    id?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    loadOptions: (search: string) => Promise<AsyncOption[]>;
    initialOptions?: AsyncOption[];
    disabled?: boolean;
    className?: string;
    allowEmpty?: boolean;
    emptyLabel?: string;
};

export async function fetchOptionList(
    url: string,
    params: Record<string, string | undefined> = {},
): Promise<AsyncOption[]> {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value) {
            query.set(key, value);
        }
    });

    const suffix = query.toString();
    const response = await fetch(suffix ? `${url}?${suffix}` : url, {
        headers: { Accept: 'application/json' },
        credentials: 'same-origin',
    });

    if (!response.ok) {
        return [];
    }

    return (await response.json()) as AsyncOption[];
}

export function AsyncSelect({
    id,
    value,
    onChange,
    placeholder = 'Pilih data',
    loadOptions,
    initialOptions = [],
    disabled = false,
    className,
    allowEmpty = false,
    emptyLabel = 'Tidak dipilih',
}: AsyncSelectProps) {
    const [open, setOpen] = React.useState(false);
    const [query, setQuery] = React.useState('');
    const [options, setOptions] = React.useState<AsyncOption[]>(initialOptions);
    const [selectedCache, setSelectedCache] =
        React.useState<AsyncOption | null>(null);
    const [loading, setLoading] = React.useState(false);
    const rootRef = React.useRef<HTMLDivElement>(null);
    const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
    const resolvingRef = React.useRef<string>('');

    const selectedLabel =
        options.find((option) => option.value === value)?.label ??
        (selectedCache?.value === value ? selectedCache.label : undefined) ??
        initialOptions.find((option) => option.value === value)?.label;

    React.useEffect(() => {
        if (!open) {
            return;
        }

        const handler = (event: MouseEvent) => {
            if (
                rootRef.current &&
                !rootRef.current.contains(event.target as Node)
            ) {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handler);

        return () => document.removeEventListener('mousedown', handler);
    }, [open]);

    React.useEffect(() => {
        if (!value || selectedLabel || resolvingRef.current === value) {
            return;
        }

        resolvingRef.current = value;
        loadOptions(value)
            .then((fetched) => {
                if (fetched.length > 0) {
                    const resolved = fetched.find(
                        (option) => option.value === value,
                    );
                    if (resolved) {
                        setSelectedCache(resolved);
                    }
                    setOptions((previous) => {
                        const merged = new Map(
                            previous.map((option) => [option.value, option]),
                        );
                        fetched.forEach((option) =>
                            merged.set(option.value, option),
                        );

                        return Array.from(merged.values());
                    });
                }
            })
            .catch(() => undefined);
    }, [loadOptions, selectedLabel, value]);

    const runSearch = React.useCallback(
        (search: string) => {
            setLoading(true);
            loadOptions(search)
                .then((fetched) => {
                    const resolved = fetched.find(
                        (option) => option.value === value,
                    );
                    if (resolved) {
                        setSelectedCache(resolved);
                    }
                    setOptions(fetched);
                })
                .catch(() => setOptions([]))
                .finally(() => setLoading(false));
        },
        [loadOptions, value],
    );

    const handleQueryChange = (next: string) => {
        setQuery(next);

        if (timerRef.current) {
            clearTimeout(timerRef.current);
        }

        timerRef.current = setTimeout(() => runSearch(next), 250);
    };

    const handleOpen = () => {
        if (disabled) {
            return;
        }

        const nextOpen = !open;
        setOpen(nextOpen);

        if (nextOpen) {
            runSearch(query);
        }
    };

    return (
        <div ref={rootRef} className={cn('relative', className)}>
            <Button
                id={id}
                type="button"
                variant="outline"
                disabled={disabled}
                onClick={handleOpen}
                onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                        setOpen(false);
                    }
                }}
                className="w-full justify-between font-normal"
            >
                <span
                    className={cn(
                        'truncate',
                        !selectedLabel && 'text-muted-foreground',
                    )}
                >
                    {selectedLabel ?? placeholder}
                </span>
                <ChevronDown className="ml-2 size-4 shrink-0 opacity-50" />
            </Button>

            {open ? (
                <div className="absolute top-full z-50 mt-1 w-full rounded-md border border-border bg-popover p-2 shadow-md">
                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            autoFocus
                            value={query}
                            onChange={(event) =>
                                handleQueryChange(event.target.value)
                            }
                            onKeyDown={(event) => {
                                if (event.key === 'Escape') {
                                    setOpen(false);
                                }
                            }}
                            placeholder="Cari..."
                            className="h-9 pl-9"
                        />
                    </div>

                    <div className="mt-2 max-h-56 overflow-y-auto">
                        {loading ? (
                            <div className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground">
                                <Spinner className="size-4" />
                                <span>Memuat...</span>
                            </div>
                        ) : options.length === 0 && !allowEmpty ? (
                            <p className="px-3 py-2 text-sm text-muted-foreground">
                                Tidak ditemukan.
                            </p>
                        ) : (
                            <>
                                {allowEmpty ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onChange('');
                                            setSelectedCache(null);
                                            setOpen(false);
                                            setQuery('');
                                        }}
                                        className={cn(
                                            'flex w-full items-center rounded-sm px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground',
                                            value === '' &&
                                                'bg-accent font-medium',
                                        )}
                                    >
                                        <span className="truncate">
                                            {emptyLabel}
                                        </span>
                                    </button>
                                ) : null}
                                {options.map((option) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => {
                                            onChange(option.value);
                                            setSelectedCache(option);
                                            setOpen(false);
                                            setQuery('');
                                        }}
                                        className={cn(
                                            'flex w-full items-center rounded-sm px-3 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground',
                                            option.value === value &&
                                                'bg-accent font-medium',
                                        )}
                                    >
                                        <span className="truncate">
                                            {option.label}
                                        </span>
                                    </button>
                                ))}
                            </>
                        )}
                    </div>
                </div>
            ) : null}
        </div>
    );
}
