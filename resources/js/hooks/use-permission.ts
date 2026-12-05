import { usePage } from '@inertiajs/react';
import type { AccessRole, Auth } from '@/types';

export function usePermission() {
    const { auth } = usePage<{ auth: Auth }>().props;
    const access = auth.access;
    const permissions = access?.permissions ?? [];

    const can = (permission: string): boolean => {
        if (access?.role === 'superadmin') {
            return true;
        }

        return permissions.includes(permission);
    };

    const hasRole = (...roles: AccessRole[]): boolean => {
        if (!access) {
            return false;
        }

        return roles.includes(access.role);
    };

    return {
        access,
        role: access?.role ?? null,
        roleLabel: access?.role_label ?? '',
        schoolId: access?.school_id ?? null,
        schoolName: access?.school_name ?? null,
        can,
        hasRole,
    };
}
