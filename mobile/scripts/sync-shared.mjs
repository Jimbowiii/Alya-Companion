import { cp, mkdir, rm, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const mobileRoot = path.resolve(here, "..");
const projectRoot = path.resolve(mobileRoot, "..");
const target = path.join(mobileRoot, "src", "shared");

await rm(target, { recursive: true, force: true });
await mkdir(path.join(target, "assets", "surf-previews"), { recursive: true });

const files = [
  "PokerPage.tsx",
  "Guild.tsx",
  "World.tsx",
  "guild.css",
  "Sections.tsx",
  "Seasons.tsx",
  "Calculators.tsx",
  "dex.json",
  "Club.tsx",
  "club.css",
  "Mini.tsx",
  "berryTimers.ts",
  "auth.ts",
  "TargetSheet.tsx",
  "baseSpecies.ts",
  "AccessPanel.tsx",
  "access.css",
  "useAlyaAuth.ts",
  "AuthGate.tsx",
  "types.ts",
  "DashboardEvent.tsx",
  "gymRerunData.ts",
  "raidsData.ts",
];

for (const file of files) {
  const source = path.join(projectRoot, "src", file);
  try {
    await stat(source);
  } catch {
    throw new Error(`Fichier partage introuvable: src/${file}`);
  }
  await cp(source, path.join(target, file));
}

const icon = path.join(projectRoot, "src", "assets", "alya-icon.png");
await cp(icon, path.join(target, "assets", "alya-icon.png"));

const previewsSource = path.join(projectRoot, "src", "assets", "surf-previews");
try {
  await stat(previewsSource);
  await cp(previewsSource, path.join(target, "assets", "surf-previews"), {
    recursive: true,
  });
} catch {
  console.warn(
    "[ALYA Mobile] surf-previews introuvable; Surf Manager affichera les cartes sans image.",
  );
}

// Android deep links are registered statically in tauri.conf.json.
// The desktop auth module also attempts runtime registration for Windows dev;
// remove that expected-to-fail block in the mobile copy so it never surfaces
// as a login error.
const mobileAuthPath = path.join(target, "auth.ts");
let mobileAuth = await (
  await import("node:fs/promises")
).readFile(mobileAuthPath, "utf8");
mobileAuth = mobileAuth.replace(
  /\n  try \{\n    await register\("alya-companion"\);\n  \} catch \(error\) \{\n    onError\?\.\(error\);\n  \}\n/,
  "\n  // Android: scheme alya-companion is registered statically by Tauri.\n",
);
await (
  await import("node:fs/promises")
).writeFile(mobileAuthPath, mobileAuth, "utf8");

// Surf Manager Android uses the exact same xdelta resources as Windows.
const surfResourcesSource = path.join(
  projectRoot,
  "src-tauri",
  "resources",
  "surf",
);
const surfResourcesTarget = path.join(
  mobileRoot,
  "src-tauri",
  "resources",
  "surf",
);
try {
  await stat(path.join(surfResourcesSource, "patches.json"));
  await rm(surfResourcesTarget, { recursive: true, force: true });
  await mkdir(path.dirname(surfResourcesTarget), { recursive: true });
  await cp(surfResourcesSource, surfResourcesTarget, { recursive: true });
} catch {
  throw new Error(
    "Ressources Surf introuvables: src-tauri/resources/surf (patches.json + .xdelta requis).",
  );
}

console.log("[ALYA Mobile] Sources partagees synchronisees.");

await cp(
  path.join(projectRoot, "public", "poker"),
  path.join(mobileRoot, "public", "poker"),
  { recursive: true },
);
const androidApp = path.join(mobileRoot, "src-tauri", "gen", "android", "app");
const gradle = path.join(androidApp, "build.gradle.kts");
if (await stat(gradle).catch(() => null)) {
  const { readFile, appendFile } = await import("node:fs/promises");
  const extra = path.join(androidApp, "alyaAssets", "alya-mods");
  await mkdir(extra, { recursive: true });
  for (const name of [
    "ALYA-No-Pokemon-Cries.mod",
    "ALYA-Shiny-Sound-Louder.mod",
  ]) {
    await cp(
      path.join(projectRoot, "src-tauri", "resources", "mods-bundled", name),
      path.join(extra, name),
    );
  }
  await cp(
    path.join(mobileRoot, "android-native"),
    path.join(androidApp, "src/main/java"),
    { recursive: true },
  );
  const assets =
    'android.sourceSets.getByName("main").assets.srcDir("alyaAssets")';
  if (!(await readFile(gradle, "utf8")).includes(assets))
    await appendFile(gradle, "\n" + assets + "\n");
}
