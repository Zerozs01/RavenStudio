/**
 * Settings Page Component
 * 
 * แยกจาก App.jsx - จัดการ Settings UI
 */

import React, { useState } from 'react';
import { Settings, ExternalLink, Database, HardDrive, Zap, CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { useSettingsStore } from '../../stores';
import { requireIpcRenderer } from '../../utils/electronBridge';
import db from '../../utils/database';
import {
  SQLITE_PREFLIGHT_CATEGORIES,
  buildMigrationCategoryReport,
  formatDocumentsPreflightMessage,
  formatMigrationResults,
  formatSQLiteEnginePreflightMessage,
} from './settings/preflightUtils';
import {
  runSQLiteDocumentsPreflight as runSQLiteDocumentsPreflightAction,
  runSQLiteEnginePreflight as runSQLiteEnginePreflightAction,
} from './settings/preflightRunners';

const ipcRenderer = requireIpcRenderer();
const SQLITE_PREFLIGHT_PREVIEW_LIMIT = 8;

const SettingsPage = () => {
  const { 
    screenshotProtection, 
    singleClickNav, 
    useSQLite,
    sqliteMigrated,
    sqliteDocumentsEnabled,
    setScreenshotProtection, 
    setSingleClickNav,
    setUseSQLite,
    setSqliteMigrated,
    setSqliteDocumentsEnabled
  } = useSettingsStore();

  // Migration state
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationResult, setMigrationResult] = useState(null);
  const [dbStats, setDbStats] = useState(null);
  const [isRunningPreflight, setIsRunningPreflight] = useState(false);
  const [preflightReport, setPreflightReport] = useState(null);
  const migrationCategoryReport = React.useMemo(
    () =>
      buildMigrationCategoryReport(migrationResult?.results, {
        categories: SQLITE_PREFLIGHT_CATEGORIES,
        previewLimit: SQLITE_PREFLIGHT_PREVIEW_LIMIT,
      }),
    [migrationResult]
  );

  const formatIdPreview = (ids = [], totalCount = 0) => {
    if (!Array.isArray(ids) || ids.length === 0) return '';
    const remainder = Math.max(0, Number(totalCount || ids.length) - ids.length);
    return `${ids.join(', ')}${remainder > 0 ? ` (+${remainder} more)` : ''}`;
  };

  const handleOpenArtifactPath = async (targetPath, label = "artifact") => {
    if (!targetPath) return;
    try {
      const openResult = await ipcRenderer.invoke("shell:open", targetPath);
      if (typeof openResult === "string" && openResult.trim().length > 0) {
        throw new Error(openResult);
      }
    } catch (error) {
      await ipcRenderer.invoke("dialog:alert", {
        title: "Open Path Failed",
        type: "error",
        message: `Unable to open ${label}: ${error?.message || "Unknown error"}`,
      });
    }
  };

  const handleToggleScreenshotProtection = async () => {
    const newVal = !screenshotProtection;
    setScreenshotProtection(newVal);
    await ipcRenderer.invoke('toggle-content-protection', newVal);
  };

  const handleOpenVaultFolder = async () => {
    await ipcRenderer.invoke('vault:open-folder');
  };

  // SQLite Migration Handler
  const handleMigration = async () => {
    if (isMigrating) return;
    
    const confirmMigrate = await ipcRenderer.invoke('dialog:confirm', {
      title: 'Migrate to SQLite',
      message: 'This will copy all your data to a SQLite database. Your original JSON files will be preserved as backup. Continue?'
    });
    
    if (!confirmMigrate) return;
    
    setIsMigrating(true);
    setMigrationResult(null);
    
    try {
      // Initialize database first
      await db.init();
      
      // Run migration
      const result = await db.migrate();
      
      if (result.success) {
        setSqliteMigrated(true);
        setMigrationResult(result);
        
        // Get stats
        const stats = await db.stats();
        setDbStats(stats);
        await runAndStoreSQLitePreflight();
      } else {
        setMigrationResult({
          ...result,
          success: false,
          error: result.error,
          results: result.results,
        });
      }
    } catch (error) {
      setMigrationResult({ success: false, error: error.message });
    } finally {
      setIsMigrating(false);
    }
  };

  // Toggle SQLite
  const handleToggleSQLite = async () => {
    if (!sqliteMigrated && !useSQLite) {
      // Prompt migration first
      const shouldMigrate = await ipcRenderer.invoke('dialog:confirm', {
        title: 'Enable SQLite',
        message: 'You need to migrate your data first. Would you like to migrate now?'
      });
      
      if (shouldMigrate) {
        await handleMigration();
      }
      return;
    }

    if (useSQLite) {
      setUseSQLite(false);
      return;
    }

    try {
      const preflight = await runAndStoreSQLitePreflight({ showErrorDialog: true });
      if (!preflight?.ok) return;

      setDbStats(preflight.stats);

      const confirmEnable = await ipcRenderer.invoke("dialog:confirm", {
        title: "Enable SQLite",
        message: formatSQLiteEnginePreflightMessage(preflight),
      });

      if (!confirmEnable) return;
      setUseSQLite(true);
    } catch (error) {
      await ipcRenderer.invoke("dialog:alert", {
        title: "SQLite Engine Preflight Failed",
        type: "error",
        message: error?.message || "Unexpected preflight error.",
      });
    }
  };

  const runSQLiteEnginePreflight = async () => {
    return runSQLiteEnginePreflightAction({
      db,
      categories: SQLITE_PREFLIGHT_CATEGORIES,
      includeIdSamples: true,
    });
  };

  const runAndStoreSQLitePreflight = async ({ showErrorDialog = false } = {}) => {
    setIsRunningPreflight(true);
    try {
      const preflight = await runSQLiteEnginePreflight();
      if (!preflight.ok) {
        setPreflightReport({
          ok: false,
          error: preflight.error || "Unable to verify SQLite readiness.",
          checkedAt: new Date().toISOString(),
        });
        if (showErrorDialog) {
          await ipcRenderer.invoke("dialog:alert", {
            title: "SQLite Preflight Failed",
            type: "error",
            message: preflight.error || "Unable to verify SQLite readiness.",
          });
        }
        return null;
      }

      const report = {
        ...preflight,
        checkedAt: new Date().toISOString(),
      };
      setPreflightReport(report);
      setDbStats(preflight.stats);
      return report;
    } catch (error) {
      const message = error?.message || "Unexpected preflight error.";
      setPreflightReport({
        ok: false,
        error: message,
        checkedAt: new Date().toISOString(),
      });
      if (showErrorDialog) {
        await ipcRenderer.invoke("dialog:alert", {
          title: "SQLite Preflight Failed",
          type: "error",
          message,
        });
      }
      return null;
    } finally {
      setIsRunningPreflight(false);
    }
  };

  const runSQLiteDocumentsPreflight = async () => {
    const preflight = await runSQLiteDocumentsPreflightAction({ db });
    if (preflight.ok) {
      setDbStats(preflight.stats);
    }
    return preflight;
  };

  const handleToggleSQLiteDocuments = async () => {
    if (!sqliteMigrated || !useSQLite) return;

    if (sqliteDocumentsEnabled) {
      setSqliteDocumentsEnabled(false);
      return;
    }

    try {
      const preflight = await runSQLiteDocumentsPreflight();
      if (!preflight.ok) {
        await ipcRenderer.invoke("dialog:alert", {
          title: "SQLite Documents Preflight Failed",
          type: "error",
          message: preflight.error || "Unable to verify SQLite document readiness.",
        });
        return;
      }

      const confirmEnable = await ipcRenderer.invoke("dialog:confirm", {
        title: "Enable Documents on SQLite",
        message: formatDocumentsPreflightMessage(preflight),
      });

      if (!confirmEnable) return;
      setSqliteDocumentsEnabled(true);
    } catch (error) {
      await ipcRenderer.invoke("dialog:alert", {
        title: "SQLite Documents Preflight Failed",
        type: "error",
        message: error?.message || "Unexpected preflight error.",
      });
    }
  };

  // Load DB stats on mount
  React.useEffect(() => {
    const loadStats = async () => {
      try {
        const result = await db.init();
        if (result.success) {
          setDbStats(result.stats);
          if (sqliteMigrated || useSQLite) {
            const preflight = await runSQLiteEnginePreflight();
            if (preflight.ok) {
              setPreflightReport({
                ...preflight,
                checkedAt: new Date().toISOString(),
              });
            }
          }
        }
      } catch (e) {
        // DB not initialized yet
      }
    };
    loadStats();
  }, [sqliteMigrated, useSQLite]);

  return (
    <div className="flex-1 p-8 overflow-y-auto">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center">
            <Settings size={24} className="text-gray-300" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Settings</h1>
            <p className="text-sm text-gray-500">Configure your workspace</p>
          </div>
        </div>

        {/* Security Section */}
        <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4">Security</h4>

        {/* Screenshot Protection */}
        <div className="bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 mb-6 flex items-center justify-between group hover:border-indigo-500/30 transition-colors">
          <div>
            <h3 className="text-lg font-bold text-white mb-1">Screenshot Protection</h3>
            <p className="text-sm text-gray-500">Block screenshots and screen recording</p>
            {screenshotProtection && (
              <p className="text-[10px] text-amber-500 mt-2 font-mono">
                ⚠️ Turn OFF for development/debugging
              </p>
            )}
          </div>
          <button 
            onClick={handleToggleScreenshotProtection}
            className={`w-14 h-8 rounded-full p-1 transition-colors ${
              screenshotProtection ? 'bg-indigo-600' : 'bg-[#222]'
            }`}
          >
            <div className={`w-6 h-6 rounded-full bg-white shadow-lg transition-transform ${
              screenshotProtection ? 'translate-x-6' : ''
            }`}/>
          </button>
        </div>

        {/* Navigation Section */}
        <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 mt-8">Navigation</h4>

        <div className="bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 mb-6 group hover:border-indigo-500/30 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Single Click Navigation</h3>
              <p className="text-sm text-gray-500">Open folders and tags with a single click instead of double click</p>
            </div>
            <button 
              onClick={() => setSingleClickNav(!singleClickNav)}
              className={`w-14 h-8 rounded-full p-1 transition-colors ${
                singleClickNav ? 'bg-indigo-600' : 'bg-[#222]'
              }`}
            >
              <div className={`w-6 h-6 rounded-full bg-white shadow-lg transition-transform ${
                singleClickNav ? 'translate-x-6' : ''
              }`}/>
            </button>
          </div>
        </div>

        {/* Library Locations Section */}
        <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 mt-8">Library Locations</h4>

        <div className="bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 mb-6 group hover:border-indigo-500/30 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Vault Location</h3>
              <p className="text-sm text-gray-500 font-mono">Documents/RavenVault</p>
            </div>
            <button 
              onClick={handleOpenVaultFolder}
              className="px-4 py-2 bg-[#1a1a1a] hover:bg-indigo-600 text-gray-400 hover:text-white text-sm font-bold rounded-lg transition-all flex items-center gap-2"
            >
              <ExternalLink size={14}/> Open
            </button>
          </div>
        </div>

        {/* Storage Engine Section (Phase 11) */}
        <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 mt-8 flex items-center gap-2">
          <Zap size={12} className="text-amber-500" />
          Storage Engine
          <span className="text-[10px] bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded-full font-normal">BETA</span>
        </h4>

        {/* SQLite Toggle */}
        <div className="bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 mb-4 group hover:border-indigo-500/30 transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                useSQLite ? 'bg-emerald-500/20' : 'bg-gray-800'
              }`}>
                <Database size={24} className={useSQLite ? 'text-emerald-400' : 'text-gray-500'} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white mb-1">Use SQLite Database</h3>
                <p className="text-sm text-gray-500">
                  {useSQLite 
                    ? 'Using SQLite for faster performance' 
                    : 'Using JSON files (default)'}
                </p>
                {!sqliteMigrated && (
                  <p className="text-[10px] text-amber-500 mt-1">
                    ⚠️ Migration required before enabling
                  </p>
                )}
              </div>
            </div>
            <button 
              onClick={handleToggleSQLite}
              disabled={!sqliteMigrated && useSQLite}
              className={`w-14 h-8 rounded-full p-1 transition-colors ${
                useSQLite ? 'bg-emerald-600' : 'bg-[#222]'
              } ${!sqliteMigrated ? 'opacity-50' : ''}`}
            >
              <div className={`w-6 h-6 rounded-full bg-white shadow-lg transition-transform ${
                useSQLite ? 'translate-x-6' : ''
              }`}/>
            </button>
          </div>
        </div>

        {/* Migration Card */}
        <div className={`bg-[#0d0d0d] border rounded-2xl p-6 mb-6 ${
          sqliteMigrated ? 'border-emerald-500/30' : 'border-white/5'
        }`}>
          <div className="flex items-start gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
              sqliteMigrated ? 'bg-emerald-500/20' : 'bg-indigo-500/20'
            }`}>
              {sqliteMigrated 
                ? <CheckCircle2 size={24} className="text-emerald-400" />
                : <HardDrive size={24} className="text-indigo-400" />
              }
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-bold text-white mb-1">
                {sqliteMigrated ? 'Migration Complete' : 'Migrate to SQLite'}
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                {sqliteMigrated 
                  ? 'Your data has been migrated to SQLite database'
                  : 'Convert your JSON files to SQLite for 10x faster loading and full-text search'
                }
              </p>
              
              {/* DB Stats */}
              {dbStats && (
                <div className="grid grid-cols-4 gap-2 mb-4">
                  {Object.entries(dbStats).map(([key, value]) => (
                    <div key={key} className="bg-[#1a1a1a] rounded-lg p-2 text-center">
                      <div className="text-lg font-bold text-white">{value}</div>
                      <div className="text-[10px] text-gray-500 capitalize">{key.replace('_', ' ')}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Migration Result */}
              {migrationResult && (
                <div className={`rounded-lg p-3 mb-4 ${
                  migrationResult.success ? 'bg-emerald-500/10 border border-emerald-500/30' : 'bg-red-500/10 border border-red-500/30'
                }`}>
                  {migrationResult.success ? (
                    <div className="text-sm text-emerald-400 space-y-1">
                      <p>
                        ✅ Migration successful: {migrationResult.summary?.totalMigrated ?? 0}/{migrationResult.summary?.totalSource ?? 0} items
                      </p>
                      {(migrationResult.summary?.totalFailed ?? 0) > 0 && (
                        <p className="text-amber-400">
                          ⚠️ Validation issues detected: {migrationResult.summary?.totalFailed ?? 0}
                        </p>
                      )}
                      {migrationResult.backupPath && (
                        <p className="text-[11px] text-emerald-300/80 break-all">
                          Backup: {migrationResult.backupPath}
                        </p>
                      )}
                      {migrationResult.reportPath && (
                        <p className="text-[11px] text-emerald-300/80 break-all">
                          Report: {migrationResult.reportPath}
                        </p>
                      )}
                      <p className="text-[11px] text-emerald-300/80">
                        Categories: {formatMigrationResults(migrationResult.results)}
                      </p>
                    </div>
                  ) : (
                    <div className="text-sm text-red-400 space-y-1">
                      <p>❌ Migration failed: {migrationResult.error}</p>
                      {migrationResult.results && (
                        <p className="text-[11px] text-red-300/80">
                          Partial result: {formatMigrationResults(migrationResult.results)}
                        </p>
                      )}
                      {migrationResult.reportPath && (
                        <p className="text-[11px] text-red-300/80 break-all">
                          Report: {migrationResult.reportPath}
                        </p>
                      )}
                    </div>
                  )}
                  {migrationCategoryReport.length > 0 && (
                    <div className="mt-3 grid grid-cols-1 gap-2">
                      {migrationCategoryReport.map((item) => {
                        const issueClass = item.isValid
                          ? "border-emerald-500/25 bg-emerald-500/5 text-emerald-200"
                          : "border-amber-500/30 bg-amber-500/10 text-amber-200";
                        return (
                          <div
                            key={item.key}
                            className={`rounded-md border px-2 py-2 text-[11px] ${issueClass}`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold uppercase tracking-wider">{item.label}</span>
                              <span>
                                {item.migratedCount}/{item.sourceCount}
                                {item.isValid ? " ok" : " issues"}
                              </span>
                            </div>
                            {(item.sourceSoftDeletedCount > 0 || item.skippedItems > 0) && (
                              <p className="mt-1 text-[10px] text-gray-300/80">
                                soft-deleted excluded: {item.sourceSoftDeletedCount} | skipped invalid id: {item.skippedItems}
                              </p>
                            )}
                            {item.failedCount > 0 && (
                              <p className="mt-1 text-[10px] text-amber-200/90 break-all">
                                failed ({item.failedCount}): {formatIdPreview(item.failedIdsPreview, item.failedCount)}
                              </p>
                            )}
                            {item.missingCount > 0 && (
                              <p className="mt-1 text-[10px] text-amber-200/90 break-all">
                                missing after migrate ({item.missingCount}): {formatIdPreview(item.missingIdsPreview, item.missingCount)}
                              </p>
                            )}
                            {item.extraCount > 0 && (
                              <p className="mt-1 text-[10px] text-amber-200/90 break-all">
                                extra in SQLite ({item.extraCount}): {formatIdPreview(item.extraIdsPreview, item.extraCount)}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {(migrationResult.backupPath || migrationResult.reportPath) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {migrationResult.backupPath && (
                        <button
                          onClick={() => handleOpenArtifactPath(migrationResult.backupPath, "backup")}
                          className="px-2 py-1 rounded border border-white/20 text-[11px] font-semibold text-gray-200 hover:border-indigo-400 hover:text-white transition-colors"
                        >
                          Open Backup
                        </button>
                      )}
                      {migrationResult.reportPath && (
                        <button
                          onClick={() => handleOpenArtifactPath(migrationResult.reportPath, "report")}
                          className="px-2 py-1 rounded border border-white/20 text-[11px] font-semibold text-gray-200 hover:border-indigo-400 hover:text-white transition-colors"
                        >
                          Open Report
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              <button 
                onClick={handleMigration}
                disabled={isMigrating}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${
                  sqliteMigrated 
                    ? 'bg-[#1a1a1a] text-gray-400 hover:bg-[#222]' 
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                {isMigrating ? (
                  <>
                    <Loader2 size={14} className="animate-spin" />
                    Migrating...
                  </>
                ) : sqliteMigrated ? (
                  <>
                    <Database size={14} />
                    Re-sync Data
                  </>
                ) : (
                  <>
                    <Zap size={14} />
                    Migrate Now
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* SQLite Preflight Snapshot */}
        <div className="bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 mb-6 group hover:border-indigo-500/30 transition-colors">
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">SQLite Preflight Snapshot</h3>
              <p className="text-sm text-gray-500">
                Compare active SQLite coverage against active JSON vault records before enabling full cutover.
              </p>
            </div>
            <button
              onClick={() => runAndStoreSQLitePreflight({ showErrorDialog: true })}
              disabled={isRunningPreflight || !sqliteMigrated}
              className={`px-3 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-2 ${
                sqliteMigrated
                  ? "bg-[#1a1a1a] text-gray-300 hover:bg-[#222] hover:text-white"
                  : "bg-[#1a1a1a] text-gray-600 cursor-not-allowed"
              }`}
            >
              {isRunningPreflight ? (
                <>
                  <Loader2 size={12} className="animate-spin" />
                  Checking
                </>
              ) : (
                <>
                  <RefreshCw size={12} />
                  Run Preflight
                </>
              )}
            </button>
          </div>

          {!sqliteMigrated ? (
            <p className="text-[11px] text-amber-500">⚠️ Migrate data first to run category-level preflight.</p>
          ) : preflightReport?.ok ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {preflightReport.critical?.length > 0 ? (
                  <span className="px-2 py-1 rounded bg-red-500/20 text-red-300 border border-red-500/40">
                    Missing data in {preflightReport.critical.length} categories
                  </span>
                ) : preflightReport.mismatch?.length > 0 ? (
                  <span className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    Coverage mismatch in {preflightReport.mismatch.length} categories
                  </span>
                ) : (
                  <span className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                    Preflight passed: all categories match
                  </span>
                )}
                {preflightReport.checkedAt && (
                  <span className="text-gray-500">
                    Checked: {new Date(preflightReport.checkedAt).toLocaleString()}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(preflightReport.categories || [])
                  .slice(0, SQLITE_PREFLIGHT_PREVIEW_LIMIT)
                  .map((item) => (
                    <div key={item.key} className="bg-[#1a1a1a] rounded-lg p-2 border border-white/5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-bold text-white truncate">{item.label}</p>
                        {item.missingCount > 0 ? (
                          <span className="text-[10px] text-red-300">missing {item.missingCount}</span>
                        ) : item.extraCount > 0 ? (
                          <span className="text-[10px] text-amber-300">extra {item.extraCount}</span>
                        ) : (
                          <span className="text-[10px] text-emerald-300">ok</span>
                        )}
                      </div>
                      <p className="text-[10px] text-gray-500">
                        SQLite {item.sqliteCount} / Vault {item.vaultCount}
                      </p>
                      {(item.sourceSoftDeletedCount > 0 ||
                        item.sqliteSoftDeletedCount > 0 ||
                        item.sqliteInferredSoftDeletedCount > 0) && (
                        <p className="text-[10px] text-gray-600">
                          soft-deleted excluded: vault {item.sourceSoftDeletedCount || 0}, sqlite {item.sqliteSoftDeletedCount || 0}
                          {item.sqliteInferredSoftDeletedCount > 0
                            ? ` (inferred ${item.sqliteInferredSoftDeletedCount})`
                            : ""}
                        </p>
                      )}
                      {(item.missingIdsSample?.length > 0 || item.extraIdsSample?.length > 0) && (
                        <p className="text-[10px] text-gray-600 break-all">
                          {item.missingIdsSample?.length > 0
                            ? `missing IDs: ${item.missingIdsSample.slice(0, 2).join(", ")}`
                            : ""}
                          {item.missingIdsSample?.length > 0 && item.extraIdsSample?.length > 0 ? " | " : ""}
                          {item.extraIdsSample?.length > 0
                            ? `extra IDs: ${item.extraIdsSample.slice(0, 2).join(", ")}`
                            : ""}
                        </p>
                      )}
                    </div>
                  ))}
              </div>

            </div>
          ) : (
            <p className="text-[11px] text-red-400">
              {preflightReport?.error || "No preflight snapshot available yet."}
            </p>
          )}
        </div>

        {/* Documents on SQLite (Guarded Rollout) */}
        <div className="bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 mb-6 group hover:border-indigo-500/30 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Documents on SQLite (Experimental)</h3>
              <p className="text-sm text-gray-500">
                Enable SQLite path for document metadata/content with JSON mirror fallback.
              </p>
              {!useSQLite && (
                <p className="text-[10px] text-amber-500 mt-1">⚠️ Enable SQLite engine first</p>
              )}
              {useSQLite && !sqliteMigrated && (
                <p className="text-[10px] text-amber-500 mt-1">⚠️ Migration required first</p>
              )}
            </div>
            <button 
              onClick={handleToggleSQLiteDocuments}
              disabled={!sqliteMigrated || !useSQLite}
              className={`w-14 h-8 rounded-full p-1 transition-colors ${
                sqliteDocumentsEnabled ? 'bg-indigo-600' : 'bg-[#222]'
              } ${(!sqliteMigrated || !useSQLite) ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <div className={`w-6 h-6 rounded-full bg-white shadow-lg transition-transform ${
                sqliteDocumentsEnabled ? 'translate-x-6' : ''
              }`}/>
            </button>
          </div>
        </div>

        {/* About Section */}
        <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 mt-8">About</h4>

        <div className="bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center text-2xl">
              🪽
            </div>
            <div>
              <h3 className="text-xl font-black text-white">RavenStudio</h3>
              <p className="text-sm text-gray-500">Version 11.0.0</p>
              <p className="text-xs text-gray-600 mt-1">Local-First Novel Writing Studio</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
