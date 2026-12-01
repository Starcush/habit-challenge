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
2. 이 줄은 콜론이 없음`);

    expect(parsed.duplicatedNames).toEqual(["백수정"]);
    expect(parsed.unparsedLines).toEqual(["2. 이 줄은 콜론이 없음"]);
  });

  it("parses a free-form header and attaches multi-line content to the previous participant", () => {
    const parsed = parseChallengeText(`🔥모두 모두 텐코어 레벨업 D+1일🔥
1. 김윤정 :
5. 강련오 :🔥🔥🔥
8. 강예린 : 오메가3 더블엑스챙기기!
14. 김연숙 : ▪︎전승환- 내가 원하는 것을 나도 모를 때(141P~154P까지)
▪︎손재모-암웨이 사업, 뭘 해야 되냐구요???`);

    expect(parsed.generation).toBeNull();
    expect(parsed.day).toBe(1);
    expect(parsed.participants.map((participant) => [participant.name, participant.result])).toEqual([
      ["김윤정", "X"],
      ["강련오", "O"],
      ["강예린", "O"],
      ["김연숙", "O"],
    ]);
    expect(parsed.unparsedLines).toEqual([]);
  });

  it("keeps a colon-less line after an empty entry unparsed instead of turning X into O", () => {
    const parsed = parseChallengeText("[습관챌린지 D+2]\n1. 김윤정 :\n오늘도 화이팅");
    expect(parsed.participants).toEqual([{ order: 1, name: "김윤정", result: "X" }]);
    expect(parsed.unparsedLines).toEqual(["오늘도 화이팅"]);
  });

  it("reads generation and day only from the header, not from participant content", () => {
    const parsed = parseChallengeText("[습관챌린지 D+3]\n1. 홍길동 : 물 2기 마시기\n2. 김철수 : D+10 달성");
    expect(parsed.generation).toBeNull();
    expect(parsed.day).toBe(3);
    expect(parsed.participants.map((participant) => participant.name)).toEqual(["홍길동", "김철수"]);
  });

  it("rejects days outside 1 through 30", () => {
    expect(isValidDay(parseChallengeText("[습관챌린지 28기 D+0]").day)).toBe(false);
    expect(isValidDay(parseChallengeText("[습관챌린지 28기 D+31]").day)).toBe(false);
  });
});
