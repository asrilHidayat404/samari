<?php

namespace App\Http\Controllers\Master;

use App\Enums\Permission;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Master\MasterImportRequest;
use App\Models\ImportLog;
use App\Models\User;
use App\Services\AuthorizationService;
use App\Services\MasterImportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class MasterImportController extends Controller
{
    public function __construct(
        private readonly MasterImportService $importService,
        private readonly AuthorizationService $auth,
    ) {}

    public function template(Request $request, string $type): StreamedResponse
    {
        abort_unless(in_array($type, MasterImportService::allowedTypes(), true), 404);
        $this->authorizeImportType($request->user(), $type);

        $format = $request->query('format') === 'csv' ? 'csv' : 'xlsx';

        return $this->importService->downloadTemplate($type, $format);
    }

    public function store(MasterImportRequest $request): RedirectResponse
    {
        /** @var string $type */
        $type = $request->validated('type');
        $this->authorizeImportType($request->user(), $type);

        /** @var UploadedFile $file */
        $file = $request->file('file');

        $this->importService->enqueue($type, $file, $request->user()?->id);

        Inertia::flash('toast', [
            'type' => 'info',
            'message' => 'File import masuk ke antrean job dan sedang diproses di latar belakang.',
        ]);

        return back();
    }

    public function status(Request $request, string $type): JsonResponse
    {
        abort_unless(in_array($type, MasterImportService::allowedTypes(), true), 404);
        $this->authorizeImportType($request->user(), $type);

        // When a `page` query param is present, return a paginated history page.
        if ($request->has('page')) {
            $page = (int) $request->query('page', 1);
            $perPage = (int) $request->query('per_page', 10);

            return response()->json(
                $this->importService->paginatedLogs(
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
            'logs' => $this->importService->recentLogs($type, $request->user()),
        ]);
    }

    public function cancel(Request $request, ImportLog $importLog): RedirectResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        abort_if($user === null, 403);
        $this->authorizeImportType($user, $importLog->type);

        if ($this->auth->effectiveRole($user) !== UserRole::SUPERADMIN) {
            abort_unless($importLog->user_id === $user->id, 403);
        }

        $cancelled = $this->importService->cancelLog($importLog);

        Inertia::flash('toast', [
            'type' => $cancelled ? 'info' : 'error',
            'message' => $cancelled
                ? 'Import dibatalkan. Proses yang masih berjalan akan berhenti pada batch berikutnya.'
                : 'Import sudah selesai atau gagal sehingga tidak dapat dibatalkan.',
        ]);

        return back();
    }

    public function downloadOriginal(Request $request, ImportLog $importLog): StreamedResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        abort_if($user === null, 403);
        $this->authorizeImportType($user, $importLog->type);

        if ($this->auth->effectiveRole($user) !== UserRole::SUPERADMIN) {
            abort_unless($importLog->user_id === $user->id, 403);
        }

        abort_if(
            ! Storage::disk('local')->exists($importLog->file_path),
            404,
        );

        return Storage::disk('local')->download($importLog->file_path, $importLog->file_name);
    }

    public function downloadErrors(Request $request, ImportLog $importLog): StreamedResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        abort_if($user === null, 403);
        $this->authorizeImportType($user, $importLog->type);

        if ($this->auth->effectiveRole($user) !== UserRole::SUPERADMIN) {
            abort_unless($importLog->user_id === $user->id, 403);
        }

        $errorFilePath = $importLog->error_file_path;
        abort_if(
            $errorFilePath === null || ! Storage::disk('local')->exists($errorFilePath),
            404,
        );

        $downloadName = $this->importService->buildErrorDownloadFilename(
            $importLog->file_name,
            $errorFilePath,
        );

        return Storage::disk('local')->download($errorFilePath, $downloadName);
    }

    private function authorizeImportType(?User $user, string $type): void
    {
        abort_if($user === null, 403);

        $permission = match ($type) {
            MasterImportService::TYPE_TEACHERS => Permission::TEACHERS_IMPORT,
            MasterImportService::TYPE_STAFF => Permission::STAFF_IMPORT,
            MasterImportService::TYPE_STUDENTS => Permission::STUDENTS_IMPORT,
            default => null,
        };

        abort_unless($permission !== null && $this->auth->can($user, $permission), 403);
    }
}
