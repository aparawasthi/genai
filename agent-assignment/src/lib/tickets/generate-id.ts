import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

type Tx = Prisma.TransactionClient;

export async function generateTicketId(tx: Tx | typeof prisma = prisma): Promise<string> {
  const result = await tx.$queryRaw<{ nextval: bigint }[]>`
    SELECT nextval('ticket_number_seq') AS nextval
  `;
  const n = Number(result[0].nextval);
  return `TKT-${String(n).padStart(3, "0")}`;
}
