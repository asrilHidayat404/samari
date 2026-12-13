import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';

type PageHeaderProps = {
    title: string;
    description: string;
    badge?: string;
    actions?: ReactNode;
};

export function PageHeader({
    title,
    description,
    badge,
    actions,
}: PageHeaderProps) {
    return (
        <div className="flex flex-col gap-3 rounded-xl border border-border/80 bg-gradient-to-r from-emerald-500/[0.06] via-card to-sky-500/[0.04] p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between md:px-5">
            <div className="min-w-0 space-y-1 border-l-4 border-l-[#1e9e44] pl-3.5">
                <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">
                        {title}
                    </h1>
                    {badge && (
                        <Badge
                            variant="outline"
                            className="border-emerald-500/30 bg-emerald-500/12 font-medium text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                        >
                            {badge}
                        </Badge>
                    )}
                </div>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            {actions && (
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:flex-nowrap [&>*]:w-full [&>*]:shrink-0 sm:[&>*]:w-auto">
                    {actions}
                </div>
            )}
        </div>
    );
}
