// Share a cooldown across requests so an outage cannot trigger a request storm.
export function createAvailabilityGate(now = Date.now) {
  let failures = 0, retryAt = 0, probing = false, generation = 0;
  return {
    acquire() {
      if (!failures) return { generation, probe: false };
      if (now() < retryAt || probing) return null;
      probing = true;
      return { generation, probe: true };
    },
    success(ticket) {
      if (ticket.generation !== generation || !ticket.probe) return;
      failures = 0; probing = false; retryAt = 0; generation += 1;
    },
    failure(ticket) {
      if (ticket.generation !== generation) return;
      failures += 1; probing = false; generation += 1;
      retryAt = now() + Math.min(30000, 2000 * 2 ** Math.min(failures - 1, 4));
    },
  };
}
