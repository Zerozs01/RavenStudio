/** @format */

const fs = require("fs");
const path = require("path");
const { app } = require("electron");
const security = require("./crypto.cjs");

class VaultService {
  constructor() {
    // Define the Vault location (usually in Documents/RavenVault or AppData)
    // For Prototype v9, we put it in the user's documents folder for easy access
    this.vaultPath = path.join(app.getPath("documents"), "RavenVault");

    // === METADATA CACHE (Phase 1.2) ===
    // In-memory cache to avoid decrypting full content on every list
    // Structure: { category: { id: { title, icon, updatedAt, ... } } }
    this.metadataCache = {};

    this.initVault();
  }

  initVault() {
    const dirs = [
      "characters",
      "atlas",
      "archive",
      "metadata",
      "exports",
      "documents",
      "tags",
      "ideas",
      "places",
      "research",
      "versions", // Phase 3: Local Version History
    ];

    if (!fs.existsSync(this.vaultPath)) {
      fs.mkdirSync(this.vaultPath, { recursive: true });
    }

    dirs.forEach((dir) => {
      const dirPath = path.join(this.vaultPath, dir);
      if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath);
    });

    // --- SEED MOCKUP DATA IF EMPTY ---
    this.seedMockups();
  }

  seedMockups() {
    // Only seed if character folder is empty
    const charPath = path.join(this.vaultPath, "characters");
    if (fs.readdirSync(charPath).length > 0) return;

    console.log("RavenVault: Seeding initial artifacts...");

    const CHARACTERS = [
      {
        id: "mock_char_1",
        name: "เมย์",
        role: "หมาน้อยใต้โต๊ะ",
        stamina: 85,
        kinks: ["Choking", "Submission"],
        relationship: "Submissive to Boss",
        desc: "รุ่นน้องสาวมาดมั่นที่แอบซ่อนความต้องการถูกสยบไว้ลึกๆ",
      },
      {
        id: "mock_char_2",
        name: "บอส",
        role: "จอมบงการ",
        stamina: 95,
        kinks: ["Power Play", "Control"],
        relationship: "Owner of May",
        desc: "รุ่นพี่ผู้มีอำนาจเหนือกว่าในทุกสถานการณ์",
      },
    ];

    const ATLAS = [
      {
        id: "mock_pose_1",
        category: "standing",
        name: "Wall Press",
        target: "G-Spot",
        icon: "🧱",
        desc: "กดติดกำแพง บดขยี้จากด้านหลัง",
      },
      {
        id: "mock_pose_2",
        category: "standing",
        name: "Um-Tang",
        target: "Cervix",
        icon: "🎒",
        desc: "อุ้มแตงยกร่างลอย กระแทกเน้นจุดตาย",
      },
    ];

    const LIB = [
      {
        id: "mock_lib_1",
        title: "Psychology of Body Betrayal",
        tags: ["Theory"],
        desc: "ความขัดแย้งระหว่างศีลธรรมและปฏิกิริยาตอบสนองของร่างกาย",
      },
    ];

    const IDEAS = [
      {
        id: "mock_idea_1",
        title: "The Office Encounter",
        desc: "Scene concept: Late night at the office, rain hitting the windows. The silence is broken only by the printer rhythmically printing reports, masking the sound of...",
        tags: ["Atmosphere", "Intro"],
      },
    ];

    const PLACES = [
      {
        id: "mock_place_1",
        name: "The Executive Suite",
        type: "Office",
        desc: "Modern minimalist design, floor-to-ceiling windows overlooking the city rain. Leather furniture, cold temperature, scent of expensive cologne and coffee.",
        cover:
          "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200q=80",
      },
    ];

    const RESEARCH = [
      {
        id: "mock_res_1",
        title: "Office Power Dynamics Study",
        link: "https://example.com/power-dynamics",
        type: "Article",
      },
    ];

    CHARACTERS.forEach((d) => this.saveData("characters", d.id, d));
    ATLAS.forEach((d) => this.saveData("atlas", d.id, d));
    LIB.forEach((d) => this.saveData("archive", d.id, d));
    IDEAS.forEach((d) => this.saveData("ideas", d.id, d));
    PLACES.forEach((d) => this.saveData("places", d.id, d));
    RESEARCH.forEach((d) => this.saveData("research", d.id, d));
  }

  // Generic Save
  saveData(category, id, data) {
    try {
      const encrypted = security.encrypt(data);
      const filePath = path.join(this.vaultPath, category, `${id}.raven`);
      fs.writeFileSync(filePath, JSON.stringify(encrypted));

      // === UPDATE METADATA CACHE ===
      // Extract metadata (everything except heavy 'content' fields)
      if (!this.metadataCache[category]) {
        this.metadataCache[category] = {};
      }

      // Clone data and remove heavy content for cache
      const metadata = { ...data };
      // Don't cache heavy content fields
      if (
        metadata.content &&
        typeof metadata.content === "string" &&
        metadata.content.length > 1000
      ) {
        metadata._hasContent = true;
        metadata._contentLength = metadata.content.length;
        delete metadata.content;
      }
      // Don't cache full manuscript scenes content
      if (metadata.manuscript && Array.isArray(metadata.manuscript)) {
        metadata._hasManuscript = true;
        metadata._sceneCount = metadata.manuscript.reduce(
          (acc, ch) => acc + (ch.scenes?.length || 0),
          0
        );
        // Keep structure but remove scene content
        metadata.manuscript = metadata.manuscript.map((ch) => ({
          id: ch.id,
          title: ch.title,
          scenes: (ch.scenes || []).map((s) => ({
            id: s.id,
            title: s.title,
            status: s.status,
            label: s.label,
            synopsis: s.synopsis,
            // NOTE: 'content' is NOT included
          })),
        }));
      }

      this.metadataCache[category][id] = metadata;

      return { success: true, path: filePath };
    } catch (error) {
      console.error("Vault Save Error:", error);
      return { success: false, error: error.message };
    }
  }

  // Export Plain Text
  exportData(filename, content) {
    try {
      const exportPath = path.join(this.vaultPath, "exports", filename);
      fs.writeFileSync(exportPath, content, "utf-8");
      return { success: true, path: exportPath };
    } catch (error) {
      console.error("Vault Export Error:", error);
      return { success: false, error: error.message };
    }
  }

  // Generic Load
  loadData(category, id) {
    try {
      const filePath = path.join(this.vaultPath, category, `${id}.raven`);
      if (!fs.existsSync(filePath)) return null;

      const fileContent = fs.readFileSync(filePath, "utf-8");
      const encrypted = JSON.parse(fileContent);
      return security.decrypt(encrypted);
    } catch (error) {
      console.error("Vault Load Error:", error);
      return null;
    }
  }

  // List all items in a category
  // === OPTIMIZED (Phase 1.2) ===
  // Uses metadata cache for fast listing, avoids full decryption
  listItems(category) {
    try {
      const dirPath = path.join(this.vaultPath, category);
      if (!fs.existsSync(dirPath)) return [];

      const files = fs.readdirSync(dirPath).filter((f) => f.endsWith(".raven"));

      // Initialize category cache if not exists
      if (!this.metadataCache[category]) {
        this.metadataCache[category] = {};
      }

      return files.map((file) => {
        const id = file.replace(".raven", "");

        // CHECK CACHE FIRST (Fast path)
        if (this.metadataCache[category][id]) {
          return { id, ...this.metadataCache[category][id] };
        }

        // CACHE MISS: Load from disk and cache (Slow path - only on first load)
        const data = this.loadData(category, id);
        if (data) {
          // Store in cache (strip heavy content)
          const metadata = { ...data };
          if (
            metadata.content &&
            typeof metadata.content === "string" &&
            metadata.content.length > 1000
          ) {
            metadata._hasContent = true;
            metadata._contentLength = metadata.content.length;
            delete metadata.content;
          }
          if (metadata.manuscript && Array.isArray(metadata.manuscript)) {
            metadata._hasManuscript = true;
            metadata._sceneCount = metadata.manuscript.reduce(
              (acc, ch) => acc + (ch.scenes?.length || 0),
              0
            );
            metadata.manuscript = metadata.manuscript.map((ch) => ({
              id: ch.id,
              title: ch.title,
              scenes: (ch.scenes || []).map((s) => ({
                id: s.id,
                title: s.title,
                status: s.status,
                label: s.label,
                synopsis: s.synopsis,
              })),
            }));
          }
          this.metadataCache[category][id] = metadata;
        }

        return { id, ...data };
      });
    } catch (error) {
      console.error("Vault List Error:", error);
      return [];
    }
  }

  // === NEW: Get Full Item with Content (Phase 1.2) ===
  // Use this when you need the full content (e.g., opening a document for editing)
  getFullItem(category, id) {
    return this.loadData(category, id);
  }

  // Delete
  deleteItem(category, id) {
    try {
      const filePath = path.join(this.vaultPath, category, `${id}.raven`);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);

        // === REMOVE FROM CACHE ===
        if (this.metadataCache[category] && this.metadataCache[category][id]) {
          delete this.metadataCache[category][id];
        }

        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  }

  // === PHASE 3: VERSION HISTORY (Time Machine) ===

  /**
   * Create a snapshot of a document
   * @param {string} docId - Document ID
   * @param {object} data - Full document data to snapshot
   * @returns {object} - { success, snapshotId }
   */
  createSnapshot(docId, data) {
    try {
      const versionsDir = path.join(this.vaultPath, "versions", docId);
      if (!fs.existsSync(versionsDir)) {
        fs.mkdirSync(versionsDir, { recursive: true });
      }

      // Create timestamp-based filename
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const snapshotId = `${timestamp}`;
      const filePath = path.join(versionsDir, `${snapshotId}.snapshot`);

      // Encrypt and save
      const encrypted = security.encrypt(data);
      fs.writeFileSync(filePath, JSON.stringify(encrypted));

      // Prune old versions (keep last 20)
      this.pruneOldVersions(docId, 20);

      console.log(`📸 Snapshot created: ${docId}/${snapshotId}`);
      return { success: true, snapshotId };
    } catch (error) {
      console.error("Snapshot creation error:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * List all versions of a document
   * @param {string} docId - Document ID
   * @returns {array} - Array of { snapshotId, timestamp }
   */
  listVersions(docId) {
    try {
      const versionsDir = path.join(this.vaultPath, "versions", docId);
      if (!fs.existsSync(versionsDir)) return [];

      const files = fs
        .readdirSync(versionsDir)
        .filter((f) => f.endsWith(".snapshot"))
        .map((f) => {
          const snapshotId = f.replace(".snapshot", "");
          const stat = fs.statSync(path.join(versionsDir, f));
          return {
            snapshotId,
            timestamp: stat.mtime.toISOString(),
            size: stat.size,
          };
        })
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp)); // Newest first

      return files;
    } catch (error) {
      console.error("List versions error:", error);
      return [];
    }
  }

  /**
   * Get a specific version
   * @param {string} docId - Document ID
   * @param {string} snapshotId - Snapshot ID (timestamp)
   * @returns {object|null} - Decrypted document data
   */
  getVersion(docId, snapshotId) {
    try {
      const filePath = path.join(
        this.vaultPath,
        "versions",
        docId,
        `${snapshotId}.snapshot`
      );
      if (!fs.existsSync(filePath)) return null;

      const fileContent = fs.readFileSync(filePath, "utf-8");
      const encrypted = JSON.parse(fileContent);
      return security.decrypt(encrypted);
    } catch (error) {
      console.error("Get version error:", error);
      return null;
    }
  }

  /**
   * Prune old versions, keeping only the most recent N
   * @param {string} docId - Document ID
   * @param {number} keepCount - Number of versions to keep
   */
  pruneOldVersions(docId, keepCount = 20) {
    try {
      const versionsDir = path.join(this.vaultPath, "versions", docId);
      if (!fs.existsSync(versionsDir)) return;

      const files = fs
        .readdirSync(versionsDir)
        .filter((f) => f.endsWith(".snapshot"))
        .map((f) => ({
          name: f,
          time: fs.statSync(path.join(versionsDir, f)).mtime.getTime(),
        }))
        .sort((a, b) => b.time - a.time); // Newest first

      // Delete files beyond the keep count
      if (files.length > keepCount) {
        const toDelete = files.slice(keepCount);
        toDelete.forEach((f) => {
          fs.unlinkSync(path.join(versionsDir, f.name));
        });
        console.log(`🗑️ Pruned ${toDelete.length} old versions for ${docId}`);
      }
    } catch (error) {
      console.error("Prune versions error:", error);
    }
  }

  /**
   * Delete all versions of a document
   * @param {string} docId - Document ID
   */
  deleteAllVersions(docId) {
    try {
      const versionsDir = path.join(this.vaultPath, "versions", docId);
      if (fs.existsSync(versionsDir)) {
        fs.rmSync(versionsDir, { recursive: true });
        console.log(`🗑️ Deleted all versions for ${docId}`);
      }
    } catch (error) {
      console.error("Delete versions error:", error);
    }
  }
}

module.exports = new VaultService();
