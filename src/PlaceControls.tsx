import { useState } from "react";
import {
  canReleasePlace,
  canMovePlace,
  type InvitationView,
} from "../shared/types";
import { api } from "./api";

type Summary = Omit<InvitationView, "qrToken">;

export function PlaceControls({
  invitation,
  invitations,
  run,
  disabled,
}: {
  invitation: InvitationView;
  invitations: Summary[];
  disabled: boolean;
  run: (fn: () => Promise<unknown>, message: string) => Promise<boolean>;
}) {
  const [selected, setSelected] = useState("");
  const base =
    "/events/" +
    invitation.eventId +
    "/invitations/" +
    invitation.id +
    "/place";
  if (invitation.status === "cancelled") return null;
  if (invitation.place !== "reserve")
    return canMovePlace(invitation) ? (
      <button
        className="text-button"
        disabled={disabled}
        onClick={() =>
          run(
            () =>
              api(base, "POST", {
                action: "reserve",
                version: invitation.version,
              }),
            "Wpisano dziecko na listę rezerwową.",
          )
        }
      >
        Przenieś na listę rezerwową
      </button>
    ) : null;
  const candidates = invitations
    .filter(canReleasePlace)
    .sort(
      (a, b) =>
        a.children[0].lastName.localeCompare(b.children[0].lastName, "pl") ||
        a.children[0].firstName.localeCompare(b.children[0].firstName, "pl"),
    );
  const source = candidates.find((i) => i.id === selected);
  return (
    <form
      className="form-panel panel"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!source) return;
        await run(
          () =>
            api(base, "POST", {
              action: "promote",
              version: invitation.version,
              fromId: source.id,
              fromVersion: source.version,
            }),
          "Przeniesiono dziecko z rezerwy na listę główną.",
        );
      }}
    >
      <h3>Przydziel miejsce z listy głównej</h3>
      <label>
        Dziecko, które nie skorzysta z miejsca
        <select
          required
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">Wybierz po potwierdzeniu nieobecności</option>
          {candidates.map((i) => (
            <option key={i.id} value={i.id}>
              {i.children[0].lastName} {i.children[0].firstName}
              {i.printRef ? " · " + i.printRef : ""}
            </option>
          ))}
        </select>
      </label>
      <button className="button primary" disabled={disabled || !source}>
        Zwolnij wskazane miejsce i przyjmij z rezerwy
      </button>
    </form>
  );
}
