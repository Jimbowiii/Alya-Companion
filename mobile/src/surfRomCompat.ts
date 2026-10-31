import { open as tauriOpen } from "@tauri-apps/plugin-dialog";
import { copyFile } from "@tauri-apps/plugin-fs";
import { BaseDirectory, cacheDir, resolve } from "@tauri-apps/api/path";

type OpenOptions = Parameters<typeof tauriOpen>[0];

async function materializeAndroidContentUri(uri: string): Promise<string> {
  if (!uri.startsWith("content://")) return uri;

  const cacheName = `alya-pokemmo-rom-${Date.now()}.nds`;

  await copyFile(uri, cacheName, {
    toPathBaseDir: BaseDirectory.Cache,
  });

  const cachePath = await cacheDir();
return await resolve(cachePath, cacheName);
}

export async function openSurfRom(options?: OpenOptions): Promise<any> {
  const picked = await tauriOpen(options as any);

  if (typeof picked === "string") {
    return await materializeAndroidContentUri(picked);
  }

  if (Array.isArray(picked)) {
    return await Promise.all(
      picked.map(async (value) =>
        typeof value === "string" ? materializeAndroidContentUri(value) : value
      )
    );
  }

  return picked;
}
