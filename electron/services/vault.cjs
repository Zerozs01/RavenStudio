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
  listItems(category) {
    try {
      const dirPath = path.join(this.vaultPath, category);
      if (!fs.existsSync(dirPath)) return [];

      const files = fs.readdirSync(dirPath).filter((f) => f.endsWith(".raven"));
      return files.map((file) => {
        const id = file.replace(".raven", "");
        // Performance: In a real app we might only read metadata, but here we read content
        // Optimization: Maybe separate metadata file? For now, load all for prototype
        const data = this.loadData(category, id);
        return { id, ...data };
      });
    } catch (error) {
      return [];
    }
  }

  // Delete
  deleteItem(category, id) {
    try {
      const filePath = path.join(this.vaultPath, category, `${id}.raven`);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        return true;
      }
      return false;
    } catch (error) {
      return false;
    }
  }
}

module.exports = new VaultService();
