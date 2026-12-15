// Komponentni test zaslona Training: dodajanje, validacija, urejanje in brisanje.

import { screen, userEvent, waitFor } from "@testing-library/react-native";
import React from "react";
import { Alert } from "react-native";

import TrainingScreen from "@/app/(tabs)/training";
import * as repo from "@/db/repositories";

import { renderWithData } from "../helpers/renderWithData";

// Potrditveno okno: samodejno pritisne "Delete"
function autoConfirmAlerts() {
  return jest.spyOn(Alert, "alert").mockImplementation((_title, _msg, buttons) => {
    buttons?.find((b) => b.style === "destructive")?.onPress?.();
  });
}

afterEach(() => jest.restoreAllMocks());

describe("Training screen", () => {
  it("shows an empty state", async () => {
    await renderWithData(<TrainingScreen />);
    expect(await screen.findByText(/No trainings yet/)).toBeOnTheScreen();
  });

  it("shows validation errors and does not save an invalid training", async () => {
    const user = userEvent.setup();
    const { db } = await renderWithData(<TrainingScreen />);

    await user.press(await screen.findByRole("button", { name: "Add training" }));
    await user.clear(screen.getByLabelText("Duration (min)"));
    await user.press(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("Enter a title (min. 2 characters).")).toBeOnTheScreen();
    expect(screen.getByText("Duration must be 1–600 minutes.")).toBeOnTheScreen();
    const player = await repo.getPlayer(db);
    expect(await repo.listTrainings(db, player.id)).toHaveLength(0);
  });

  it("adds, edits and deletes a training (saved in SQLite)", async () => {
    const user = userEvent.setup();
    const { db } = await renderWithData(<TrainingScreen />);
    const player = await repo.getPlayer(db);

    // Dodaj
    await user.press(await screen.findByRole("button", { name: "Add training" }));
    await user.type(screen.getByLabelText("Title"), "Shooting 9m");
    // "Shooting" je tudi filter na zaslonu; izberemo možnost v obrazcu (zadnja)
    const shootingOptions = screen.getAllByRole("radio", { name: "Shooting" });
    await user.press(shootingOptions[shootingOptions.length - 1]);
    await user.clear(screen.getByLabelText("Date"));
    await user.type(screen.getByLabelText("Date"), "2026-12-14");
    await user.press(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Shooting 9m")).toBeOnTheScreen();
    expect((await repo.listTrainings(db, player.id))[0]).toMatchObject({
      title: "Shooting 9m",
      type: "shooting",
      date: "2026-12-14",
      durationMin: 90,
    });

    // Uredi
    await user.press(screen.getByRole("button", { name: "Edit Shooting 9m" }));
    expect(screen.getByText("Edit training")).toBeOnTheScreen();
    await user.clear(screen.getByLabelText("Title"));
    await user.type(screen.getByLabelText("Title"), "Penalties");
    await user.press(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Penalties")).toBeOnTheScreen();
    expect(screen.queryByText("Shooting 9m")).not.toBeOnTheScreen();
    expect(await repo.listTrainings(db, player.id)).toHaveLength(1);

    // Izbriši
    const alertSpy = autoConfirmAlerts();
    await user.press(screen.getByRole("button", { name: "Delete Penalties" }));
    expect(alertSpy).toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByText("Penalties")).not.toBeOnTheScreen());
    expect(await repo.listTrainings(db, player.id)).toHaveLength(0);
  });
});
