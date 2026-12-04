import dotenv from "dotenv";
import path from "path";
import { defineConfig } from "prisma/config";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });
dotenv.config({ path: path.resolve(process.cwd(), "../.env") });

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    // Placeholder lets `prisma generate` run at build time; real URL is used for migrate/runtime
    url: process.env.DATABASE_URL || "postgresql://user:pass@localhost:5432/placeholder",
  },
});