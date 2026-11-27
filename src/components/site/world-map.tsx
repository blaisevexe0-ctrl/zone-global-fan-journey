import { useMemo, useState } from "react";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import worldTopology from "world-atlas/countries-110m.json";
import { countryByNumeric, flag } from "@/lib/countries";
import type { StopPhase } from "@/lib/tour-status";
import { cn } from "@/lib/utils";

/**
 * Interactive world map. Only countries with published stops are highlighted, so
 * the map never implies that an unconfirmed country is a tour destination.
 */
export interface MapStop {
  code: string;
  name: string;
  phase: StopPhase;
  stops: number;
  nextDate: string | null;
}

const WIDTH = 1000;
const HEIGHT = 500;

interface Shape {
  id: string;
  name: string;
  code: string;
  d: string;
}

let shapeCache: Shape[] | null = null;

function buildShapes(): Shape[] {
  if (shapeCache) return shapeCache;
  const topology = worldTopology as unknown as {
    objects: { countries: unknown };
  };
  const collection = feature(topology as never, topology.objects.countries as never) as unknown as {
    features: { id?: string | number; properties?: { name?: string } }[];
  };
  const projection = geoNaturalEarth1().fitExtent(
    [
      [6, 6],
      [WIDTH - 6, HEIGHT - 6],
    ],
    { type: "Sphere" } as never,
  );
  const path = geoPath(projection);
  shapeCache = collection.features
    .map((shape) => {
      const numeric = String(shape.id ?? "").padStart(3, "0");
      const country = countryByNumeric(numeric);
      const d = path(shape as never);
      if (!d || !country) return null;
      return { id: numeric, name: country.name, code: country.code, d };
    })
    .filter((shape): shape is Shape => shape !== null);
  return shapeCache;
}

const PHASE_CLASS: Record<StopPhase, string> = {
  upcoming: "fill-primary",
  ongoing: "fill-success",
  "sold-out": "fill-warning",
  completed: "fill-muted-foreground",
  cancelled: "fill-muted-foreground",
  tba: "fill-primary",
};

const PHASE_OPACITY: Record<StopPhase, number> = {
  upcoming: 0.85,
  ongoing: 1,
  "sold-out": 0.75,
  completed: 0.35,
  cancelled: 0.3,
  tba: 0.45,
};

const PHASE_LABEL: Record<StopPhase, string> = {
  upcoming: "Upcoming / on sale",
  ongoing: "Show day",
  "sold-out": "Sold out",
  completed: "Completed",
  cancelled: "Cancelled",
  tba: "To be announced",
};

export function WorldMap({
  stops,
  selected,
  onSelect,
  className,
}: {
  stops: MapStop[];
  selected?: string | null;
  onSelect?: (code: string | null) => void;
  className?: string;
}) {
  const shapes = useMemo(buildShapes, []);
  const [hovered, setHovered] = useState<string | null>(null);
  const byCode = useMemo(() => new Map(stops.map((stop) => [stop.code, stop])), [stops]);
  const focus = hovered ?? selected ?? null;
  const focused = focus ? byCode.get(focus) : undefined;

  const dateFormatter = useMemo(
    () => new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }),
    [],
  );

  return (
    <div className={cn("relative", className)}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="h-auto w-full select-none"
        role="img"
        aria-label={`World map with ${stops.length} published tour ${stops.length === 1 ? "country" : "countries"}`}
      >
        <rect width={WIDTH} height={HEIGHT} className="fill-transparent" />
        {shapes.map((shape) => {
          const stop = byCode.get(shape.code);
          const isFocus = focus === shape.code;
          return (
            <path
              key={shape.id}
              d={shape.d}
              role={stop ? "button" : undefined}
              tabIndex={stop ? 0 : -1}
              aria-label={stop ? `${stop.name}: ${stop.stops} stop${stop.stops === 1 ? "" : "s"}, ${PHASE_LABEL[stop.phase]}` : undefined}
              className={cn(
                "stroke-border transition-[opacity,filter] duration-150",
                stop ? PHASE_CLASS[stop.phase] : "fill-secondary",
                stop && "cursor-pointer hover:brightness-125 focus:outline-none focus:brightness-125",
                isFocus && "brightness-125",
              )}
              style={{ opacity: stop ? PHASE_OPACITY[stop.phase] : 0.55, strokeWidth: 0.5 }}
              onMouseEnter={() => setHovered(shape.code)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(shape.code)}
              onBlur={() => setHovered(null)}
              onClick={() => {
                if (!stop) return;
                onSelect?.(selected === shape.code ? null : shape.code);
              }}
              onKeyDown={(event) => {
                if (!stop) return;
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onSelect?.(selected === shape.code ? null : shape.code);
                }
              }}
            />
          );
        })}
      </svg>

      <div className="mt-3 flex min-h-8 flex-wrap items-center justify-between gap-3 text-xs">
        <p className="text-muted-foreground">
          {focused ? (
            <span className="text-foreground">
              <span className="mr-1">{flag(focused.code)}</span>
              <strong className="font-semibold">{focused.name}</strong>
              {" · "}
              {focused.stops} {focused.stops === 1 ? "stop" : "stops"} · {PHASE_LABEL[focused.phase]}
              {focused.nextDate ? ` · ${dateFormatter.format(new Date(focused.nextDate))}` : ""}
            </span>
          ) : stops.length > 0 ? (
            "Hover or tap a highlighted country to see its stops."
          ) : (
            "No confirmed destinations published yet."
          )}
        </p>
        <ul className="flex flex-wrap items-center gap-3">
          {(["upcoming", "ongoing", "sold-out", "completed"] as StopPhase[]).map((phase) => (
            <li key={phase} className="flex items-center gap-1.5 text-muted-foreground">
              <span
                className={cn("h-2.5 w-2.5 rounded-sm", PHASE_CLASS[phase].replace("fill-", "bg-"))}
                style={{ opacity: PHASE_OPACITY[phase] }}
              />
              {PHASE_LABEL[phase]}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
