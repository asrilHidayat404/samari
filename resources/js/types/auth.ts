export type User = {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type AccessRole =
    | 'superadmin'
    | 'headmaster'
    | 'teacher'
    | 'staff'
    | 'student'
    | 'student_parent';

export type AuthAccess = {
    role: AccessRole;
    base_role: AccessRole;
    role_label: string;
    school_id: number | null;
    school_name: string | null;
    permissions: string[];
};

export type ImpersonatingInfo = {
    id: number;
    name: string;
};

export type Auth = {
    user: User;
    access: AuthAccess | null;
    impersonating?: ImpersonatingInfo | null;
};

export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
