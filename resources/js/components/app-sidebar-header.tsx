import { Link, router, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    ChevronDown,
    LogOut,
    Settings,
    Shield,
    Users,
} from 'lucide-react';
import { useState } from 'react';
import ImpersonationController from '@/actions/App/Http/Controllers/ImpersonationController';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { ImpersonateUserDialog } from '@/components/impersonate-user-dialog';
import { ThemeToggle } from '@/components/theme-toggle';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { UserInfo } from '@/components/user-info';
import { useInitials } from '@/hooks/use-initials';
import { usePermission } from '@/hooks/use-permission';
import { cn } from '@/lib/utils';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';
import type { Auth, BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { auth } = usePage<{ auth: Auth }>().props;
    const { role, roleLabel, schoolName } = usePermission();
    const getInitials = useInitials();
    const [loginAsOpen, setLoginAsOpen] = useState(false);
    const [leaving, setLeaving] = useState(false);

    const isImpersonating = !!auth.impersonating;
    const canLoginAs = role === 'superadmin' || role === 'staff';

    const handleLeaveImpersonation = () => {
        setLeaving(true);
        router.post(
            ImpersonationController.leave.url(),
            {},
            {
                onFinish: () => setLeaving(false),
            },
        );
    };

    const handleLogout = () => {
        router.flushAll();
    };

    return (
        <>
            <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-t-2 border-b border-border/70 border-t-[#1e9e44] bg-card/80 px-6 backdrop-blur-xs transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 md:px-4">
                <div className="flex items-center gap-2">
                    <SidebarTrigger className="-ml-1" />
                    <Breadcrumbs breadcrumbs={breadcrumbs} />
                </div>

                <div
                    className="flex items-center gap-2"
                    data-tour="app-header-actions"
                >
                    <ThemeToggle />

                    {auth.user && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    data-tour="user-menu"
                                    className={cn(
                                        'h-9 gap-2 px-2.5 text-left',
                                        isImpersonating &&
                                            'border-amber-500/45 bg-amber-500/10 hover:bg-amber-500/20',
                                    )}
                                >
                                    <Avatar className="size-6 overflow-hidden rounded-full">
                                        <AvatarImage
                                            src={auth.user.avatar}
                                            alt={auth.user.name}
                                        />
                                        <AvatarFallback className="bg-emerald-500/15 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                                            {getInitials(auth.user.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="hidden flex-col leading-tight sm:flex">
                                        <span className="max-w-32 truncate text-xs font-medium">
                                            {auth.user.name}
                                        </span>
                                        <span className="text-[10px] text-muted-foreground">
                                            {isImpersonating
                                                ? `Impersonate • ${roleLabel}`
                                                : roleLabel}
                                        </span>
                                    </div>
                                    <ChevronDown className="size-3.5 text-muted-foreground" />
                                </Button>
                            </DropdownMenuTrigger>

                            <DropdownMenuContent
                                align="end"
                                className="w-64 rounded-lg"
                            >
                                <DropdownMenuLabel className="p-0 font-normal">
                                    <div className="flex items-center gap-2 px-2 py-2 text-left text-sm">
                                        <UserInfo
                                            user={auth.user}
                                            showEmail={true}
                                        />
                                    </div>
                                </DropdownMenuLabel>

                                <div className="space-y-1.5 px-2 pb-2">
                                    {roleLabel && (
                                        <Badge
                                            variant="outline"
                                            className="w-full justify-start gap-1.5 border-sky-500/30 bg-sky-500/10 font-medium text-sky-700 dark:text-sky-300"
                                        >
                                            <Shield className="size-3 shrink-0" />
                                            <span className="truncate">
                                                {roleLabel}
                                                {schoolName
                                                    ? ` • ${schoolName}`
                                                    : ''}
                                            </span>
                                        </Badge>
                                    )}
                                    <Badge
                                        variant="outline"
                                        className="w-full justify-start gap-1.5 border-emerald-500/30 bg-emerald-500/10 font-medium text-emerald-700 dark:text-emerald-300"
                                    >
                                        <Calendar className="size-3 shrink-0 text-[#1e9e44] dark:text-emerald-400" />
                                        <span>
                                            TA 2026/2027 • Semester Ganjil
                                        </span>
                                    </Badge>
                                </div>

                                {(canLoginAs || isImpersonating) && (
                                    <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuGroup>
                                            {isImpersonating && (
                                                <DropdownMenuItem
                                                    disabled={leaving}
                                                    onClick={
                                                        handleLeaveImpersonation
                                                    }
                                                    className="cursor-pointer font-medium text-amber-700 focus:text-amber-800 dark:text-amber-300"
                                                >
                                                    <ArrowLeft className="mr-2 size-4" />
                                                    <span>
                                                        Kembali ke{' '}
                                                        {auth.impersonating
                                                            ?.name ??
                                                            'Superadmin'}
                                                    </span>
                                                </DropdownMenuItem>
                                            )}
                                            {canLoginAs && (
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        setLoginAsOpen(true)
                                                    }
                                                    className="cursor-pointer text-violet-700 focus:text-violet-800 dark:text-violet-300"
                                                >
                                                    <Users className="mr-2 size-4" />
                                                    <span>
                                                        Login As (Ganti Akun)
                                                    </span>
                                                </DropdownMenuItem>
                                            )}
                                        </DropdownMenuGroup>
                                    </>
                                )}

                                <DropdownMenuSeparator />
                                <DropdownMenuGroup>
                                    <DropdownMenuItem asChild>
                                        <Link
                                            className="block w-full cursor-pointer"
                                            href={edit()}
                                            prefetch
                                        >
                                            <Settings className="mr-2 size-4" />
                                            <span>Pengaturan Akun</span>
                                        </Link>
                                    </DropdownMenuItem>
                                </DropdownMenuGroup>

                                <DropdownMenuSeparator />
                                <DropdownMenuItem asChild>
                                    <Link
                                        className="block w-full cursor-pointer"
                                        href={logout()}
                                        as="button"
                                        onClick={handleLogout}
                                    >
                                        <LogOut className="mr-2 size-4" />
                                        <span>Log out</span>
                                    </Link>
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>
            </header>

            {canLoginAs && (
                <ImpersonateUserDialog
                    open={loginAsOpen}
                    onOpenChange={setLoginAsOpen}
                    currentUserId={auth.user?.id}
                />
            )}
        </>
    );
}
