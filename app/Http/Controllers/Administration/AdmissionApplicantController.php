<?php

namespace App\Http\Controllers\Administration;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Http\Controllers\Concerns\PaginatesIndexTable;
use App\Http\Controllers\Controller;
use App\Http\Requests\Administration\AdmissionApplicantRequest;
use App\Models\AcademicYear;
use App\Models\AdmissionApplicant;
use App\Models\AdmissionPeriod;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\User;
use App\Services\AdmissionConversionService;
use App\Services\AuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AdmissionApplicantController extends Controller
{
    use PaginatesIndexTable;

    public function __construct(private readonly AuthorizationService $auth) {}

    public function index(Request $request): Response
    {
        Gate::authorize(Permission::ADMISSIONS_MANAGE->value);

        /** @var User $user */
        $user = $request->user();
        $isSuperadmin = $this->auth->effectiveRole($user) === UserRole::SUPERADMIN;
        $scopedSchoolId = $isSuperadmin ? null : $this->auth->resolvedSchoolId($user);

        $search = $this->tableSearch($request);
        $administrationStatus = (string) $request->query('administration_status', '');
        $selectionStatus = (string) $request->query('selection_status', '');
        $sort = (string) $request->query('sort', '');
        $direction = $this->tableDirection($request);

        $applicantsQuery = AdmissionApplicant::query()
            ->with([
                'school:id,name,level',
                'period:id,academic_year_id,code,name,required_documents,status',
                'period.academicYear:id,name',
                'convertedStudent:id,nis,school_class_id',
            ])
            ->when($administrationStatus !== '', fn ($q) => $q->where('administration_status', $administrationStatus))
            ->when($selectionStatus !== '', fn ($q) => $q->where('selection_status', $selectionStatus))
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('registration_number', 'like', "%{$search}%")
                    ->orWhere('full_name', 'like', "%{$search}%")
                    ->orWhere('nik', 'like', "%{$search}%")
                    ->orWhere('nisn', 'like', "%{$search}%")
                    ->orWhere('previous_school', 'like', "%{$search}%")
                    ->orWhere('parent_name', 'like', "%{$search}%")
                    ->orWhereHas('school', fn ($s) => $s->where('name', 'like', "%{$search}%"));
            }))
            ->when(in_array($sort, ['registration_number', 'full_name'], true), fn ($q) => $q->orderBy($sort, $direction), fn ($q) => $q->latest('id'));

        if (! $isSuperadmin) {
            $applicantsQuery->where('school_id', $scopedSchoolId ?? 0);
        }

        $paginator = $applicantsQuery->paginate($this->tablePerPage($request));

        $applicants = $paginator->through(function (AdmissionApplicant $applicant): array {
            $requiredDocs = $applicant->period->required_documents ?? [];
            $checklist = $applicant->document_checklist ?? [];

            return [
                'id' => $applicant->id,
                'admission_period_id' => $applicant->admission_period_id,
                'period_name' => $applicant->period->name,
                'academic_year_name' => $applicant->period->academicYear->name ?? '-',
                'required_documents' => $requiredDocs,
                'school_id' => $applicant->school_id,
                'school_name' => $applicant->school->name,
                'school_level' => $applicant->school->level,
                'registration_number' => $applicant->registration_number,
                'track' => $applicant->track,
                'full_name' => $applicant->full_name,
                'gender' => $applicant->gender,
                'nik' => $applicant->nik,
                'nisn' => $applicant->nisn,
                'birth_place' => $applicant->birth_place,
                'birth_date' => $applicant->birth_date?->format('Y-m-d'),
                'previous_school' => $applicant->previous_school,
                'average_score' => $applicant->average_score,
                'address' => $applicant->address,
                'parent_name' => $applicant->parent_name,
                'parent_phone' => $applicant->parent_phone,
                'parent_occupation' => $applicant->parent_occupation,
                'document_checklist' => $checklist,
                'documents_complete' => $applicant->documents_complete,
                'administration_status' => $applicant->administration_status,
                'administration_verified_at' => $applicant->administration_verified_at?->format('d/m/Y H:i'),
                'administration_notes' => $applicant->administration_notes,
                'selection_status' => $applicant->selection_status,
                'converted_student_id' => $applicant->converted_student_id,
                'converted_student_nis' => $applicant->convertedStudent?->nis,
                'converted_at' => $applicant->converted_at?->format('d/m/Y H:i'),
                'submitted_via' => $applicant->submitted_via,
                'created_at' => $applicant->created_at?->format('d/m/Y') ?? '-',
            ];
        })->items();

        $periods = AdmissionPeriod::query()
            ->with('academicYear:id,name,semester,status')
            ->withCount('applicants')
            ->orderByDesc('start_date')
            ->limit(250)
            ->get()
            ->map(fn (AdmissionPeriod $period): array => [
                'id' => $period->id,
                'academic_year_id' => $period->academic_year_id,
                'academic_year_label' => ($period->academicYear->name ?? '-').' ('.($period->academicYear->semester ?? '-').')',
                'code' => $period->code,
                'name' => $period->name,
                'start_date' => $period->start_date->format('Y-m-d'),
                'end_date' => $period->end_date->format('Y-m-d'),
                'quota' => $period->quota,
                'applicants_count' => $period->applicants_count,
                'tracks' => $period->tracks,
                'required_documents' => $period->required_documents,
                'status' => $period->status,
                'notes' => $period->notes,
            ]);

        $schoolsQuery = School::query()->orderBy('name');
        $classesQuery = SchoolClass::query()->orderBy('name');
        if (! $isSuperadmin) {
            $schoolsQuery->whereKey($scopedSchoolId ?? 0);
            $classesQuery->where('school_id', $scopedSchoolId ?? 0);
        }

        $academicYears = AcademicYear::query()
            ->orderByDesc('start_date')
            ->limit(250)
            ->get(['id', 'name', 'semester', 'status'])
            ->map(fn (AcademicYear $year): array => [
                'id' => $year->id,
                'label' => "{$year->name} ({$year->semester}) — {$year->status}",
            ]);

        return Inertia::render('administration/admissions', [
            'applicants' => $applicants,
            'pagination' => $this->tablePagination($paginator),
            'tableState' => $this->tableState($request, ['administration_status', 'selection_status']),
            'periods' => $periods,
            'schools' => $schoolsQuery->limit(250)->get(['id', 'name', 'level']),
            'classes' => $classesQuery->limit(250)->get(['id', 'school_id', 'name', 'grade_level']),
            'academicYears' => $academicYears,
            'canManagePeriods' => $isSuperadmin,
            'publicRegistrationUrl' => route('ppdb.public.index'),
        ]);
    }

    public function store(AdmissionApplicantRequest $request): RedirectResponse
    {
        Gate::authorize(Permission::ADMISSIONS_MANAGE->value);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $schoolId = $this->resolveAllowedSchoolId($user, (int) $validated['school_id']);

        /** @var AdmissionPeriod $period */
        $period = AdmissionPeriod::query()->findOrFail((int) $validated['admission_period_id']);

        $checklist = [];
        foreach ($period->required_documents as $doc) {
            $checklist[$doc] = false;
        }

        $applicant = AdmissionApplicant::create([
            ...$validated,
            'school_id' => $schoolId,
            'registration_number' => AdmissionApplicant::generateRegistrationNumber(),
            'document_checklist' => $checklist,
            'documents_complete' => false,
            'administration_status' => 'Belum Lunas',
            'selection_status' => $validated['selection_status'] ?? 'Menunggu Verifikasi',
            'submitted_via' => 'internal',
            'created_by' => $user->id,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Pendaftar \"{$applicant->full_name}\" ({$applicant->registration_number}) berhasil ditambahkan.",
        ]);

        return to_route('administrasi.ppdb');
    }

    public function update(AdmissionApplicantRequest $request, AdmissionApplicant $applicant): RedirectResponse
    {
        Gate::authorize(Permission::ADMISSIONS_MANAGE->value);

        /** @var User $user */
        $user = $request->user();
        $this->authorizeApplicantScope($user, $applicant);

        $validated = $request->validated();
        $schoolId = $this->resolveAllowedSchoolId($user, (int) $validated['school_id']);

        $applicant->update([
            ...$validated,
            'school_id' => $schoolId,
            'selection_status' => $validated['selection_status'] ?? $applicant->selection_status,
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Data pendaftar \"{$applicant->full_name}\" berhasil diperbarui.",
        ]);

        return to_route('administrasi.ppdb');
    }

    public function verifyAdministration(Request $request, AdmissionApplicant $applicant): RedirectResponse
    {
        Gate::authorize(Permission::ADMISSIONS_MANAGE->value);

        /** @var User $user */
        $user = $request->user();
        $this->authorizeApplicantScope($user, $applicant);

        $validated = $request->validate([
            'document_checklist' => ['required', 'array'],
            'document_checklist.*' => ['boolean'],
            'administration_status' => ['required', Rule::in(['Belum Lunas', 'Lunas'])],
            'administration_notes' => ['nullable', 'string', 'max:1000'],
            'selection_status' => [
                'required',
                Rule::in(['Menunggu Verifikasi', 'Terverifikasi', 'Diterima', 'Cadangan', 'Ditolak']),
            ],
        ]);

        $applicant->loadMissing('period');
        $requiredDocs = $applicant->period->required_documents ?? [];
        $checklist = [];
        $allComplete = count($requiredDocs) > 0;

        foreach ($requiredDocs as $doc) {
            $checked = (bool) ($validated['document_checklist'][$doc] ?? false);
            $checklist[$doc] = $checked;
            if (! $checked) {
                $allComplete = false;
            }
        }

        $isPaid = $validated['administration_status'] === 'Lunas';

        $applicant->update([
            'document_checklist' => $checklist,
            'documents_complete' => $allComplete,
            'administration_status' => $validated['administration_status'],
            'administration_verified_at' => $isPaid ? ($applicant->administration_verified_at ?? now()) : null,
            'administration_notes' => $validated['administration_notes'] ?? null,
            'selection_status' => $validated['selection_status'],
        ]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Administrasi & status \"{$applicant->full_name}\" berhasil diperbarui.",
        ]);

        return to_route('administrasi.ppdb');
    }

    public function promote(
        Request $request,
        AdmissionApplicant $applicant,
        AdmissionConversionService $conversionService,
    ): RedirectResponse {
        Gate::authorize(Permission::ADMISSIONS_MANAGE->value);

        /** @var User $user */
        $user = $request->user();
        $this->authorizeApplicantScope($user, $applicant);

        $validated = $request->validate([
            'school_class_id' => [
                'nullable',
                'integer',
                Rule::exists('school_classes', 'id')->where('school_id', $applicant->school_id),
            ],
            'nis' => ['nullable', 'string', 'max:32'],
        ]);

        $student = $conversionService->promoteToStudent(
            $applicant,
            isset($validated['school_class_id']) ? (int) $validated['school_class_id'] : null,
            $validated['nis'] ?? null,
        );

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Pendaftar \"{$applicant->full_name}\" resmi menjadi murid aktif (NIS: {$student->nis}).",
        ]);

        return to_route('administrasi.ppdb');
    }

    public function promoteBulk(
        Request $request,
        AdmissionConversionService $conversionService,
    ): RedirectResponse {
        Gate::authorize(Permission::ADMISSIONS_MANAGE->value);

        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'applicant_ids' => ['required', 'array', 'min:1'],
            'applicant_ids.*' => ['required', 'integer', Rule::exists('admission_applicants', 'id')],
            'school_class_id' => ['nullable', 'integer', Rule::exists('school_classes', 'id')],
        ]);

        /** @var list<int> $applicantIds */
        $applicantIds = array_values(array_unique(array_map('intval', $validated['applicant_ids'])));
        $schoolClassId = isset($validated['school_class_id']) ? (int) $validated['school_class_id'] : null;

        $applicants = AdmissionApplicant::query()
            ->whereIn('id', $applicantIds)
            ->get();

        foreach ($applicants as $applicant) {
            $this->authorizeApplicantScope($user, $applicant);
        }

        if ($schoolClassId !== null) {
            /** @var SchoolClass $schoolClass */
            $schoolClass = SchoolClass::query()->findOrFail($schoolClassId);
            foreach ($applicants as $applicant) {
                if ($applicant->school_id !== $schoolClass->school_id) {
                    abort(422, 'Semua pendaftar yang dipilih harus berasal dari unit madrasah yang sama jika memilih kelas awal.');
                }
            }
        }

        $promotedCount = $conversionService->promoteBulk($applicantIds, $schoolClassId);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$promotedCount} pendaftar berhasil dipromosikan ke Master Murid.",
        ]);

        return to_route('administrasi.ppdb');
    }

    public function destroy(Request $request, AdmissionApplicant $applicant): RedirectResponse
    {
        Gate::authorize(Permission::ADMISSIONS_MANAGE->value);

        /** @var User $user */
        $user = $request->user();
        $this->authorizeApplicantScope($user, $applicant);

        if ($applicant->converted_student_id !== null) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Pendaftar yang sudah dikonversi menjadi murid tidak dapat dihapus.',
            ]);

            return to_route('administrasi.ppdb');
        }

        $name = $applicant->full_name;
        $applicant->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Data pendaftar \"{$name}\" berhasil dihapus.",
        ]);

        return to_route('administrasi.ppdb');
    }

    private function resolveAllowedSchoolId(User $user, int $requestedSchoolId): int
    {
        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return $requestedSchoolId;
        }

        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        if ($scopedSchoolId === null || $scopedSchoolId !== $requestedSchoolId) {
            abort(403, 'Anda hanya dapat mengelola pendaftar pada unit madrasah Anda.');
        }

        return $scopedSchoolId;
    }

    private function authorizeApplicantScope(User $user, AdmissionApplicant $applicant): void
    {
        if ($this->auth->effectiveRole($user) === UserRole::SUPERADMIN) {
            return;
        }

        $scopedSchoolId = $this->auth->resolvedSchoolId($user);
        if ($scopedSchoolId === null || $applicant->school_id !== $scopedSchoolId) {
            abort(403, 'Anda tidak memiliki akses ke pendaftar unit madrasah lain.');
        }
    }
}
