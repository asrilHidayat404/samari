<?php

namespace App\Enums;

enum UserRole: string
{
    case SUPERADMIN = 'superadmin';
    case HEADMASTER = 'headmaster';
    case TEACHER = 'teacher';
    case STAFF = 'staff';
    case STUDENT = 'student';
    case STUDENT_PARENT = 'student_parent';

    public function label(): string
    {
        return match ($this) {
            self::SUPERADMIN => 'Superadmin Yayasan',
            self::HEADMASTER => 'Kepala Madrasah',
            self::TEACHER => 'Guru / Pendidik',
            self::STAFF => 'Staff / Tendik',
            self::STUDENT => 'Murid',
            self::STUDENT_PARENT => 'Wali Murid',
        };
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    public static function options(): array
    {
        return array_map(
            fn (self $role): array => [
                'value' => $role->value,
                'label' => $role->label(),
            ],
            self::cases(),
        );
    }
}
