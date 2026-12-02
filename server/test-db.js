import { prisma } from "./src/config/db.js";

const r = await prisma.$queryRaw`SELECT 1 AS ok`;
console.log("Connected:", r);
console.log("Users in table:", await prisma.user.count());
await prisma.$disconnect();
