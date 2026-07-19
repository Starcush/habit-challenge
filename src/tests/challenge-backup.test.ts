import { describe, expect, it } from "vitest";
import { createChallengeBackup, isValidChallengeBackup } from "@/lib/challenge-backup";
import { applyDayResults, createInitialStorage } from "@/lib/challenge-storage";

describe("challenge backup", () => {
  it("validates a normal JSON backup", () => {
    const storage = createInitialStorage();
    const backup = createChallengeBackup(storage);

    expect(isValidChallengeBackup(backup)).toBe(true);
  });

  it("rejects an invalid JSON backup", () => {
    expect(isValidChallengeBackup({ backupType: "wrong", schemaVersion: 1, data: {} })).toBe(false);
  });

  it("restores matching data from backup contents", () => {
    const storage = createInitialStorage();
    const session = storage.sessions[storage.currentSessionId];
    const updated = applyDayResults(
      session,
      6,
      [
        { order: 1, name: "백수정", result: "O" },
        { order: 2, name: "김윤정", result: "X" },
      ],
      "partial",
    );
    const data = { ...storage, sessions: { ...storage.sessions, [session.id]: updated } };
    const backup = createChallengeBackup(data);

    expect(isValidChallengeBackup(backup)).toBe(true);
    expect(backup.data.sessions[session.id].participants[0].results[6]).toBe("O");
    expect(backup.data.sessions[session.id].participants[1].results[6]).toBe("X");
  });
});
