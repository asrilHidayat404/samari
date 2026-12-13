<?php

namespace App\Http\Controllers\Master;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\ExportLog;
use App\Models\User;
use App\Services\AuthorizationService;
use App\Services\MasterExportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MasterExportController extends Controller
{
    public function __construct(
        private readonly MasterExportService $exportService,
        private readonly AuthorizationService $auth,
    ) {}

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['required', Rule::in(MasterExportService::allowedTypes())],
            'format' => ['nullable', Rule::in(['csv', 'xlsx'])],
            'filters' => ['nullable', 'array'],
            'filters.*' => ['nullable', 'string'],
        ]);

        /** @var string $type */
        $type = $validated['type'];
        $this->authorizeExportType($request->user(), $type);

        $format = $validated['format'] ?? 'xlsx';
        $filters = $validated['filters'] ?? [];

        $this->exportService->enqueue($type, $format, $filters, $request->user());

        Inertia::flash('toast', [
            'type' => 'info',
            'message' => 'Export masuk ke antrean job dan sedang diproses di latar belakang.',
        ]);

        return back();
    }

    public function status(Request $request, string $type): JsonResponse
    {
        abort_unless(in_array($type, MasterExportService::allowedTypes(), true), 404);
        $this->authorizeExportType($request->user(), $type);

        // When a `page` query param is present, return a paginated history page.
        if ($request->has('page')) {
            $page = (int) $request->query('page', 1);
            $perPage = (int) $request->query('per_page', 10);

            return response()->json(
                $this->exportService->paginatedLogs(
                    $type,
                    max(1, $perPage),
                    $page,
                    $request->user(),
                    (string) $request->query('search', ''),
                    (string) $request->query('sort', 'created_at'),
                    (string) $request->query('direction', 'desc'),
                ),
            );
        }

        return response()->json([
            'logs' => $this->exportService->recentLogs($type, $request->user()),
        ]);
    }

    public function cancel(Request $request, ExportLog $exportLog): RedirectResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        abort_if($user === null, 403);
        $this->authorizeExportType($user, $exportLog->type);

        if ($this->auth->effectiveRole($user) !== UserRole::SUPERADMIN) {
            abort_unless($exportLog->user_id === $user->id, 403);
        }

        $cancelled = $this->exportService->cancelLog($exportLog);

        Inertia::flash('toast', [
            'type' => $cancelled ? 'info' : 'error',
            'message' => $cancelled
                ? 'Export dibatalkan. Proses yang masih berjalan akan berhenti pada batch berikutnya.'
                : 'Export sudah selesai atau gagal sehingga tidak dapat dibatalkan.',
        ]);

        return back();
    }

    public function download(Request $request, ExportLog $exportLog): StreamedResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        abort_if($user === null, 403);
        $this->authorizeExportType($user, $exportLog->type);

        if ($this->auth->effectiveRole($user) !== UserRole::SUPERADMIN) {
            abort_unless($exportLog->user_id === $user->id, 403);
        }

        abort_if(
            $exportLog->result_file_path === null
            || ! Storage::disk('local')->exists($exportLog->result_file_path),
            404,
        );

        return Storage::disk('local')->download($exportLog->result_file_path, $exportLog->file_name);
    }

    private function authorizeExportType(?User $user, string $type): void
    {
        abort_if($user === null, 403);

        $permission = MasterExportService::permissionFor($type);

        abort_unless($this->auth->can($user, $permission), 403);
    }
}
