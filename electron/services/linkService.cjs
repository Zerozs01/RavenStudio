/** @format */

/**
 * 🌐 RavenVault Link Service - "The Web Alchemist"
 *
 * Intelligent web link management system that:
 * 1. Fetches Open Graph metadata automatically (title, description, favicon)
 * 2. Saves links as .link.json files in the research folder
 * 3. Supports manual title/description override
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const https = require("https");
const http = require("http");
const { app } = require("electron");

class LinkService {
  constructor() {
    this.vaultPath = path.join(app.getPath("documents"), "RavenVault");
    this.researchPath = path.join(this.vaultPath, "research");
  }

  /**
   * Fetch Open Graph metadata from a URL
   * @param {string} url - The URL to fetch metadata from
   * @returns {Promise<object>} - { title, description, image, favicon, siteName }
   */
  async fetchOpenGraphMetadata(url) {
    return new Promise((resolve) => {
      const timeout = setTimeout(() => {
        resolve({
          title: this.extractDomainName(url),
          description: "",
          image: null,
          favicon: null,
          siteName: this.extractDomainName(url),
        });
      }, 5000); // 5 second timeout

      try {
        const parsedUrl = new URL(url);
        const protocol = parsedUrl.protocol === "https:" ? https : http;

        const options = {
          hostname: parsedUrl.hostname,
          path: parsedUrl.pathname + parsedUrl.search,
          method: "GET",
          headers: {
            "User-Agent":
              "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
            Accept:
              "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            "Accept-Language": "en-US,en;q=0.5",
          },
          timeout: 4000,
        };

        const req = protocol.request(options, (res) => {
          let data = "";

          // Handle redirects (301, 302, 307, 308)
          if (
            res.statusCode >= 300 &&
            res.statusCode < 400 &&
            res.headers.location
          ) {
            clearTimeout(timeout);
            // Follow redirect
            this.fetchOpenGraphMetadata(res.headers.location).then(resolve);
            return;
          }

          res.setEncoding("utf8");
          res.on("data", (chunk) => {
            data += chunk;
            // Stop reading after 500KB to prevent memory issues
            if (data.length > 500000) {
              req.destroy();
            }
          });

          res.on("end", () => {
            clearTimeout(timeout);
            const metadata = this.parseOpenGraphTags(data, url);
            resolve(metadata);
          });
        });

        req.on("error", () => {
          clearTimeout(timeout);
          resolve({
            title: this.extractDomainName(url),
            description: "",
            image: null,
            favicon: `${parsedUrl.protocol}//${parsedUrl.hostname}/favicon.ico`,
            siteName: this.extractDomainName(url),
          });
        });

        req.on("timeout", () => {
          req.destroy();
          clearTimeout(timeout);
          resolve({
            title: this.extractDomainName(url),
            description: "",
            image: null,
            favicon: null,
            siteName: this.extractDomainName(url),
          });
        });

        req.end();
      } catch (err) {
        clearTimeout(timeout);
        resolve({
          title: this.extractDomainName(url),
          description: "",
          image: null,
          favicon: null,
          siteName: this.extractDomainName(url),
        });
      }
    });
  }

  /**
   * Parse Open Graph tags from HTML content
   * @param {string} html - HTML content
   * @param {string} url - Original URL for fallbacks
   * @returns {object} - Parsed metadata
   */
  parseOpenGraphTags(html, url) {
    const parsedUrl = new URL(url);
    const metadata = {
      title: "",
      description: "",
      image: null,
      favicon: null,
      siteName: "",
    };

    try {
      // Extract <title>
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      if (titleMatch) {
        metadata.title = this.decodeHtmlEntities(titleMatch[1].trim());
      }

      // Extract Open Graph tags
      const ogTags = {
        "og:title": "title",
        "og:description": "description",
        "og:image": "image",
        "og:site_name": "siteName",
      };

      for (const [ogTag, propName] of Object.entries(ogTags)) {
        const regex = new RegExp(
          `<meta[^>]*property=["']${ogTag}["'][^>]*content=["']([^"']+)["']`,
          "i",
        );
        const altRegex = new RegExp(
          `<meta[^>]*content=["']([^"']+)["'][^>]*property=["']${ogTag}["']`,
          "i",
        );
        const match = html.match(regex) || html.match(altRegex);
        if (match) {
          metadata[propName] = this.decodeHtmlEntities(match[1]);
        }
      }

      // Fallback: meta description
      if (!metadata.description) {
        const descMatch = html.match(
          /<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i,
        );
        if (descMatch) {
          metadata.description = this.decodeHtmlEntities(descMatch[1]);
        }
      }

      // Extract favicon
      const faviconPatterns = [
        /<link[^>]*rel=["'](?:shortcut )?icon["'][^>]*href=["']([^"']+)["']/i,
        /<link[^>]*href=["']([^"']+)["'][^>]*rel=["'](?:shortcut )?icon["']/i,
        /<link[^>]*rel=["']apple-touch-icon["'][^>]*href=["']([^"']+)["']/i,
      ];

      for (const pattern of faviconPatterns) {
        const match = html.match(pattern);
        if (match) {
          let faviconUrl = match[1];
          // Handle relative URLs
          if (faviconUrl.startsWith("//")) {
            faviconUrl = parsedUrl.protocol + faviconUrl;
          } else if (faviconUrl.startsWith("/")) {
            faviconUrl = `${parsedUrl.protocol}//${parsedUrl.hostname}${faviconUrl}`;
          } else if (!faviconUrl.startsWith("http")) {
            faviconUrl = `${parsedUrl.protocol}//${parsedUrl.hostname}/${faviconUrl}`;
          }
          metadata.favicon = faviconUrl;
          break;
        }
      }

      // Fallback favicon
      if (!metadata.favicon) {
        metadata.favicon = `${parsedUrl.protocol}//${parsedUrl.hostname}/favicon.ico`;
      }

      // Resolve relative image URLs
      if (metadata.image && !metadata.image.startsWith("http")) {
        if (metadata.image.startsWith("//")) {
          metadata.image = parsedUrl.protocol + metadata.image;
        } else if (metadata.image.startsWith("/")) {
          metadata.image = `${parsedUrl.protocol}//${parsedUrl.hostname}${metadata.image}`;
        }
      }

      // Fallback title
      if (!metadata.title) {
        metadata.title = this.extractDomainName(url);
      }

      // Fallback siteName
      if (!metadata.siteName) {
        metadata.siteName = parsedUrl.hostname;
      }
    } catch (err) {
      console.error("Parse OG error:", err);
      metadata.title = this.extractDomainName(url);
      metadata.siteName = this.extractDomainName(url);
    }

    return metadata;
  }

  /**
   * Extract domain name from URL for display
   * @param {string} url
   * @returns {string}
   */
  extractDomainName(url) {
    try {
      const parsedUrl = new URL(url);
      return parsedUrl.hostname.replace(/^www\./, "");
    } catch {
      return url;
    }
  }

  /**
   * Decode HTML entities
   * @param {string} str
   * @returns {string}
   */
  decodeHtmlEntities(str) {
    return str
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&#x27;/g, "'")
      .replace(/&#x2F;/g, "/")
      .replace(/&nbsp;/g, " ");
  }

  /**
   * Generate unique filename for link
   * @param {string} title - Link title (optional)
   * @returns {string}
   */
  generateLinkFilename(title = "") {
    const uuid = crypto.randomUUID().slice(0, 8);
    // Sanitize title for filename (keep first 30 chars)
    const safeTitle = title
      .replace(/[<>:"/\\|?*]/g, "")
      .replace(/\s+/g, "_")
      .slice(0, 30);
    return safeTitle ? `${safeTitle}_${uuid}.link.json` : `${uuid}.link.json`;
  }

  /**
   * 🌐 MAIN SAVE LINK FUNCTION
   * Save a web link with auto-fetched or custom metadata
   *
   * @param {string} url - The URL to save
   * @param {string} targetFolder - Relative path within research folder
   * @param {object} options - { customTitle?, customDescription?, autoFetch? }
   * @returns {Promise<object>} - Save result
   */
  async saveLink(url, targetFolder = "", options = {}) {
    const { customTitle, customDescription, autoFetch = true } = options;

    try {
      // Validate URL
      const parsedUrl = new URL(url);
      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        return { success: false, error: "Invalid URL protocol" };
      }

      // Fetch metadata if auto-fetch enabled
      let metadata = {
        title: customTitle || this.extractDomainName(url),
        description: customDescription || "",
        image: null,
        favicon: null,
        siteName: this.extractDomainName(url),
      };

      if (autoFetch) {
        console.log(`🔍 Fetching metadata for: ${url}`);
        metadata = await this.fetchOpenGraphMetadata(url);

        // Apply custom overrides
        if (customTitle) metadata.title = customTitle;
        if (customDescription) metadata.description = customDescription;
      }

      // Generate filename
      const filename = this.generateLinkFilename(metadata.title);
      const destPath = path.join(this.researchPath, targetFolder, filename);

      // Ensure directory exists
      const destDir = path.dirname(destPath);
      if (!fs.existsSync(destDir)) {
        fs.mkdirSync(destDir, { recursive: true });
      }

      // Create link data object
      const linkData = {
        type: "link",
        url: url,
        title: metadata.title,
        description: metadata.description,
        image: metadata.image,
        favicon: metadata.favicon,
        siteName: metadata.siteName,
        createdAt: new Date().toISOString(),
        tags: [],
        rating: 0,
      };

      // Save link file
      fs.writeFileSync(destPath, JSON.stringify(linkData, null, 2), "utf-8");

      // Calculate relative ID
      const relativeId = path
        .relative(this.researchPath, destPath)
        .replace(/\\/g, "/");

      console.log(`🔗 Saved link: ${url} → ${relativeId}`);

      return {
        success: true,
        id: relativeId,
        filename,
        url,
        metadata,
        destPath,
      };
    } catch (err) {
      console.error("Save link error:", err);
      return { success: false, error: err.message };
    }
  }

  /**
   * Load link data from .link.json file
   * @param {string} linkPath - Relative path to .link.json file
   * @returns {object|null}
   */
  loadLink(linkPath) {
    try {
      const fullPath = path.join(this.researchPath, linkPath);
      if (!fs.existsSync(fullPath)) return null;

      const content = fs.readFileSync(fullPath, "utf-8");
      return JSON.parse(content);
    } catch (err) {
      console.error("Load link error:", err);
      return null;
    }
  }

  /**
   * Update link metadata
   * @param {string} linkPath - Relative path to .link.json file
   * @param {object} updates - { title?, description?, tags?, rating? }
   * @returns {object}
   */
  updateLink(linkPath, updates) {
    try {
      const fullPath = path.join(this.researchPath, linkPath);
      if (!fs.existsSync(fullPath)) {
        return { success: false, error: "Link not found" };
      }

      const content = fs.readFileSync(fullPath, "utf-8");
      const linkData = JSON.parse(content);

      // Apply updates
      const updatedData = {
        ...linkData,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      fs.writeFileSync(fullPath, JSON.stringify(updatedData, null, 2), "utf-8");

      return { success: true, data: updatedData };
    } catch (err) {
      console.error("Update link error:", err);
      return { success: false, error: err.message };
    }
  }
}

module.exports = new LinkService();
