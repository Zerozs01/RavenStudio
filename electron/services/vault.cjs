/** @format */

const fs = require("fs");
const path = require("path");
const { app } = require("electron");
const security = require("./crypto.cjs");

class VaultService {
  constructor() {
    // Define the Vault location (usually in Documents/RavenVault or AppData)
    // For Prototype v9, we put it in the user's documents folder for easy access
    // Enforce Dev/Prod isolation in Electron until retirement in Phase 1
    const vaultFolder = app && !app.isPackaged ? "RavenStudio-Dev" : "RavenVault";
    this.vaultPath = path.join(app.getPath("documents"), vaultFolder);

    // === METADATA CACHE (Phase 1.2 + Phase 10 Optimization) ===
    // In-memory cache to avoid decrypting full content on every list
    // Structure: { category: { id: { title, icon, updatedAt, ... } } }
    this.metadataCache = {};

    // === CACHE TIMESTAMPS (Phase 10: Performance Optimization) ===
    // Track when each category was last loaded for smart cache invalidation
    // Structure: { category: timestamp }
    this.cacheTimestamps = {};

    // === RESEARCH CACHE (Phase 10) ===
    // Separate cache for research directory tree (expensive recursive scan)
    this.researchCache = null;
    this.researchCacheTime = 0;

    // Cache TTL in milliseconds (1 hour for session durability; invalidated on mutations)
    this.CACHE_TTL = 3600000;

    this.base64MigrationCompleted = false;
    this.persistentCachePath = path.join(this.vaultPath, ".metadata_cache.json");

    this.initVault();
    this._loadPersistentCache();
    
    if (!this.base64MigrationCompleted) {
      setImmediate(() => {
        this.migrateBase64ToFiles();
      });
    }
  }

  // === NEW: Cache Validation Helper (Phase 10) ===
  isCacheValid(category) {
    const timestamp = this.cacheTimestamps[category];
    if (!timestamp) return false;
    return Date.now() - timestamp < this.CACHE_TTL;
  }

  // === NEW: Invalidate Cache for Category ===
  invalidateCache(category) {
    this.cacheTimestamps[category] = 0;
    if (category === "research") {
      this.researchCache = null;
      this.researchCacheTime = 0;
    }
  }

  // === NEW: Get Cached List (Fast Path) ===
  getCachedList(category) {
    if (!this.isCacheValid(category)) return null;
    if (!this.metadataCache[category]) return null;

    // Return array of cached items
    return Object.entries(this.metadataCache[category]).map(([id, data]) => ({
      id,
      ...data,
    }));
  }

  // === NEW: Load Metadata Cache from Disk (Startup Optimization) ===
  _loadPersistentCache() {
    try {
      if (!fs.existsSync(this.persistentCachePath)) return;
      const raw = JSON.parse(fs.readFileSync(this.persistentCachePath, "utf-8"));
      if (raw.version !== "1.1") return; // Invalidate cache if version mismatch

      if (raw.base64MigrationCompleted === true) {
        this.base64MigrationCompleted = true;
      }

      for (const [category, items] of Object.entries(raw.categories || {})) {
        if (category === "research") continue; // Skip research
        this.metadataCache[category] = items || {};
        // Pre-warm cache timestamps so they are immediately valid for CACHE_TTL upon startup
        this.cacheTimestamps[category] = Date.now();
        console.log(`⚡ ${category}: Loaded ${Object.keys(items || {}).length} items from persistent cache`);
      }
    } catch (e) {
      console.error("Failed to load persistent metadata cache:", e);
    }
  }

  // === NEW: Save Metadata Cache to Disk (Startup Optimization) ===
  _savePersistentCache(category) {
    if (category === "research") return; // Skip research
    try {
      let existing = { version: "1.1", base64MigrationCompleted: this.base64MigrationCompleted, categories: {} };
      if (fs.existsSync(this.persistentCachePath)) {
        try {
          const raw = JSON.parse(fs.readFileSync(this.persistentCachePath, "utf-8"));
          if (raw && typeof raw === "object") {
            existing = { ...existing, ...raw };
          }
        } catch (e) {
          // Ignore invalid cache and start fresh
        }
      }
      existing.version = "1.1";
      existing.base64MigrationCompleted = this.base64MigrationCompleted;
      existing.categories = existing.categories || {};
      
      if (category) {
        existing.categories[category] = this.metadataCache[category] || {};
      } else {
        // Save ALL cached categories when no single category is passed
        for (const [cat, items] of Object.entries(this.metadataCache || {})) {
          if (cat !== "research") {
            existing.categories[cat] = items || {};
          }
        }
      }

      fs.writeFileSync(this.persistentCachePath, JSON.stringify(existing, null, 2), "utf-8");
    } catch (e) {
      console.error(`Failed to save persistent cache for ${category || "all"}:`, e);
    }
  }

