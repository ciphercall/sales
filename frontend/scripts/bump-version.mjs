import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);
const versionPath = path.join(projectRoot, "version.json");
const packagePath = path.join(projectRoot, "package.json");
const packageLockPath = path.join(projectRoot, "package-lock.json");
const defaultVersion = {
  major: 1,
  medium: 0,
  minor: 0,
  build: 0,
  builtAt: null,
};

function readJson(filePath, fallback) {
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT" && fallback) return { ...fallback };
    throw error;
  }
}

function runGit(args, cwd = projectRoot) {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  }).trim();
}

function getChangedFiles() {
  try {
    const gitRoot = runGit(["rev-parse", "--show-toplevel"]);
    const relativeVersionPath = path
      .relative(gitRoot, versionPath)
      .split(path.sep)
      .join("/");
    const baseline = runGit(
      ["log", "-1", "--format=%H", "--", relativeVersionPath],
      gitRoot,
    );
    const output = baseline
      ? runGit(["diff", "--name-only", baseline, "--"], gitRoot)
      : runGit(["status", "--porcelain", "--untracked-files=all"], gitRoot)
          .split(/\r?\n/)
          .map((line) => line.slice(3));
    const files = Array.isArray(output) ? output : output.split(/\r?\n/);
    return files.map((file) => file.trim()).filter(Boolean);
  } catch {
    return ["__no_git__"];
  }
}

function classifyBump(files) {
  const normalized = files.map((file) => file.replaceAll("\\", "/"));
  const hasMajorSignal = normalized.some((file) =>
    /(^|\/)migrations\/|(^|\/)routes\/api\.php$|^src\/pages\/.+\/index\.jsx$|(^|\/)BATCH_[^/]*$/i.test(
      file,
    ),
  );
  const hasMediumSignal = normalized.some((file) =>
    /^src\/pages\/|(^|\/)Http\/Controllers\/Api\/|Service\.(js|jsx|ts|tsx|php)$/i.test(
      file,
    ),
  );
  if (normalized.length >= 40 || (hasMajorSignal && normalized.length >= 20))
    return "major";
  if (normalized.length >= 12 || hasMediumSignal) return "medium";
  return "minor";
}

function writeJson(filePath, value) {
  fs.writeFileSync(filePath, JSON.stringify(value, null, 2) + "\n");
}

const previous = {
  ...defaultVersion,
  ...readJson(versionPath, defaultVersion),
};
const changedFiles = getChangedFiles();
const level = classifyBump(changedFiles);
const next = {
  major: Number(previous.major) || 0,
  medium: Number(previous.medium) || 0,
  minor: Number(previous.minor) || 0,
  build: (Number(previous.build) || 0) + 1,
  builtAt: new Date().toISOString(),
};

if (level === "major") {
  next.major += 1;
  next.medium = 0;
  next.minor = 0;
} else if (level === "medium") {
  next.medium += 1;
  next.minor = 0;
} else {
  next.minor += 1;
}

const appVersion = `${next.major}.${next.medium}.${next.minor}`;
writeJson(versionPath, next);
const packageJson = readJson(packagePath);
packageJson.version = appVersion;
writeJson(packagePath, packageJson);

if (fs.existsSync(packageLockPath)) {
  const packageLock = readJson(packageLockPath);
  packageLock.version = appVersion;
  if (packageLock.packages?.[""]) packageLock.packages[""].version = appVersion;
  writeJson(packageLockPath, packageLock);
}

const oldVersion = `${previous.major}.${previous.medium}.${previous.minor}`;
console.log(
  `[bump-version] ${oldVersion} build ${previous.build} -> ${appVersion} build ${next.build} (${level}, ${changedFiles.length} files)`,
);
