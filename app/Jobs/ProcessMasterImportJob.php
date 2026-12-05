<?php

namespace App\Jobs;

use App\Models\ImportLog;
use App\Services\MasterImportService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Storage;
use Throwable;

class ProcessMasterImportJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 120;

    public function __construct(public readonly int $importLogId) {}

    public function handle(MasterImportService $importService): void
    {
        $importLog = ImportLog::query()->find($this->importLogId);
        if ($importLog === null) {
            return;
        }

        $importService->processLog($importLog);
    }

    public function failed(?Throwable $exception): void
    {
        $importLog = ImportLog::query()->find($this->importLogId);
        if ($importLog === null) {
            return;
        }

        Storage::disk('local')->delete($importLog->file_path);

        $importLog->update([
            'status' => 'failed',
            'errors' => [[
                'row' => 0,
                'message' => $exception?->getMessage() ?? 'Job import gagal diproses.',
            ]],
            'finished_at' => now(),
        ]);
    }
}
