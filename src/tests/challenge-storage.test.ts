import { describe, expect, it } from "vitest";
import {
  applyDayResults,
  createInitialStorage,
  createSession,
  getGenerationSessionId,
  parseStoredStorage,
  readStorage,
  serializeStorage,
  writeStorage,
} from "@/lib/challenge-storage";

class MemoryStorage implements Pick<Storage, "getItem" | "setItem"> {
  private store = new Map<string, string>();

  getItem(key: string) {
    return this.store.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.store.set(key, value);
  }
}

describe("challenge storage", () => {
  it("saves and restores localStorage data", () => {
    const memory = new MemoryStorage();
    const storage = createInitialStorage();

    writeStorage(memory, storage);

    expect(readStorage(memory)).toEqual(storage);
  });

  it("does not overwrite existing data before explicit write", () => {
    const memory = new MemoryStorage();
    const existing = createInitialStorage();
    writeStorage(memory, existing);

    createInitialStorage();

    expect(readStorage(memory)).toEqual(existing);
  });

  it("keeps Day 1 through Day 30 results intact after serialization", () => {
    const storage = createInitialStorage();
    const session = storage.sessions[storage.currentSessionId];
    const updated = applyDayResults(
      session,
      30,
      [{ order: 1, name: "백수정", result: "O" }],
      "partial",
    );
    const nextStorage = {
      ...storage,
      sessions: { ...storage.sessions, [session.id]: updated },
    };

    const restored = parseStoredStorage(serializeStorage(nextStorage));
    const participant = restored.sessions[session.id].participants[0];

    expect(participant.results[1]).toBeNull();
    expect(participant.results[30]).toBe("O");
    expect(Object.keys(participant.results)).toHaveLength(30);
  });

  it("can overwrite a whole day and clear missing participant results", () => {
    const storage = createInitialStorage();
    const session = storage.sessions[storage.currentSessionId];
    const dayOne = applyDayResults(
      session,
      1,
      [
        { order: 1, name: "백수정", result: "O" },
        { order: 2, name: "김윤정", result: "X" },
      ],
      "partial",
    );
    const overwritten = applyDayResults(dayOne, 1, [{ order: 1, name: "백수정", result: "X" }], "overwrite");

    expect(overwritten.participants.find((participant) => participant.name === "백수정")?.results[1]).toBe("X");
    expect(overwritten.participants.find((participant) => participant.name === "김윤정")?.results[1]).toBeNull();
  });

  it("creates deterministic session ids for generation-based documents", () => {
    const id = getGenerationSessionId(28);
    const session = createSession({ id, generation: 28, title: "습관챌린지 28기" });

    expect(id).toBe("generation-28");
    expect(session.id).toBe("generation-28");
    expect(session.generation).toBe(28);
  });
});
