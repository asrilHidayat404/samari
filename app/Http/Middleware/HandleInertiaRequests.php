<?php

namespace App\Http\Middleware;

use App\Http\Controllers\ImpersonationController;
use App\Models\User;
use App\Services\AuthorizationService;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $stack = $request->session()->get(ImpersonationController::STACK_SESSION_KEY, []);
        $previousUserId = is_array($stack) && $stack !== [] ? end($stack) : null;
        $impersonator = is_numeric($previousUserId)
            ? User::query()->select(['id', 'name'])->find((int) $previousUserId)
            : null;

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
                'access' => $user !== null
                    ? app(AuthorizationService::class)->frontendPayload($user)
                    : null,
                'impersonating' => $impersonator !== null ? [
                    'id' => $impersonator->id,
                    'name' => $impersonator->name,
                ] : null,
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
