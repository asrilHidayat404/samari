<?php

namespace App\Jobs;

use App\Models\ExportLog;
use App\Services\MasterExportService;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

class ProcessMasterExportJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 300;

    public function __construct(public readonly int $exportLogId) {}

    public function handle(MasterExportService $exportService): void
    {
        $exportLog = ExportLog::query()->find($this->exportLogId);
        if ($exportLog === null || $exportLog->status === 'cancelled') {
            return;
        }

        $exportService->processLog($exportLog);
    }

    public function failed(?Throwable $exception): void
    {
        $exportLog = ExportLog::query()->find($this->exportLogId);
        if ($exportLog === null || $exportLog->status === 'cancelled') {
            return;
        }

        $exportLog->update([
            'status' => 'failed',
            'errors' => [[
                'row' => 0,
                'message' => $exception?->getMessage() ?? 'Job export gagal diproses.',
            ]],
            'finished_at' => now(),
        ]);
    }
}
