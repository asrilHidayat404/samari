<?php

namespace App\Http\Controllers\Master;

use App\Enums\Permission;
use App\Http\Controllers\Controller;
use App\Http\Requests\Master\AcademicYearRequest;
use App\Models\AcademicYear;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class AcademicYearController extends Controller
{
    public function index(): Response
    {
        Gate::authorize(Permission::ACADEMIC_YEARS_MANAGE->value);

        $academicYears = AcademicYear::query()
            ->withCount('admissionPeriods')
            ->orderByDesc('start_date')
            ->get()
            ->map(fn (AcademicYear $year): array => [
                'id' => $year->id,
                'code' => $year->code,
                'name' => $year->name,
                'semester' => $year->semester,
                'start_date' => $year->start_date->format('Y-m-d'),
                'end_date' => $year->end_date->format('Y-m-d'),
                'curriculum' => $year->curriculum,
                'status' => $year->status,
                'admission_periods_count' => $year->admission_periods_count,
            ]);

        return Inertia::render('master/academic-years', [
            'academicYears' => $academicYears,
        ]);
    }

    public function store(AcademicYearRequest $request): RedirectResponse
    {
        Gate::authorize(Permission::ACADEMIC_YEARS_MANAGE->value);

        $validated = $request->validated();

        $academicYear = DB::transaction(function () use ($validated): AcademicYear {
            if ($validated['status'] === 'Aktif') {
                AcademicYear::query()->where('status', 'Aktif')->update(['status' => 'Selesai']);
            }

            /** @var AcademicYear $created */
            $created = AcademicYear::create($validated);

            return $created;
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Tahun ajaran {$academicYear->name} ({$academicYear->semester}) berhasil ditambahkan.",
        ]);

        return to_route('master.tahun-ajaran');
    }

    public function update(AcademicYearRequest $request, AcademicYear $academicYear): RedirectResponse
    {
        Gate::authorize(Permission::ACADEMIC_YEARS_MANAGE->value);

        $validated = $request->validated();

        DB::transaction(function () use ($academicYear, $validated): void {
            if ($validated['status'] === 'Aktif') {
                AcademicYear::query()
                    ->where('id', '!=', $academicYear->id)
                    ->where('status', 'Aktif')
                    ->update(['status' => 'Selesai']);
            }

            $academicYear->update($validated);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Tahun ajaran {$academicYear->name} berhasil diperbarui.",
        ]);

        return to_route('master.tahun-ajaran');
    }

    public function activate(AcademicYear $academicYear): RedirectResponse
    {
        Gate::authorize(Permission::ACADEMIC_YEARS_MANAGE->value);

        DB::transaction(function () use ($academicYear): void {
            AcademicYear::query()
                ->where('id', '!=', $academicYear->id)
                ->where('status', 'Aktif')
                ->update(['status' => 'Selesai']);

            $academicYear->update(['status' => 'Aktif']);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "{$academicYear->name} ({$academicYear->semester}) diaktifkan sebagai tahun ajaran berjalan.",
        ]);

        return to_route('master.tahun-ajaran');
    }

    public function destroy(AcademicYear $academicYear): RedirectResponse
    {
        Gate::authorize(Permission::ACADEMIC_YEARS_MANAGE->value);

        if ($academicYear->admissionPeriods()->exists()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Tahun ajaran tidak dapat dihapus karena masih memiliki periode PPDB.',
            ]);

            return to_route('master.tahun-ajaran');
        }

        $label = "{$academicYear->name} ({$academicYear->semester})";
        $academicYear->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Tahun ajaran {$label} berhasil dihapus.",
        ]);

        return to_route('master.tahun-ajaran');
    }
}
