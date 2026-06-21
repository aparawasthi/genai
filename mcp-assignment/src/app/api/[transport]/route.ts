import { createMcpHandler } from 'mcp-handler';
import {
  checkAvailability,
  checkAvailabilityInputSchema,
} from '@/lib/tools/check-availability';

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      'check_availability',
      {
        title: 'Check Availability',
        description:
          'Check if I am available on a given date or date range. Returns free/busy status and any conflicting appointments.',
        inputSchema: checkAvailabilityInputSchema,
      },
      async (input) => {
        try {
          const result = await checkAvailability(input);
          return {
            content: [{ type: 'text', text: result.summary }],
            structuredContent: result,
          };
        } catch (err) {
          return {
            content: [{ type: 'text', text: (err as Error).message }],
            isError: true,
          };
        }
      },
    );
  },
  {},
  { basePath: '/api', maxDuration: 60 },
);

export { handler as GET, handler as POST, handler as DELETE };
