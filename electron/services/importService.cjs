/** @format */

/**
 * 🌑 RavenVault Import Service - "The Shadow Relocation"
 *
 * Intelligent file import system that:
 * 1. Checks partition to determine Move vs Copy strategy
 * 2. Preserves original timestamps (birthtime/mtime)
 * 3. Obfuscates filenames with UUID
 * 4. Extracts metadata tags from EXIF/XMP/IPTC
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { app } = require("electron");

// ExifTool for metadata extraction
let exiftool = null;
async function getExifTool() {
  if (!exiftool) {
    const { exiftool: et } = require("exiftool-vendored");
    exiftool = et;
  }
  return exiftool;
}

class ImportService {
  constructor() {
    this.vaultPath = path.join(app.getPath("documents"), "RavenVault");
    this.researchPath = path.join(this.vaultPath, "research");
  }

  /**
   * Step 1: Partition Audit
   * Check if source and destination are on the same drive/partition
   * @param {string} sourcePath - Full path to source file
   * @param {string} destPath - Full path to destination
   * @returns {Promise<boolean>} - true if same partition
   */
  async isSamePartition(sourcePath, destPath) {
    try {
      const sourceStat = await fs.promises.stat(sourcePath);
      const destStat = await fs.promises.stat(path.dirname(destPath));

      // On Windows, dev is the drive letter (0 = C:, 1 = D:, etc.)
      // On Unix, dev is the device ID
      return sourceStat.dev === destStat.dev;
    } catch (err) {
      console.error("Partition check error:", err);
      return false; // Default to copy if we can't determine
    }
  }

  /**
   * Step 2: Intelligent Move/Copy
   * - Same partition: fs.rename (atomic, preserves all metadata)
   * - Different partition: Copy + Preserve timestamps + Delete original
   *
   * @param {string} sourcePath - Source file path
   * @param {string} destPath - Destination file path
   * @param {object} options - { preserveOriginal: boolean }
   * @returns {Promise<object>} - { success, destPath, error? }
   */
  async intelligentMove(sourcePath, destPath, options = {}) {
    const { preserveOriginal = false } = options;

    try {
      // Ensure destination directory exists
      const destDir = path.dirname(destPath);
      await fs.promises.mkdir(destDir, { recursive: true });

      const samePartition = await this.isSamePartition(sourcePath, destPath);

      // Read original file stats BEFORE any operation
      const originalStat = await fs.promises.stat(sourcePath);
      const birthtime = originalStat.birthtime;
      const mtime = originalStat.mtime;
      const atime = originalStat.atime;

      if (samePartition && !preserveOriginal) {
        // === SAME PARTITION: Atomic Rename (Zero IO Overhead) ===
        // This preserves ALL timestamps automatically
        console.log(`🚀 Same partition - using atomic rename`);
        await fs.promises.rename(sourcePath, destPath);
      } else {
        // === DIFFERENT PARTITION: Copy + Preserve + Unlink ===
        console.log(
          `📦 Different partition - copy with timestamp preservation`
        );

        // 1. Copy file
        await fs.promises.copyFile(sourcePath, destPath);

        // 2. Restore timestamps using utimes
        // Note: birthtime cannot be set on all systems, but mtime/atime can
        await fs.promises.utimes(destPath, atime, mtime);

        // 3. Delete original (only if not preserving)
        if (!preserveOriginal) {
          await fs.promises.unlink(sourcePath);
        }
      }

      return {
        success: true,
        destPath,
        originalTimestamps: {
          birthtime: birthtime.toISOString(),
          mtime: mtime.toISOString(),
          atime: atime.toISOString(),
        },
      };
    } catch (err) {
      console.error("Intelligent move error:", err);
      return { success: false, error: err.message };
    }
  }

  /**
   * Step 3: Vault Obfuscation
   * Generate UUID filename while preserving extension
   * @param {string} originalName - Original filename with extension
   * @returns {string} - UUID-based filename (e.g., "a1b2c3d4-e5f6-7890-abcd-ef1234567890.png")
   */
  generateVaultFilename(originalName) {
    const ext = path.extname(originalName).toLowerCase();
    const uuid = crypto.randomUUID();
    return `${uuid}${ext}`;
  }

  /**
   * Extract tags from file metadata (IPTC/XMP/Windows keywords)
   * @param {string} filePath - Path to the file
   * @returns {Promise<string[]>} - Array of normalized tag names
   */
  async extractMetadataTags(filePath) {
    try {
      const et = await getExifTool();
      const metadata = await et.read(filePath);

      const tags = new Set();

      // === IPTC Keywords ===
      if (metadata.Keywords) {
        const keywords = Array.isArray(metadata.Keywords)
          ? metadata.Keywords
          : [metadata.Keywords];
        keywords.forEach((k) => tags.add(this.normalizeTag(k)));
      }

      // === XMP Subject ===
      if (metadata.Subject) {
        const subjects = Array.isArray(metadata.Subject)
          ? metadata.Subject
          : [metadata.Subject];
        subjects.forEach((s) => tags.add(this.normalizeTag(s)));
      }

      // === Windows XPKeywords ===
      if (metadata.XPKeywords) {
        // XPKeywords can be semicolon-separated on Windows
        const xpKeys = metadata.XPKeywords.split(/[;,]/)
          .map((k) => k.trim())
          .filter(Boolean);
        xpKeys.forEach((k) => tags.add(this.normalizeTag(k)));
      }

      // === Additional common fields ===
      if (metadata.HierarchicalSubject) {
        const hs = Array.isArray(metadata.HierarchicalSubject)
          ? metadata.HierarchicalSubject
          : [metadata.HierarchicalSubject];
        hs.forEach((s) => {
          // Hierarchical subjects are like "Category|Subcategory|Tag"
          // Extract the leaf tag
          const parts = s.split("|");
          tags.add(this.normalizeTag(parts[parts.length - 1]));
        });
      }

      return Array.from(tags).filter((t) => t.length > 0);
    } catch (err) {
      console.error("Metadata extraction error:", err);
      return [];
    }
  }

  /**
   * Normalize tag string
   * - Trim whitespace
   * - Convert to consistent case (lowercase for matching, original for display)
   * @param {string} tag
   * @returns {string}
   */
  normalizeTag(tag) {
    if (!tag || typeof tag !== "string") return "";
    return tag.trim();
  }

  /**
   * Get original file timestamps
   * @param {string} filePath
   * @returns {Promise<object>}
   */
  async getFileTimestamps(filePath) {
    try {
      const stat = await fs.promises.stat(filePath);
      return {
        birthtime: stat.birthtime,
        mtime: stat.mtime,
        atime: stat.atime,
        ctime: stat.ctime,
      };
    } catch (err) {
      return null;
    }
  }

  /**
   * 🌑 MAIN IMPORT FUNCTION
   * Complete import flow for a single file
   *
   * @param {string} sourcePath - Absolute path to the source file
   * @param {string} targetFolder - Relative path within vault research (e.g., "References/Art")
   * @param {object} options - { preserveOriginal?: boolean, useUUID?: boolean }
   * @returns {Promise<object>} - Import result with metadata
   */
  async importFile(sourcePath, targetFolder = "", options = {}) {
    const { preserveOriginal = false, useUUID = true } = options;

    try {
      // 1. Get original info
      const originalName = path.basename(sourcePath);
      const timestamps = await this.getFileTimestamps(sourcePath);

      // 2. Generate vault filename (UUID or original)
      const vaultFilename = useUUID
        ? this.generateVaultFilename(originalName)
        : originalName;

      // 3. Construct destination path
      const destPath = path.join(
        this.researchPath,
        targetFolder,
        vaultFilename
      );

      // 4. Extract metadata BEFORE moving (in case move deletes source)
      const extractedTags = await this.extractMetadataTags(sourcePath);
      console.log(
        `📋 Extracted ${extractedTags.length} tags from ${originalName}`
      );

      // 5. Intelligent Move
      const moveResult = await this.intelligentMove(sourcePath, destPath, {
        preserveOriginal,
      });

      if (!moveResult.success) {
        return moveResult;
      }

      // 6. Create metadata sidecar
      const metaPath = destPath + ".meta.json";
      const meta = {
        originalName,
        importedAt: new Date().toISOString(),
        birthtime: timestamps?.birthtime?.toISOString(),
        mtime: timestamps?.mtime?.toISOString(),
        tags: extractedTags,
        rating: 0,
      };

      await fs.promises.writeFile(
        metaPath,
        JSON.stringify(meta, null, 2),
        "utf-8"
      );

      // 7. Calculate relative ID for vault
      const relativeId = path
        .relative(this.researchPath, destPath)
        .replace(/\\/g, "/");

      return {
        success: true,
        id: relativeId,
        originalName,
        vaultFilename,
        destPath,
        extractedTags,
        timestamps: meta,
      };
    } catch (err) {
      console.error("Import file error:", err);
      return { success: false, error: err.message };
    }
  }

  /**
   * Import multiple files
   * @param {string[]} sourcePaths - Array of source file paths
   * @param {string} targetFolder - Target folder in vault
   * @param {object} options
   * @returns {Promise<object>}
   */
  async importFiles(sourcePaths, targetFolder = "", options = {}) {
    const results = [];
    const errors = [];

    for (const sourcePath of sourcePaths) {
      const result = await this.importFile(sourcePath, targetFolder, options);
      if (result.success) {
        results.push(result);
      } else {
        errors.push({ path: sourcePath, error: result.error });
      }
    }

    return {
      success: errors.length === 0,
      imported: results,
      failed: errors,
      summary: {
        total: sourcePaths.length,
        success: results.length,
        failed: errors.length,
      },
    };
  }

  /**
   * Cleanup: Close ExifTool process on app exit
   */
  async cleanup() {
    if (exiftool) {
      await exiftool.end();
      exiftool = null;
    }
  }
}

module.exports = new ImportService();
