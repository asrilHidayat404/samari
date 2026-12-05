<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Controller;
use App\Http\Requests\Master\SubjectRequest;
use App\Models\School;
use App\Models\SchoolClass;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use App\Services\AuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SubjectController extends Controller
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', Subject::class);

        /** @var User $user */
        $user = $request->user();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        $teacherNames = Teacher::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->pluck('name', 'id');

        $subjects = Subject::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->with([
                'school:id,name,level',
                'schoolClasses:id,school_id,name,grade_level',
            ])
            ->latest('id')
            ->get()
            ->map(function (Subject $subject) use ($teacherNames): array {
                $classAssignments = $subject->schoolClasses
                    ->map(function (SchoolClass $class) use ($teacherNames): array {
                        $rawTeacherId = $class->pivot?->getAttribute('teacher_id');
                        $teacherId = is_numeric($rawTeacherId) ? (int) $rawTeacherId : null;

                        return [
                            'school_class_id' => $class->id,
                            'class_name' => $class->name,
                            'grade_level' => $class->grade_level,
                            'teacher_id' => $teacherId,
                            'teacher_name' => $teacherId !== null ? (string) ($teacherNames[$teacherId] ?? '-') : null,
                        ];
                    })
                    ->values()
                    ->all();

                return [
                    'id' => $subject->id,
                    'school_id' => $subject->school_id,
                    'school_name' => $subject->school->name ?? '-',
                    'school_level' => $subject->school->level ?? '-',
                    'code' => $subject->code,
                    'name' => $subject->name,
                    'category' => $subject->category,
                    'grade_levels' => $subject->grade_levels,
                    'kkm' => $subject->kkm,
                    'hours_per_week' => $subject->hours_per_week,
                    'status' => $subject->status,
                    'class_assignments' => $classAssignments,
                ];
            });

        $schools = School::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->whereKey($scopedSchoolId))
            ->orderBy('name')
            ->get(['id', 'name', 'level']);

        $classes = SchoolClass::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->orderBy('name')
            ->get(['id', 'school_id', 'name', 'grade_level']);

        $teachers = Teacher::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->orderBy('name')
            ->get(['id', 'school_id', 'name', 'subject_specialty']);

        return Inertia::render('master/subjects', [
            'subjects' => $subjects,
            'schools' => $schools,
            'classes' => $classes,
            'teachers' => $teachers,
        ]);
    }

    public function store(SubjectRequest $request): RedirectResponse
    {
        $this->authorize('create', Subject::class);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        if ($scopedSchoolId !== null) {
            abort_unless((int) $validated['school_id'] === $scopedSchoolId, 403);
        }

        $subject = Subject::create($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Mata pelajaran \"{$subject->name}\" berhasil ditambahkan.",
        ]);

        return to_route('master.mata-pelajaran.index');
    }

    public function update(SubjectRequest $request, Subject $subject): RedirectResponse
    {
        $this->authorize('update', $subject);

        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        if ($scopedSchoolId !== null) {
            abort_unless((int) $validated['school_id'] === $scopedSchoolId, 403);
        }

        $subject->update($validated);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Mata pelajaran \"{$subject->name}\" diperbarui.",
        ]);

        return to_route('master.mata-pelajaran.index');
    }

    public function syncClasses(Request $request, Subject $subject): RedirectResponse
    {
        $this->authorize('update', $subject);

        $validated = $request->validate([
            'assignments' => ['present', 'array'],
            'assignments.*.school_class_id' => [
                'required',
                'integer',
                Rule::exists('school_classes', 'id')->where('school_id', $subject->school_id),
            ],
            'assignments.*.teacher_id' => [
                'nullable',
                'integer',
                Rule::exists('teachers', 'id')->where('school_id', $subject->school_id),
            ],
        ]);

        $syncPayload = [];
        foreach ($validated['assignments'] as $row) {
            $syncPayload[(int) $row['school_class_id']] = [
                'teacher_id' => isset($row['teacher_id']) ? (int) $row['teacher_id'] : null,
            ];
        }

        DB::transaction(function () use ($subject, $syncPayload): void {
            $subject->schoolClasses()->sync($syncPayload);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Penugasan kelas & guru pengampu untuk \"{$subject->name}\" disimpan.",
        ]);

        return to_route('master.mata-pelajaran.index');
    }

    public function destroy(Subject $subject): RedirectResponse
    {
        $this->authorize('delete', $subject);

        $name = $subject->name;
        $subject->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Mata pelajaran \"{$name}\" berhasil dihapus.",
        ]);

        return to_route('master.mata-pelajaran.index');
    }
}
