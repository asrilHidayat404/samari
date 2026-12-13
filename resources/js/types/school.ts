export type SchoolOption = {
    id: number;
    name: string;
    level: string;
};

export type AssignableTeacher = {
    id: number;
    school_id: number;
    school_name: string;
    school_level: string;
    nip_nuptk: string | null;
    name: string;
    subject_specialty: string;
    headmaster_school_id: number | null;
    headmaster_school_name: string | null;
    homeroom_class_id: number | null;
    homeroom_class_name: string | null;
    homeroom_academic_year: string | null;
};

export type SchoolItem = {
    id: number;
    nsm: string;
    npsn: string | null;
    name: string;
    level: 'RA' | 'MI' | 'MTs' | 'MA' | 'Diniyah';
    headmaster_teacher_id: number | null;
    headmaster_name: string | null;
    phone: string;
    email: string | null;
    address: string;
    status: 'Aktif' | 'Nonaktif';
    classes_count: number;
    teachers_count: number;
    staff_members_count: number;
    students_count: number;
};

export type SchoolClassItem = {
    id: number;
    school_id: number;
    school_name: string;
    school_level: string;
    teacher_id: number | null;
    teacher_name: string | null;
    code: string;
    name: string;
    grade_level: string;
    academic_year: string;
    capacity: number;
    students_count: number;
};

export type SchoolClassOption = {
    id: number;
    school_id: number;
    name: string;
    grade_level: string;
};

export type StaffMemberItem = {
    id: number;
    school_id: number;
    school_name: string;
    employee_code: string;
    name: string;
    gender: 'L' | 'P';
    role_title: string;
    employment_status: 'PNS' | 'PPPK' | 'GTY' | 'Honorer';
    phone: string;
    email: string | null;
    status: 'Aktif' | 'Cuti' | 'Nonaktif';
};

export type TeacherItem = {
    id: number;
    school_id: number;
    school_name: string;
    nip_nuptk: string | null;
    name: string;
    gender: 'L' | 'P';
    subject_specialty: string;
    employment_status: 'PNS' | 'PPPK' | 'GTY' | 'Honorer';
    phone: string;
    email: string | null;
    status: 'Aktif' | 'Cuti' | 'Nonaktif';
    structural_role: string | null;
};

export type StudentParentLink = {
    student_parent_id: number;
    name: string;
    phone: string;
    relationship: 'Ayah' | 'Ibu' | 'Wali';
    is_primary: boolean;
};

export type StudentItem = {
    id: number;
    school_id: number;
    school_name: string;
    school_class_id: number | null;
    class_name: string;
    nis: string;
    nisn: string | null;
    nik: string | null;
    name: string;
    gender: 'L' | 'P';
    birth_place: string | null;
    birth_date: string | null;
    entry_year: string;
    address: string | null;
    status: 'Aktif' | 'Cuti' | 'Pindah' | 'Lulus';
    parent_links: StudentParentLink[];
};

export type StudentParentOption = {
    id: number;
    name: string;
    phone: string;
    nik: string | null;
};

export type StudentOption = {
    id: number;
    nis: string;
    name: string;
    school_name: string;
    class_name: string;
};

export type ParentStudentLink = {
    student_id: number;
    nis: string;
    name: string;
    school_name: string;
    class_name: string;
    relationship: 'Ayah' | 'Ibu' | 'Wali';
    is_primary: boolean;
};

export type StudentParentItem = {
    id: number;
    nik: string | null;
    name: string;
    gender: 'L' | 'P';
    occupation: string | null;
    phone: string;
    email: string | null;
    address: string | null;
    student_links: ParentStudentLink[];
};

export type ImportLogItem = {
    id: number;
    type: 'teachers' | 'staff_members' | 'students';
    file_name: string;
    status:
        | 'queued'
        | 'processing'
        | 'completed'
        | 'completed_with_errors'
        | 'failed'
        | 'cancelled';
    total_rows: number;
    success_rows: number;
    failed_rows: number;
    error_file_url: string | null;
    error_file_name: string | null;
    original_file_url: string | null;
    original_file_name: string | null;
    created_at: string;
    finished_at: string | null;
};

export type ExportType =
    | 'teachers'
    | 'staff_members'
    | 'students'
    | 'classes'
    | 'schools'
    | 'subjects'
    | 'users'
    | 'academic_years'
    | 'student_parents';

export type ExportLogItem = {
    id: number;
    type: string;
    format: 'csv' | 'xlsx';
    file_name: string;
    status: 'queued' | 'processing' | 'completed' | 'failed' | 'cancelled';
    total_rows: number;
    success_rows: number;
    failed_rows: number;
    filters: Record<string, string | number> | null;
    filters_summary: string;
    download_url: string | null;
    download_name: string | null;
    created_at: string;
    finished_at: string | null;
};

export type TablePagination = {
    current_page: number;
    per_page: number;
    total: number;
    last_page: number;
    from: number | null;
    to: number | null;
};

export type TableState = {
    search?: string;
    sort?: string;
    direction?: string;
    per_page?: number;
    [key: string]: string | number | undefined;
};
