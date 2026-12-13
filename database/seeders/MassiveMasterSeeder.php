<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class MassiveMasterSeeder extends Seeder
{
    private int $count;

    private int $chunk = 2000;

    private string $now;

    /** @var array<int, string> */
    private array $firstNames = [
        'Ahmad', 'Budi', 'Citra', 'Dewi', 'Eko', 'Fitri', 'Galih', 'Hana', 'Ilham', 'Joko',
        'Kartika', 'Lestari', 'Made', 'Nadia', 'Oscar', 'Putri', 'Rizki', 'Sari', 'Taufik', 'Umi',
        'Vina', 'Wulan', 'Yoga', 'Zahra', 'Andi', 'Bambang', 'Cahya', 'Dian', 'Eka', 'Fajar',
        'Gita', 'Hadi', 'Indah', 'Jaya', 'Kirana', 'Lukman', 'Mega', 'Nugroho', 'Okta', 'Puspita',
    ];

    /** @var array<int, string> */
    private array $lastNames = [
        'Saputra', 'Pratama', 'Nugroho', 'Wulandari', 'Setiawan', 'Hidayat', 'Ramadhan', 'Fauzi',
        'Handayani', 'Purnama', 'Siregar', 'Nasution', 'Lubis', 'Harahap', 'Pane', 'Dalimunthe',
        'Siregar', 'Oktavia', 'Maharani', 'Anggraini', 'Pangestu', 'Sulistyo', 'Bakhtiar', 'Azizah',
        'Maulana', 'Firmansyah', 'Kusuma', 'Rahmawati', 'Permadi', 'Santoso', 'Utomo', 'Wicaksono',
    ];

    public function run(): void
    {
        $this->count = (int) env('MASSIVE_COUNT', 200000);
        $this->now = now()->toDateTimeString();

        DB::statement('SET FOREIGN_KEY_CHECKS=0');

        try {
            if (! $this->alreadyDone('schools', 'nsm', 'PERFNSM%')) {
                $this->seedSchools();
            } else {
                $this->log('schools: skip (already seeded)');
            }
            $schoolIds = DB::table('schools')->pluck('id')->all();

            if (! $this->alreadyDone('school_classes', 'code', 'PERFCLS%')) {
                $this->seedClasses($schoolIds);
            } else {
                $this->log('school_classes: skip (already seeded)');
            }
            $classIds = DB::table('school_classes')->pluck('id')->all();

            if (! $this->alreadyDone('subjects', 'code', 'PERFSUBJ%')) {
                $this->seedSubjects($schoolIds);
            } else {
                $this->log('subjects: skip (already seeded)');
            }

            if (! $this->alreadyDone('academic_years', 'code', 'PERFAY%')) {
                $this->seedAcademicYears();
            } else {
                $this->log('academic_years: skip (already seeded)');
            }

            if (! $this->alreadyDone('users', 'email', '%@perftest.local')) {
                $this->seedUsers($schoolIds);
            } else {
                $this->log('users: skip (already seeded)');
            }

            if (! $this->alreadyDone('teachers', 'nip_nuptk', 'PERFNIP%')) {
                $this->seedTeachers($schoolIds);
            } else {
                $this->log('teachers: skip (already seeded)');
            }

            if (! $this->alreadyDone('staff_members', 'employee_code', 'PERFSTF%')) {
                $this->seedStaff($schoolIds);
            } else {
                $this->log('staff_members: skip (already seeded)');
            }

            if (! $this->alreadyDone('students', 'nis', 'PERFNIS%')) {
                $this->seedStudents($schoolIds, $classIds);
            } else {
                $this->log('students: skip (already seeded)');
            }

            if (! $this->alreadyDone('student_parents', 'nik', 'PERFPNIK%')) {
                $this->seedStudentParents();
            } else {
                $this->log('student_parents: skip (already seeded)');
            }
        } finally {
            DB::statement('SET FOREIGN_KEY_CHECKS=1');
        }
    }

    private function alreadyDone(string $table, string $column, string $like): bool
    {
        return DB::table($table)->where($column, 'like', $like)->count() >= $this->count;
    }

    private function log(string $message): void
    {
        if ($this->command !== null) {
            $this->command->info($message);
        }
    }

    private function pick(array $options): mixed
    {
        return $options[array_rand($options)];
    }

    private function personName(): string
    {
        return $this->pick($this->firstNames).' '.$this->pick($this->lastNames);
    }

    private function phone(): string
    {
        return '08'.random_int(100000000, 999999999);
    }

    private function pad(int $i, int $length = 7): string
    {
        return str_pad((string) $i, $length, '0', STR_PAD_LEFT);
    }

    /**
     * @param  callable(int): array<string, mixed>  $factory
     */
    private function bulkInsert(string $table, callable $factory, string $label): void
    {
        $start = microtime(true);
        $buffer = [];

        for ($i = 1; $i <= $this->count; $i++) {
            $buffer[] = $factory($i);

            if (count($buffer) >= $this->chunk) {
                DB::table($table)->insert($buffer);
                $buffer = [];
            }
        }

        if ($buffer !== []) {
            DB::table($table)->insert($buffer);
        }

        $elapsed = round(microtime(true) - $start, 1);
        $this->log("{$label}: {$this->count} rows in {$elapsed}s");
    }

    /**
     * @param  array<int, int>  $schoolIds
     */
    private function seedSchools(): void
    {
        $levels = ['RA', 'MI', 'MTs', 'MA', 'Diniyah'];

        $this->bulkInsert('schools', function (int $i) use ($levels): array {
            return [
                'nsm' => 'PERFNSM'.$this->pad($i, 6),
                'npsn' => 'PERFNPSN'.$this->pad($i, 6),
                'name' => 'Madrasah PERFTEST '.$i,
                'level' => $this->pick($levels),
                'headmaster_teacher_id' => null,
                'phone' => $this->phone(),
                'email' => "madrasah{$i}@perftest.local",
                'address' => 'Jl. PERFTEST No. '.$i,
                'status' => $this->pick(['Aktif', 'Aktif', 'Aktif', 'Nonaktif']),
                'created_at' => $this->now,
                'updated_at' => $this->now,
            ];
        }, 'schools');
    }

    /**
     * @param  array<int, int>  $schoolIds
     */
    private function seedClasses(array $schoolIds): void
    {
        $grades = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

        $this->bulkInsert('school_classes', function (int $i) use ($schoolIds, $grades): array {
            return [
                'school_id' => $this->pick($schoolIds),
                'teacher_id' => null,
                'code' => 'PERFCLS'.$this->pad($i),
                'name' => 'Kelas PERFTEST '.$i,
                'grade_level' => $this->pick($grades),
                'academic_year' => '2026/2027',
                'capacity' => random_int(20, 40),
                'created_at' => $this->now,
                'updated_at' => $this->now,
            ];
        }, 'school_classes');
    }

    /**
     * @param  array<int, int>  $schoolIds
     */
    private function seedSubjects(array $schoolIds): void
    {
        $names = [
            'Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'IPA', 'IPS', 'PAI',
            'Bahasa Arab', 'Fiqih', 'Aqidah Akhlak', 'Sejarah Kebudayaan Islam',
            'Penjaskes', 'Seni Budaya', 'Informatika', 'Matematika Peminatan',
        ];
        $categories = ['Wajib', 'Peminatan', 'Muatan Lokal'];

        $this->bulkInsert('subjects', function (int $i) use ($schoolIds, $names, $categories): array {
            return [
                'school_id' => $this->pick($schoolIds),
                'code' => 'PERFSUBJ'.$this->pad($i),
                'name' => $this->pick($names),
                'category' => $this->pick($categories),
                'grade_levels' => $this->pick(['1,2,3', '4,5,6', '7,8,9', '10,11,12', '1,2,3,4,5,6']),
                'kkm' => random_int(70, 90),
                'hours_per_week' => random_int(2, 6),
                'status' => $this->pick(['Aktif', 'Aktif', 'Aktif', 'Nonaktif']),
                'created_at' => $this->now,
                'updated_at' => $this->now,
            ];
        }, 'subjects');
    }

    private function seedAcademicYears(): void
    {
        $this->bulkInsert('academic_years', function (int $i): array {
            return [
                'code' => 'PERFAY'.$this->pad($i, 6),
                'name' => 'Tahun Ajaran PERFTEST '.$i,
                'semester' => $this->pick(['Ganjil', 'Genap']),
                'start_date' => '2026-07-01',
                'end_date' => '2027-06-30',
                'curriculum' => $this->pick(['K13', 'Merdeka', 'Kurikulum Madrasah']),
                'status' => $this->pick(['Aktif', 'Akan Datang', 'Selesai']),
                'created_at' => $this->now,
                'updated_at' => $this->now,
            ];
        }, 'academic_years');
    }

    /**
     * @param  array<int, int>  $schoolIds
     */
    private function seedUsers(array $schoolIds): void
    {
        $password = Hash::make('password');
        $roles = ['teacher', 'teacher', 'teacher', 'staff', 'student', 'student_parent', 'headmaster'];

        $this->bulkInsert('users', function (int $i) use ($password, $roles, $schoolIds): array {
            $role = $this->pick($roles);

            return [
                'name' => $this->personName(),
                'email' => "user{$i}@perftest.local",
                'role' => $role,
                'school_id' => $this->pick($schoolIds),
                'email_verified_at' => $this->now,
                'password' => $password,
                'created_at' => $this->now,
                'updated_at' => $this->now,
            ];
        }, 'users');
    }

    /**
     * @param  array<int, int>  $schoolIds
     */
    private function seedTeachers(array $schoolIds): void
    {
        $specialties = ['Matematika', 'Bahasa Indonesia', 'IPA', 'Bahasa Inggris', 'PAI', 'Bahasa Arab', 'IPS', 'Informatika'];

        $this->bulkInsert('teachers', function (int $i) use ($schoolIds, $specialties): array {
            return [
                'school_id' => $this->pick($schoolIds),
                'user_id' => null,
                'nip_nuptk' => 'PERFNIP'.$this->pad($i, 6),
                'name' => $this->personName(),
                'gender' => $this->pick(['L', 'P']),
                'subject_specialty' => $this->pick($specialties),
                'employment_status' => $this->pick(['PNS', 'PPPK', 'GTY', 'Honorer']),
                'phone' => $this->phone(),
                'email' => "guru{$i}@perftest.local",
                'status' => $this->pick(['Aktif', 'Aktif', 'Aktif', 'Cuti', 'Nonaktif']),
                'deleted_at' => null,
                'created_at' => $this->now,
                'updated_at' => $this->now,
            ];
        }, 'teachers');
    }

    /**
     * @param  array<int, int>  $schoolIds
     */
    private function seedStaff(array $schoolIds): void
    {
        $titles = ['Tata Usaha', 'Bendahara', 'Operator EMIS', 'Petugas Perpustakaan', 'Satpam', 'Cleaning Service', 'Admin'];

        $this->bulkInsert('staff_members', function (int $i) use ($schoolIds, $titles): array {
            return [
                'school_id' => $this->pick($schoolIds),
                'user_id' => null,
                'employee_code' => 'PERFSTF'.$this->pad($i, 6),
                'name' => $this->personName(),
                'gender' => $this->pick(['L', 'P']),
                'role_title' => $this->pick($titles),
                'employment_status' => $this->pick(['PNS', 'PPPK', 'GTY', 'Honorer']),
                'phone' => $this->phone(),
                'email' => "staff{$i}@perftest.local",
                'status' => $this->pick(['Aktif', 'Aktif', 'Aktif', 'Cuti', 'Nonaktif']),
                'deleted_at' => null,
                'created_at' => $this->now,
                'updated_at' => $this->now,
            ];
        }, 'staff_members');
    }

    /**
     * @param  array<int, int>  $schoolIds
     * @param  array<int, int>  $classIds
     */
    private function seedStudents(array $schoolIds, array $classIds): void
    {
        $this->bulkInsert('students', function (int $i) use ($schoolIds, $classIds): array {
            $year = random_int(2020, 2026);
            $birthYear = $year - random_int(5, 7);

            return [
                'school_id' => $this->pick($schoolIds),
                'school_class_id' => $this->pick($classIds),
                'user_id' => null,
                'nis' => 'PERFNIS'.$this->pad($i),
                'nisn' => 'PERFNISN'.$this->pad($i),
                'nik' => 'PERFNIK'.$this->pad($i),
                'name' => $this->personName(),
                'gender' => $this->pick(['L', 'P']),
                'birth_place' => $this->pick(['Jakarta', 'Bandung', 'Surabaya', 'Semarang', 'Yogyakarta', 'Medan']),
                'birth_date' => $birthYear.'-'.str_pad((string) random_int(1, 12), 2, '0', STR_PAD_LEFT).'-'.str_pad((string) random_int(1, 28), 2, '0', STR_PAD_LEFT),
                'entry_year' => (string) $year,
                'address' => 'Jl. PERFTEST No. '.$i,
                'status' => $this->pick(['Aktif', 'Aktif', 'Aktif', 'Cuti', 'Pindah', 'Lulus']),
                'deleted_at' => null,
                'created_at' => $this->now,
                'updated_at' => $this->now,
            ];
        }, 'students');
    }

    private function seedStudentParents(): void
    {
        $occupations = ['Wiraswasta', 'PNS', 'Petani', 'Guru', 'Buruh', 'Pedagang', 'Karyawan Swasta'];

        $this->bulkInsert('student_parents', function (int $i) use ($occupations): array {
            return [
                'user_id' => null,
                'nik' => 'PERFPNIK'.$this->pad($i, 6),
                'name' => $this->personName(),
                'gender' => $this->pick(['L', 'P']),
                'occupation' => $this->pick($occupations),
                'phone' => $this->phone(),
                'email' => "wali{$i}@perftest.local",
                'address' => 'Jl. PERFTEST No. '.$i,
                'deleted_at' => null,
                'created_at' => $this->now,
                'updated_at' => $this->now,
            ];
        }, 'student_parents');
    }
}
