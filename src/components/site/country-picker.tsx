import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Globe2, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { CONTINENT_ORDER, TIMEZONES, countriesInContinent, countryByCode, findCountry, flag, searchCountries, type Country } from "@/lib/countries";

/**
 * Searchable country picker covering every country and territory worldwide,
 * grouped by continent, with flag emoji. Stores the country *name* so existing
 * text columns (tour_events.country, directory rows) stay compatible.
 */
export function CountryPicker({
  value,
  onChange,
  placeholder = "Select a country",
  disabled,
  id,
  className,
}: {
  value: string;
  onChange: (value: string, country?: Country) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const boxRef = useRef<HTMLDivElement | null>(null);
  const selected = useMemo(() => findCountry(value), [value]);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const matches = useMemo(() => searchCountries(query), [query]);
  const grouped = useMemo(
    () =>
      CONTINENT_ORDER.map((continent) => ({
        continent,
        countries: matches.filter((country) => country.continent === continent),
      })).filter((group) => group.countries.length > 0),
    [matches],
  );

  function pick(country: Country) {
    onChange(country.name, country);
    setOpen(false);
    setQuery("");
  }

  return (
    <div ref={boxRef} className={cn("relative", className)}>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-lg border border-input bg-background px-3 py-2 text-left text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-ring/30 disabled:opacity-60"
      >
        <span className="text-base leading-none">{selected ? flag(selected.code) : "🌐"}</span>
        <span className={cn("min-w-0 flex-1 truncate", !selected && "text-muted-foreground")}>
          {selected?.name ?? (value || placeholder)}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" aria-hidden onClick={() => setOpen(false)} />
          <div className="absolute left-0 right-0 z-50 mt-1 overflow-hidden rounded-lg border border-border bg-card shadow-2xl">
            <div className="relative border-b border-border p-2">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search 249 countries and territories…"
                className="w-full rounded-md border border-input bg-background py-1.5 pl-8 pr-2 text-sm outline-none focus:border-primary"
              />
            </div>
            <div role="listbox" className="max-h-72 overflow-y-auto p-1">
              {grouped.length === 0 && (
                <p className="px-3 py-6 text-center text-sm text-muted-foreground">No country matches “{query}”.</p>
              )}
              {grouped.map((group) => (
                <div key={group.continent}>
                  <p className="sticky top-0 z-10 bg-card px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                    {group.continent} · {group.countries.length}
                  </p>
                  {group.countries.map((country) => {
                    const active = selected?.code === country.code;
                    return (
                      <button
                        key={country.code}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => pick(country)}
                        className={cn(
                          "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-secondary",
                          active && "bg-secondary",
                        )}
                      >
                        <span className="text-base leading-none">{flag(country.code)}</span>
                        <span className="min-w-0 flex-1 truncate">{country.name}</span>
                        {!country.independent && (
                          <span className="shrink-0 rounded border border-border px-1 text-[10px] uppercase text-muted-foreground">territory</span>
                        )}
                        {active && <Check className="h-3.5 w-3.5 shrink-0 text-success" />}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/** Timezone picker: a datalist of every IANA zone found in the country dataset. */
export function TimezoneInput({
  value,
  onChange,
  placeholder = "Asia/Manila",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Globe2 className="h-4 w-4 shrink-0 text-muted-foreground" />
      <input
        list="zone-timezones"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
      />
      <datalist id="zone-timezones">
        {TIMEZONES.map((zone) => (
          <option key={zone} value={zone} />
        ))}
      </datalist>
    </div>
  );
}

/** Compact continent filter chips used by the public tour page. */
export function ContinentChips({
  active,
  counts,
  onSelect,
}: {
  active: string | null;
  counts: Record<string, number>;
  onSelect: (continent: string | null) => void;
}) {
  const continents = CONTINENT_ORDER.filter((continent) => (counts[continent] ?? 0) > 0);
  if (continents.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => onSelect(null)}
        className={cn(
          "rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition",
          active === null ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-secondary",
        )}
      >
        All continents
      </button>
      {continents.map((continent) => (
        <button
          key={continent}
          type="button"
          onClick={() => onSelect(continent === active ? null : continent)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition",
            active === continent ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-secondary",
          )}
        >
          {continent} <span className="opacity-60">{counts[continent] ?? 0}</span>
        </button>
      ))}
    </div>
  );
}

export { countriesInContinent, countryByCode };
