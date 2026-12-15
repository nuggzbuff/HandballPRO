// Komponentni testi: dodajanje tekme s statistiko in prikaz na zaslonu Stats.

import { screen, userEvent } from "@testing-library/react-native";
import React from "react";

import MatchesScreen from "@/app/(tabs)/matches";
import StatsScreen from "@/app/(tabs)/stats";
import * as repo from "@/db/repositories";

import { renderWithData } from "../helpers/renderWithData";

async function typeInto(label: string, value: string) {
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText(label));
  await user.type(screen.getByLabelText(label), value);
}

describe("Matches screen", () => {
  it("adds a match with goals and assists", async () => {
    const user = userEvent.setup();
    const { db } = await renderWithData(<MatchesScreen />);

    await user.press(await screen.findByRole("button", { name: "Add match" }));
    await typeInto("Opponent", "RK Celje");
    await typeInto("Our score", "30");
    await typeInto("Their score", "28");
    await typeInto("Goals", "6");
    await typeInto("Shots", "9");
    await typeInto("Assists", "3");
    await user.press(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("vs RK Celje")).toBeOnTheScreen();
    expect(screen.getByText("30:28")).toBeOnTheScreen();
    expect(screen.getByText("6 goals")).toBeOnTheScreen();
    expect(screen.getByText("3 assists")).toBeOnTheScreen();

    const player = await repo.getPlayer(db);
    const [saved] = await repo.listMatches(db, player.id);
    expect(saved.stats).toMatchObject({ goals: 6, assists: 3, shots: 9 });
  });

  it("blocks an invalid match (more goals than shots)", async () => {
    const user = userEvent.setup();
    await renderWithData(<MatchesScreen />);

    await user.press(await screen.findByRole("button", { name: "Add match" }));
    await typeInto("Opponent", "RK Celje");
    await typeInto("Our score", "30");
    await typeInto("Goals", "5");
    await typeInto("Shots", "2");
    await user.press(screen.getByRole("button", { name: "Save" }));

    expect(screen.getByText("Goals cannot be higher than shots.")).toBeOnTheScreen();
  });
});

describe("Stats screen", () => {
  it("shows season totals from the database", async () => {
    const base = {
      isHome: true,
      competition: "",
      notes: "",
      stats: {
        minutes: 60,
        goals: 4,
        assists: 2,
        shots: 8,
        saves: 0,
        yellowCards: 0,
        suspensions: 0,
        rating: 7,
      },
    };
    await renderWithData(<StatsScreen />, async (db) => {
      const player = await repo.getPlayer(db);
      await repo.addMatch(db, player.id, {
        ...base,
        opponent: "A",
        date: "2026-12-01",
        scoreFor: 30,
        scoreAgainst: 20,
      });
      await repo.addMatch(db, player.id, {
        ...base,
        opponent: "B",
        date: "2026-12-08",
        scoreFor: 20,
        scoreAgainst: 30,
      });
    });

    expect(await screen.findByText("1 W")).toBeOnTheScreen();
    expect(screen.getByText("1 L")).toBeOnTheScreen();
    expect(screen.getByText("Win rate 50%")).toBeOnTheScreen();
    expect(screen.getByText("50%")).toBeOnTheScreen(); // shooting % = 8/16
  });
});
