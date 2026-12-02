export class PortalSecurity {
  constructor(state) { this.storage = state.storage; }

  async fetch(request) {
    const { action, value, ttl, limit } = await request.json();
    const now = Date.now();
    const result = await this.storage.transaction(async tx => {
      const stored = await tx.get("entry");
      const current = stored?.expires > now ? stored : null;
      if (action === "read") return current?.value ?? null;
      if (action === "delete" || action === "consume") {
        await tx.delete("entry");
        return current?.value ?? null;
      }
      if (action === "limit" && current?.value >= limit)
        return Math.ceil((current.expires - now) / 1000);
      const expires = action === "limit" && current ? current.expires : now + ttl * 1000;
      await tx.put("entry", { expires, value: action === "limit" ? (current?.value || 0) + 1 : value });
      await tx.setAlarm(expires);
      return 0;
    });
    return Response.json(result);
  }

  async alarm() {
    await this.storage.transaction(async tx => {
      const entry = await tx.get("entry");
      if (entry && entry.expires <= Date.now()) await tx.delete("entry");
    });
  }
}
