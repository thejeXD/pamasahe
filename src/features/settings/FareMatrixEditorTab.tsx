import { useMemo, useState } from "react";
import { AlertTriangle, Check, Eye, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader } from "@/components/ui/dialog";
import { Badge, FieldInput, FieldSelect, SignboardCard } from "@/components/ui/primitives";
import { DEFAULT_FARE_MATRIX } from "@/domain/routes/defaultFareMatrix";
import {
  computeFareMatrixDiff,
  removeFareEntry,
  upsertFareEntry,
  validateFareMatrixConfig
} from "@/domain/routes/fareEngine";
import type { FareMatrixConfig } from "@/domain/routes/routeTypes";
import { cn } from "@/lib/cn";
import { useFareStore } from "@/stores/useFareStore";
import { useUiStore } from "@/stores/useUiStore";

export function FareMatrixEditorTab() {
  const savedMatrix = useFareStore((s) => s.fareMatrix);
  const isCustomized = useFareStore((s) => s.isCustomized);
  const saveFareMatrix = useFareStore((s) => s.saveFareMatrix);
  const restoreDefaultFareMatrix = useFareStore((s) => s.restoreDefaultFareMatrix);
  const restoreSingleRouteDefaults = useFareStore((s) => s.restoreSingleRouteDefaults);
  const addToast = useUiStore((s) => s.addToast);

  const [draft, setDraft] = useState<FareMatrixConfig>(() => structuredClone(savedMatrix));
  const [selectedRouteId, setSelectedRouteId] = useState(savedMatrix.routes[0].routeId);
  const [previewOpen, setPreviewOpen] = useState(false);

  // Add new fare entry form
  const [newOrigin, setNewOrigin] = useState("");
  const [newDest, setNewDest] = useState("");
  const [newRegular, setNewRegular] = useState("14");
  const [newDiscounted, setNewDiscounted] = useState("12");

  const activeRoute = useMemo(
    () => draft.routes.find((r) => r.routeId === selectedRouteId) ?? draft.routes[0],
    [draft, selectedRouteId]
  );

  const unsavedDiffs = useMemo(
    () => computeFareMatrixDiff(savedMatrix, draft),
    [savedMatrix, draft]
  );
  const defaultDiffs = useMemo(
    () => computeFareMatrixDiff(DEFAULT_FARE_MATRIX, draft),
    [draft]
  );
  const validation = useMemo(() => validateFareMatrixConfig(draft), [draft]);

  // Flat list of editable rows for the selected route
  const routeEntries = useMemo(() => {
    const rows: Array<{ origin: string; destination: string; regular: number; discounted: number }> =
      [];
    for (const origin of activeRoute.origins) {
      const destMap = activeRoute.matrix[origin];
      if (!destMap) continue;
      for (const dest of activeRoute.destinations) {
        const pair = destMap[dest];
        if (pair) {
          rows.push({
            origin,
            destination: dest,
            regular: pair.regular,
            discounted: pair.discounted
          });
        }
      }
      // Include any extra destinations not yet listed in destinations array
      for (const [dest, pair] of Object.entries(destMap)) {
        if (!activeRoute.destinations.includes(dest)) {
          rows.push({
            origin,
            destination: dest,
            regular: pair.regular,
            discounted: pair.discounted
          });
        }
      }
    }
    return rows;
  }, [activeRoute]);

  const handleCellEdit = (
    origin: string,
    destination: string,
    field: "regular" | "discounted",
    rawValue: string
  ) => {
    const num = Number(rawValue);
    const nextVal = Number.isFinite(num) ? num : 0;
    const currentPair = activeRoute.matrix[origin]?.[destination] ?? { regular: 14, discounted: 12 };
    const updated = upsertFareEntry(draft, activeRoute.routeId, origin, destination, {
      ...currentPair,
      [field]: nextVal
    });
    setDraft(updated);
  };

  const handleRemoveEntry = (origin: string, destination: string) => {
    if (routeEntries.length <= 1) {
      addToast("A route must keep at least one fare entry.", "error");
      return;
    }
    setDraft((prev) => removeFareEntry(prev, activeRoute.routeId, origin, destination));
  };

  const handleAddEntry = () => {
    const reg = Math.round(Number(newRegular));
    const disc = Math.round(Number(newDiscounted));
    if (!newOrigin.trim() || !newDest.trim()) {
      addToast("Enter both an Origin and a Destination stop name.", "error");
      return;
    }
    if (!Number.isFinite(reg) || reg <= 0 || !Number.isFinite(disc) || disc <= 0) {
      addToast("Regular and discounted fares must be positive numbers.", "error");
      return;
    }
    setDraft((prev) =>
      upsertFareEntry(prev, activeRoute.routeId, newOrigin.trim(), newDest.trim(), {
        regular: reg,
        discounted: disc
      })
    );
    setNewOrigin("");
    setNewDest("");
    addToast(`Added ${newOrigin.trim()} → ${newDest.trim()} to draft. Click Save to apply.`, "info");
  };

  const handleCommitSave = async () => {
    const res = await saveFareMatrix(draft);
    if (!res.ok) {
      addToast(res.errors?.[0] ?? "Fare matrix failed validation.", "error", 6500);
      return;
    }
    setPreviewOpen(false);
    addToast("Fare matrix saved. All Fare Guide views updated immediately.", "success");
  };

  const handleRestoreAllDefaults = async () => {
    await restoreDefaultFareMatrix();
    const fresh = useFareStore.getState().fareMatrix;
    setDraft(structuredClone(fresh));
    addToast("Official Diesel N Steel fare matrix restored (safety snapshot saved).", "success");
  };

  const handleRestoreCurrentRoute = async () => {
    await restoreSingleRouteDefaults(activeRoute.routeId);
    const fresh = useFareStore.getState().fareMatrix;
    setDraft(structuredClone(fresh));
    addToast(`${activeRoute.name} restored to official default fares.`, "success");
  };

  return (
    <div className="space-y-4">
      <SignboardCard accentColor="var(--color-kalsada-strong)">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-cream-deep/80 px-4 py-3.5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-signboard text-lg font-extrabold tracking-wider text-brand">
                CENTRALIZED FARE MATRIX EDITOR
              </h2>
              {isCustomized && <Badge variant="kalsada">CUSTOMIZED</Badge>}
              {unsavedDiffs.length > 0 && (
                <Badge variant="warning">{unsavedDiffs.length} UNSAVED CHANGE(S)</Badge>
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted">
              Update regular or discounted fares, add entries, or remove stops without editing source code.
              Every Fare Guide view reads directly from this configuration.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={unsavedDiffs.length === 0}
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="size-3.5" />
              <span>PREVIEW CHANGES ({unsavedDiffs.length})</span>
            </Button>

            <Button
              variant="primary"
              size="sm"
              disabled={unsavedDiffs.length === 0 || !validation.valid}
              onClick={handleCommitSave}
            >
              <Save className="size-3.5" />
              <span>SAVE MATRIX</span>
            </Button>
          </div>
        </div>

        {/* Route Selector & Reset Controls */}
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line bg-cream px-4 py-3">
          <label className="flex min-w-60 flex-1 flex-col gap-1 sm:max-w-sm">
            <span className="text-[10px] font-extrabold tracking-wider text-muted">
              EDITING ROUTE DIRECTION
            </span>
            <FieldSelect
              aria-label="Route to edit"
              value={activeRoute.routeId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
            >
              {draft.routes.map((r) => (
                <option key={r.routeId} value={r.routeId}>
                  {r.name} ({Object.values(r.matrix).reduce((acc, m) => acc + Object.keys(m).length, 0)} pairs)
                </option>
              ))}
            </FieldSelect>
          </label>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleRestoreCurrentRoute}>
              <RotateCcw className="size-3.5" />
              <span>RESET THIS ROUTE</span>
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={defaultDiffs.length === 0 && !isCustomized}
              onClick={handleRestoreAllDefaults}
            >
              <RotateCcw className="size-3.5" />
              <span>RESTORE ALL DEFAULTS</span>
            </Button>
          </div>
        </div>

        {/* Validation Alerts */}
        {(validation.errors.length > 0 || validation.warnings.length > 0) && (
          <div className="space-y-2 border-b border-line bg-paper p-3.5">
            {validation.errors.map((err) => (
              <div
                key={err}
                role="alert"
                className="flex items-start gap-2 border-l-4 border-discount bg-discount-soft px-3 py-2 text-xs font-bold text-discount"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>{err}</span>
              </div>
            ))}
            {validation.warnings.map((warn) => (
              <div
                key={warn}
                className="flex items-start gap-2 border-l-4 border-warning bg-warning-soft px-3 py-2 text-xs font-semibold text-amber-950"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
                <span>{warn}</span>
              </div>
            ))}
          </div>
        )}

        {/* Add New Entry Bar */}
        <div className="border-b border-line bg-sky-50/60 p-4">
          <span className="mb-2 block text-[10px] font-extrabold tracking-[0.12em] text-brand uppercase">
            ADD NEW ORIGIN → DESTINATION FARE ENTRY
          </span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_5.5rem_5.5rem_auto]">
            <div>
              <FieldInput
                list={`origins-${activeRoute.routeId}`}
                value={newOrigin}
                onChange={(e) => setNewOrigin(e.target.value)}
                placeholder="Origin (e.g. San Jose)"
                aria-label="New origin stop"
              />
              <datalist id={`origins-${activeRoute.routeId}`}>
                {activeRoute.stations.map((s) => (
                  <option key={s.name} value={s.name} />
                ))}
              </datalist>
            </div>
            <div>
              <FieldInput
                list={`dests-${activeRoute.routeId}`}
                value={newDest}
                onChange={(e) => setNewDest(e.target.value)}
                placeholder="Destination (e.g. Matimbo)"
                aria-label="New destination stop"
              />
              <datalist id={`dests-${activeRoute.routeId}`}>
                {activeRoute.stations.map((s) => (
                  <option key={s.name} value={s.name} />
                ))}
              </datalist>
            </div>
            <FieldInput
              type="number"
              min={1}
              value={newRegular}
              onChange={(e) => setNewRegular(e.target.value)}
              placeholder="Reg ₱"
              aria-label="New regular fare"
            />
            <FieldInput
              type="number"
              min={1}
              value={newDiscounted}
              onChange={(e) => setNewDiscounted(e.target.value)}
              placeholder="Disc ₱"
              aria-label="New discounted fare"
            />
            <Button variant="asphalt" size="md" onClick={handleAddEntry}>
              <Plus className="size-4 text-kalsada" />
              <span>ADD ENTRY</span>
            </Button>
          </div>
        </div>

        {/* Editable Fare Table */}
        <div className="max-h-[540px] overflow-auto bg-paper">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 bg-asphalt text-[10px] font-extrabold tracking-wider text-cream">
              <tr>
                <th className="px-3 py-2.5">ORIGIN (SAKAYAN)</th>
                <th className="px-3 py-2.5">DESTINATION (BABAAN)</th>
                <th className="w-28 px-3 py-2.5 text-right">REGULAR (₱)</th>
                <th className="w-28 px-3 py-2.5 text-right text-kalsada">DISCOUNT (₱)</th>
                <th className="w-16 px-3 py-2.5 text-center">DEL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {routeEntries.map((row) => {
                const isModifiedFromSaved = unsavedDiffs.some(
                  (d) =>
                    d.routeId === activeRoute.routeId &&
                    d.origin === row.origin &&
                    d.destination === row.destination
                );
                return (
                  <tr
                    key={`${row.origin}__${row.destination}`}
                    className={cn("hover:bg-cream/60", isModifiedFromSaved && "bg-kalsada-soft/50")}
                  >
                    <td className="px-3 py-2 font-bold text-ink">{row.origin}</td>
                    <td className="px-3 py-2 font-bold text-brand">{row.destination}</td>
                    <td className="px-3 py-1.5 text-right">
                      <FieldInput
                        type="number"
                        min={1}
                        aria-label={`Regular fare ${row.origin} to ${row.destination}`}
                        value={row.regular}
                        onChange={(e) =>
                          handleCellEdit(row.origin, row.destination, "regular", e.target.value)
                        }
                        className="min-h-8 py-1 text-right font-mono text-xs font-extrabold"
                      />
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      <FieldInput
                        type="number"
                        min={1}
                        aria-label={`Discounted fare ${row.origin} to ${row.destination}`}
                        value={row.discounted}
                        onChange={(e) =>
                          handleCellEdit(row.origin, row.destination, "discounted", e.target.value)
                        }
                        className="min-h-8 py-1 text-right font-mono text-xs font-extrabold text-discount"
                      />
                    </td>
                    <td className="px-3 py-1.5 text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted hover:text-discount"
                        aria-label={`Remove ${row.origin} to ${row.destination}`}
                        onClick={() => handleRemoveEntry(row.origin, row.destination)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </SignboardCard>

      {/* Change Preview Diff Dialog */}
      <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent maxWidthClass="max-w-2xl">
          <DialogHeader
            kicker="FARE MATRIX REVIEW"
            title="CHANGE PREVIEW"
            subtitle={`${unsavedDiffs.length} pending modification(s) across routes`}
          />
          <DialogBody>
            {unsavedDiffs.length === 0 ? (
              <p className="text-xs text-muted">No unsaved changes to preview.</p>
            ) : (
              <div className="max-h-96 divide-y divide-line overflow-y-auto border border-line bg-paper text-xs">
                {unsavedDiffs.map((diff) => (
                  <div
                    key={`${diff.routeId}-${diff.origin}-${diff.destination}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                  >
                    <div>
                      <Badge
                        variant={
                          diff.kind === "added"
                            ? "success"
                            : diff.kind === "removed"
                              ? "discount"
                              : "kalsada"
                        }
                        className="mr-2"
                      >
                        {diff.kind}
                      </Badge>
                      <strong className="text-ink">
                        {diff.routeName}: {diff.origin} → {diff.destination}
                      </strong>
                    </div>
                    <div className="font-mono font-bold">
                      {diff.previous && (
                        <span className="text-muted line-through">
                          ₱{diff.previous.regular}/₱{diff.previous.discounted}
                        </span>
                      )}
                      {diff.previous && diff.next && <span className="mx-1.5 text-muted">→</span>}
                      {diff.next && (
                        <span className="text-brand">
                          ₱{diff.next.regular}/₱{diff.next.discounted}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setPreviewOpen(false)}>
              KEEP EDITING
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={!validation.valid}
              onClick={handleCommitSave}
            >
              <Check className="size-3.5" />
              <span>APPLY &amp; SAVE CHANGES</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
