import { GraduationCap } from 'lucide-react';

export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-8 items-center justify-center rounded-md bg-gradient-to-br from-[#1e9e44] to-emerald-700 text-white shadow-xs ring-1 ring-emerald-500/30">
                <GraduationCap className="size-4" />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold tracking-tight">
                    SAMARI
                </span>
                <span className="truncate text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    Raudhatul Ihsan
                </span>
            </div>
        </>
    );
}