  // === NEW: Recursively find and extract base64 images inside any object ===
  cleanBase64Recursively(obj, keyPath = "") {
    if (!obj || typeof obj !== "object") return obj;

    if (Array.isArray(obj)) {
      return obj.map((item, index) => this.cleanBase64Recursively(item, `${keyPath}[${index}]`));
    }

    const cleaned = { ...obj };
    for (const key in cleaned) {
      const val = cleaned[key];
      if (typeof val === "string" && val.startsWith("data:image")) {
        // We found a base64 image! Let's figure out how to name it.
        try {
          const extMatch = val.match(/^data:image\/(\w+);base64,/);
          const ext = extMatch ? extMatch[1] : "png";
          const base64Data = val.replace(/^data:image\/\w+;base64,/, "");
          
          let id = cleaned.id || cleaned.refId || "extracted";
          let filename = "";
          let folder = "research"; // default fallback folder
          
          if (key === "avatar" || keyPath.includes("characters") || cleaned.type === "characterNode") {
            // It's a character avatar
            const charId = cleaned.refId || cleaned.id || id;
            filename = `${charId}_avatar.${ext}`;
            folder = "characters";
          } else if (key === "thumbnail" || keyPath.includes("atlas")) {
            // It's an atlas thumbnail
            const poseId = cleaned.id || id;
            filename = `${poseId}_thumbnail.${ext}`;
            folder = "atlas";
          } else if (key === "cover" || keyPath.includes("places")) {
            // It's a place cover
            const placeId = cleaned.id || id;
            filename = `${placeId}_cover.${ext}`;
            folder = "places";
          } else {
            // Generic extracted image
            const randomId = Math.random().toString(36).substring(2, 10);
            filename = `extracted_${Date.now()}_${randomId}.${ext}`;
          }

          const destDir = path.join(this.vaultPath, folder);
          if (!fs.existsSync(destDir)) {
            fs.mkdirSync(destDir, { recursive: true });
          }
          const imagePath = path.join(destDir, filename);
          fs.writeFileSync(imagePath, base64Data, "base64");
          
          // Invalidate custom protocol cache for this image path
          try {
            const protocolHandler = require("./protocolHandler.cjs");
            if (protocolHandler && typeof protocolHandler.invalidateCachedFile === "function") {
              protocolHandler.invalidateCachedFile(imagePath);
            }
          } catch (cacheErr) {
            console.warn("Failed to invalidate protocol cache for image:", cacheErr.message);
          }
          
          cleaned[key] = `vault://${folder}/${filename}`;
          console.log(`📦 Extracted base64 image in ${key} to ${folder}/${filename}`);
        } catch (e) {
          console.error(`Failed to extract base64 image at ${keyPath}.${key}:`, e);
        }
      } else if (val && typeof val === "object") {
        cleaned[key] = this.cleanBase64Recursively(val, keyPath ? `${keyPath}.${key}` : key);
      }
    }
    return cleaned;
  }

  // === NEW: Process Base64 images to file links ===
  processBase64Images(category, id, data) {
    return this.cleanBase64Recursively(data);
  }

  // === NEW: Migrate base64 avatars and thumbnails to files ===
  async migrateBase64ToFiles() {
    try {
      const dbPath = path.join(this.vaultPath, "raven.db");
      let sqliteDb = null;
      
      const openSqlite = () => {
        if (!sqliteDb && fs.existsSync(dbPath)) {
          try {
            const Database = require("better-sqlite3");
            sqliteDb = new Database(dbPath);
          } catch (e) {
            console.error("Failed to load SQLite for base64 migration:", e);
          }
        }
        return sqliteDb;
      };

      const closeSqlite = () => {
        if (sqliteDb) {
          try {
            sqliteDb.close();
          } catch (e) {}
          sqliteDb = null;
        }
      };

      const categoriesToMigrate = ["characters", "atlas", "documents", "canvases", "places"];
      
      for (const category of categoriesToMigrate) {
        const dir = path.join(this.vaultPath, category);
        if (!fs.existsSync(dir)) continue;

        // For places, they are folders, not files
        if (category === "places") {
          const subdirs = fs.readdirSync(dir, { withFileTypes: true })
                            .filter(d => d.isDirectory())
                            .map(d => d.name);
          for (const id of subdirs) {
            const jsonPath = path.join(dir, id, "data.json");
            if (!fs.existsSync(jsonPath)) continue;
            try {
              const raw = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
              const cleaned = this.cleanBase64Recursively(raw);
              if (JSON.stringify(raw) !== JSON.stringify(cleaned)) {
                console.log(`🔄 Migrating base64 images in place folder ${id}...`);
                fs.writeFileSync(jsonPath, JSON.stringify(cleaned, null, 2), "utf-8");
                
                if (this.metadataCache["places"] && this.metadataCache["places"][id]) {
                  this.metadataCache["places"][id] = cleaned;
                }

                const db = openSqlite();
                if (db) {
                  try {
                    const stmt = db.prepare("UPDATE places SET cover = ?, meta = ? WHERE id = ?");
                    stmt.run(cleaned.cover || null, JSON.stringify(cleaned), id);
                  } catch (dbErr) {
                    console.error(`Failed to update place ${id} in SQLite during migration:`, dbErr.message);
                  }
                }
              }
            } catch (e) {
              console.error(`Failed to migrate place ${id}:`, e);
            }
            // Yield control back to the event loop
            await new Promise((resolve) => setImmediate(resolve));
          }
          continue;
        }

        // For standard categories
        const files = fs.readdirSync(dir).filter(f => f.endsWith(".raven"));
        for (const file of files) {
          const id = file.replace(".raven", "");
          const filePath = path.join(dir, file);
          try {
            const rawContent = fs.readFileSync(filePath, "utf-8");
            const encrypted = JSON.parse(rawContent);
            const data = security.decrypt(encrypted);
            
            const cleaned = this.cleanBase64Recursively(data);
            if (JSON.stringify(data) !== JSON.stringify(cleaned)) {
              console.log(`🔄 Migrating base64 images in ${category}/${id}...`);
              const newEncrypted = security.encrypt(cleaned);
              fs.writeFileSync(filePath, JSON.stringify(newEncrypted));
              
              if (this.metadataCache[category] && this.metadataCache[category][id]) {
                const cacheCopy = { ...cleaned };
                if (cacheCopy.content && typeof cacheCopy.content === "string" && cacheCopy.content.length > 1000) {
                  delete cacheCopy.content;
                }
                if (cacheCopy.manuscript && Array.isArray(cacheCopy.manuscript)) {
                  cacheCopy.manuscript = cacheCopy.manuscript.map(ch => ({
                    id: ch.id, title: ch.title, scenes: (ch.scenes || []).map(s => ({ id: s.id, title: s.title }))
                  }));
                }
                this.metadataCache[category][id] = cacheCopy;
              }

              // Update SQLite
              const db = openSqlite();
              if (db) {
                try {
                  let stmt;
                  if (category === "characters") {
                    stmt = db.prepare("UPDATE characters SET avatar = ?, meta = ? WHERE id = ?");
                    stmt.run(cleaned.avatar || null, JSON.stringify(cleaned), id);
                  } else if (category === "atlas") {
                    stmt = db.prepare("UPDATE atlas SET meta = ? WHERE id = ?");
                    stmt.run(JSON.stringify(cleaned), id);
                  } else if (category === "documents") {
                    stmt = db.prepare("UPDATE documents SET meta = ? WHERE id = ?");
                    stmt.run(JSON.stringify(cleaned), id);
                  } else if (category === "canvases") {
                    stmt = db.prepare("UPDATE canvases SET nodes = ?, meta = ? WHERE id = ?");
                    stmt.run(JSON.stringify(cleaned.nodes), JSON.stringify(cleaned), id);
                  }
                } catch (dbErr) {
                  console.error(`Failed to update ${category}/${id} in SQLite during migration:`, dbErr.message);
                }
              }
            }
          } catch (e) {
            console.error(`Failed to migrate ${category}/${id}:`, e);
          }
          // Yield control back to the event loop
          await new Promise((resolve) => setImmediate(resolve));
        }
      }

      closeSqlite();
      
      this.base64MigrationCompleted = true;
      this._savePersistentCache();
      console.log("⚡ Base64 image migration completed successfully.");

      // Save metadata cache back to disk
      for (const category of categoriesToMigrate) {
        this._savePersistentCache(category);
      }
    } catch (err) {
      console.error("Failed to run base64 image migration:", err);
    }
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
      "canvases", // Phase Canvas: Infinite Graph System
      "versions", // Phase 3: Local Version History
      "research_files", // JSON mirror directory for promoted assets mapping
    ];

