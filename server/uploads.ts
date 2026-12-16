import path from "path";
import fs from "fs";

export const uploadsDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

/** Elimina dal disco una foto caricata (solo dentro la cartella uploads). */
export async function deleteUploadedFile(publicPath: string | null | undefined) {
  if (!publicPath || !publicPath.startsWith("/uploads/")) return;
  const filePath = path.join(uploadsDir, path.basename(publicPath));
  await fs.promises.unlink(filePath).catch(() => {});
}
