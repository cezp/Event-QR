import { useState } from "react";
import { api } from "./api";
import { CopyLink, ErrorBox, QR, Spinner } from "./components";
import type { InvitationView } from "../shared/types";

type Card = { id: string; printRef: string; code: string };
export function PrintBatch({
  eventId,
  onCreated,
}: {
  eventId: string;
  onCreated: () => Promise<void>;
}) {
  const [count, setCount] = useState(1),
    [batchId] = useState(() => crypto.randomUUID()),
    [cards, setCards] = useState<Card[]>([]);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(0);
  return (
    <div className="modal-body">
      {cards.length ? (
        <>
          <button
            disabled={ready < cards.length}
            className="button primary no-print"
            onClick={() => window.print()}
          >
            Drukuj kody ({cards.length})
          </button>
          <div
            className="print-cards"
            onLoadCapture={() => setReady((n) => n + 1)}
          >
            {cards.map((card) => (
              <div className="print-card" key={card.id}>
                <QR code={card.code} />
                <strong>{card.printRef}</strong>
              </div>
            ))}
          </div>
        </>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              const result = await api<Card[]>(
                "/events/" + eventId + "/print-batches",
                "POST",
                { count, batchId },
              );
              setCards(result);
              await onCreated();
            } catch (err) {
              setError((err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <p>
            Przy odbiorze zeskanuj wydrukowany kod w panelu wydarzenia. Wtedy
            podasz telefon i liczbę dzieci.
          </p>
          <label>
            Liczba zaproszeń
            <input
              required
              type="number"
              min={1}
              max={99}
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
          </label>
          <button disabled={busy} className="button primary">
            {busy && <Spinner />}Generuj kody QR
          </button>
        </form>
      )}
      <ErrorBox message={error} />
    </div>
  );
}

export function IssueForm({
  invitation: i,
  onChange,
}: {
  invitation: InvitationView;
  onChange: () => Promise<void>;
}) {
  const [phone, setPhone] = useState(i.phone),
    [limit, setLimit] = useState(i.maxChildren || 1);
  const [path, setPath] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <section className="panel form-panel">
      <h3>
        {i.status === "unissued" ? "Wydaj zaproszenie" : "Parametry wydania"}
      </h3>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            const result = await api<{ registrationPath: string }>(
              "/events/" + i.eventId + "/invitations/" + i.id + "/issue",
              "POST",
              { phone, maxChildren: limit, version: i.version },
            );
            setPath(result.registrationPath);
            await onChange();
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Telefon do SMS
          <input
            required
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setPath("");
            }}
          />
        </label>
        <label>
          Liczba miejsc dla dzieci
          <input
            type="number"
            required
            min={1}
            max={i.rosterNumber || i.place ? 1 : 10}
            readOnly={!!(i.rosterNumber || i.place)}
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPath("");
            }}
          />
        </label>
        {i.status === "invited" && (
          <p>
            Zmiana parametrów wygeneruje nowy link dla rodzica. Papierowy kod QR
            zachowa ważność.
          </p>
        )}
        <button disabled={busy} className="button primary">
          {busy && <Spinner />}
          {i.status === "unissued"
            ? "Wydaj i przygotuj link"
            : "Zapisz i przygotuj nowy link"}
        </button>
      </form>
      <ErrorBox message={error} />
      {path && (
        <>
          <CopyLink path={path} />
          <a
            className="button secondary"
            href={
              "sms:" +
              phone.replace(/[\s()-]/g, "") +
              "?body=" +
              encodeURIComponent(
                "Link do zaproszenia: " + location.origin + path,
              )
            }
          >
            Otwórz SMS do rodzica
          </a>
        </>
      )}
    </section>
  );
}
