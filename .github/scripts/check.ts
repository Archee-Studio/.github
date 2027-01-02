import { existsSync, readFileSync } from "node:fs";
import { dirname, extname, join } from "node:path";

type RepoConfig = {
  allowed_root?: string[];
  version_sync?: string[];
  cargo_lock_prefix?: string;
  forbid_comments_ext?: string[];
  allow_doc_comments?: boolean;
  skip_link_files?: string[];
  forbid_ext?: string[];
  forbid_non_english_ext?: string[];
  require_changelog_version?: boolean;
  require_notice_crates?: boolean;
};

const root = process.argv[2] ? join(process.cwd(), process.argv[2]) : process.cwd();
const read = (path: string) => readFileSync(join(root, path), "utf8").replace(/\r\n/g, "\n");
const configPath = join(root, ".github", "repo.toml");
const config: RepoConfig = existsSync(configPath)
  ? (Bun.TOML.parse(readFileSync(configPath, "utf8")) as RepoConfig)
  : {};
const problems: string[] = [];

const listed = Bun.spawnSync(["git", "ls-files", "-z"], { cwd: root });
if (listed.exitCode !== 0) throw new Error(listed.stderr.toString());
const files = listed.stdout
  .toString()
  .split("\0")
  .filter((path) => path.length > 0 && existsSync(join(root, path)));

if (config.allowed_root && config.allowed_root.length > 0) {
  const allowed = new Set(config.allowed_root);
  for (const name of new Set(files.map((path) => path.split("/")[0] ?? path))) {
    if (!allowed.has(name)) problems.push(`${name} does not belong at the root`);
  }
}

if (config.forbid_ext && config.forbid_ext.length > 0) {
  const forbidden = new Set(config.forbid_ext.map((ext) => ext.toLowerCase()));
  for (const path of files) {
    if (forbidden.has(extname(path).toLowerCase())) {
      problems.push(`${path} has forbidden extension ${extname(path)}`);
    }
  }
}

let version = "";
if (existsSync(join(root, "VERSION"))) {
  version = read("VERSION").trim();
  if (!/^\d+\.\d+\.\d+$/.test(version)) {
    problems.push(`VERSION says ${version}, which is not a version`);
  }
} else {
  problems.push("VERSION is missing");
}

const readManifestVersion = (path: string): string | undefined => {
  if (!existsSync(join(root, path))) return undefined;
  const text = read(path);
  if (path.endsWith("package.json")) {
    return (JSON.parse(text) as { version?: string }).version;
  }
  if (path.endsWith("Cargo.toml")) {
    const parsed = Bun.TOML.parse(text) as {
      workspace?: { package?: { version?: string } };
      package?: { version?: string };
    };
    return parsed.workspace?.package?.version ?? parsed.package?.version;
  }
  if (path.endsWith("pyproject.toml")) {
    const parsed = Bun.TOML.parse(text) as { project?: { version?: string } };
    return parsed.project?.version;
  }
  return undefined;
};

if (version && config.version_sync) {
  for (const path of config.version_sync) {
    const found = readManifestVersion(path);
    if (found !== version) {
      problems.push(`${path} says ${found ?? "missing"}, VERSION says ${version}`);
    }
  }
}

if (version && config.cargo_lock_prefix && existsSync(join(root, "Cargo.lock"))) {
  const prefix = config.cargo_lock_prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`name = "(${prefix}[^"]+)"\\nversion = "([^"]+)"`, "g");
  for (const [, name = "", found = ""] of read("Cargo.lock").matchAll(pattern)) {
    if (found !== version) {
      problems.push(`Cargo.lock has ${name} ${found}, VERSION says ${version}`);
    }
  }
}

if (version && config.require_changelog_version && existsSync(join(root, "CHANGELOG.md"))) {
  if (!read("CHANGELOG.md").includes(`\n## ${version}\n`)) {
    problems.push(`CHANGELOG.md has nothing about ${version}`);
  }
}

if (config.require_notice_crates && existsSync(join(root, "Cargo.lock")) && existsSync(join(root, "NOTICE"))) {
  const crates = new Set(read("NOTICE").match(/crates\.io\/crates\/[\w-]+\/[^)\s]+/g));
  for (const [, name = "", found = ""] of read("Cargo.lock").matchAll(/name = "(.+)"\nversion = "(.+)"\nsource/g)) {
    if (!crates.has(`crates.io/crates/${name}/${found}`)) {
      problems.push(`NOTICE lacks ${name} ${found}`);
    }
  }
}

