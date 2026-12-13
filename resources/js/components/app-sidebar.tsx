import { Link, usePage } from '@inertiajs/react';
import {
    BarChart3,
    Bell,
    BookOpen,
    Briefcase,
    Building2,
    Bus,
    CalendarClock,
    CalendarDays,
    CalendarRange,
    ClipboardCheck,
    ClipboardList,
    Compass,
    DoorOpen,
    FileText,
    GraduationCap,
    LayoutGrid,
    Library,
    Monitor,
    Package,
    School,
    ShieldCheck,
    Trophy,
    User,
    UserCheck,
    UserCog,
    UserPlus,
    Users,
    Wallet,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { startAppTour } from '@/components/app-tour';
import { NavMain } from '@/components/nav-main';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { usePermission } from '@/hooks/use-permission';
import { dashboard } from '@/routes';
import type { Auth, NavGroup } from '@/types';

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
        tourId: 'master',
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
        tourId: 'academic',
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
        tourId: 'administration',
        items: [
            {
                title: 'Pendaftaran',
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
    {
        label: 'Pengembangan Berikutnya',
        items: [
            {
                title: 'Nilai & Rapor',
                icon: ClipboardList,
                href: '#',
                badge: 'Next',
                disabled: true,
            },
            {
                title: 'Kalender & Agenda',
                icon: CalendarDays,
                href: '#',
                badge: 'Next',
                disabled: true,
            },
            {
                title: 'LMS & E-Learning',
                icon: Monitor,
                href: '#',
                badge: 'Next',
                disabled: true,
            },
            {
                title: 'Perpustakaan',
                icon: Library,
                href: '#',
                badge: 'Next',
                disabled: true,
            },
            {
                title: 'Ekstrakurikuler & Prestasi',
                icon: Trophy,
                href: '#',
                badge: 'Next',
                disabled: true,
            },
            {
                title: 'Inventaris & Aset',
                icon: Package,
                href: '#',
                badge: 'Next',
                disabled: true,
            },
            {
                title: 'Transportasi',
                icon: Bus,
                href: '#',
                badge: 'Next',
                disabled: true,
            },
            {
                title: 'Notifikasi & Pengumuman',
                icon: Bell,
                href: '#',
                badge: 'Next',
                disabled: true,
            },
            {
                title: 'Laporan & Analitik',
                icon: BarChart3,
                href: '#',
                badge: 'Next',
                disabled: true,
            },
        ],
    },
];

export function AppSidebar() {
    const { can, hasRole } = usePermission();
    const { auth } = usePage<{ auth: Auth }>().props;
    const isStudent = hasRole('student');

    const visibleGroups = navGroups
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => {
                // Keep Portal Murid hidden for admin/staff unless actually student
                if (item.permission === 'student_portal.view' && !isStudent) {
                    return false;
                }
                // Roadmap (disabled) menus are for staff/admin only
                if (item.disabled && isStudent) {
                    return false;
                }
                return !item.permission || can(item.permission);
            }),
        }))
        .filter((group) => group.items.length > 0);

    return (
        <Sidebar collapsible="icon" variant="floating">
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

            <SidebarContent className="overflow-hidden" data-tour="app-sidebar">
                <ScrollArea className="h-full">
                    <NavMain groups={visibleGroups} />
                </ScrollArea>
            </SidebarContent>

            <SidebarFooter>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            tooltip={{ children: 'Putar Tur Aplikasi' }}
                            data-tour="tour-replay"
                            onClick={() => startAppTour(auth.user?.id ?? null)}
                        >
                            <Compass />
                            <span>Putar Tur</span>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarFooter>
        </Sidebar>
    );
}
