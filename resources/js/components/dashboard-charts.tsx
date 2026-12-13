import { useId, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

export type DonutSegment = {
    label: string;
    value: number;
    color: string;
};

export type BarSeriesPoint = {
    label: string;
    values: {
        key: string;
        label: string;
        value: number;
        color: string;
    }[];
};

export type HorizontalMatrixItem = {
    label: string;
    sublabel?: string;
    value: number;
    max: number;
    displayValue: string;
    barColor?: string;
};

export function DataSourceBadge({ source }: { source: 'real' | 'dummy' }) {
    if (source === 'real') {
        return (
            <Badge
                variant="outline"
                className="border-emerald-500/30 bg-emerald-500/12 text-[10px] font-medium text-emerald-700 dark:border-emerald-400/30 dark:bg-emerald-500/15 dark:text-emerald-300"
            >
                Data Real
            </Badge>
        );
    }

    return (
        <Badge
            variant="outline"
            className="border-amber-500/30 bg-amber-500/12 text-[10px] font-medium text-amber-700 dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-300"
        >
            Data Dummy
        </Badge>
    );
}

export function DonutChart({
    segments,
    centerLabel,
    centerValue,
    valueFormatter = (v) => v.toLocaleString('id-ID'),
}: {
    segments: DonutSegment[];
    centerLabel: string;
    centerValue: string | number;
    valueFormatter?: (value: number) => string;
}) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const total = segments.reduce((sum, item) => sum + item.value, 0);

    const radius = 42;
    const strokeWidth = 14;
    const circumference = 2 * Math.PI * radius;

    let cumulativeLength = 0;
    const computedSegments = segments.map((seg) => {
        const fraction = total > 0 ? seg.value / total : 0;
        const segmentLength = fraction * circumference;
        const offset = -cumulativeLength;
        cumulativeLength += segmentLength;

        return {
            ...seg,
            fraction,
            percent: total > 0 ? Math.round(fraction * 100) : 0,
            dasharray: `${segmentLength} ${circumference}`,
            dashoffset: offset,
        };
    });

    const activeSegment =
        hoveredIndex !== null ? computedSegments[hoveredIndex] : null;

    return (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
            <div className="relative flex size-36 shrink-0 items-center justify-center">
                <svg
                    viewBox="0 0 112 112"
                    className="size-full -rotate-90 overflow-visible"
                    role="img"
                    aria-label={centerLabel}
                >
                    <circle
                        cx="56"
                        cy="56"
                        r={radius}
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={strokeWidth}
                        className="text-muted/60"
                    />
                    {total > 0 &&
                        computedSegments.map((seg, idx) => {
                            if (seg.value <= 0) {
                                return null;
                            }
                            const isActive = hoveredIndex === idx;
                            return (
                                <circle
                                    key={seg.label}
                                    cx="56"
                                    cy="56"
                                    r={radius}
                                    fill="none"
                                    stroke={seg.color}
                                    strokeWidth={
                                        isActive ? strokeWidth + 3 : strokeWidth
                                    }
                                    strokeDasharray={seg.dasharray}
                                    strokeDashoffset={seg.dashoffset}
                                    strokeLinecap="butt"
                                    className="cursor-pointer transition-all duration-200"
                                    opacity={
                                        hoveredIndex === null || isActive
                                            ? 1
                                            : 0.45
                                    }
                                    onMouseEnter={() => setHoveredIndex(idx)}
                                    onMouseLeave={() => setHoveredIndex(null)}
                                />
                            );
                        })}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
                    <span className="text-lg font-bold tracking-tight">
                        {activeSegment
                            ? `${activeSegment.percent}%`
                            : centerValue}
                    </span>
                    <span className="line-clamp-1 text-[10px] font-medium text-muted-foreground">
                        {activeSegment ? activeSegment.label : centerLabel}
                    </span>
                </div>
            </div>

            <ScrollArea
                className={cn(
                    'w-full sm:min-w-0 sm:flex-1',
                    computedSegments.length > 4 ? 'h-44 sm:h-36' : 'h-auto',
                )}
            >
                <div className="space-y-1 pr-3">
                    {computedSegments.map((seg, idx) => (
                        <div
                            key={seg.label}
                            onMouseEnter={() => setHoveredIndex(idx)}
                            onMouseLeave={() => setHoveredIndex(null)}
                            className={cn(
                                'flex cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 text-xs transition-colors',
                                hoveredIndex === idx
                                    ? 'bg-muted/80'
                                    : 'hover:bg-muted/40',
                            )}
                        >
                            <span className="flex min-w-0 flex-1 items-center gap-2.5">
                                <span
                                    className="size-2.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: seg.color }}
                                />
                                <span
                                    className="truncate font-medium"
                                    title={seg.label}
                                >
                                    {seg.label}
                                </span>
                            </span>
                            <span className="flex shrink-0 items-baseline gap-2 pl-2 tabular-nums">
                                <strong className="font-semibold">
                                    {valueFormatter(seg.value)}
                                </strong>
                                <span className="min-w-10 text-right text-muted-foreground">
                                    ({seg.percent}%)
                                </span>
                            </span>
                        </div>
                    ))}
                </div>
            </ScrollArea>
        </div>
    );
}

