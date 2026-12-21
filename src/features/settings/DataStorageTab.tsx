import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Database,
  Download,
  History,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogHeader } from "@/components/ui/dialog";
import { Badge, FieldInput, SignboardCard } from "@/components/ui/primitives";
import {
  parseAndPreviewBackup,
  triggerJsonDownload,
  type ParsedBackupPreview
} from "@/db/backupService";
import { estimateStorageUsage } from "@/db/pamasaheDb";
import { formatDateShort, formatTime } from "@/domain/trips/tripMath";
import { useFareStore } from "@/stores/useFareStore";
import { useSettingsStore } from "@/stores/useSettingsStore";
import { useShortcutsStore } from "@/stores/useShortcutsStore";
import { useTripsStore } from "@/stores/useTripsStore";
import { useUiStore } from "@/stores/useUiStore";

function formatBytes(bytes: number | null): string {
  if (bytes === null) return "Unavailable";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DataStorageTab() {
  const trips = useTripsStore((s) => s.trips);
  const activeTrip = useTripsStore((s) => s.activeTrip);
  const statSnapshots = useTripsStore((s) => s.statSnapshots);
  const safetyBackups = useTripsStore((s) => s.safetyBackups);
  const idbAvailable = useTripsStore((s) => s.idbAvailable);
  const migrationResult = useTripsStore((s) => s.migrationResult);
  const corruptRecovery = useTripsStore((s) => s.corruptRecovery);
  const createCurrentBackupEnvelope = useTripsStore((s) => s.createCurrentBackupEnvelope);
  const applyBackupMerge = useTripsStore((s) => s.applyBackupMerge);
  const applyBackupReplace = useTripsStore((s) => s.applyBackupReplace);
  const restoreSafetySnapshotById = useTripsStore((s) => s.restoreSafetySnapshotById);
  const clearAllTripHistory = useTripsStore((s) => s.clearAllTripHistory);
  const salvageCorruptLegacyData = useTripsStore((s) => s.salvageCorruptLegacyData);

  const settings = useSettingsStore((s) => s.settings);
  const markBackupExported = useSettingsStore((s) => s.markBackupExported);
  const resetSettings = useSettingsStore((s) => s.resetSettings);
  const restoreDefaultFareMatrix = useFareStore((s) => s.restoreDefaultFareMatrix);
  const resetAllBindings = useShortcutsStore((s) => s.resetAllBindings);
  const addToast = useUiStore((s) => s.addToast);

  const [usage, setUsage] = useState<{ usageBytes: number | null; quotaBytes: number | null }>({
    usageBytes: null,
    quotaBytes: null
  });
  const [preview, setPreview] = useState<ParsedBackupPreview | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [replaceArmed, setReplaceArmed] = useState(false);
  const [keepCurrentJeep, setKeepCurrentJeep] = useState(true);
  const [applyMatrixOnImport, setApplyMatrixOnImport] = useState(true);

  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [clearConfirmText, setClearConfirmText] = useState("");

  useEffect(() => {
    estimateStorageUsage().then(setUsage);
  }, [trips.length, safetyBackups.length]);

  const handleExport = (prefix = "pamasahe-v2-backup") => {
    const envelope = createCurrentBackupEnvelope();
    const dateStr = new Date().toISOString().split("T")[0];
    triggerJsonDownload(`${prefix}-${dateStr}.json`, envelope);
    markBackupExported();
    addToast("JSON backup exported cleanly.", "success");
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    setReplaceArmed(false);
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = typeof e.target?.result === "string" ? e.target.result : "";
      const parsed = parseAndPreviewBackup(text, file.name, trips);
      if (!parsed.ok) {
        setPreview(null);
        setImportError(parsed.error);
        addToast(parsed.error, "error", 6500);
        return;
      }
      setImportError(null);
      setPreview(parsed);
    };
    reader.onerror = () => {
      setImportError("That file could not be read.");
      addToast("That file could not be read.", "error");
    };
    reader.readAsText(file);
  };

  const handleMerge = async () => {
    if (!preview) return;
    const res = await applyBackupMerge(preview, {
      keepExistingVehicle: keepCurrentJeep,
      applyFareMatrix: applyMatrixOnImport
    });
    setPreview(null);
    addToast(
      `Backup merged: ${res.addedCount} trip(s) added, ${res.skippedDuplicates} duplicate(s) skipped.`,
      "success",
      6000
    );
  };

  const handleReplace = async () => {
    if (!preview) return;
    if (!replaceArmed) {
      setReplaceArmed(true);
      addToast(
        "Press CONFIRM REPLACE again. A safety backup will be saved automatically first.",
        "warning",
        6000
      );
      return;
    }
    if (settings.autoBackupBeforeDestructive && trips.length > 0) {
      handleExport("pamasahe-safety-backup");
    }
    await applyBackupReplace(preview, { applyFareMatrix: applyMatrixOnImport });
    setPreview(null);
    setReplaceArmed(false);
    addToast("Backup restored in Replace mode (local safety snapshot kept).", "success", 6000);
  };

  const handleConfirmClearHistory = async () => {
    if (clearConfirmText.trim().toUpperCase() !== "CLEAR") {
      addToast('Type "CLEAR" exactly to confirm permanent removal.', "error");
      return;
    }
    if (settings.autoBackupBeforeDestructive && trips.length > 0) {
      handleExport("pamasahe-pre-clear-backup");
    }
    await clearAllTripHistory();
    setClearModalOpen(false);
    setClearConfirmText("");
    addToast("Trip history cleared. A local recovery snapshot was saved automatically.", "success", 6000);
  };

  return (
    <div className="space-y-4">
      {/* Storage Diagnostics */}
      <SignboardCard accentColor="var(--color-brand)">
        <div className="border-b border-line bg-cream-deep/80 px-4 py-3">
          <h2 className="font-signboard flex items-center gap-2 text-lg font-extrabold tracking-wider text-brand">
            <Database className="size-4 text-kalsada-strong" />
            LOCAL STORAGE DIAGNOSTICS
          </h2>
          <p className="text-xs text-muted">
            Trip records live in IndexedDB (Dexie.js); lightweight settings live in localStorage.
          </p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-y divide-line bg-paper sm:grid-cols-4 sm:divide-y-0">
          <div className="p-3.5">
            <span className="block text-[9px] font-extrabold text-muted">ENGINE STATUS</span>
            <strong className="mt-1 block font-signboard text-lg text-ink">
              {idbAvailable ? "INDEXEDDB ACTIVE" : "FALLBACK MODE"}
            </strong>
          </div>
          <div className="p-3.5">
            <span className="block text-[9px] font-extrabold text-muted">STORED RECORDS</span>
            <strong className="mt-1 block font-mono text-lg font-extrabold text-brand">
              {trips.length} trips
            </strong>
            <span className="text-[10px] text-muted">{statSnapshots.length} stat snapshots</span>
          </div>
          <div className="p-3.5">
            <span className="block text-[9px] font-extrabold text-muted">BROWSER USAGE</span>
            <strong className="mt-1 block font-mono text-lg font-extrabold text-ink">
              {formatBytes(usage.usageBytes)}
            </strong>
            <span className="text-[10px] text-muted">
              Quota {formatBytes(usage.quotaBytes)}
            </span>
          </div>
          <div className="p-3.5">
            <span className="block text-[9px] font-extrabold text-muted">LAST EXPORT</span>
            <strong className="mt-1 block text-xs font-extrabold text-ink">
              {settings.lastBackupExportedAt
                ? `${formatDateShort(settings.lastBackupExportedAt)}`
                : "Not exported yet"}
            </strong>
            <span className="text-[10px] text-muted">
              {migrationResult?.sourceKey
                ? `Migrated from ${migrationResult.sourceKey}`
                : "Clean V2 storage"}
            </span>
          </div>
        </div>
      </SignboardCard>

      {/* Corrupt Data Salvage */}
      {corruptRecovery && (
        <SignboardCard accentColor="var(--color-discount)">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-discount-soft p-4 text-xs">
            <div>
              <strong className="block text-discount">DAMAGED LEGACY STORAGE DETECTED</strong>
              <span className="text-ink">
                Original raw payload under <code>{corruptRecovery.sourceKey}</code> is preserved intact.
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const res = await salvageCorruptLegacyData();
                  addToast(res.message, res.ok ? "success" : "error", 7000);
                }}
              >
                <RefreshCw className="size-3.5" />
                <span>SALVAGE RECORDS</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerJsonDownload("pamasahe-raw-corrupt.json", corruptRecovery.raw)}
              >
                <Download className="size-3.5" />
                <span>DOWNLOAD RAW</span>
              </Button>
            </div>
          </div>
        </SignboardCard>
      )}

      {/* Export & Import */}
      <SignboardCard accentColor="var(--color-asphalt)">
        <div className="border-b border-line bg-cream-deep/80 px-4 py-3">
          <h2 className="font-signboard text-lg font-extrabold tracking-wider text-brand">
            JSON BACKUP &amp; RESTORE
          </h2>
          <p className="text-xs text-muted">
            Supports PAMASAHE v1–v5 legacy backups and full V2 v6 backups with Zod validation &amp;
            duplicate detection.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 bg-paper p-4 lg:grid-cols-2">
          {/* Export Card */}
          <div className="flex flex-col justify-between gap-3 border border-line bg-cream p-4">
            <div>
              <h3 className="font-signboard text-base font-extrabold text-ink">
                EXPORT FULL BACKUP
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Downloads a versioned v6 JSON archive containing all trips, active biyahe, player stats,
                custom Fare Matrix edits, preferences, and desktop shortcuts.
              </p>
            </div>
            <Button variant="primary" size="md" onClick={() => handleExport()}>
              <Download className="size-4" />
              <span>DOWNLOAD BACKUP JSON</span>
            </Button>
          </div>

          {/* Import Card */}
          <div className="flex flex-col gap-3 border border-line bg-cream p-4">
            <div>
              <h3 className="font-signboard text-base font-extrabold text-ink">
                IMPORT &amp; VALIDATE BACKUP
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Inspect contents, schema migration status, and exact/semantic duplicates before modifying
                local data.
              </p>
            </div>

            <label className="flex cursor-pointer items-center justify-center gap-2 border-2 border-dashed border-brand/50 bg-paper px-4 py-3 text-xs font-extrabold text-brand transition hover:border-brand hover:bg-sky-50">
              <Upload className="size-4" />
              <span>CHOOSE BACKUP .JSON FILE</span>
              <input
                type="file"
                accept=".json,application/json"
                className="sr-only"
                onChange={(e) => {
                  handleFileChange(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>

            {importError && (
              <p role="alert" className="text-xs font-bold text-discount">
                {importError}
              </p>
            )}
          </div>
        </div>

        {/* Restore Preview */}
        {preview && (
          <div className="border-t border-line bg-sky-50/70 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <strong className="font-signboard text-base font-extrabold text-brand">
                BACKUP PREVIEW: {preview.filename}
              </strong>
              <Badge variant="brand">
                SCHEMA v{preview.sourceVersion} → v{preview.currentVersion}
              </Badge>
            </div>

            <div className="grid grid-cols-2 gap-2 border border-line bg-paper p-3 text-xs sm:grid-cols-4">
              <div>
                <span className="block text-[9px] font-extrabold text-muted">TOTAL IN FILE</span>
                <strong className="font-mono text-sm">{preview.trips.length} trips</strong>
              </div>
              <div>
                <span className="block text-[9px] font-extrabold text-muted">NEW UNIQUE</span>
                <strong className="font-mono text-sm text-success">
                  +{preview.duplicates.uniqueIncoming.length}
                </strong>
              </div>
              <div>
                <span className="block text-[9px] font-extrabold text-muted">DUPLICATES DETECTED</span>
                <strong className="font-mono text-sm text-amber-700">
                  {preview.duplicates.exactIdDuplicates.length} ID ·{" "}
                  {preview.duplicates.semanticDuplicates.length} semantic
                </strong>
              </div>
              <div>
                <span className="block text-[9px] font-extrabold text-muted">CUSTOM MATRIX</span>
                <strong className="text-sm">{preview.fareMatrix ? "Included" : "Default"}</strong>
              </div>
            </div>

            {preview.invalidRecordsCount > 0 && (
              <p className="mt-2 text-xs font-bold text-discount">
                {preview.invalidRecordsCount} malformed record(s) in this file will be skipped safely.
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-4 text-xs font-semibold text-ink">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={keepCurrentJeep}
                  onChange={(e) => setKeepCurrentJeep(e.target.checked)}
                  className="accent-brand"
                />
                Keep current Jeep selection when merging
              </label>
              {preview.fareMatrix && (
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={applyMatrixOnImport}
                    onChange={(e) => setApplyMatrixOnImport(e.target.checked)}
                    className="accent-brand"
                  />
                  Apply custom Fare Matrix from backup
                </label>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="primary" size="md" onClick={handleMerge}>
                MERGE (+{preview.duplicates.uniqueIncoming.length} NEW TRIPS)
              </Button>
              <Button variant="danger" size="md" onClick={handleReplace}>
                {replaceArmed ? "CONFIRM REPLACE ALL" : "REPLACE ALL DATA"}
              </Button>
              <Button
                variant="ghost"
                size="md"
                onClick={() => {
                  setPreview(null);
                  setReplaceArmed(false);
                }}
              >
                CANCEL
              </Button>
            </div>
          </div>
        )}
      </SignboardCard>

      {/* Local Rolling Safety Snapshots */}
      {safetyBackups.length > 0 && (
        <SignboardCard accentColor="var(--color-success)">
          <div className="border-b border-line bg-cream-deep/80 px-4 py-3">
            <h2 className="font-signboard flex items-center gap-2 text-lg font-extrabold tracking-wider text-brand">
              <History className="size-4 text-success" />
              AUTOMATIC LOCAL SAFETY SNAPSHOTS
            </h2>
            <p className="text-xs text-muted">
              PAMASAHE automatically stores snapshots in IndexedDB before migrations and destructive
              operations.
            </p>
          </div>
          <div className="divide-y divide-line bg-paper text-xs">
            {safetyBackups.map((snap) => (
              <div
                key={snap.id}
                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
              >
                <div>
                  <strong className="block text-ink">{snap.reason}</strong>
                  <span className="text-[11px] text-muted">
                    {formatDateShort(snap.createdAt)} · {formatTime(snap.createdAt)} · {snap.tripCount}{" "}
                    trip(s)
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      triggerJsonDownload(`pamasahe-snapshot-${snap.id}.json`, snap.payloadJson)
                    }
                  >
                    <Download className="size-3.5" />
                    <span>DOWNLOAD</span>
                  </Button>
                  {snap.tripCount > 0 && (
                    <Button
                      variant="chrome"
                      size="sm"
                      onClick={async () => {
                        const ok = await restoreSafetySnapshotById(snap.id);
                        addToast(
                          ok
                            ? "Safety snapshot restored successfully."
                            : "Could not restore this snapshot automatically.",
                          ok ? "success" : "error"
                        );
                      }}
                    >
                      <RefreshCw className="size-3.5" />
                      <span>RESTORE</span>
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </SignboardCard>
      )}

      {/* Consolidated Danger Zone */}
      <SignboardCard accentColor="var(--color-discount)">
        <div className="border-b border-line bg-discount-soft/60 px-4 py-3">
          <h2 className="font-signboard flex items-center gap-2 text-lg font-extrabold tracking-wider text-discount">
            <ShieldAlert className="size-4" />
            DANGER ZONE (DESTRUCTIVE LOCAL CONTROLS)
          </h2>
          <p className="text-xs text-ink">
            All destructive controls are centralized here. PAMASAHE saves a local safety snapshot before
            clearing data.
          </p>
        </div>

        <div className="divide-y divide-line bg-paper">
          <div className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
            <div>
              <strong className="block text-xs font-extrabold text-ink">
                CLEAR ALL TRIP HISTORY
              </strong>
              <span className="text-xs text-muted">
                Permanently deletes all {trips.length} stored trip(s)
                {activeTrip ? " and cancels the active biyahe" : ""} from this browser.
              </span>
            </div>
            <Button variant="danger" size="sm" onClick={() => setClearModalOpen(true)}>
              <Trash2 className="size-3.5" />
              <span>CLEAR TRIP HISTORY</span>
            </Button>
          </div>

          <div className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
            <div>
              <strong className="block text-xs font-extrabold text-ink">
                RESET FARE MATRIX TO OFFICIAL DEFAULTS
              </strong>
              <span className="text-xs text-muted">
                Restores verbatim Diesel N Steel fares across all 6 corridors.
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await restoreDefaultFareMatrix();
                addToast("Fare matrix reset to official defaults.", "success");
              }}
            >
              RESET FARES
            </Button>
          </div>

          <div className="flex flex-col justify-between gap-2 p-4 sm:flex-row sm:items-center">
            <div>
              <strong className="block text-xs font-extrabold text-ink">
                RESET PREFERENCES &amp; KEYBOARD SHORTCUTS
              </strong>
              <span className="text-xs text-muted">
                Restores default UI preferences and desktop keybinds without touching trip records.
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                resetSettings();
                resetAllBindings();
                addToast("Preferences and keyboard shortcuts reset to defaults.", "success");
              }}
            >
              RESET PREFS
            </Button>
          </div>
        </div>
      </SignboardCard>

      {/* Guarded Clear History Dialog */}
      <Dialog open={clearModalOpen} onOpenChange={setClearModalOpen}>
        <DialogContent maxWidthClass="max-w-md">
          <DialogHeader
            kicker="PERMANENT LOCAL REMOVAL"
            title="CLEAR ALL TRIP HISTORY?"
            subtitle="TYPE CLEAR TO CONFIRM"
          />
          <DialogBody>
            <div className="flex items-start gap-2.5 border-l-4 border-warning bg-warning-soft p-3 text-xs font-semibold text-amber-950">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" />
              <span>
                This clears all locally stored trips and resets trip-derived metrics. A local safety
                snapshot will be stored in IndexedDB before clearing.
              </span>
            </div>
            <label className="flex flex-col gap-1">
              <span className="text-[10px] font-extrabold tracking-wider text-muted">
                TYPE &quot;CLEAR&quot; TO CONFIRM
              </span>
              <FieldInput
                value={clearConfirmText}
                onChange={(e) => setClearConfirmText(e.target.value)}
                placeholder="CLEAR"
                autoComplete="off"
              />
            </label>
            <Button variant="dangerSolid" size="lg" className="w-full" onClick={handleConfirmClearHistory}>
              PERMANENTLY CLEAR TRIP HISTORY
            </Button>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </div>
  );
}
