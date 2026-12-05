import { Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

export function ThemeToggle({ className }: { className?: string }) {
    const { resolvedAppearance, updateAppearance } = useAppearance();

    const isDark = resolvedAppearance === 'dark';

    const toggleTheme = () => {
        updateAppearance(isDark ? 'light' : 'dark');
    };

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={toggleTheme}
                    aria-label={
                        isDark ? 'Ubah ke Light Mode' : 'Ubah ke Dark Mode'
                    }
                    className={cn('size-8', className)}
                >
                    {isDark ? (
                        <Sun className="size-4 text-amber-400" />
                    ) : (
                        <Moon className="size-4" />
                    )}
                </Button>
            </TooltipTrigger>
            <TooltipContent>
                {isDark ? 'Light Mode' : 'Dark Mode'}
            </TooltipContent>
        </Tooltip>
    );
}
