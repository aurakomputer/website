// src/_data/sekolahku-releases.js

const REPO_OWNER = "aurakomputer";
const REPO_NAME = "sekolahku";
const GITHUB_API = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}`;

/**
 * Fetch data dari GitHub API dengan error handling
 */
async function fetchFromGitHub(endpoint) {
  try {
    const response = await fetch(`${GITHUB_API}${endpoint}`, {
      headers: {
        Accept: "application/vnd.github.v3+json",
        "User-Agent": "AuraKomputer-Website",
      },
    });

    if (!response.ok) {
      throw new Error(`GitHub API error: ${response.status}`);
    }

    const data = await response.json();
    console.log({
      endpoint,
      data,
    });
    return data;
  } catch (error) {
    console.warn(`⚠️ Failed to fetch ${endpoint}:`, error.message);
    return null;
  }
}

/**
 * Format file size dari bytes ke human readable
 */
function formatFileSize(bytes) {
  if (!bytes) return "Unknown";
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(2)} ${units[unitIndex]}`;
}

/**
 * Format tanggal ke format Indonesia
 */
function formatDate(dateString) {
  if (!dateString) return "Unknown";
  return new Date(dateString).toLocaleDateString("id-ID", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Main data function - dipanggil oleh Eleventy saat build
 */
module.exports = async function () {
  // Fetch repository info
  const repoInfo = await fetchFromGitHub("");

  // Fetch releases
  const releases = (await fetchFromGitHub("/releases?per_page=10")) || [];

  // Fetch latest release
  const latestRelease = await fetchFromGitHub("/releases/latest");

  // Process releases data
  const processedReleases = releases.map((release) => ({
    id: release.id,
    tagName: release.tag_name,
    name: release.name || release.tag_name,
    publishedAt: release.published_at,
    publishedDate: formatDate(release.published_at),
    body: release.body || "No description provided",
    isPrerelease: release.prerelease,
    isDraft: release.draft,
    htmlUrl: release.html_url,
    assets: release.assets.map((asset) => ({
      name: asset.name,
      size: asset.size,
      sizeFormatted: formatFileSize(asset.size),
      downloadCount: asset.download_count,
      contentType: asset.content_type,
      downloadUrl: asset.browser_download_url,
      updatedAt: formatDate(asset.updated_at),
    })),
    downloadCount: release.assets.reduce((sum, asset) => sum + asset.download_count, 0),
  }));

  // Process latest release
  const processedLatest = latestRelease
    ? {
        id: latestRelease.id,
        tagName: latestRelease.tag_name,
        name: latestRelease.name || latestRelease.tag_name,
        publishedAt: latestRelease.published_at,
        publishedDate: formatDate(latestRelease.published_at),
        body: latestRelease.body || "No description provided",
        htmlUrl: latestRelease.html_url,
        assets: latestRelease.assets.map((asset) => ({
          name: asset.name,
          size: asset.size,
          sizeFormatted: formatFileSize(asset.size),
          downloadCount: asset.download_count,
          contentType: asset.content_type,
          downloadUrl: asset.browser_download_url,
        })),
      }
    : null;

  // Process repo info
  const processedRepo = repoInfo
    ? {
        name: repoInfo.name,
        fullName: repoInfo.full_name,
        description: repoInfo.description,
        htmlUrl: repoInfo.html_url,
        stars: repoInfo.stargazers_count,
        forks: repoInfo.forks_count,
        openIssues: repoInfo.open_issues_count,
        language: repoInfo.language,
        topics: repoInfo.topics || [],
        createdAt: formatDate(repoInfo.created_at),
        updatedAt: formatDate(repoInfo.updated_at),
      }
    : null;

  return {
    repo: processedRepo,
    latest: processedLatest,
    releases: processedReleases,
    totalReleases: processedReleases.length,
    totalDownloads: processedReleases.reduce((sum, r) => sum + r.downloadCount, 0),
  };
};
