/**
 * Settings Page Component
 * 
 * แยกจาก App.jsx - จัดการ Settings UI
 */

import React, { useState } from 'react';
import { Settings, Shield, ExternalLink, MousePointer2, Database, HardDrive, Zap, CheckCircle2, Loader2 } from 'lucide-react';
import { useSettingsStore } from '../../stores';
import db from '../../utils/database';

const { ipcRenderer } = window.require('electron');
const SQLITE_PREFLIGHT_CATEGORIES = [
  { key: "documents", label: "Documents" },
  { key: "characters", label: "Characters" },
  { key: "atlas", label: "Atlas" },
  { key: "places", label: "Places" },
  { key: "archive", label: "Archive" },
  { key: "ideas", label: "Ideas" },
  { key: "tags", label: "Tags" },
  { key: "canvases", label: "Canvases" },
];

const formatMigrationResults = (results = {}) =>
  Object.entries(results)
    .map(([key, value]) => {
      if (typeof value === "number") return `${key}: ${value}`;
      if (!value || typeof value !== "object") return `${key}: 0`;
      const migrated = value.migratedCount ?? 0;
      const source = value.sourceCount ?? 0;
      const marker = value.isValid === false ? " (issues)" : "";
      return `${key}: ${migrated}/${source}${marker}`;
    })
    .join(", ");

const formatDocumentsPreflightMessage = ({
  sqliteDocuments = 0,
  vaultDocuments = 0,
}) => {
  if (vaultDocuments > sqliteDocuments) {
    return `SQLite currently has ${sqliteDocuments} of ${vaultDocuments} documents from JSON vault. Run "Re-sync Data" first if needed. Enable experimental mode anyway?`;
  }

  return `Preflight passed. SQLite documents: ${sqliteDocuments}, JSON vault documents: ${vaultDocuments}. Enable experimental mode?`;
};

const formatSQLiteEnginePreflightMessage = ({ critical = [], mismatch = [] }) => {
  if (critical.length > 0) {
    const details = critical
      .slice(0, 4)
      .map((item) => `${item.label} ${item.sqliteCount}/${item.vaultCount}`)
      .join(", ");
    return `SQLite is missing data in: ${details}. Run "Re-sync Data" first. Enable SQLite anyway?`;
  }

  if (mismatch.length > 0) {
    const details = mismatch
      .slice(0, 4)
      .map((item) => `${item.label} ${item.sqliteCount}/${item.vaultCount}`)
      .join(", ");
    return `Preflight found count mismatches: ${details}. Enable SQLite anyway?`;
  }

  return "Preflight passed for all core categories. Enable SQLite now?";
};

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
        setMigrationResult({ success: true, results: result.results });
        
        // Get stats
        const stats = await db.stats();
        setDbStats(stats);
      } else {
        setMigrationResult({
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
      const preflight = await runSQLiteEnginePreflight();
      if (!preflight.ok) {
        await ipcRenderer.invoke("dialog:alert", {
          title: "SQLite Engine Preflight Failed",
          type: "error",
          message: preflight.error || "Unable to verify SQLite readiness.",
        });
        return;
      }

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
    const initResult = await db.init();
    if (!initResult?.success) {
      return {
        ok: false,
        error: initResult?.error || "Failed to initialize SQLite",
      };
    }

    const preflightResult = await db.preflight();
    if (!preflightResult?.success) {
      return {
        ok: false,
        error: preflightResult?.error || "Failed to run SQLite preflight",
      };
    }

    const stats = preflightResult.stats || {};
    const categoryLabelMap = new Map(
      SQLITE_PREFLIGHT_CATEGORIES.map((category) => [category.key, category.label])
    );
    const categoryDetails = (preflightResult.categories || []).map((item) => ({
      key: item.sourceCategory,
      label: categoryLabelMap.get(item.sourceCategory) || item.sourceCategory,
      sqliteCount: Number(item.sqliteCount || 0),
      vaultCount: Number(item.sourceCount || 0),
      missingCount: Number(item.missingCount || 0),
      extraCount: Number(item.extraCount || 0),
    }));

    const mismatch = categoryDetails.filter((item) => item.sqliteCount !== item.vaultCount);
    const critical = categoryDetails.filter((item) => item.missingCount > 0);

    return {
      ok: true,
      stats,
      mismatch,
      critical,
    };
  };

  const runSQLiteDocumentsPreflight = async () => {
    const initResult = await db.init();
    if (!initResult?.success) {
      return {
        ok: false,
        error: initResult?.error || "Failed to initialize SQLite",
      };
    }

    const preflightResult = await db.preflight();
    if (!preflightResult?.success) {
      return {
        ok: false,
        error: preflightResult?.error || "Failed to run SQLite preflight",
      };
    }

    const stats = preflightResult.stats || {};
    const documentCategory = (preflightResult.categories || []).find(
      (item) => item.sourceCategory === "documents"
    );
    const sqliteDocuments = Number(documentCategory?.sqliteCount || stats?.documents || 0);
    const vaultCount = Number(documentCategory?.sourceCount || 0);

    setDbStats(stats);

    return {
      ok: true,
      sqliteDocuments,
      vaultDocuments: vaultCount,
    };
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
        }
      } catch (e) {
        // DB not initialized yet
      }
    };
    loadStats();
  }, []);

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
                    <div className="text-sm text-emerald-400">
                      ✅ Migration successful! Migrated: {formatMigrationResults(migrationResult.results)}
                    </div>
                  ) : (
                    <div className="text-sm text-red-400">
                      ❌ Migration failed: {migrationResult.error}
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
