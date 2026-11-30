import { expect, test } from "@playwright/test";

test("wydanie dwóch drukowanych kart i zmiana limitu po skanie", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Logowanie dla zespołu" }).click();
  await page.getByRole("button", { name: "Nowe wydarzenie" }).click();
  await page
    .getByLabel("Nazwa wydarzenia")
    .fill("Próba wydania kart " + Date.now());
  await page.getByLabel("Początek", { exact: true }).fill("2099-12-12T11:00");
  await page.getByLabel("Koniec", { exact: true }).fill("2099-12-12T13:00");
  await page
    .getByRole("combobox", { name: "Status", exact: true })
    .selectOption("open");
  await page.getByRole("button", { name: "Zapisz wydarzenie" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: /^Zaproszenia/ }).click();
  await page.getByRole("button", { name: "Przygotuj kody QR" }).click();
  await page.getByLabel("Liczba zaproszeń").fill("2");
  const prepared = page.waitForResponse((r) =>
    r.url().endsWith("/print-batches"),
  );
  await page.getByRole("button", { name: "Generuj kody QR" }).click();
  const cards = await (await prepared).json();
  expect(cards).toHaveLength(2);
  expect(cards[0].code).not.toBe(cards[1].code);
  await expect(
    page.getByRole("button", { name: "Drukuj kody (2)" }),
  ).toBeEnabled();
  const close = () =>
    page.getByRole("button", { name: "Zamknij", exact: true }).click();
  await close();
  await page
    .getByRole("button", { name: "Obsługa wejścia", exact: true })
    .click();
  const scan = async (code: string) => {
    await page.getByRole("button", { name: "Uruchom skaner" }).click();
    await page.getByLabel("Kod z zaproszenia").fill(code);
    await page.getByRole("button", { name: "Otwórz zaproszenie" }).click();
    await expect(
      page.getByRole("button", { name: "Dane i obecność" }),
    ).toBeVisible();
  };
  await scan(cards[0].code);
  await page.getByLabel("Telefon do SMS").fill("+48600000001");
  const limit = page.getByLabel("Liczba miejsc dla dzieci");
  await limit.fill("2");
  await page.getByRole("button", { name: "Wydaj i przygotuj link" }).click();
  const parentLink = page.getByRole("textbox", {
    name: "Link dla rodzica",
    exact: true,
  });
  const before = await parentLink.inputValue();
  await limit.fill("3");
  await page
    .getByRole("button", { name: "Zapisz i przygotuj nowy link" })
    .click();
  const after = await parentLink.inputValue();
  expect(after).not.toBe(before);
  const publicApi = (link: string) =>
    new URL(link).pathname.replace("/r/", "/api/public/registration/");
  expect((await page.request.get(publicApi(before))).status()).toBe(404);
  expect((await page.request.get(publicApi(after))).status()).toBe(200);
  await expect(
    page.getByRole("link", { name: "Otwórz SMS do rodzica" }),
  ).toHaveAttribute("href", /^sms:\+48600000001\?body=/);
  await close();
  await scan(cards[1].code);
  await expect(page.getByLabel("Telefon do SMS")).toHaveValue("");
  await close();
  await scan(cards[0].code);
  await expect(limit).toHaveValue("3");
  await page.getByRole("button", { name: /Historia/ }).click();
  for (const action of [
    "Przygotowano kod QR do wydania",
    "Wydano zaproszenie",
    "Zmieniono parametry wydania i link",
  ])
    await expect(page.getByText(action, { exact: true })).toBeVisible();
});
