import { describe, expect, it } from "vitest";
import { isValidDay, parseChallengeText } from "@/lib/challenge-parser";

describe("parseChallengeText", () => {
  it("parses D+1 without a generation for a new gathering", () => {
    const parsed = parseChallengeText("[새 모임 D+1]\n1. 참여자 : 완료");
    expect(parsed.generation).toBeNull();
    expect(parsed.day).toBe(1);
    expect(parsed.participants).toEqual([{ order: 1, name: "참여자", result: "O" }]);
    expect(parsed.unparsedLines).toEqual([]);
  });

  it("extracts generation, day, names, and O/X results from Kakao text", () => {
    const parsed = parseChallengeText(`[습관챌린지 28기 D + 6]
1. 백수정 : 🌳
2. 김윤정 :
3.유훈열:푸쉬업 30회
4) 황준겸：유연성 스트레칭
5 양성민 : 📚`);

    expect(parsed.generation).toBe(28);
    expect(parsed.day).toBe(6);
    expect(parsed.participants).toEqual([
      { order: 1, name: "백수정", result: "O" },
      { order: 2, name: "김윤정", result: "X" },
      { order: 3, name: "유훈열", result: "O" },
      { order: 4, name: "황준겸", result: "O" },
      { order: 5, name: "양성민", result: "O" },
    ]);
  });

  it("detects unparsed lines and duplicated names", () => {
    const parsed = parseChallengeText(`[습관챌린지 28기 D+7]
1. 백수정 : 🌳
백수정 : 다시 완료
이 줄은 콜론이 없음`);

    expect(parsed.duplicatedNames).toEqual(["백수정"]);
    expect(parsed.unparsedLines).toEqual(["이 줄은 콜론이 없음"]);
  });

  it("rejects days outside 1 through 30", () => {
    expect(isValidDay(parseChallengeText("[습관챌린지 28기 D+0]").day)).toBe(false);
    expect(isValidDay(parseChallengeText("[습관챌린지 28기 D+31]").day)).toBe(false);
  });
});
