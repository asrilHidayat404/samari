<?php

namespace App\Enums;

enum Permission: string
{
    case DASHBOARD_VIEW = 'dashboard.view';
    case DASHBOARD_MATRIX = 'dashboard.matrix';

    case USERS_MANAGE = 'users.manage';

    case SCHOOLS_VIEW = 'schools.view';
    case SCHOOLS_CREATE = 'schools.create';
    case SCHOOLS_UPDATE = 'schools.update';
    case SCHOOLS_DELETE = 'schools.delete';
    case SCHOOLS_ASSIGN_HEADMASTER = 'schools.assign_headmaster';

    case CLASSES_VIEW = 'classes.view';
    case CLASSES_MANAGE = 'classes.manage';
    case CLASSES_ASSIGN_HOMEROOM = 'classes.assign_homeroom';

    case TEACHERS_VIEW = 'teachers.view';
    case TEACHERS_MANAGE = 'teachers.manage';
    case TEACHERS_IMPORT = 'teachers.import';

    case STUDENTS_VIEW = 'students.view';
    case STUDENTS_MANAGE = 'students.manage';
    case STUDENTS_IMPORT = 'students.import';

    case STAFF_VIEW = 'staff.view';
    case STAFF_MANAGE = 'staff.manage';
    case STAFF_IMPORT = 'staff.import';

    case PARENTS_VIEW = 'parents.view';
    case PARENTS_MANAGE = 'parents.manage';

    case SUBJECTS_VIEW = 'subjects.view';
    case SUBJECTS_MANAGE = 'subjects.manage';

    case SCHEDULES_VIEW = 'schedules.view';
    case SCHEDULES_MANAGE = 'schedules.manage';

    case ATTENDANCE_VIEW = 'attendance.view';
    case ATTENDANCE_MANAGE = 'attendance.manage';

    case ACADEMIC_YEARS_MANAGE = 'academic_years.manage';
    case ROOMS_MANAGE = 'rooms.manage';
    case ADMISSIONS_MANAGE = 'admissions.manage';
    case LETTERS_MANAGE = 'letters.manage';
    case FINANCE_MANAGE = 'finance.manage';

    case STUDENT_PORTAL_VIEW = 'student_portal.view';
}
