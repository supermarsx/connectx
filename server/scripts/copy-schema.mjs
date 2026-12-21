import { copyFile, mkdir } from "node:fs/promises";

const dist = new URL("../dist/db/", import.meta.url);
await mkdir(dist, { recursive: true });
for (const file of ["schema.sql", "schema-sqlite.sql"]) {
  await copyFile(new URL(`../src/db/${file}`, import.meta.url), new URL(file, dist));
}
