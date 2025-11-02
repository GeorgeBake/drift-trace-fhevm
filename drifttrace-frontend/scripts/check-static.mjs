import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const forbiddenPatterns = [
  { pattern: /getServerSideProps|getStaticProps|getInitialProps/g, name: "SSR/SSG functions" },
  { pattern: /export\s+(async\s+)?function\s+getServerSideProps/g, name: "getServerSideProps" },
  { pattern: /pages\/api\/|app\/api\//, name: "API Routes" },
  { pattern: /from\s+['"]next\/headers['"]/, name: "next/headers import" },
  { pattern: /cookies\(\)|headers\(\)/, name: "Server-only APIs" },
  { pattern: /['"]server-only['"]/, name: "server-only package" },
  { pattern: /dynamic\s*=\s*['"]force-dynamic['"]/, name: "force-dynamic" },
];

const errors = [];

function scanDirectory(dir, relativePath = "") {
  const entries = fs.readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relativeFilePath = path.join(relativePath, entry.name);

    // Skip node_modules, .next, out, etc.
    if (
      entry.name.startsWith(".") ||
      entry.name === "node_modules" ||
      entry.name === ".next" ||
      entry.name === "out" ||
      entry.name === "dist"
    ) {
      continue;
    }

    if (entry.isDirectory()) {
      // Check for dynamic routes without generateStaticParams
      if (entry.name.includes("[") && entry.name.includes("]")) {
        const dynamicRoutePath = path.join(dir, entry.name);
        const hasGenerateStaticParams = fs
          .readdirSync(dynamicRoutePath)
          .some((file) => {
            if (file.endsWith(".tsx") || file.endsWith(".ts")) {
              const content = fs.readFileSync(path.join(dynamicRoutePath, file), "utf-8");
              return /generateStaticParams/.test(content);
            }
            return false;
          });

        if (!hasGenerateStaticParams) {
          errors.push(
            `❌ Dynamic route "${relativeFilePath}" does not have generateStaticParams`
          );
        }
      }

      scanDirectory(fullPath, relativeFilePath);
    } else if (entry.isFile() && (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts") || entry.name.endsWith(".js"))) {
      const content = fs.readFileSync(fullPath, "utf-8");

      for (const { pattern, name } of forbiddenPatterns) {
        if (pattern.test(content)) {
          errors.push(`❌ "${relativeFilePath}" contains forbidden: ${name}`);
        }
      }
    }
  }
}

console.log("🔍 Scanning for static export violations...\n");

// Scan app and pages directories
const appDir = path.join(rootDir, "app");
const pagesDir = path.join(rootDir, "pages");

if (fs.existsSync(appDir)) {
  scanDirectory(appDir, "app");
}

if (fs.existsSync(pagesDir)) {
  scanDirectory(pagesDir, "pages");
}

if (errors.length > 0) {
  console.error("\n❌ Static export violations found:\n");
  errors.forEach((error) => console.error(`  ${error}`));
  console.error("\n");
  process.exit(1);
} else {
  console.log("✅ No static export violations found!\n");
}




