import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { FieldInput } from "@/components/ui/primitives";
import type { StationMeta } from "@/domain/routes/routeTypes";
import { cn } from "@/lib/cn";

interface StopPickerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  stops: StationMeta[];
  selectedStopName: string | null;
  onSelect: (stop: StationMeta) => void;
}

export function StopPickerModal({
  open,
  onOpenChange,
  title,
  subtitle = "Ordered along active route direction",
  stops,
  selectedStopName,
  onSelect
}: StopPickerModalProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stops;
    return stops.filter((st) =>
      `${st.code} ${st.label} ${st.name} ${st.sub ?? ""}`.toLowerCase().includes(q)
    );
  }, [query, stops]);

  const handleOpenChange = (next: boolean) => {
    if (!next) setQuery("");
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent maxWidthClass="max-w-md">
        <DialogHeader kicker="ROUTE STOP" title={title} subtitle={subtitle} />
        <DialogBody className="gap-3 p-3 sm:p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <FieldInput
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search station name or code..."
              aria-label="Search stops"
              className="pl-9"
              autoFocus
            />
          </div>

          <div
            role="listbox"
            aria-label={title}
            className="max-h-[55vh] divide-y divide-line overflow-y-auto border border-line bg-paper"
          >
            {filtered.length === 0 ? (
              <p className="p-6 text-center text-xs font-semibold text-muted">
                No matching stops found.
              </p>
            ) : (
              filtered.map((stop) => {
                const isSelected = stop.name === selectedStopName;
                return (
                  <button
                    key={stop.name}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onSelect(stop);
                      handleOpenChange(false);
                    }}
                    className={cn(
                      "grid min-h-12 w-full grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-2.5 px-3 py-2 text-left transition hover:bg-cream",
                      isSelected && "bg-kalsada-soft shadow-[inset_4px_0_0_var(--color-kalsada)]"
                    )}
                  >
                    <span className="grid size-8 place-items-center bg-brand font-mono text-[10px] font-extrabold text-white">
                      {stop.code}
                    </span>
                    <div className="min-w-0">
                      <strong className="block truncate font-signboard text-base font-extrabold tracking-wide text-ink">
                        {stop.label}
                      </strong>
                      {stop.label !== stop.name && (
                        <span className="block truncate text-[10px] text-muted">{stop.name}</span>
                      )}
                    </div>
                    {stop.sub && (
                      <span className="bg-cream-deep px-1.5 py-0.5 text-[9px] font-extrabold tracking-wider text-muted uppercase">
                        {stop.sub}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
