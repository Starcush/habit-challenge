import { describe, expect, it } from "vitest";
import {
  applyDayResults,
  createInitialStorage,
  createSession,
  getGenerationSessionId,
  getNextGeneration,
  hasSessionResults,
  resolveImportGeneration,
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
  it("starts an empty database at generation 1", () => {
    const storage = createInitialStorage();
    expect(storage.currentSessionId).toBe("generation-1");
    expect(storage.sessions[storage.currentSessionId].generation).toBe(1);
    expect(hasSessionResults(storage.sessions[storage.currentSessionId])).toBe(false);
  });

  it("routes text without a generation to the active cycle and honors explicit generations", () => {
    const storage = createInitialStorage();
    expect(resolveImportGeneration(storage, null)).toBe(1);
    expect(resolveImportGeneration(storage, 28)).toBe(28);
  });

  it("starts the next cycle without overwriting previous Day 1 results", () => {
    const storage = createInitialStorage();
    const first = storage.sessions[storage.currentSessionId];
    storage.sessions[first.id] = applyDayResults(first, 1, [{ order: 1, name: "참여자", result: "O" }], "partial");
    expect(hasSessionResults(storage.sessions[first.id])).toBe(true);
    const generation = getNextGeneration(storage);
    const second = createSession({ id: getGenerationSessionId(generation), generation });
    storage.sessions[second.id] = applyDayResults(second, 1, [{ order: 1, name: "참여자", result: "X" }], "partial");
    storage.currentSessionId = second.id;
    expect(generation).toBe(2);
    expect(resolveImportGeneration(storage, null)).toBe(2);
    expect(storage.sessions[first.id].participants[0].results[1]).toBe("O");
    expect(storage.sessions[second.id].participants[0].results[1]).toBe("X");
  });

  it("chooses a number above all stored generations", () => {
    const storage = createInitialStorage();
    storage.sessions["generation-30"] = createSession({ generation: 30, id: "generation-30" });
    expect(getNextGeneration(storage)).toBe(31);
    expect(resolveImportGeneration(storage, null)).toBe(1);
  });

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
