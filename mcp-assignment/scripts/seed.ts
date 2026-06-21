import { config } from 'dotenv';
import { Pool } from 'pg';

config({ path: '.env.local' });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL environment variable is not set');
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
  );
`;

type SeedAppointment = {
  title: string;
  description: string;
  start: string;
  end: string;
};

const SAMPLE_APPOINTMENTS: SeedAppointment[] = [
  {
    title: 'Dentist Checkup',
    description: 'Routine cleaning and checkup',
    start: '2026-06-22T09:00:00-04:00',
    end: '2026-06-22T09:30:00-04:00',
  },
  {
    title: 'Team Sync Call',
    description: 'Weekly project status call',
    start: '2026-06-22T14:00:00-04:00',
    end: '2026-06-22T15:00:00-04:00',
  },
  {
    title: 'Doctor Appointment - Annual Physical',
    description: 'Yearly physical exam',
    start: '2026-06-25T10:00:00-04:00',
    end: '2026-06-25T11:00:00-04:00',
  },
  {
    title: 'Call with Client - Project Review',
    description: 'Quarterly review with client',
    start: '2026-06-29T16:00:00-04:00',
    end: '2026-06-29T17:00:00-04:00',
  },
  {
    title: 'Car Service Drop-off',
    description: 'Drop off car for oil change and inspection',
    start: '2026-07-02T08:30:00-04:00',
    end: '2026-07-02T09:00:00-04:00',
  },
  {
    title: 'Dentist - Follow-up Cleaning',
    description: 'Follow-up cleaning appointment',
    start: '2026-07-06T13:00:00-04:00',
    end: '2026-07-06T14:00:00-04:00',
  },
  {
    title: 'Bank Appointment - Loan Discussion',
    description: 'Meeting with loan officer',
    start: '2026-07-10T11:00:00-04:00',
    end: '2026-07-10T12:30:00-04:00',
  },
  {
    title: 'Haircut Appointment',
    description: 'Regular haircut',
    start: '2026-07-14T15:00:00-04:00',
    end: '2026-07-14T15:30:00-04:00',
  },
  {
    title: 'Call with Sarah - Catch up',
    description: 'Personal catch-up call',
    start: '2026-07-14T18:00:00-04:00',
    end: '2026-07-14T19:00:00-04:00',
  },
  {
    title: 'Grocery Run + Errands',
    description: 'Weekly grocery shopping and errands',
    start: '2026-07-18T10:00:00-04:00',
    end: '2026-07-18T11:30:00-04:00',
  },
];

async function seed() {
  await pool.query(CREATE_TABLE_SQL);

  const { rows } = await pool.query<{ count: string }>(
    'SELECT count(*) FROM appointments',
  );
  if (Number(rows[0].count) > 0) {
    console.log('Appointments table already has data, skipping seed.');
    return;
  }

  for (const appointment of SAMPLE_APPOINTMENTS) {
    await pool.query(
      `INSERT INTO appointments (title, description, start_time, end_time)
       VALUES ($1, $2, $3, $4)`,
      [appointment.title, appointment.description, appointment.start, appointment.end],
    );
  }

  console.log(`Seeded ${SAMPLE_APPOINTMENTS.length} appointments.`);
}

seed()
  .catch((err) => {
    console.error('Seeding failed:', err);
    process.exitCode = 1;
  })
  .finally(() => {
    void pool.end();
  });