    if (!fs.existsSync(this.vaultPath)) {
      fs.mkdirSync(this.vaultPath, { recursive: true });
    }

    dirs.forEach((dir) => {
      const dirPath = path.join(this.vaultPath, dir);
      if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath);
    });

    // === RESEARCH TRASH FOLDER ===
    const trashPath = path.join(this.vaultPath, "research", ".trash");
    if (!fs.existsSync(trashPath)) {
      fs.mkdirSync(trashPath, { recursive: true });
    }

    // --- SEED MOCKUP DATA IF EMPTY ---
    this.seedMockups();
  }

  seedMockups() {
    // Quick check: if vault already has data in ALL seeded categories, skip everything
    const charPath = path.join(this.vaultPath, "characters");
    const atlasPath = path.join(this.vaultPath, "atlas");
    const libPath = path.join(this.vaultPath, "archive");
    const ideasPath = path.join(this.vaultPath, "ideas");
    const resPath = path.join(this.vaultPath, "research");
    const placesPath = path.join(this.vaultPath, "places");

    const charHasData = fs.existsSync(charPath) && fs.readdirSync(charPath).length > 0;
    const atlasHasData = fs.existsSync(atlasPath) && fs.readdirSync(atlasPath).length > 0;
    const libHasData = fs.existsSync(libPath) && fs.readdirSync(libPath).length > 0;
    const ideasHasData = fs.existsSync(ideasPath) && fs.readdirSync(ideasPath).length > 0;
    const resHasData = fs.existsSync(resPath) && fs.readdirSync(resPath).length > 0;
    const placesHasData = fs.existsSync(placesPath) && fs.existsSync(path.join(placesPath, "place_001"));

    if (charHasData && atlasHasData && libHasData && ideasHasData && resHasData && placesHasData) {
      // All seed data already exists — skip silently for fast startup
      return;
    }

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
        id: "place_001",
        name: "ห้องเก็บเอกสารชั้น 4 (The Dusty Archive)",
        type: "Secluded",
        accessibility: "Keycard Level 2 Only (ประตูล็อกอัตโนมัติ)",
        layoutNote:
          "ทางเดินแคบยาวระหว่างชั้นวางเอกสารเหล็กสูงท่วมหัว มีจุดบอดสายตาเยอะ แต่เสียงก้อง",
        atmosphere: {
          lighting: "Flickering Fluorescent (ไฟนีออนกระพริบ)",
          scent: "กลิ่นกระดาษเก่า, กลิ่นฝุ่น, กลิ่นกาแฟจางๆ",
          soundscape: "เสียงแอร์ฮัมเบาๆ ผสมเสียงรองเท้ากระทบพื้นยาง",
          temperature: "Cold (แอร์เย็นจัด)",
        },
        hiddenFeatures: {
          privacyScore: 2,
          riskFactor: "Thrilling",
          props: ["บันไดเหล็ก", "โต๊ะคัดแยกเอกสารที่แข็งแรง", "ชั้นวางของ"],
          history:
            "จุดที่หัวหน้าแผนกเคยเรียกไป 'ตักเตือน' เป็นครั้งแรกจนขาอ่อนเดินไม่ไหว",
        },
      },
      {
        id: "place_002",
        name: "ห้องน้ำส่วนตัวโซน VIP (The Marble Chamber)",
        type: "Private",
        accessibility: "ล็อกกลอนจากด้านใน (ประตูกระจกขุ่น)",
        layoutNote:
          "พื้นที่กว้าง มีเคาน์เตอร์หินอ่อนยาวและกระจกบานใหญ่เต็มผนัง สะท้อนภาพได้ทุกมุม",
        atmosphere: {
          lighting: "Warm Downlight (ไฟส้มสลัว)",
          scent: "กลิ่นสบู่อ่อนๆ, กลิ่นคลอรีน, กลิ่นคาวที่ถูกกลบไม่มิด",
          soundscape: "เสียงน้ำไหลจากก๊อก, เสียงเนื้อกระทบกันดังก้องสะท้อนผนัง",
          temperature: "Humid (อบอ้าวด้วยไอน้ำ)",
        },
        hiddenFeatures: {
          privacyScore: 4,
          riskFactor: "Low",
          props: ["กระจกบานใหญ่", "เคาน์เตอร์หินอ่อนเย็นเฉียบ", "สายฉีดชำระ"],
          history:
            "สถานที่ที่คำว่า 'ไม่' กลายเป็นเสียงคราง... และเป็นที่ที่ทิ้งรอยนิ้วมือไว้บนกระจกฝ้า",
        },
      },
      {
        id: "place_003",
        name: "ห้องใต้ดินบุผนังแดง (The Velvet Cell)",
        type: "Forbidden",
        accessibility: "Hidden Door หลังตู้หนังสือ",
        layoutNote:
          "ห้องเก็บเสียงสมบูรณ์แบบ ผนังบุด้วยกำมะหยี่สีแดงเลือดนก ไม่มีหน้าต่าง",
        atmosphere: {
          lighting: "Dim Red Neon (แสงสีแดงฉาน)",
          scent:
            "กลิ่นหนัง (Leather), กลิ่นสนิมเหล็ก (Blood/Iron), กลิ่นเทียนหอม",
          soundscape: "Silence (ความเงียบสงัดที่ได้ยินเสียงลมหายใจ)",
          temperature: "Stifling Heat (ร้อนระอุ)",
        },
        hiddenFeatures: {
          privacyScore: 5,
          riskFactor: "None",
          props: [
            "โซ่ตรวนที่ผนัง",
            "เตียงเหล็ก",
            "แส้หนัง",
            "เก้าอี้พันธนาการ",
          ],
          history:
            "พื้นที่ที่กฎหมายและความถูกต้องไม่มีความหมาย... มีแต่คำสั่งของผู้คุมกฎเท่านั้น",
        },
      },
      {
        id: "place_004",
        name: "ระเบียงคอนโดชั้น 30 (Rainy Balcony)",
        type: "Private",
        accessibility: "ประตูกระจกบานเลื่อน",
        layoutNote: "พื้นที่แคบยาว มองเห็นไฟเมืองยามค่ำคืน ลมพัดแรง",
        atmosphere: {
          lighting: "City Lights & Moonlight (แสงไฟเมืองและดวงจันทร์)",
          scent: "กลิ่นฝนตกใหม่ (Petrichor), กลิ่นควันบุหรี่ Menthol",
          soundscape: "เสียงลมหวีดหวิว, เสียงการจราจรไกลๆ",
          temperature: "Freezing (หนาวสั่น)",
        },
        hiddenFeatures: {
          privacyScore: 3,
          riskFactor: "Medium",
          props: ["ราวระเบียงเย็นจัด", "เก้าอี้สนาม", "ที่เขี่ยบุหรี่"],
          history:
            "จุดที่มายืนสูบบุหรี่ทุกครั้งหลัง 'แตกสลาย' ยืนมองดูเมืองเพื่อพยายามประกอบตัวเองกลับมาใหม่",
        },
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

    // Seed Characters (reuse charPath declared above)
    if (fs.existsSync(charPath) && fs.readdirSync(charPath).length === 0) {
      CHARACTERS.forEach((d) => this.saveData("characters", d.id, d));
    }

    // Seed Atlas
    if (fs.existsSync(atlasPath) && fs.readdirSync(atlasPath).length === 0) {
      ATLAS.forEach((d) => this.saveData("atlas", d.id, d));
    }

    // Seed Archive
    if (fs.existsSync(libPath) && fs.readdirSync(libPath).length === 0) {
      LIB.forEach((d) => this.saveData("archive", d.id, d));
    }

    // Seed Ideas
    if (fs.existsSync(ideasPath) && fs.readdirSync(ideasPath).length === 0) {
      IDEAS.forEach((d) => this.saveData("ideas", d.id, d));
    }

    // Seed Research
    if (fs.existsSync(resPath) && fs.readdirSync(resPath).length === 0) {
      RESEARCH.forEach((d) => this.saveData("research", d.id, d));
    }

    // Seed Places (Force if 'place_001' is missing)
    if (
      !fs.existsSync(placesPath) ||
      !fs.existsSync(path.join(placesPath, "place_001"))
    ) {
      console.log("RavenVault: Injecting Mockup Places...");
      PLACES.forEach((d) => this.saveData("places", d.id, d));
    }
  }

  // Generic Save
  saveData(category, id, data) {
    try {
      // === PROCESS BASE64 IMAGES ===
      data = this.processBase64Images(category, id, data);

      // === PLACES HANDLING (Folder Structure) ===
      if (category === "places") {
        // Determine path: Project-Specific or Global
        let placeDir;
        if (data.projectId) {
          placeDir = path.join(this.vaultPath, data.projectId, "places", id);
        } else {
          placeDir = path.join(this.vaultPath, "places", id);
        }

        if (!fs.existsSync(placeDir)) {
          fs.mkdirSync(placeDir, { recursive: true });
        }

        // Handle Image
        if (data.cover && data.cover.startsWith("data:image")) {
          try {
            const base64Data = data.cover.replace(
              /^data:image\/\w+;base64,/,
              "",
            );
            const imagePath = path.join(placeDir, "image.png");
            fs.writeFileSync(imagePath, base64Data, "base64");

            // Construct URL - needs to handle Project vs Global path
            // Custom Protocol Handling: vault://path/to/file
            // If project-specific: vault://{projectId}/places/{id}/image.png
            // If global: vault://places/{id}/image.png
            if (data.projectId) {
              data.cover = `vault://${data.projectId}/places/${id}/image.png`;
            } else {
              data.cover = `vault://places/${id}/image.png`;
            }
          } catch (e) {
            console.error("Failed to save place image:", e);
          }
        }

        // Save Data as plain JSON (per directive)
        const jsonPath = path.join(placeDir, "data.json");
        fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2));

        // Update Cache (Global only? Or both?)
        // For simplicity, we cache it if it's in the global list, but project-specific items might not need global caching
        if (!this.metadataCache[category]) this.metadataCache[category] = {};
        this.metadataCache[category][id] = { ...data };

        this._savePersistentCache(category);

        return { success: true, path: jsonPath };
      }

      // === RESEARCH HANDLING (Raw Assets) ===
      if (category === "research") {
        const researchPath = path.join(this.vaultPath, "research");
        if (!fs.existsSync(researchPath))
          fs.mkdirSync(researchPath, { recursive: true });

        // id here serves as the relative path/filename
        // e.g., "my_image.png" or "subfolder/doc.pdf"
        const filePath = path.join(researchPath, id);
        const dirName = path.dirname(filePath);

        // Ensure directory exists
        if (!fs.existsSync(dirName)) fs.mkdirSync(dirName, { recursive: true });

        if (data.isFolder) {
          if (!fs.existsSync(filePath)) fs.mkdirSync(filePath);
          return { success: true, path: filePath };
        }

        // Handle File Write via Base64 or Text
        if (data.content && typeof data.content === "string") {
          if (data.content.startsWith("data:")) {
            // Base64 Image/PDF
            const base64Data = data.content.split(",")[1];
            fs.writeFileSync(filePath, base64Data, "base64");
          } else {
            // Plain Text / MD
            fs.writeFileSync(filePath, data.content, "utf-8");
          }
        }

        return { success: true, path: filePath };
      }

      // === STANDARD HANDLING (.raven files) ===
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
          0,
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

      this._savePersistentCache(category);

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
      // === PLACES HANDLING ===
      if (category === "places") {
        const jsonPath = path.join(this.vaultPath, "places", id, "data.json");
        if (!fs.existsSync(jsonPath)) return null;
        const data = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));
        // Fix image path if needed (though usually listItems handles this)
        const imagePath = path.join(this.vaultPath, "places", id, "image.png");
        if (fs.existsSync(imagePath)) {
          data.cover = `vault://places/${id}/image.png`;
        }
        return data;
      }

      // === STANDARD HANDLING ===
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

  // Helper to scan directory recursively for 'research'
  // Now includes metadata loading from .meta.json sidecar files
  // Also supports .link.json files as type: 'link'
  scanDirectory(dir, basePath = "") {
    let results = [];
    try {
      if (!fs.existsSync(dir)) return [];
      const list = fs.readdirSync(dir);
      list.forEach((file) => {
        // Skip hidden files and meta files (but NOT .link.json)
        if (file.startsWith(".") || file.endsWith(".meta.json")) return;

        const fullPath = path.join(dir, file);
        const relativePath = path.join(basePath, file);
        const stat = fs.statSync(fullPath);

        // === 🌐 LINK FILE HANDLING (.link.json) ===
        if (file.endsWith(".link.json")) {
          try {
            const linkData = JSON.parse(fs.readFileSync(fullPath, "utf-8"));
            results.push({
              id: relativePath.replace(/\\/g, "/"),
              name: linkData.title || file.replace(".link.json", ""),
              type: "link",
              fileType: "link",
              url: linkData.url,
              description: linkData.description || "",
              image: linkData.image,
              favicon: linkData.favicon,
              siteName: linkData.siteName,
              tags: linkData.tags || [],
              color: linkData.color || null,
              rating: linkData.rating || 0,
              size: stat.size,
              path: `vault://research/${relativePath.replace(/\\/g, "/")}`,
              createdAt: linkData.createdAt || stat.birthtime.toISOString(),
              updatedAt: linkData.updatedAt || stat.mtime.toISOString(),
            });
          } catch (e) {
            console.error("Failed to parse link file:", fullPath, e);
          }
          return;
        }

        // Try to load sidecar metadata
        let meta = {};
        const metaPath = fullPath + ".meta.json";
        if (fs.existsSync(metaPath)) {
          try {
            meta = JSON.parse(fs.readFileSync(metaPath, "utf-8"));
          } catch (e) {
            /* ignore parse errors */
          }
        }

        if (stat.isDirectory()) {
          // Recursively scan subdirectories
          results.push({
            id: relativePath.replace(/\\/g, "/"), // Normalized ID
            name: file,
            type: "folder",
            tags: meta.tags || [],
            color: meta.color || null,
            rating: meta.rating || 0, // FIX: Load rating
            children: this.scanDirectory(fullPath, relativePath),
          });
        } else {
          // It's a file
          const ext = path.extname(file).toLowerCase();
          results.push({
            id: relativePath.replace(/\\/g, "/"),
            name: meta.displayName || file, // Use displayName from metadata if available
            originalName: file, // Keep original filename for reference
            type: "file",
            fileType: ext.substring(1), // remove dot
            size: stat.size,
            tags: meta.tags || [],
            color: meta.color || null,
            rating: meta.rating || 0, // FIX: Load rating
            urlNote: meta.urlNote || "", // FIX: Load urlNote
            displayName: meta.displayName || null, // Explicit displayName field
            // This URL can be used by the frontend to load the image/file
            // protocol logic: vault://research/path/to/file.ext
            path: `vault://research/${relativePath.replace(/\\/g, "/")}`,
            createdAt: stat.birthtime.toISOString(),
            updatedAt: stat.mtime.toISOString(),
          });
        }
      });
    } catch (e) {
      console.error("Scan Directory Error:", e);
    }
    return results;
  }

  // Save metadata for research item (file or folder)
  // Creates/updates a .meta.json sidecar file
  saveResearchMeta(itemPath, meta) {
    const fullPath = path.join(this.vaultPath, "research", itemPath);
    const metaPath = fullPath + ".meta.json";

    try {
      fs.writeFileSync(metaPath, JSON.stringify(meta, null, 2), "utf-8");
      return { success: true };
    } catch (e) {
      console.error("Save Research Meta Error:", e);
      return { success: false, error: e.message };
    }
  }

  // Load metadata for research item
  loadResearchMeta(itemPath) {
    const fullPath = path.join(this.vaultPath, "research", itemPath);
    const metaPath = fullPath + ".meta.json";

    try {
      if (fs.existsSync(metaPath)) {
        return JSON.parse(fs.readFileSync(metaPath, "utf-8"));
      }
      return {};
    } catch (e) {
      console.error("Load Research Meta Error:", e);
      return {};
    }
  }

  // List all items in a category
  // === OPTIMIZED (Phase 1.2 + Phase 10: Smart Cache) ===
  // Uses metadata cache with TTL for fast listing, avoids full decryption
  listItems(category) {
    try {
      const dirPath = path.join(this.vaultPath, category);
      if (!fs.existsSync(dirPath)) return [];

      // Initialize category cache if not exists
      if (!this.metadataCache[category]) {
        this.metadataCache[category] = {};
      }

      // === RESEARCH HANDLING (File System Explorer) ===
      if (category === "research") {
        // Phase 10: Use cached research tree if valid
        if (
          this.researchCache &&
          Date.now() - this.researchCacheTime < this.CACHE_TTL
        ) {
          console.log("📦 Research: Using cached tree");
          return this.researchCache;
        }

        // Cache miss - scan directory
        console.log("🔍 Research: Scanning directory...");
        const result = this.scanDirectory(dirPath);
        this.researchCache = result;
        this.researchCacheTime = Date.now();
        return result;
      }

      // === PHASE 10: FAST PATH - Return cached list if valid ===
      const cachedList = this.getCachedList(category);
      if (cachedList && cachedList.length > 0) {
        console.log(
          `📦 ${category}: Using cached list (${cachedList.length} items)`,
        );
        return cachedList;
      }

      console.log(`🔍 ${category}: Loading from disk...`);

      // === PLACES HANDLING (Folder Structure) ===
      if (category === "places") {
        const dirs = fs
          .readdirSync(dirPath, { withFileTypes: true })
          .filter((d) => d.isDirectory())
          .map((d) => d.name);

        const result = dirs
          .map((id) => {
            // Check Cache
            if (this.metadataCache[category][id]) {
              return { id, ...this.metadataCache[category][id] };
            }
            // Load from disk
            try {
              const jsonPath = path.join(dirPath, id, "data.json");
              if (fs.existsSync(jsonPath)) {
                const data = JSON.parse(fs.readFileSync(jsonPath, "utf-8"));

                // Fix Image Path for Frontend
                const imagePath = path.join(dirPath, id, "image.png");
                if (fs.existsSync(imagePath)) {
                  data.cover = `vault://places/${id}/image.png`;
                }

                this.metadataCache[category][id] = data;
                return { id, ...data };
              }
            } catch (e) {
              console.error(`Failed to load place ${id}:`, e);
            }
            return null;
          })
          .filter(Boolean);

        // Mark cache as valid
        this.cacheTimestamps[category] = Date.now();
        this._savePersistentCache(category);
        return result;
      }

      // === STANDARD HANDLING (.raven files) ===
      const files = fs.readdirSync(dirPath).filter((f) => f.endsWith(".raven"));

      const result = files.map((file) => {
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
              0,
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

      // Phase 10: Mark cache as valid after loading
      this.cacheTimestamps[category] = Date.now();
      this._savePersistentCache(category);
      return result;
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
      // === RESEARCH HANDLING ===
      if (category === "research") {
        const researchPath = path.join(this.vaultPath, "research");
        const itemPath = path.join(researchPath, id);

        if (fs.existsSync(itemPath)) {
          // Check if directory
          const stat = fs.statSync(itemPath);
          if (stat.isDirectory()) {
            fs.rmSync(itemPath, { recursive: true, force: true });
          } else {
            fs.unlinkSync(itemPath);
          }
          // Phase 10: Invalidate research cache
          this.invalidateCache("research");
          return true;
        }
        return false;
      }

      // === PLACES HANDLING ===
      if (category === "places") {
        const placeDir = path.join(this.vaultPath, "places", id);
        if (fs.existsSync(placeDir)) {
          fs.rmSync(placeDir, { recursive: true, force: true });
          if (
            this.metadataCache[category] &&
            this.metadataCache[category][id]
          ) {
            delete this.metadataCache[category][id];
          }
          // Phase 10: Invalidate cache timestamp
          this.invalidateCache(category);
          this._savePersistentCache(category);
          return true;
        }
        return false;
      }

      // === STANDARD HANDLING ===
      const filePath = path.join(this.vaultPath, category, `${id}.raven`);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);

        // === REMOVE FROM CACHE ===
        if (this.metadataCache[category] && this.metadataCache[category][id]) {
          delete this.metadataCache[category][id];
        }
        // Phase 10: Invalidate cache timestamp
        this.invalidateCache(category);
        this._savePersistentCache(category);

        return true;
      }
      return false;
    } catch (error) {
      console.error(`Delete Error (${category}/${id}):`, error);
      return false;
    }
  }

  // Move / Rename Item (Phase 4.4)
  moveItem(category, oldId, newId) {
    try {
      if (category === "research") {
        const researchPath = path.join(this.vaultPath, "research");
        const oldPath = path.join(researchPath, oldId);
        const newPath = path.join(researchPath, newId);

        if (fs.existsSync(oldPath)) {
          // Ensure target dir exists
          const newDir = path.dirname(newPath);
          if (!fs.existsSync(newDir)) fs.mkdirSync(newDir, { recursive: true });

          fs.renameSync(oldPath, newPath);
          // Phase 10: Invalidate research cache
          this.invalidateCache("research");
          return { success: true };
        }
        return { success: false, error: "Source not found" };
      }
      return { success: false, error: "Category not supported for move" };
    } catch (error) {
      console.error("Move Item Error:", error);
      return { success: false, error: error.message };
    }
  }

  // === 🗑️ RESEARCH TRASH SYSTEM ===
  // Uses Move (not Copy+Delete) to preserve metadata timestamps

  /**
   * Move file/folder to trash (soft delete)
   * @param {string} itemPath - Relative path within research folder
   * @returns {object} - { success, trashPath, error? }
   */
  moveToTrash(itemPath) {
    try {
      const researchPath = path.join(this.vaultPath, "research");
      const sourcePath = path.join(researchPath, itemPath);
      const trashPath = path.join(researchPath, ".trash");

      if (!fs.existsSync(sourcePath)) {
        return { success: false, error: "Source not found" };
      }

      // Generate unique trash name (timestamp + original name)
      const timestamp = Date.now();
      const basename = path.basename(itemPath);
      const trashName = `${timestamp}_${basename}`;
      const destPath = path.join(trashPath, trashName);

      // Also move metadata sidecar if exists
      const metaPath = sourcePath + ".meta.json";
      const metaDestPath = destPath + ".meta.json";

      // Use rename (atomic move) to preserve timestamps
      fs.renameSync(sourcePath, destPath);

      if (fs.existsSync(metaPath)) {
        fs.renameSync(metaPath, metaDestPath);
      }

      // Save trash metadata (original path for restore)
      const trashMeta = {
        originalPath: itemPath,
        trashedAt: new Date().toISOString(),
        trashName,
      };
      fs.writeFileSync(
        destPath + ".trash.json",
        JSON.stringify(trashMeta, null, 2),
        "utf-8",
      );

      // Phase 10: Invalidate research cache
      this.invalidateCache("research");

      console.log(`🗑️ Moved to trash: ${itemPath} → .trash/${trashName}`);
      return { success: true, trashPath: `.trash/${trashName}` };
    } catch (error) {
      console.error("Move to trash error:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Restore file/folder from trash
   * @param {string} trashName - Name of item in trash (with timestamp prefix)
   * @returns {object} - { success, restoredPath, error? }
   */
  restoreFromTrash(trashName) {
    try {
      const researchPath = path.join(this.vaultPath, "research");
      const trashPath = path.join(researchPath, ".trash");
      const sourcePath = path.join(trashPath, trashName);

      if (!fs.existsSync(sourcePath)) {
        return { success: false, error: "Trash item not found" };
      }

      // Load trash metadata to get original path
      const trashMetaPath = sourcePath + ".trash.json";
      let originalPath;

      if (fs.existsSync(trashMetaPath)) {
        const trashMeta = JSON.parse(fs.readFileSync(trashMetaPath, "utf-8"));
        originalPath = trashMeta.originalPath;
      } else {
        // Fallback: remove timestamp prefix
        originalPath = trashName.replace(/^\d+_/, "");
      }

      const destPath = path.join(researchPath, originalPath);

      // Ensure destination directory exists
      const destDir = path.dirname(destPath);
      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }

      // Check if destination already exists
      if (fs.existsSync(destPath)) {
        // Add suffix to avoid overwrite
        const ext = path.extname(originalPath);
        const base = path.basename(originalPath, ext);
        const dir = path.dirname(originalPath);
        originalPath = path.join(dir, `${base}_restored_${Date.now()}${ext}`);
      }

      const finalDest = path.join(researchPath, originalPath);

      // Move back
      fs.renameSync(sourcePath, finalDest);

      // Move metadata sidecar if exists
      const metaPath = sourcePath + ".meta.json";
      if (fs.existsSync(metaPath)) {
        fs.renameSync(metaPath, finalDest + ".meta.json");
      }

      // Delete trash metadata
      if (fs.existsSync(trashMetaPath)) {
        fs.unlinkSync(trashMetaPath);
      }

      // Phase 10: Invalidate research cache
      this.invalidateCache("research");

      console.log(`♻️ Restored from trash: ${trashName} → ${originalPath}`);
      return { success: true, restoredPath: originalPath };
    } catch (error) {
      console.error("Restore from trash error:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * List items in trash
   * @returns {array} - Array of trash items with metadata
   */
  listTrash() {
    try {
      const trashPath = path.join(this.vaultPath, "research", ".trash");
      if (!fs.existsSync(trashPath)) return [];

      const items = fs.readdirSync(trashPath, { withFileTypes: true });
      const results = [];

      for (const item of items) {
        // Skip metadata files
        if (
          item.name.endsWith(".meta.json") ||
          item.name.endsWith(".trash.json")
        ) {
          continue;
        }

        const itemPath = path.join(trashPath, item.name);
        const stat = fs.statSync(itemPath);

        // Load trash metadata
        const trashMetaPath = itemPath + ".trash.json";
        let trashMeta = {};
        if (fs.existsSync(trashMetaPath)) {
          try {
            trashMeta = JSON.parse(fs.readFileSync(trashMetaPath, "utf-8"));
          } catch (e) {
            /* ignore */
          }
        }

        // Load file metadata
        let fileMeta = {};
        const fileMetaPath = itemPath + ".meta.json";
        if (fs.existsSync(fileMetaPath)) {
          try {
            fileMeta = JSON.parse(fs.readFileSync(fileMetaPath, "utf-8"));
          } catch (e) {
            /* ignore */
          }
        }

        results.push({
          trashName: item.name,
          originalPath:
            trashMeta.originalPath || item.name.replace(/^\d+_/, ""),
          originalName:
            fileMeta.originalName ||
            path.basename(trashMeta.originalPath || item.name),
          trashedAt: trashMeta.trashedAt,
          isDirectory: item.isDirectory(),
          size: stat.size,
          type: item.isDirectory() ? "folder" : "file",
        });
      }

      // Sort by trashedAt (newest first)
      results.sort((a, b) => new Date(b.trashedAt) - new Date(a.trashedAt));

      return results;
    } catch (error) {
      console.error("List trash error:", error);
      return [];
    }
  }

  /**
   * Permanently delete item from trash
   * @param {string} trashName - Name of item in trash
   * @returns {object} - { success, error? }
   */
  permanentDelete(trashName) {
    try {
      const trashPath = path.join(this.vaultPath, "research", ".trash");
      const itemPath = path.join(trashPath, trashName);

      if (!fs.existsSync(itemPath)) {
        return { success: false, error: "Trash item not found" };
      }

      const stat = fs.statSync(itemPath);

      if (stat.isDirectory()) {
        fs.rmSync(itemPath, { recursive: true, force: true });
      } else {
        fs.unlinkSync(itemPath);
      }

      // Delete metadata files
      const metaPath = itemPath + ".meta.json";
      const trashMetaPath = itemPath + ".trash.json";

      if (fs.existsSync(metaPath)) fs.unlinkSync(metaPath);
      if (fs.existsSync(trashMetaPath)) fs.unlinkSync(trashMetaPath);

      console.log(`💀 Permanently deleted: ${trashName}`);
      return { success: true };
    } catch (error) {
      console.error("Permanent delete error:", error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Empty entire trash
   * @returns {object} - { success, count, error? }
   */
  emptyTrash() {
    try {
      const trashPath = path.join(this.vaultPath, "research", ".trash");
      if (!fs.existsSync(trashPath)) return { success: true, count: 0 };

      const items = fs.readdirSync(trashPath);
      let count = 0;

      for (const item of items) {
        const itemPath = path.join(trashPath, item);
        const stat = fs.statSync(itemPath);

        if (stat.isDirectory()) {
          fs.rmSync(itemPath, { recursive: true, force: true });
        } else {
          fs.unlinkSync(itemPath);
        }
        count++;
      }

      console.log(`🧹 Emptied trash: ${count} items deleted`);
      return { success: true, count };
    } catch (error) {
      console.error("Empty trash error:", error);
      return { success: false, error: error.message };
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
        `${snapshotId}.snapshot`,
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
