import { Link } from '@inertiajs/react';
import {
    BookOpen,
    Briefcase,
    Building2,
    CalendarClock,
    CalendarRange,
    ClipboardCheck,
    DoorOpen,
    FileText,
    GraduationCap,
    LayoutGrid,
    School,
    ShieldCheck,
    User,
    UserCheck,
    UserCog,
    UserPlus,
    Users,
    Wallet,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Sidebar,
    SidebarContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { usePermission } from '@/hooks/use-permission';
import { dashboard } from '@/routes';
import type { NavGroup } from '@/types';

const navGroups: NavGroup[] = [
    {
        label: 'Ringkasan',
        items: [
            {
                title: 'Dashboard',
                href: dashboard(),
                icon: LayoutGrid,
                permission: 'dashboard.view',
            },
        ],
    },
    {
        label: 'Portal Murid',
        items: [
            {
                title: 'Data Pribadi',
                href: '/portal/profil',
                icon: User,
                permission: 'student_portal.view',
            },
            {
                title: 'Kelas & Madrasah',
                href: '/portal/kelas-madrasah',
                icon: GraduationCap,
                permission: 'student_portal.view',
            },
        ],
    },
    {
        label: 'Data Master',
        items: [
            {
                title: 'Madrasah',
                href: '/master/madrasah',
                icon: Building2,
                permission: 'schools.view',
            },
            {
                title: 'Kelas',
                href: '/master/kelas',
                icon: School,
                permission: 'classes.view',
            },
            {
                title: 'Staff',
                href: '/master/staff',
                icon: Briefcase,
                permission: 'staff.view',
            },
            {
                title: 'Guru',
                href: '/master/guru',
                icon: UserCog,
                permission: 'teachers.view',
            },
            {
                title: 'Murid',
                href: '/master/murid',
                icon: Users,
                permission: 'students.view',
            },
            {
                title: 'Wali Murid',
                href: '/master/wali-murid',
                icon: UserCheck,
                permission: 'parents.view',
            },
            {
                title: 'Tahun Ajaran',
                href: '/master/tahun-ajaran',
                icon: CalendarRange,
                permission: 'academic_years.manage',
            },
            {
                title: 'Mata Pelajaran',
                href: '/master/mata-pelajaran',
                icon: BookOpen,
                permission: 'subjects.view',
            },
            {
                title: 'Ruang & Fasilitas',
                href: '/master/ruangan',
                icon: DoorOpen,
                permission: 'rooms.manage',
            },
            {
                title: 'Manajemen Role',
                href: '/master/users',
                icon: ShieldCheck,
                permission: 'users.manage',
            },
        ],
    },
    {
        label: 'Akademik',
        items: [
            {
                title: 'Jadwal Pelajaran',
                href: '/akademik/jadwal',
                icon: CalendarClock,
                permission: 'schedules.view',
            },
        ],
    },
    {
        label: 'Administrasi Sekolah',
        items: [
            {
                title: 'PPDB / Pendaftaran',
                href: '/administrasi/ppdb',
                icon: UserPlus,
                badge: 'Baru',
                permission: 'admissions.manage',
            },
            {
                title: 'Persuratan',
                href: '/administrasi/persuratan',
                icon: FileText,
                permission: 'letters.manage',
            },
            {
                title: 'Keuangan & SPP',
                href: '/administrasi/keuangan',
                icon: Wallet,
                permission: 'finance.manage',
            },
            {
                title: 'Presensi & Izin',
                href: '/administrasi/presensi',
                icon: ClipboardCheck,
                permission: 'attendance.view',
            },
        ],
    },
];

export function AppSidebar() {
    const { can, hasRole } = usePermission();
    const isStudent = hasRole('student');

    const visibleGroups = navGroups
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => {
                // Keep Portal Murid hidden for admin/staff unless actually student
                if (item.permission === 'student_portal.view' && !isStudent) {
                    return false;
                }
                return !item.permission || can(item.permission);
            }),
        }))
        .filter((group) => group.items.length > 0);

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="overflow-hidden">
                <ScrollArea className="h-full">
                    <NavMain groups={visibleGroups} />
                </ScrollArea>
            </SidebarContent>
        </Sidebar>
    );
}