const findCommentLine = (text: string, ext: string, allowDoc: boolean): number | null => {
  const isHashOnly = ext === ".toml" || ext === ".yml" || ext === ".yaml";
  const isHashAndSlash = ext === ".arcl";
  const isRust = ext === ".rs";
  const lines = text.split("\n");
  let quote: string | null = null;
  let triple = false;

  for (let row = 0; row < lines.length; row++) {
    const line = lines[row] ?? "";
    for (let i = 0; i < line.length; i++) {
      const ch = line[i] ?? "";
      const next = line[i + 1] ?? "";

      if (quote) {
        if (triple) {
          if (line.slice(i, i + 3) === quote.repeat(3)) {
            quote = null;
            triple = false;
            i += 2;
          } else if (ch === "\\" && quote === '"') {
            i += 1;
          }
          continue;
        }
        if (ch === "\\" && (quote === '"' || quote === "`" || (quote === "'" && !isHashOnly))) {
          i += 1;
          continue;
        }
        if (ch === quote) quote = null;
        continue;
      }

      if (ch === "\\" && !isHashOnly && !isRust) {
        i += 1;
        continue;
      }

      if (isHashOnly && (line.slice(i, i + 3) === '"""' || line.slice(i, i + 3) === "'''")) {
        quote = ch;
        triple = true;
        i += 2;
        continue;
      }

      if (ch === '"') {
        quote = ch;
        continue;
      }

      if (ch === "`" && !isHashOnly) {
        quote = ch;
        continue;
      }

      if (ch === "'") {
        if (isRust) {
          if (line[i + 2] === "'") {
            i += 2;
          } else if (next === "\\" && line[i + 3] === "'") {
            i += 3;
          }
          continue;
        }
        quote = ch;
        continue;
      }

      if (ch === "#" && (isHashOnly || isHashAndSlash)) {
        const isYaml = ext === ".yml" || ext === ".yaml";
        if (!isYaml || i === 0 || /\s/.test(line[i - 1] ?? "")) {
          return row + 1;
        }
      }

      if (!isHashOnly && ch === "/" && next === "/") {
        const third = line[i + 2] ?? "";
        const fourth = line[i + 3] ?? "";
        if (allowDoc && ((third === "/" && fourth !== "/") || third === "!")) {
          break;
        }
        return row + 1;
      }

      if (!isHashOnly && ch === "/" && next === "*") {
        const third = line[i + 2] ?? "";
        const fourth = line[i + 3] ?? "";
        if (allowDoc && ((third === "*" && fourth !== "/") || third === "!")) {
          continue;
        }
        return row + 1;
      }
    }
  }
  return null;
};

if (config.forbid_comments_ext && config.forbid_comments_ext.length > 0) {
  const commentExts = new Set(config.forbid_comments_ext.map((ext) => ext.toLowerCase()));
  const allowDoc = Boolean(config.allow_doc_comments);
  for (const path of files) {
    const ext = extname(path).toLowerCase();
    if (!commentExts.has(ext)) continue;
    const hit = findCommentLine(read(path), ext, allowDoc);
    if (hit !== null) problems.push(`${path}:${hit} has a comment`);
  }
}

if (config.forbid_non_english_ext && config.forbid_non_english_ext.length > 0) {
  const engExts = new Set(config.forbid_non_english_ext.map((ext) => ext.toLowerCase()));
  for (const path of files) {
    if (!engExts.has(extname(path).toLowerCase())) continue;
    if (/[^\x00-\x7F°±βφµ×²³·→≤≥]/.test(read(path))) {
      problems.push(`${path} has text that is not English`);
    }
  }
}

const skipLinks = new Set(["NOTICE", ...(config.skip_link_files ?? [])]);
const stripInlineCode = (line: string) => line.replace(/(`+)(?:(?!\1).)*?\1/g, "");

for (const path of files.filter((name) => name.endsWith(".md") && !skipLinks.has(name))) {
  let fence = "";
  for (const rawLine of read(path).split("\n")) {
    const marker = rawLine.match(/^ {0,3}(`{3,}|~{3,})/);
    if (marker) {
      const token = marker[1] ?? "";
      if (!fence) {
        fence = token;
      } else if (token[0] === fence[0] && token.length >= fence.length && rawLine.slice(marker[0].length).trim() === "") {
        fence = "";
      }
      continue;
    }
    if (fence) continue;
    const line = stripInlineCode(rawLine);
    for (const [, link = ""] of line.matchAll(/(?:\]\(|(?:src|srcset|href)=")([^)"\s]+)/g)) {
      const target = (link.replace(/^<|>$/g, "").split("#")[0] ?? "").trim();
      if (!target || /^(https?|mailto|data|tel):/i.test(target)) continue;
      let decoded = target;
      try {
        decoded = decodeURIComponent(target);
      } catch {}
      if (!existsSync(join(root, dirname(path), decoded))) {
        problems.push(`${path} links to ${target}, which is missing`);
      }
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exit(1);
}
console.log(`ok ${version}, ${files.length} files`);
