import { and, gt, lt } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db';
import { appointments } from '../db/schema';

export const checkAvailabilityInputSchema = {
  date: z
    .string()
    .describe(
      'ISO 8601 date or datetime to check, e.g. "2026-06-21" or "2026-06-21T14:00:00". A date with no time checks the full day.',
    ),
  end_date: z
    .string()
    .optional()
    .describe(
      'Optional ISO 8601 date or datetime. When provided, checks the full range from `date` to `end_date`.',
    ),
};

const inputSchema = z.object(checkAvailabilityInputSchema);
export type CheckAvailabilityInput = z.infer<typeof inputSchema>;

export type AppointmentResult = {
  id: number;
  title: string;
  description: string | null;
  start_time: string;
  end_time: string;
};

export type CheckAvailabilityOutput = {
  available: boolean;
  appointments: AppointmentResult[];
  summary: string;
};

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function parseDateBoundary(value: string, boundary: 'start' | 'end'): Date {
  const isoString = DATE_ONLY_PATTERN.test(value)
    ? `${value}T${boundary === 'start' ? '00:00:00.000' : '23:59:59.999'}Z`
    : value;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(
      `Invalid date: "${value}". Expected an ISO 8601 date (e.g. "2026-06-21") or datetime (e.g. "2026-06-21T14:00:00").`,
    );
  }
  return parsed;
}

function formatDateLabel(value: string): string {
  if (DATE_ONLY_PATTERN.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(Date.UTC(year, month - 1, day)));
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value));
}

function formatTime(date: Date): string {
  const formatted = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC',
  }).format(date);
  return formatted.replace(':00', '').replace(' ', '').toLowerCase();
}

function buildSummary(
  results: AppointmentResult[],
  rangeLabel: string,
): string {
  if (results.length === 0) {
    return `You are free on ${rangeLabel}.`;
  }
  const items = results
    .map((r) => `${r.title} at ${formatTime(new Date(r.start_time))}`)
    .join(', ');
  return `You have ${results.length} appointment${results.length === 1 ? '' : 's'} on ${rangeLabel}: ${items}.`;
}

export async function checkAvailability(
  rawInput: CheckAvailabilityInput,
): Promise<CheckAvailabilityOutput> {
  const input = inputSchema.parse(rawInput);
  const rangeStart = parseDateBoundary(input.date, 'start');
  const rangeEnd = input.end_date
    ? parseDateBoundary(input.end_date, 'end')
    : parseDateBoundary(input.date, 'end');

  if (rangeEnd <= rangeStart) {
    throw new Error('end_date must be after date.');
  }

  const rangeLabel = input.end_date
    ? `${formatDateLabel(input.date)} - ${formatDateLabel(input.end_date)}`
    : formatDateLabel(input.date);

  let rows;
  try {
    rows = await db
      .select()
      .from(appointments)
      .where(
        and(
          lt(appointments.startTime, rangeEnd),
          gt(appointments.endTime, rangeStart),
        ),
      )
      .orderBy(appointments.startTime);
  } catch (err) {
    throw new Error(
      `Failed to check availability: ${(err as Error).message}`,
    );
  }

  const appointmentResults: AppointmentResult[] = rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    start_time: row.startTime.toISOString(),
    end_time: row.endTime.toISOString(),
  }));

  return {
    available: appointmentResults.length === 0,
    appointments: appointmentResults,
    summary: buildSummary(appointmentResults, rangeLabel),
  };
}
