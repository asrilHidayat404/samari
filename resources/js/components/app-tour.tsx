import { usePage } from '@inertiajs/react';
import { driver } from 'driver.js';
import type { DriveStep } from 'driver.js';
import 'driver.js/dist/driver.css';
import { useEffect, useRef } from 'react';
import '@/components/app-tour.css';
import type { Auth } from '@/types';

const TOUR_STORAGE_PREFIX = 'samari:app-tour:v1';

function tourStorageKey(userId: number | null): string {
    return `${TOUR_STORAGE_PREFIX}:user:${userId ?? 'guest'}`;
}

export function hasSeenAppTour(userId: number | null): boolean {
    try {
        return window.localStorage.getItem(tourStorageKey(userId)) === '1';
    } catch {
        return true;
    }
}

function markAppTourSeen(userId: number | null): void {
    try {
        window.localStorage.setItem(tourStorageKey(userId), '1');
    } catch {
        // Storage unavailable (e.g. private browsing); the tour simply will not persist.
    }
}

function isElementVisible(selector: string): boolean {
    const element = document.querySelector(selector);

    if (!element) {
        return false;
    }

    const rect = element.getBoundingClientRect();

    return (
        rect.width > 0 &&
        rect.height > 0 &&
        rect.right > 0 &&
        rect.left < window.innerWidth
    );
}

type TourStepDefinition = {
    selector?: string;
    title: string;
    description: string;
    side?: 'top' | 'right' | 'bottom' | 'left';
    align?: 'start' | 'center' | 'end';
};

const TOUR_STEPS: TourStepDefinition[] = [
    {
        title: 'Selamat datang di SAMARI',
        description:
            'Sistem Administrasi Madrasah terintegrasi untuk mengelola data madrasah, akademik, dan administrasi. Luangkan waktu sebentar — tur singkat ini akan mengenalkan fitur-fitur utamanya.',
        align: 'center',
    },
    {
        selector: '[data-tour="app-sidebar"]',
        title: 'Navigasi utama',
        description:
            'Semua modul tersedia di sidebar ini. Klik untuk berpindah halaman; sidebar juga bisa diciutkan menjadi ikon lewat tombol di header.',
        side: 'right',
    },
    {
        selector: '[data-tour="nav-master"]',
        title: 'Data Master',
        description:
            'Kelola madrasah, kelas, staff, guru, murid, wali murid, tahun ajaran, mata pelajaran, ruangan, dan manajemen role. Tabel-tabel ini juga mendukung import dan export massal Excel/CSV.',
        side: 'right',
    },
    {
        selector: '[data-tour="nav-academic"]',
        title: 'Akademik',
        description:
            'Jadwal pelajaran dikelola per hari dan per kelas, lengkap dengan penugasan guru untuk setiap kombinasi kelas dan mata pelajaran.',
        side: 'right',
    },
    {
        selector: '[data-tour="nav-administration"]',
        title: 'Administrasi sekolah',
        description:
            'Pendaftaran peserta didik baru (PPDB), persuratan, keuangan dan SPP, serta presensi dan izin — semuanya terkelola dari sini.',
        side: 'right',
    },
    {
        selector: '[data-tour="app-header-actions"]',
        title: 'Tampilan & akun',
        description:
            'Di kanan atas ada pengalih tema terang/gelap dan menu akun Anda.',
        side: 'bottom',
        align: 'end',
    },
    {
        selector: '[data-tour="user-menu"]',
        title: 'Menu akun',
        description:
            'Profil Anda, role, madrasah, tahun ajaran aktif, pengaturan akun, dan logout tersedia di menu ini. Admin juga dapat menggunakan fitur Login As dari sini.',
        side: 'bottom',
        align: 'end',
    },
    {
        title: 'Tur selesai',
        description:
            'Itulah gambaran singkat SAMARI. Jelajahi setiap menu untuk mulai bekerja — dan Anda dapat memutar ulang tur ini kapan saja lewat tombol "Putar Tur" di bagian bawah sidebar.',
        align: 'center',
    },
];

export function startAppTour(userId: number | null = null): void {
    if (typeof window === 'undefined') {
        return;
    }

    const steps: DriveStep[] = TOUR_STEPS.filter(
        (step) => !step.selector || isElementVisible(step.selector),
    ).map((step) => ({
        ...(step.selector ? { element: step.selector } : {}),
        popover: {
            title: step.title,
            description: step.description,
            side: step.side ?? 'right',
            align: step.align ?? 'start',
        },
    }));

    const tour = driver({
        steps,
        showProgress: true,
        allowClose: true,
        nextBtnText: 'Lanjut',
        prevBtnText: 'Kembali',
        doneBtnText: 'Selesai',
        popoverClass: 'samari-tour-popover',
        onDestroyed: () => {
            markAppTourSeen(userId);
        },
    });

    tour.drive();
}

export function AppTour() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const userId = auth?.user?.id ?? null;
    const startedRef = useRef(false);

    useEffect(() => {
        if (startedRef.current || hasSeenAppTour(userId)) {
            return;
        }

        const timer = window.setTimeout(() => {
            startedRef.current = true;
            startAppTour(userId);
        }, 800);

        return () => window.clearTimeout(timer);
    }, [userId]);

    return null;
}
