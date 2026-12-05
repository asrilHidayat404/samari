<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\AdmissionApplicant;
use App\Models\AdmissionPeriod;
use App\Models\School;
use Illuminate\Database\Seeder;

class AdmissionTrialSeeder extends Seeder
{
    public function run(): void
    {
        $academicYear = AcademicYear::query()->firstOrCreate(
            ['code' => 'TA-2026-1'],
            [
                'name' => '2026/2027',
                'semester' => 'Ganjil',
                'start_date' => '2026-07-13',
                'end_date' => '2026-12-18',
                'curriculum' => 'Kurikulum Merdeka',
                'status' => 'Aktif',
            ],
        );

        $openPeriod = AdmissionPeriod::query()->firstOrCreate(
            ['code' => 'PPDB-2026-G1'],
            [
                'academic_year_id' => $academicYear->id,
                'name' => 'Gelombang 1 PPDB 2026/2027',
                'start_date' => '2026-05-01',
                'end_date' => '2026-07-10',
                'quota' => 120,
                'tracks' => ['Zonasi', 'Prestasi', 'Afirmasi', 'Pindahan'],
                'required_documents' => ['Kartu Keluarga', 'Akta Kelahiran', 'Ijazah / SKL', 'Pas Foto 3x4'],
                'status' => 'Dibuka',
                'notes' => 'Gelombang uji coba untuk pendaftaran online & internal.',
            ],
        );

        AdmissionPeriod::query()->firstOrCreate(
            ['code' => 'PPDB-2026-G2'],
            [
                'academic_year_id' => $academicYear->id,
                'name' => 'Gelombang 2 PPDB 2026/2027',
                'start_date' => '2026-07-11',
                'end_date' => '2026-07-25',
                'quota' => 80,
                'tracks' => ['Zonasi', 'Prestasi'],
                'required_documents' => ['Kartu Keluarga', 'Akta Kelahiran', 'Ijazah / SKL', 'Pas Foto 3x4'],
                'status' => 'Draft',
            ],
        );

        $mi = School::query()->where('level', 'MI')->first() ?? School::query()->first();
        $mts = School::query()->where('level', 'MTs')->first() ?? $mi;
        if ($mi === null || $mts === null) {
            return;
        }

        $completeChecklist = [
            'Kartu Keluarga' => true,
            'Akta Kelahiran' => true,
            'Ijazah / SKL' => true,
            'Pas Foto 3x4' => true,
        ];

        $incompleteChecklist = [
            'Kartu Keluarga' => true,
            'Akta Kelahiran' => false,
            'Ijazah / SKL' => false,
            'Pas Foto 3x4' => false,
        ];

        $samples = [
            [
                'registration_number' => 'PPDB-2026-9001',
                'school_id' => $mi->id,
                'track' => 'Zonasi',
                'full_name' => 'Ahmad Naufal Hakim',
                'gender' => 'L',
                'previous_school' => 'RA Al-Falah',
                'average_score' => 89.5,
                'parent_name' => 'Hendra Wijaya',
                'parent_phone' => '081200010001',
                'document_checklist' => $completeChecklist,
                'documents_complete' => true,
                'administration_status' => 'Lunas',
                'administration_verified_at' => now(),
                'selection_status' => 'Diterima',
                'submitted_via' => 'public',
            ],
            [
                'registration_number' => 'PPDB-2026-9002',
                'school_id' => $mi->id,
                'track' => 'Prestasi',
                'full_name' => 'Nadia Zahra Putri',
                'gender' => 'P',
                'previous_school' => 'TK Islam Harapan',
                'average_score' => 92.0,
                'parent_name' => 'Siti Rohmah',
                'parent_phone' => '081200010002',
                'document_checklist' => $completeChecklist,
                'documents_complete' => true,
                'administration_status' => 'Lunas',
                'administration_verified_at' => now(),
                'selection_status' => 'Diterima',
                'submitted_via' => 'public',
            ],
            [
                'registration_number' => 'PPDB-2026-9003',
                'school_id' => $mi->id,
                'track' => 'Zonasi',
                'full_name' => 'Rizky Maulana',
                'gender' => 'L',
                'previous_school' => 'RA Nurul Iman',
                'average_score' => 86.0,
                'parent_name' => 'Agus Salim',
                'parent_phone' => '081200010003',
                'document_checklist' => $completeChecklist,
                'documents_complete' => true,
                'administration_status' => 'Lunas',
                'administration_verified_at' => now(),
                'selection_status' => 'Diterima',
                'submitted_via' => 'internal',
            ],
            [
                'registration_number' => 'PPDB-2026-9004',
                'school_id' => $mi->id,
                'track' => 'Afirmasi',
                'full_name' => 'Salma Aulia',
                'gender' => 'P',
                'previous_school' => 'TK Melati',
                'average_score' => 84.5,
                'parent_name' => 'Dedi Kurniawan',
                'parent_phone' => '081200010004',
                'document_checklist' => $incompleteChecklist,
                'documents_complete' => false,
                'administration_status' => 'Belum Lunas',
                'administration_verified_at' => null,
                'selection_status' => 'Diterima',
                'submitted_via' => 'public',
            ],
            [
                'registration_number' => 'PPDB-2026-9005',
                'school_id' => $mts->id,
                'track' => 'Prestasi',
                'full_name' => 'Farhan Ramadhan',
                'gender' => 'L',
                'previous_school' => 'MI Raudhatul Ihsan',
                'average_score' => 91.2,
                'parent_name' => 'Yusuf Mansyur',
                'parent_phone' => '081200010005',
                'document_checklist' => $completeChecklist,
                'documents_complete' => true,
                'administration_status' => 'Lunas',
                'administration_verified_at' => now(),
                'selection_status' => 'Terverifikasi',
                'submitted_via' => 'public',
            ],
            [
                'registration_number' => 'PPDB-2026-9006',
                'school_id' => $mts->id,
                'track' => 'Zonasi',
                'full_name' => 'Aisyah Humaira',
                'gender' => 'P',
                'previous_school' => 'SDN 02 Pagi',
                'average_score' => 85.0,
                'parent_name' => 'Nurhayati',
                'parent_phone' => '081200010006',
                'document_checklist' => $incompleteChecklist,
                'documents_complete' => false,
                'administration_status' => 'Belum Lunas',
                'administration_verified_at' => null,
                'selection_status' => 'Menunggu Verifikasi',
                'submitted_via' => 'public',
            ],
        ];

        foreach ($samples as $sample) {
            AdmissionApplicant::query()->firstOrCreate(
                ['registration_number' => $sample['registration_number']],
                [
                    ...$sample,
                    'admission_period_id' => $openPeriod->id,
                ],
            );
        }
    }
}
