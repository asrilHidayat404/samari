<?php

namespace App\Http\Controllers;

use App\Http\Requests\PublicAdmissionStoreRequest;
use App\Models\AdmissionApplicant;
use App\Models\AdmissionPeriod;
use App\Models\School;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PublicAdmissionController extends Controller
{
    public function schoolOptions(Request $request): JsonResponse
    {
        $search = trim((string) $request->query('search', ''));

        $options = School::query()
            ->where('status', 'Aktif')
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('name', 'like', "%{$search}%")
                    ->orWhere('nsm', 'like', "%{$search}%")
                    ->orWhere('level', 'like', "%{$search}%");

                if (is_numeric($search)) {
                    $w->orWhere('id', (int) $search);
                }
            }))
            ->orderBy('name')
            ->limit(50)
            ->get(['id', 'name', 'level'])
            ->map(fn (School $school): array => [
                'value' => (string) $school->id,
                'label' => "{$school->name} ({$school->level})",
            ]);

        return response()->json($options);
    }

    public function index(Request $request): Response
    {
        $openPeriods = AdmissionPeriod::open()
            ->with('academicYear:id,name,semester')
            ->withCount('applicants')
            ->orderBy('start_date')
            ->limit(250)
            ->get()
            ->map(fn (AdmissionPeriod $period): array => [
                'id' => $period->id,
                'code' => $period->code,
                'name' => $period->name,
                'academic_year_label' => ($period->academicYear->name ?? '-').' ('.($period->academicYear->semester ?? '-').')',
                'start_date' => $period->start_date->format('d/m/Y'),
                'end_date' => $period->end_date->format('d/m/Y'),
                'quota' => $period->quota,
                'applicants_count' => $period->applicants_count,
                'remaining_quota' => $period->quota !== null
                    ? max(0, $period->quota - $period->applicants_count)
                    : null,
                'tracks' => $period->tracks,
                'required_documents' => $period->required_documents,
                'notes' => $period->notes,
            ]);

        $schools = School::query()
            ->orderBy('name')
            ->limit(250)
            ->get(['id', 'name', 'level']);

        $lookupResult = null;
        $lookupNotFound = false;

        $registrationNumber = trim((string) $request->query('registration_number', ''));
        $parentPhone = trim((string) $request->query('parent_phone', ''));

        if ($registrationNumber !== '' && $parentPhone !== '') {
            $applicant = AdmissionApplicant::query()
                ->with(['school:id,name,level', 'period:id,name,required_documents'])
                ->where('registration_number', $registrationNumber)
                ->where('parent_phone', $parentPhone)
                ->first();

            if ($applicant !== null) {
                $lookupResult = [
                    'registration_number' => $applicant->registration_number,
                    'full_name' => $applicant->full_name,
                    'school_name' => "{$applicant->school->name} ({$applicant->school->level})",
                    'period_name' => $applicant->period->name,
                    'track' => $applicant->track,
                    'documents_complete' => $applicant->documents_complete,
                    'administration_status' => $applicant->administration_status,
                    'selection_status' => $applicant->selection_status,
                    'administration_notes' => $applicant->administration_notes,
                    'converted_at' => $applicant->converted_at?->format('d/m/Y'),
                    'created_at' => $applicant->created_at?->format('d/m/Y') ?? '-',
                ];
            } else {
                $lookupNotFound = true;
            }
        }

        return Inertia::render('public/ppdb', [
            'openPeriods' => $openPeriods,
            'schools' => $schools,
            'lookupFilters' => [
                'registration_number' => $registrationNumber,
                'parent_phone' => $parentPhone,
            ],
            'lookupResult' => $lookupResult,
            'lookupNotFound' => $lookupNotFound,
            'receipt' => $request->session()->get('registration_receipt'),
        ]);
    }

    public function store(PublicAdmissionStoreRequest $request): RedirectResponse
    {
        $validated = $request->validated();

        /** @var AdmissionPeriod $period */
        $period = AdmissionPeriod::query()
            ->withCount('applicants')
            ->findOrFail((int) $validated['admission_period_id']);

        if ($period->status !== 'Dibuka') {
            throw ValidationException::withMessages([
                'admission_period_id' => 'Periode pendaftaran yang dipilih sedang tidak dibuka.',
            ]);
        }

        if ($period->quota !== null && $period->applicants_count >= $period->quota) {
            throw ValidationException::withMessages([
                'admission_period_id' => 'Kuota pendaftaran pada periode ini sudah penuh.',
            ]);
        }

        if (! in_array($validated['track'], $period->tracks, true)) {
            throw ValidationException::withMessages([
                'track' => 'Jalur pendaftaran tidak tersedia pada periode ini.',
            ]);
        }

        $checklist = [];
        foreach ($period->required_documents as $doc) {
            $checklist[$doc] = false;
        }

        $applicant = AdmissionApplicant::create([
            ...$validated,
            'registration_number' => AdmissionApplicant::generateRegistrationNumber(),
            'document_checklist' => $checklist,
            'documents_complete' => false,
            'administration_status' => 'Belum Lunas',
            'selection_status' => 'Menunggu Verifikasi',
            'submitted_via' => 'public',
        ]);

        $applicant->load('school:id,name,level');

        return to_route('ppdb.public.index')->with('registration_receipt', [
            'registration_number' => $applicant->registration_number,
            'full_name' => $applicant->full_name,
            'parent_phone' => $applicant->parent_phone,
            'school_name' => "{$applicant->school->name} ({$applicant->school->level})",
            'period_name' => $period->name,
            'track' => $applicant->track,
        ]);
    }
}
