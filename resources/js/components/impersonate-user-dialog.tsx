import { router } from '@inertiajs/react';
import { LogIn, Search, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import ImpersonationController from '@/actions/App/Http/Controllers/ImpersonationController';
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
import type { AccessRole } from '@/types';

type ImpersonateCandidate = {
    id: number;
    name: string;
    email: string;
    role: AccessRole;
    role_label: string;
    school_name: string | null;
};

function roleBadgeClass(role: AccessRole): string {
    switch (role) {
        case 'superadmin':
            return 'border-violet-500/30 bg-violet-500/12 text-violet-700 dark:text-violet-300';
        case 'headmaster':
            return 'border-amber-500/30 bg-amber-500/12 text-amber-800 dark:text-amber-300';
        case 'teacher':
            return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
        case 'staff':
            return 'border-cyan-500/30 bg-cyan-500/12 text-cyan-700 dark:text-cyan-300';
        case 'student':
            return 'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:text-sky-300';
        case 'student_parent':
            return 'border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300';
    }
}

export function ImpersonateUserDialog({
    open,
    onOpenChange,
    currentUserId,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    currentUserId?: number;
}) {
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const [users, setUsers] = useState<ImpersonateCandidate[]>([]);
    const [loading, setLoading] = useState(false);
    const [submittingId, setSubmittingId] = useState<number | null>(null);

    useEffect(() => {
        if (open) {
            setSearch('');
            setDebouncedSearch('');
            setUsers([]);
        }
    }, [open]);

    useEffect(() => {
        if (!open) return;

        const timer = window.setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 250);

        return () => window.clearTimeout(timer);
    }, [open, search]);

    useEffect(() => {
        if (!open) return;

        const controller = new AbortController();
        setLoading(true);

        const url = ImpersonationController.users.url({
            query: debouncedSearch ? { search: debouncedSearch } : undefined,
        });

        fetch(url, {
            headers: { Accept: 'application/json' },
            signal: controller.signal,
        })
            .then(async (res) => {
                if (!res.ok) throw new Error('Failed');
                return (await res.json()) as { users: ImpersonateCandidate[] };
            })
            .then((json) => {
                setUsers(json.users);
            })
            .catch((err: unknown) => {
                if (err instanceof DOMException && err.name === 'AbortError') {
                    return;
                }
                setUsers([]);
            })
            .finally(() => {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            });

        return () => controller.abort();
    }, [open, debouncedSearch]);

    const handleImpersonate = (userId: number) => {
        setSubmittingId(userId);
        router.post(
            ImpersonationController.start.url(userId),
            {},
            {
                onFinish: () => {
                    setSubmittingId(null);
                    onOpenChange(false);
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Users className="size-4 text-primary" />
                        <span>Login Sebagai User (Impersonate)</span>
                    </DialogTitle>
                    <DialogDescription>
                        Pilih akun pengguna untuk menguji tampilan dan hak akses
                        secara langsung tanpa logout.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-3">
                    <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama atau email akun..."
                            className="pr-9 pl-9"
                        />
                        {loading && (
                            <Spinner className="absolute top-1/2 right-3 size-4 -translate-y-1/2 text-primary" />
                        )}
                    </div>

                    <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                        {loading && users.length === 0 ? (
                            <div className="flex flex-col items-center justify-center gap-2 py-8 text-muted-foreground">
                                <Spinner className="size-5 text-primary" />
                                <p className="text-xs">Memuat daftar akun...</p>
                            </div>
                        ) : users.length > 0 ? (
                            users.map((item) => {
                                const isCurrent = item.id === currentUserId;
                                return (
                                    <div
                                        key={item.id}
                                        className="flex items-center justify-between gap-3 rounded-lg border p-2.5 text-sm"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                <p className="truncate font-medium">
                                                    {item.name}
                                                </p>
                                                <Badge
                                                    variant="outline"
                                                    className={roleBadgeClass(
                                                        item.role,
                                                    )}
                                                >
                                                    {item.role_label}
                                                </Badge>
                                            </div>
                                            <p className="truncate text-xs text-muted-foreground">
                                                {item.email}
                                                {item.school_name
                                                    ? ` • ${item.school_name}`
                                                    : ''}
                                            </p>
                                        </div>

                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={
                                                isCurrent
                                                    ? 'secondary'
                                                    : 'outline'
                                            }
                                            disabled={
                                                isCurrent ||
                                                submittingId !== null
                                            }
                                            onClick={() =>
                                                handleImpersonate(item.id)
                                            }
                                            className="h-7 shrink-0 gap-1 text-xs"
                                        >
                                            {submittingId === item.id ? (
                                                <Spinner />
                                            ) : (
                                                <LogIn className="size-3.5" />
                                            )}
                                            <span>
                                                {isCurrent ? 'Aktif' : 'Login'}
                                            </span>
                                        </Button>
                                    </div>
                                );
                            })
                        ) : (
                            <p className="py-8 text-center text-xs text-muted-foreground">
                                Tidak ada akun pengguna yang cocok.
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
