<?php

namespace Database\Seeders;

use App\Models\School;
use App\Models\SchoolClass;
use App\Models\StaffMember;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\Teacher;
use Illuminate\Database\Seeder;

class SchoolCoreSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        if (School::query()->exists()) {
            return;
        }

        $ra = School::create([
            'nsm' => '101232730001',
            'npsn' => '69750001',
            'name' => 'RA Raudhatul Ihsan',
            'level' => 'RA',
            'phone' => '022-7201100',
            'email' => 'ra@raudhatulihsan.sch.id',
            'address' => 'Komplek Pendidikan Raudhatul Ihsan Blok A, Bandung',
            'status' => 'Aktif',
        ]);

        $mi = School::create([
            'nsm' => '111232730002',
            'npsn' => '60708902',
            'name' => 'MI Raudhatul Ihsan',
            'level' => 'MI',
            'phone' => '022-7201101',
            'email' => 'mi@raudhatulihsan.sch.id',
            'address' => 'Komplek Pendidikan Raudhatul Ihsan Blok B, Bandung',
            'status' => 'Aktif',
        ]);

        $mts = School::create([
            'nsm' => '121232730003',
            'npsn' => '20278803',
            'name' => 'MTs Raudhatul Ihsan',
            'level' => 'MTs',
            'phone' => '022-7201102',
            'email' => 'mts@raudhatulihsan.sch.id',
            'address' => 'Komplek Pendidikan Raudhatul Ihsan Blok C, Bandung',
            'status' => 'Aktif',
        ]);

        $ma = School::create([
            'nsm' => '131232730004',
            'npsn' => '20279904',
            'name' => 'MA Raudhatul Ihsan',
            'level' => 'MA',
            'phone' => '022-7201103',
            'email' => 'ma@raudhatulihsan.sch.id',
            'address' => 'Komplek Pendidikan Raudhatul Ihsan Blok D, Bandung',
            'status' => 'Aktif',
        ]);

        StaffMember::create([
            'school_id' => $ra->id,
            'employee_code' => 'STF-RA-001',
            'name' => 'Novianti, A.Md.',
            'gender' => 'P',
            'role_title' => 'Administrasi RA',
            'employment_status' => 'GTY',
            'phone' => '0811-1000-2000',
            'email' => 'novianti@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        StaffMember::create([
            'school_id' => $mi->id,
            'employee_code' => 'STF-MI-001',
            'name' => 'Bambang Sudjatmiko, S.E.',
            'gender' => 'L',
            'role_title' => 'Kepala Tata Usaha',
            'employment_status' => 'GTY',
            'phone' => '0811-1000-2001',
            'email' => 'bambang.tu@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        StaffMember::create([
            'school_id' => $mts->id,
            'employee_code' => 'STF-MTS-001',
            'name' => 'Lina Marlina, A.Md.',
            'gender' => 'P',
            'role_title' => 'Bendahara & SPP',
            'employment_status' => 'GTY',
            'phone' => '0878-1000-2002',
            'email' => 'lina.bendahara@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        StaffMember::create([
            'school_id' => $ma->id,
            'employee_code' => 'STF-MA-001',
            'name' => 'Rendi Kurniawan, S.Kom.',
            'gender' => 'L',
            'role_title' => 'Operator EMIS & SIMPATIKA',
            'employment_status' => 'Honorer',
            'phone' => '0856-1000-2003',
            'email' => 'rendi.operator@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        // Guru RA
        $kepalaRa = Teacher::create([
            'school_id' => $ra->id,
            'nip_nuptk' => '198404102010012001',
            'name' => 'Ustadzah Fatimah Azzahra, S.Pd.AUD.',
            'gender' => 'P',
            'subject_specialty' => 'PAUD & Tahfidz Anak',
            'employment_status' => 'GTY',
            'phone' => '0812-3000-1000',
            'email' => 'fatimah@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        $guruRaTersedia = Teacher::create([
            'school_id' => $ra->id,
            'nip_nuptk' => '199307150000002002',
            'name' => 'Aisyah Permata, S.Pd.',
            'gender' => 'P',
            'subject_specialty' => 'Motorik & Akhlak',
            'employment_status' => 'Honorer',
            'phone' => '0812-3000-1009',
            'email' => 'aisyah@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        // Guru MI
        $kepalaMi = Teacher::create([
            'school_id' => $mi->id,
            'nip_nuptk' => '197908172006042002',
            'name' => 'Hj. Siti Aminah, S.Pd.I.',
            'gender' => 'P',
            'subject_specialty' => 'PAI & Kepemimpinan',
            'employment_status' => 'PNS',
            'phone' => '0812-3000-1001',
            'email' => 'aminah@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        $waliMi = Teacher::create([
            'school_id' => $mi->id,
            'nip_nuptk' => '198605122015032001',
            'name' => 'Ustadzah Nurhayati, S.Pd.I.',
            'gender' => 'P',
            'subject_specialty' => 'Tematik & Al-Quran Hadits',
            'employment_status' => 'PPPK',
            'phone' => '0812-3000-1002',
            'email' => 'nurhayati@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        // Guru MTs
        $waliMts = Teacher::create([
            'school_id' => $mts->id,
            'nip_nuptk' => '198903212019031004',
            'name' => 'Ustadz Rizki Ramadhan, S.Pd.',
            'gender' => 'L',
            'subject_specialty' => 'Matematika & IPA',
            'employment_status' => 'PNS',
            'phone' => '0813-3000-1003',
            'email' => 'rizki@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        $guruMtsTersedia = Teacher::create([
            'school_id' => $mts->id,
            'nip_nuptk' => '199211052022022001',
            'name' => 'Dewi Anggraini, S.S.',
            'gender' => 'P',
            'subject_specialty' => 'Bahasa Arab & Bahasa Inggris',
            'employment_status' => 'GTY',
            'phone' => '0815-3000-1004',
            'email' => 'dewi@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        // Guru MA
        $kepalaMa = Teacher::create([
            'school_id' => $ma->id,
            'nip_nuptk' => '197606152005011008',
            'name' => 'KH. Abdullah Mansyur, M.Ag.',
            'gender' => 'L',
            'subject_specialty' => 'Ushul Fiqih & Tafsir',
            'employment_status' => 'GTY',
            'phone' => '0821-3000-1005',
            'email' => 'abdullah@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        $guruMaTersedia = Teacher::create([
            'school_id' => $ma->id,
            'nip_nuptk' => '199402140000001012',
            'name' => 'Fajar Nugraha, S.Kom.',
            'gender' => 'L',
            'subject_specialty' => 'Informatika & Fisika',
            'employment_status' => 'GTY',
            'phone' => '0856-3000-1006',
            'email' => 'fajar@raudhatulihsan.sch.id',
            'status' => 'Aktif',
        ]);

        // Assign kepala madrasah awal (MTs sengaja dibiarkan null untuk simulasi assign)
        $ra->update(['headmaster_teacher_id' => $kepalaRa->id]);
        $mi->update(['headmaster_teacher_id' => $kepalaMi->id]);
        $ma->update(['headmaster_teacher_id' => $kepalaMa->id]);

        // Kelas per madrasah (sebagian wali kelas dibiarkan null untuk simulasi assign)
        $kelasRa = SchoolClass::create([
            'school_id' => $ra->id,
            'teacher_id' => null,
            'code' => 'RA-A',
            'name' => 'Kelompok A Al-Fajr',
            'grade_level' => 'A',
            'academic_year' => '2026/2027',
            'capacity' => 20,
        ]);

        $kelasMi = SchoolClass::create([
            'school_id' => $mi->id,
            'teacher_id' => $waliMi->id,
            'code' => '4-A',
            'name' => '4 Al-Farabi',
            'grade_level' => '4',
            'academic_year' => '2026/2027',
            'capacity' => 30,
        ]);

        $kelasMts1 = SchoolClass::create([
            'school_id' => $mts->id,
            'teacher_id' => $waliMts->id,
            'code' => 'VII-A',
            'name' => 'VII-A Ibnu Sina',
            'grade_level' => '7',
            'academic_year' => '2026/2027',
            'capacity' => 32,
        ]);

        $kelasMts2 = SchoolClass::create([
            'school_id' => $mts->id,
            'teacher_id' => null,
            'code' => 'VIII-A',
            'name' => 'VIII-A Al-Khawarizmi',
            'grade_level' => '8',
            'academic_year' => '2026/2027',
            'capacity' => 32,
        ]);

        $kelasMa = SchoolClass::create([
            'school_id' => $ma->id,
            'teacher_id' => null,
            'code' => 'X-IPA-1',
            'name' => 'X IPA 1 Al-Biruni',
            'grade_level' => '10',
            'academic_year' => '2026/2027',
            'capacity' => 34,
        ]);

        $muridRa = Student::create([
            'school_id' => $ra->id,
            'school_class_id' => $kelasRa->id,
            'nis' => '202600001',
            'nisn' => '0158450001',
            'nik' => '3273011205200001',
            'name' => 'Zakiya Humaira',
            'gender' => 'P',
            'birth_place' => 'Bandung',
            'birth_date' => '2020-05-12',
            'entry_year' => '2026',
            'address' => 'Jl. Merdeka No. 14, Bandung',
            'status' => 'Aktif',
        ]);

        $murid1 = Student::create([
            'school_id' => $mi->id,
            'school_class_id' => $kelasMi->id,
            'nis' => '202601001',
            'nisn' => '0128451001',
            'nik' => '3273011205160001',
            'name' => 'Ahmad Fauzan Pratama',
            'gender' => 'L',
            'birth_place' => 'Bandung',
            'birth_date' => '2016-05-12',
            'entry_year' => '2023',
            'address' => 'Jl. Merdeka No. 14, Bandung',
            'status' => 'Aktif',
        ]);

        $murid2 = Student::create([
            'school_id' => $mts->id,
            'school_class_id' => $kelasMts1->id,
            'nis' => '202602001',
            'nisn' => '0108451002',
            'nik' => '3273012408140002',
            'name' => 'Nadia Azzahra Pratama',
            'gender' => 'P',
            'birth_place' => 'Bandung',
            'birth_date' => '2014-08-24',
            'entry_year' => '2026',
            'address' => 'Jl. Merdeka No. 14, Bandung',
            'status' => 'Aktif',
        ]);

        $murid3 = Student::create([
            'school_id' => $mts->id,
            'school_class_id' => $kelasMts2->id,
            'nis' => '202502014',
            'nisn' => '0097342114',
            'nik' => '3273021002130005',
            'name' => 'Muhammad Rizky Aditya',
            'gender' => 'L',
            'birth_place' => 'Cimahi',
            'birth_date' => '2013-02-10',
            'entry_year' => '2025',
            'address' => 'Komplek Griya Asri Blok B4, Bandung',
            'status' => 'Aktif',
        ]);

        $murid4 = Student::create([
            'school_id' => $ma->id,
            'school_class_id' => $kelasMa->id,
            'nis' => '202603001',
            'nisn' => '0086231908',
            'nik' => '3273045509110008',
            'name' => 'Citra Dewi Lestari',
            'gender' => 'P',
            'birth_place' => 'Bandung',
            'birth_date' => '2011-09-15',
            'entry_year' => '2026',
            'address' => 'Jl. Soekarno Hatta No. 112, Bandung',
            'status' => 'Aktif',
        ]);

        $wali1 = StudentParent::create([
            'nik' => '3273010101800001',
            'name' => 'Budi Pratama',
            'gender' => 'L',
            'occupation' => 'Wiraswasta',
            'phone' => '0812-3456-7890',
            'email' => 'budi.pratama@example.com',
            'address' => 'Jl. Merdeka No. 14, Bandung',
        ]);

        $wali2 = StudentParent::create([
            'nik' => '3273014504840002',
            'name' => 'Siti Rahmawati',
            'gender' => 'P',
            'occupation' => 'Guru',
            'phone' => '0813-2233-4455',
            'email' => 'siti.rahma@example.com',
            'address' => 'Jl. Merdeka No. 14, Bandung',
        ]);

        $wali3 = StudentParent::create([
            'nik' => '3273021208790003',
            'name' => 'H. Suryanto',
            'gender' => 'L',
            'occupation' => 'Pegawai Swasta',
            'phone' => '0856-7788-9900',
            'email' => 'suryanto@example.com',
            'address' => 'Komplek Griya Asri Blok B4, Bandung',
        ]);

        $wali4 = StudentParent::create([
            'nik' => '3273041911780004',
            'name' => 'Agus Santoso',
            'gender' => 'L',
            'occupation' => 'ASN',
            'phone' => '0811-9988-7766',
            'email' => 'agus.santoso@example.com',
            'address' => 'Jl. Soekarno Hatta No. 112, Bandung',
        ]);

        $wali1->students()->attach([
            $muridRa->id => ['relationship' => 'Ayah', 'is_primary' => true],
            $murid1->id => ['relationship' => 'Ayah', 'is_primary' => true],
            $murid2->id => ['relationship' => 'Ayah', 'is_primary' => true],
        ]);
        $wali2->students()->attach([
            $murid1->id => ['relationship' => 'Ibu', 'is_primary' => false],
            $murid2->id => ['relationship' => 'Ibu', 'is_primary' => false],
        ]);
        $wali3->students()->attach([
            $murid3->id => ['relationship' => 'Ayah', 'is_primary' => true],
        ]);
        $wali4->students()->attach([
            $murid4->id => ['relationship' => 'Ayah', 'is_primary' => true],
        ]);

        // Keep references clean for static analysis
        unset($guruRaTersedia, $guruMtsTersedia, $guruMaTersedia);
    }
}
