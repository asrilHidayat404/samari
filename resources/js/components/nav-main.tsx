import { Link } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import type { NavGroup, NavItem } from '@/types';

export function NavMain({
    items = [],
    groups = [],
}: {
    items?: NavItem[];
    groups?: NavGroup[];
}) {
    const { isCurrentOrParentUrl, isCurrentUrl } = useCurrentUrl();

    const resolvedGroups: NavGroup[] =
        groups.length > 0 ? groups : [{ label: 'Platform', items }];

    return (
        <>
            {resolvedGroups.map((group) => (
                <SidebarGroup
                    key={group.label}
                    className="px-2 py-1"
                    data-tour={group.tourId ? `nav-${group.tourId}` : undefined}
                >
                    <SidebarGroupLabel className="text-[11px] font-semibold tracking-wider text-emerald-700/75 uppercase dark:text-emerald-400/75">
                        {group.label}
                    </SidebarGroupLabel>
                    <SidebarMenu>
                        {group.items.map((item) => {
                            const active =
                                !item.disabled && item.href
                                    ? item.href === '/dashboard'
                                        ? isCurrentUrl(item.href)
                                        : isCurrentOrParentUrl(item.href)
                                    : false;

                            return (
                                <SidebarMenuItem key={item.title}>
                                    {item.disabled ? (
                                        <SidebarMenuButton
                                            disabled
                                            aria-disabled="true"
                                            tooltip={{
                                                children: `${item.title} — segera hadir`,
                                            }}
                                            className="cursor-not-allowed"
                                        >
                                            {item.icon && <item.icon />}
                                            <span>{item.title}</span>
                                        </SidebarMenuButton>
                                    ) : (
                                        <SidebarMenuButton
                                            asChild
                                            isActive={active}
                                            tooltip={{ children: item.title }}
                                            className="transition-colors hover:bg-emerald-500/10 hover:text-emerald-800 data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:shadow-xs dark:hover:text-emerald-300"
                                        >
                                            <Link href={item.href} prefetch>
                                                {item.icon && <item.icon />}
                                                <span>{item.title}</span>
                                            </Link>
                                        </SidebarMenuButton>
                                    )}
                                    {item.badge && (
                                        <SidebarMenuBadge
                                            className={
                                                item.badge === 'Next'
                                                    ? 'bg-sky-500/15 text-[10px] font-semibold text-sky-700 dark:bg-sky-500/20 dark:text-sky-300'
                                                    : 'bg-emerald-500/15 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                                            }
                                        >
                                            {item.badge}
                                        </SidebarMenuBadge>
                                    )}
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </>
    );
}
