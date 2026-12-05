export function schoolLevelBadgeClass(level: string): string {
    switch (level.toUpperCase()) {
        case 'RA':
            return 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300';
        case 'MI':
            return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300';
        case 'MTS':
            return 'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300';
        case 'MA':
            return 'border-violet-500/30 bg-violet-500/12 text-violet-700 dark:border-violet-400/30 dark:bg-violet-500/15 dark:text-violet-300';
        default:
            return 'border-slate-500/25 bg-slate-500/10 text-slate-700 dark:text-slate-300';
    }
}

export function employmentBadgeClass(status: string): string {
    switch (status) {
        case 'PNS':
            return 'border-indigo-500/30 bg-indigo-500/12 text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-500/15 dark:text-indigo-300';
        case 'PPPK':
            return 'border-teal-500/30 bg-teal-500/12 text-teal-700 dark:border-teal-400/30 dark:bg-teal-500/15 dark:text-teal-300';
        case 'GTY':
            return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300';
        case 'Honorer':
            return 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300';
        default:
            return 'border-border bg-muted text-muted-foreground';
    }
}

export function statusBadgeClass(status: string): string {
    switch (status) {
        case 'Aktif':
            return 'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/20 dark:text-emerald-300';
        case 'Cuti':
            return 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/20 dark:text-amber-300';
        case 'Lulus':
            return 'border-sky-500/30 bg-sky-500/15 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/20 dark:text-sky-300';
        case 'Pindah':
        case 'Nonaktif':
            return 'border-rose-500/30 bg-rose-500/15 text-rose-700 dark:border-rose-400/30 dark:bg-rose-500/20 dark:text-rose-300';
        default:
            return 'border-border bg-secondary text-secondary-foreground';
    }
}

export function genderBadgeClass(gender: string): string {
    return gender === 'L'
        ? 'border-sky-500/30 bg-sky-500/12 text-sky-700 dark:border-sky-400/30 dark:bg-sky-500/15 dark:text-sky-300'
        : 'border-pink-500/30 bg-pink-500/12 text-pink-700 dark:border-pink-400/30 dark:bg-pink-500/15 dark:text-pink-300';
}

export function structuralRoleBadgeClass(role: string): string {
    if (role.toLowerCase().includes('kepala')) {
        return 'border-amber-500/30 bg-amber-500/15 text-amber-800 dark:border-amber-400/30 dark:bg-amber-500/20 dark:text-amber-300';
    }

    return 'border-teal-500/30 bg-teal-500/12 text-teal-700 dark:border-teal-400/30 dark:bg-teal-500/15 dark:text-teal-300';
}

export function capacityBadgeClass(count: number, capacity: number): string {
    if (capacity > 0 && count >= capacity) {
        return 'border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300';
    }
    if (capacity > 0 && count / capacity >= 0.8) {
        return 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300';
    }

    return 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
}
