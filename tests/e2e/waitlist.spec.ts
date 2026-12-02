import { test, expect } from "@playwright/test";
test("administrator zwalnia miejsce i przydziela je dziecku z rezerwy", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Logowanie dla zespołu" }).click();
  await page.getByRole("button", { name: "Nowe wydarzenie" }).waitFor();
  const post = async (path: string, data: unknown) => {
    const response = await page.request.post("/api" + path, {
      headers: { "X-Event-Request": "1" },
      data,
    });
    expect(response.status()).toBe(200);
    return response.json();
  };
  const ev = await post("/events", {
    name: "Próba rezerwy " + Date.now(),
    location: "Sala prób",
    capacity: null,
    startsAt: "2099-12-06T09:00:00Z",
    endsAt: "2099-12-06T11:00:00Z",
    status: "live",
  });
  const base = "/events/" + ev.id + "/invitations";
  const add = async (lastName: string) => {
    const { invitation } = await post(base, {
      phone: "+48600000000",
      maxChildren: 1,
      family: {
        parents: [{ firstName: "Anna", lastName }],
        children: [{ firstName: "Jan", lastName }],
        email: "rodzic@example.test",
        secondPhone: "",
      },
    });
    return post(base + "/" + invitation.id + "/review", {
      status: "approved",
      version: invitation.version,
    });
  };
  const main = await add("Podstawowy");
  const reserve = await add("Rezerwowy");
  await post(base + "/" + reserve.id + "/place", {
    action: "reserve",
    version: reserve.version,
  });
  await page.reload();
  await page
    .getByRole("combobox", { name: "Wybierz wydarzenie" })
    .selectOption(ev.id);
  await page.getByRole("button", { name: /^Zaproszenia/ }).click();
  await page
    .getByRole("button", { name: "Lista rezerwowa", exact: true })
    .click();
  await page.getByRole("button", { name: "Anna Rezerwowy" }).click();
  await expect(
    page.getByRole("button", { name: "Potwierdź wejście" }),
  ).toBeDisabled();
  await page
    .getByLabel("Dziecko, które nie skorzysta z miejsca")
    .selectOption(main.id);
  await page
    .getByRole("button", {
      name: "Zwolnij wskazane miejsce i przyjmij z rezerwy",
    })
    .click();
  await expect(
    page.getByRole("dialog").getByText("Lista główna", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Potwierdź wejście" }).click();
  await expect(
    page.getByRole("button", { name: "Potwierdź wyjście" }),
  ).toBeVisible();
});
