import fs from "node:fs";
import path from "node:path";

const siteUrl = "https://aurakomputer.my.id";
const outputDir = "dist";

// Pastikan folder dist ada
if (!fs.existsSync(outputDir)) {
  console.error("❌ Folder dist/ tidak ditemukan. Jalankan build terlebih dahulu.");
  process.exit(1);
}

// 1. Generate robots.txt
const robotsContent = `User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml

Disallow: /admin/
Disallow: /draft/
Disallow: /api/
Disallow: /_data/
Disallow: /_includes/
Disallow: /_config/

Crawl-delay: 1
`;

fs.writeFileSync(path.join(outputDir, "robots.txt"), robotsContent);
console.log("✅ Generated: dist/robots.txt");

// 2. Generate sitemap.xml dari file HTML yang ada
function getAllHtmlFiles(dir) {
  let results = [];
  const list = fs.readdirSync(dir);

  list.forEach((file) => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);

    if (stat && stat.isDirectory()) {
      results = results.concat(getAllHtmlFiles(filePath));
    } else if (file.endsWith(".html")) {
      results.push(filePath);
    }
  });

  return results;
}

const htmlFiles = getAllHtmlFiles(outputDir);
const urls = htmlFiles
  .map((file) => {
    // Konversi path ke URL
    let urlPath = path.relative(outputDir, file).replace(/\\/g, "/");
    if (urlPath === "index.html") {
      urlPath = "/";
    } else if (urlPath.endsWith("/index.html")) {
      urlPath = "/" + urlPath.replace("/index.html", "") + "/";
    } else {
      urlPath = "/" + urlPath;
    }

    // Filter halaman yang tidak perlu di-index
    if (urlPath.includes("/admin/") || urlPath.includes("/draft/") || urlPath.includes("/404")) {
      return null;
    }

    // Priority berdasarkan tipe halaman
    let priority = "0.6";
    let changefreq = "monthly";

    if (urlPath === "/") {
      priority = "1.0";
      changefreq = "daily";
    } else if (urlPath.includes("/portofolio/")) {
      priority = "0.8";
      changefreq = "weekly";
    } else if (urlPath.includes("/panduan/")) {
      priority = "0.7";
      changefreq = "weekly";
    } else if (urlPath.includes("/blog/")) {
      priority = "0.7";
      changefreq = "weekly";
    } else if (urlPath.includes("/teknologi/")) {
      priority = "0.7";
      changefreq = "monthly";
    }

    return `  <url>
    <loc>${siteUrl}${urlPath}</loc>
    <lastmod>${new Date().toISOString().split("T")[0]}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`;
  })
  .filter((u) => u !== null)
  .join("\n");

const sitemapContent = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

fs.writeFileSync(path.join(outputDir, "sitemap.xml"), sitemapContent);
console.log(`✅ Generated: dist/sitemap.xml (${htmlFiles.length} URLs)`);