export function VerticalBarChart({
    data,
    height = 190,
    valueFormatter = (v) => v.toLocaleString('id-ID'),
}: {
    data: BarSeriesPoint[];
    height?: number;
    valueFormatter?: (value: number) => string;
}) {
    const [hoveredKey, setHoveredKey] = useState<string | null>(null);
    const allValues = data.flatMap((group) =>
        group.values.map((item) => item.value),
    );
    const maxVal = Math.max(...allValues, 1);

    const legendItems = data[0]?.values ?? [];

    return (
        <div className="space-y-3">
            {legendItems.length > 1 && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                    {legendItems.map((series) => (
                        <div
                            key={series.key}
                            className="flex items-center gap-2"
                        >
                            <span
                                className="size-2.5 rounded-xs"
                                style={{ backgroundColor: series.color }}
                            />
                            <span className="text-muted-foreground">
                                {series.label}
                            </span>
                        </div>
                    ))}
                </div>
            )}

            <div
                className="relative flex flex-col justify-end"
                style={{ height }}
            >
                <div className="pointer-events-none absolute inset-x-0 top-0 bottom-7 flex flex-col justify-between">
                    {[100, 50, 0].map((pct) => (
                        <div
                            key={pct}
                            className="flex items-center gap-2 border-b border-dashed border-border/70 pb-0.5 text-[10px] text-muted-foreground/80"
                        >
                            <span className="w-8 text-right font-mono">
                                {valueFormatter(
                                    Math.round((maxVal * pct) / 100),
                                )}
                            </span>
                        </div>
                    ))}
                </div>

                <div className="relative z-10 flex h-full items-end gap-3 pl-10">
                    {data.map((group) => (
                        <div
                            key={group.label}
                            className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                        >
                            <div className="flex h-[calc(100%-1.75rem)] w-full items-end justify-center gap-1">
                                {group.values.map((bar) => {
                                    const barId = `${group.label}-${bar.key}`;
                                    const pct =
                                        bar.value > 0
                                            ? Math.max(
                                                  6,
                                                  Math.round(
                                                      (bar.value / maxVal) *
                                                          100,
                                                  ),
                                              )
                                            : 2;
                                    const isHovered = hoveredKey === barId;

                                    return (
                                        <div
                                            key={bar.key}
                                            className="group relative flex h-full max-w-9 flex-1 flex-col items-center justify-end"
                                            onMouseEnter={() =>
                                                setHoveredKey(barId)
                                            }
                                            onMouseLeave={() =>
                                                setHoveredKey(null)
                                            }
                                        >
                                            {isHovered && (
                                                <span className="mb-1 rounded bg-foreground px-1.5 py-0.5 font-mono text-[10px] font-medium whitespace-nowrap text-background shadow-xs">
                                                    {valueFormatter(bar.value)}
                                                </span>
                                            )}
                                            <div
                                                className="w-full rounded-t-md transition-all duration-300"
                                                style={{
                                                    height: `${pct}%`,
                                                    backgroundColor: bar.color,
                                                    opacity:
                                                        hoveredKey === null ||
                                                        isHovered
                                                            ? 0.92
                                                            : 0.5,
                                                }}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                            <span className="line-clamp-1 h-5 text-center text-[11px] font-medium text-muted-foreground">
                                {group.label}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export function HorizontalBarMatrix({
    items,
}: {
    items: HorizontalMatrixItem[];
}) {
    return (
        <div className="space-y-3">
            {items.map((item) => {
                const ratio =
                    item.max > 0
                        ? Math.min(
                              100,
                              Math.round((item.value / item.max) * 100),
                          )
                        : 0;

                return (
                    <div key={item.label} className="space-y-1.5">
                        <div className="flex items-start justify-between gap-4 text-xs">
                            <div className="min-w-0 flex-1">
                                <span
                                    className="font-medium"
                                    title={item.label}
                                >
                                    {item.label}
                                </span>
                                {item.sublabel && (
                                    <span className="ml-2 text-muted-foreground">
                                        ({item.sublabel})
                                    </span>
                                )}
                            </div>
                            <span className="shrink-0 font-mono font-medium whitespace-nowrap tabular-nums">
                                {item.displayValue}
                            </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                    width: `${ratio}%`,
                                    backgroundColor: item.barColor ?? '#1e9e44',
                                }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export function MiniSparkline({
    points,
    color = '#1e9e44',
}: {
    points: number[];
    color?: string;
}) {
    const gradientId = useId();
    const min = Math.min(...points);
    const max = Math.max(...points);
    const range = max - min || 1;
    const width = 100;
    const height = 28;

    const coords = points.map((val, idx) => {
        const x =
            points.length > 1 ? (idx / (points.length - 1)) * width : width / 2;
        const y = height - 4 - ((val - min) / range) * (height - 8);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

    const linePath = `M ${coords.join(' L ')}`;
    const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-7 w-full overflow-visible"
            preserveAspectRatio="none"
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={color} stopOpacity="0.02" />
                </linearGradient>
            </defs>
            <path d={areaPath} fill={`url(#${gradientId})`} />
            <path
                d={linePath}
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
