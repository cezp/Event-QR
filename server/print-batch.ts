import { randomUUID, randomBytes } from "node:crypto";
import { Conflict, type Store } from "./store";
import type { Event, Invitation, Audit } from "../shared/types";

export async function preparePrintBatch(
  store: Store,
  event: Event,
  actor: string,
  batchId: string,
  count: number,
) {
  const eventId = event.id;
  const key = "audit_batch_" + batchId;
  let batch = await store.get<Audit>(eventId, key);
  if (!batch) {
    const at = new Date().toISOString();
    const invitations = Array.from(
      { length: count },
      (_, index): Invitation => ({
        id: randomUUID(),
        eventId,
        printRef:
          batchId.slice(0, 8).toUpperCase() +
          "/" +
          String(index + 1).padStart(3, "0"),
        phone: "",
        secondPhone: "",
        email: "",
        parents: [],
        children: [],
        maxChildren: 0,
        note: "",
        status: "unissued",
        createdAt: at,
        updatedAt: at,
        expiresAt: event.endsAt,
        qrToken: randomBytes(32).toString("hex"),
        registrationHash: "",
        version: "",
      }),
    );
    const audit: Audit = {
      id: batchId,
      at,
      actor,
      action: "Przygotowano kod QR do wydania",
      changes: [],
      invitationIds: invitations.map((i) => i.id),
    };
    try {
      await store.commit(eventId, [
        { key, create: true, value: audit },
        ...invitations.map((value) => ({
          key: "invite_" + value.id,
          create: true,
          value,
        })),
      ]);
    } catch (e) {
      if (!(e instanceof Conflict)) throw e;
    }
    batch = await store.get<Audit>(eventId, key);
  }
  const ids = batch?.value.invitationIds;
  if (!ids || ids.length !== count)
    throw new Conflict("Seria ma już inną liczbę kodów.");
  const rows = await store.list<Invitation>(eventId, "invite_");
  const byId = new Map(rows.map((r) => [r.value.id, r.value]));
  return ids.map((id) => {
    const i = byId.get(id)!;
    return {
      id,
      printRef: i.printRef,
      code: ["SS1", eventId, id, i.qrToken].join("."),
    };
  });
}
