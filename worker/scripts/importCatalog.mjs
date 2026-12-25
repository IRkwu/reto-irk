import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CURRENT_CATALOG, planCatalog } from "./catalogChanges.mjs";
import { findErrors, findWarnings, readCatalog } from "./catalogFiles.mjs";

const DATABASE = "reto-irk";
const WORKER = fileURLToPath(new URL("..", import.meta.url));
const CATALOG = path.join(WORKER, "../api/import_data");
const ASSETS = path.join(WORKER, "../web/public/assets");
const WRANGLER = path.join(WORKER, "node_modules/wrangler/bin/wrangler.js");

function execute(target, args) {
  const { status, stdout } = spawnSync(
    process.execPath,
    [WRANGLER, "d1", "execute", DATABASE, target, "--yes", ...args],
    {
      cwd: WORKER,
      encoding: "utf8",
      env: { ...process.env, WRANGLER_HIDE_BANNER: "true" },
      maxBuffer: 64 * 1024 * 1024,
      stdio: ["ignore", "pipe", "inherit"],
    }
  );
  if (status !== 0) {
    throw new Error(`No se pudo usar la base de datos.\n${stdout}`);
  }
  return stdout;
}

function readCurrent(target) {
  const output = execute(target, ["--json", "--command", CURRENT_CATALOG.join("; ")]);
  return JSON.parse(output.slice(output.indexOf("["))).map(({ results }) => results);
}

function runStatements(target, statements) {
  const folder = mkdtempSync(path.join(tmpdir(), "reto-irk-"));
  try {
    const file = path.join(folder, "catalogo.sql");
    writeFileSync(file, statements.join("\n"));
    execute(target, ["--file", file]);
  } finally {
    rmSync(folder, { recursive: true });
  }
}

function main(options) {
  const unknown = options.find((option) => option !== "--check" && option !== "--remote");
  if (unknown) {
    throw new Error(`Opción desconocida: ${unknown}`);
  }

  const catalog = readCatalog(CATALOG);
  findWarnings(catalog, ASSETS).forEach((warning) => console.log(`Aviso: ${warning}`));
  const errors = findErrors(catalog);
  if (errors.length) {
    throw new Error(`El catálogo tiene errores y no se importó:\n- ${errors.join("\n- ")}`);
  }
  if (options.includes("--check")) {
    console.log("El catálogo es válido. No se tocó la base.");
    return;
  }

  const isRemote = options.includes("--remote");
  const target = isRemote ? "--remote" : "--local";
  console.log(isRemote ? "Base publicada en Cloudflare" : "Base local de pruebas");
  execute(target, ["--file", path.join(WORKER, "schema.sql")]);
  const { statements, stats } = planCatalog(catalog, readCurrent(target));
  if (!statements.length) {
    console.log("El catálogo ya estaba al día.");
    return;
  }
  runStatements(target, statements);
  Object.entries(stats).forEach(([label, total]) => console.log(`${label}: ${total}`));
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
