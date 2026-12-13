<?php

namespace App\Http\Controllers\Master;

use App\Http\Controllers\Concerns\PaginatesIndexTable;
use App\Http\Controllers\Controller;
use App\Http\Requests\Master\StudentParentRequest;
use App\Models\Student;
use App\Models\StudentParent;
use App\Models\User;
use App\Services\AuthorizationService;
use App\Services\ProfileSyncService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class StudentParentController extends Controller
{
    use PaginatesIndexTable;

    public function __construct(private readonly AuthorizationService $auth) {}

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', StudentParent::class);

        /** @var User $user */
        $user = $request->user();
        $scopedSchoolId = $this->auth->resolvedSchoolId($user);

        $search = $this->tableSearch($request);
        $sort = (string) $request->query('sort', '');
        $direction = $this->tableDirection($request);

        $paginator = StudentParent::query()
            ->when(
                $scopedSchoolId !== null,
                fn ($q) => $q->whereHas('students', fn ($sq) => $sq->where('school_id', $scopedSchoolId))
                    ->orWhereDoesntHave('students'),
            )
            ->when($search !== '', fn ($q) => $q->where(function ($w) use ($search): void {
                $w->where('nik', 'like', "%{$search}%")
                    ->orWhere('name', 'like', "%{$search}%")
                    ->orWhere('occupation', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhereHas('students', fn ($s) => $s->where('name', 'like', "%{$search}%")->orWhere('nis', 'like', "%{$search}%"));
            }))
            ->when($sort === 'name', fn ($q) => $q->orderBy('name', $direction), fn ($q) => $q->latest('id'))
            ->with(['students.school:id,name', 'students.schoolClass:id,name'])
            ->paginate($this->tablePerPage($request));

        $studentParents = $paginator->through(function (StudentParent $parent): array {
            $studentLinks = $parent->students
                ->map(fn (Student $student): array => [
                    'student_id' => $student->id,
                    'nis' => $student->nis,
                    'name' => $student->name,
                    'school_name' => $student->school->name ?? '-',
                    'class_name' => $student->schoolClass->name ?? 'Belum ditempatkan',
                    'relationship' => (string) ($student->pivot?->getAttribute('relationship') ?? 'Ayah'),
                    'is_primary' => (bool) ($student->pivot?->getAttribute('is_primary') ?? false),
                ])
                ->values()
                ->all();

            return [
                'id' => $parent->id,
                'nik' => $parent->nik,
                'name' => $parent->name,
                'gender' => $parent->gender,
                'occupation' => $parent->occupation,
                'phone' => $parent->phone,
                'email' => $parent->email,
                'address' => $parent->address,
                'student_links' => $studentLinks,
            ];
        })->items();

        $students = Student::query()
            ->when($scopedSchoolId !== null, fn ($q) => $q->where('school_id', $scopedSchoolId))
            ->with(['school:id,name', 'schoolClass:id,name'])
            ->orderBy('name')
            ->limit(250)
            ->get()
            ->map(fn (Student $student): array => [
                'id' => $student->id,
                'nis' => $student->nis,
                'name' => $student->name,
                'school_name' => $student->school->name ?? '-',
                'class_name' => $student->schoolClass->name ?? '-',
            ]);

        return Inertia::render('master/student-parents', [
            'studentParents' => $studentParents,
            'pagination' => $this->tablePagination($paginator),
            'tableState' => $this->tableState($request),
            'students' => $students,
        ]);
    }

    public function store(StudentParentRequest $request): RedirectResponse
    {
        $this->authorize('create', StudentParent::class);

        $validated = $request->validated();
        /** @var array<int, array{student_id: int, relationship: string, is_primary?: bool}> $studentLinks */
        $studentLinks = $validated['student_links'] ?? [];
        unset($validated['student_links']);

        $studentParent = DB::transaction(function () use ($validated, $studentLinks): StudentParent {
            $studentParent = StudentParent::create($validated);
            $this->syncStudents($studentParent, $studentLinks);

            return $studentParent;
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Wali murid \"{$studentParent->name}\" berhasil ditambahkan.",
        ]);

        return to_route('master.wali-murid.index');
    }

    public function update(StudentParentRequest $request, StudentParent $studentParent): RedirectResponse
    {
        $this->authorize('update', $studentParent);

        $validated = $request->validated();
        /** @var array<int, array{student_id: int, relationship: string, is_primary?: bool}> $studentLinks */
        $studentLinks = $validated['student_links'] ?? [];
        unset($validated['student_links']);

        DB::transaction(function () use ($studentParent, $validated, $studentLinks): void {
            $studentParent->update($validated);
            $this->syncStudents($studentParent, $studentLinks);
            app(ProfileSyncService::class)->syncToUser($studentParent);
            app(ProfileSyncService::class)->syncToUser($studentParent);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Data wali murid \"{$studentParent->name}\" diperbarui.",
        ]);

        return to_route('master.wali-murid.index');
    }

    public function destroy(StudentParent $studentParent): RedirectResponse
    {
        $this->authorize('delete', $studentParent);

        $name = $studentParent->name;
        $studentParent->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Wali murid \"{$name}\" berhasil dihapus.",
        ]);

        return to_route('master.wali-murid.index');
    }

    /**
     * @param  array<int, array{student_id: int, relationship: string, is_primary?: bool}>  $studentLinks
     */
    private function syncStudents(StudentParent $studentParent, array $studentLinks): void
    {
        $syncData = [];
        foreach ($studentLinks as $link) {
            $syncData[$link['student_id']] = [
                'relationship' => $link['relationship'],
                'is_primary' => (bool) ($link['is_primary'] ?? false),
            ];
        }

        $studentParent->students()->sync($syncData);
    }
}
