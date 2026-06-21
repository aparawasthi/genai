import "./load-env";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db/prisma";

const TICKETS = [
  {
    id: "TKT-001",
    title: "Login page throws 500 error",
    description: "Users report a server error when submitting the login form with valid credentials.",
    status: "open",
    priority: "critical",
  },
  {
    id: "TKT-002",
    title: "Add dark mode toggle",
    description: "Customers have requested a dark mode option in the settings page.",
    status: "in_progress",
    priority: "low",
  },
  {
    id: "TKT-003",
    title: "Export to CSV broken",
    description: "Clicking 'Export to CSV' on the reports page downloads an empty file.",
    status: "open",
    priority: "high",
  },
  {
    id: "TKT-004",
    title: "Slow dashboard load times",
    description: "The dashboard takes over 10 seconds to load for accounts with many tickets.",
    status: "in_progress",
    priority: "medium",
  },
  {
    id: "TKT-005",
    title: "Password reset email not sending",
    description: "Several users report never receiving the password reset email.",
    status: "resolved",
    priority: "high",
  },
  {
    id: "TKT-006",
    title: "Typo in footer copyright year",
    description: "The footer still shows last year's copyright year.",
    status: "closed",
    priority: "low",
  },
  {
    id: "TKT-007",
    title: "API rate limiting too aggressive",
    description: "Integration partners are being rate limited well below the documented threshold.",
    status: "open",
    priority: "medium",
  },
  {
    id: "TKT-008",
    title: "Mobile nav menu overlaps content",
    description: "On small screens, the mobile navigation menu overlaps the page content below it.",
    status: "resolved",
    priority: "medium",
  },
] as const;

async function main() {
  const hashedPassword = await bcrypt.hash("password123", 10);

  await prisma.user.upsert({
    where: { email: "demo@example.com" },
    update: {},
    create: { email: "demo@example.com", password: hashedPassword, name: "Demo User" },
  });

  for (const ticket of TICKETS) {
    await prisma.ticket.upsert({
      where: { id: ticket.id },
      update: {},
      create: ticket,
    });
  }

  await prisma.$executeRawUnsafe(`ALTER SEQUENCE ticket_number_seq RESTART WITH 9`);

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
