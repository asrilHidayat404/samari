<?php

namespace App\Http\Controllers\Administration;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Administration\AdmissionPeriodRequest;
use App\Models\AdmissionPeriod;
use App\Models\User;
use App\Services\AuthorizationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;

class AdmissionPeriodController extends Controller
{
    public function __construct(private readonly AuthorizationService $auth) {}

    public function store(AdmissionPeriodRequest $request): RedirectResponse
    {
        $this->authorizeSuperadminPeriodManagement($request);

        /** @var AdmissionPeriod $period */
        $period = AdmissionPeriod::create($request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Periode PPDB \"{$period->name}\" berhasil dibuat.",
        ]);

        return to_route('administrasi.ppdb');
    }

    public function update(AdmissionPeriodRequest $request, AdmissionPeriod $admissionPeriod): RedirectResponse
    {
        $this->authorizeSuperadminPeriodManagement($request);

        $admissionPeriod->update($request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Periode PPDB \"{$admissionPeriod->name}\" berhasil diperbarui.",
        ]);

        return to_route('administrasi.ppdb');
    }

    public function toggleStatus(Request $request, AdmissionPeriod $admissionPeriod): RedirectResponse
    {
        $this->authorizeSuperadminPeriodManagement($request);

        $validated = $request->validate([
            'status' => ['required', Rule::in(['Draft', 'Dibuka', 'Ditutup'])],
        ]);

        $admissionPeriod->update(['status' => $validated['status']]);

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Status periode \"{$admissionPeriod->name}\" diubah menjadi {$validated['status']}.",
        ]);

        return to_route('administrasi.ppdb');
    }

    public function destroy(Request $request, AdmissionPeriod $admissionPeriod): RedirectResponse
    {
        $this->authorizeSuperadminPeriodManagement($request);

        if ($admissionPeriod->applicants()->exists()) {
            Inertia::flash('toast', [
                'type' => 'error',
                'message' => 'Periode PPDB yang sudah memiliki pendaftar tidak dapat dihapus.',
            ]);

            return to_route('administrasi.ppdb');
        }

        $name = $admissionPeriod->name;
        $admissionPeriod->delete();

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "Periode PPDB \"{$name}\" berhasil dihapus.",
        ]);

        return to_route('administrasi.ppdb');
    }

    private function authorizeSuperadminPeriodManagement(Request $request): void
    {
        Gate::authorize(Permission::ADMISSIONS_MANAGE->value);

        /** @var User $user */
        $user = $request->user();
        if ($this->auth->effectiveRole($user) !== UserRole::SUPERADMIN) {
            abort(403, 'Hanya Superadmin yang dapat mengelola periode PPDB terpusat.');
        }
    }
}
