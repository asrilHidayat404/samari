<?php

namespace App\Jobs;

use App\Models\ImportLog;
use App\Services\MasterImportService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Queue\MaxAttemptsExceededException;
use Throwable;

class ProcessMasterImportJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 3600;

    public function __construct(public readonly int $importLogId) {}

    public function handle(MasterImportService $importService): void
    {
        $importLog = ImportLog::query()->find($this->importLogId);
        if ($importLog === null || $importLog->status === 'cancelled') {
            return;
        }

        $importService->processLog($importLog);
    }

    public function failed(?Throwable $exception): void
    {
        $importLog = ImportLog::query()->find($this->importLogId);
        if ($importLog === null || $importLog->status === 'cancelled') {
            return;
        }

        $message = $exception instanceof MaxAttemptsExceededException
            ? 'Proses import gagal di server (job kehabisan batas percobaan eksekusi). Silakan coba lagi.'
            : ($exception?->getMessage() ?? 'Job import gagal diproses.');

        $importLog->update([
            'status' => 'failed',
            'errors' => [[
                'row' => 0,
                'message' => $message,
            ]],
            'finished_at' => now(),
        ]);
    }
}
