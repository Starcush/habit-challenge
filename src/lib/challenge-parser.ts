import type { ParsedChallenge, ParsedParticipant } from "@/types/challenge";

const DAY_PATTERN = /D\s*\+\s*(\d{1,2})/i;
const GENERATION_PATTERN = /(\d+)\s*기/;
const PARTICIPANT_PATTERN = /^\s*(?:(\d+)\s*[\.)]?\s*)?(.+?)\s*[:：]\s*(.*?)\s*$/u;

export const SAMPLE_INPUT = `[습관챌린지 28기 D+6]
1. 백수정 : 🌳
2. 김윤정 :
3. 유훈열 : 푸쉬업 30회
4. 황준겸 : 유연성 스트레칭
5. 양성민 : 📚
6. 한희주 : 🍀
7. 서정근 :
8. 배소현 : 💻
9. 김준환 : 🍀
10. 최아리찬 : 🍀
11. 홍승표:
12. 조형진 : 완
13. 문경진 : 💊
14.김현석 :😇
15.임서영 : 🗣️
16.조준현 :`;

function normalizeLine(value: string): string {
  return value.replace(/\u00a0|\u2007|\u202f/g, " ").replace(/\s+/g, " ").trim();
}

export function parseChallengeText(input: string): ParsedChallenge {
  const normalizedInput = input.replace(/\r\n?/g, "\n");
  const lines = normalizedInput
    .split("\n")
    .map(normalizeLine)
    .filter(Boolean);

  const titleText = lines.join(" ");
  const generationMatch = titleText.match(GENERATION_PATTERN);
  const dayMatch = titleText.match(DAY_PATTERN);
  const participants: ParsedParticipant[] = [];
  const unparsedLines: string[] = [];
  const duplicatedNames: string[] = [];
  const seenNames = new Set<string>();

  for (const line of lines) {
    if (/^\[.*\]$/.test(line) || DAY_PATTERN.test(line)) {
      continue;
    }

    const match = line.match(PARTICIPANT_PATTERN);
    if (!match) {
      unparsedLines.push(line);
      continue;
    }

    const [, orderText, rawName, rawContent] = match;
    const name = normalizeLine(rawName);
    if (!name) {
      unparsedLines.push(line);
      continue;
    }

    if (seenNames.has(name) && !duplicatedNames.includes(name)) {
      duplicatedNames.push(name);
    }
    seenNames.add(name);

    participants.push({
      order: orderText ? Number(orderText) : null,
      name,
      result: rawContent.trim().length > 0 ? "O" : "X",
    });
  }

  return {
    generation: generationMatch ? Number(generationMatch[1]) : null,
    day: dayMatch ? Number(dayMatch[1]) : null,
    participants,
    unparsedLines,
    duplicatedNames,
  };
}

export function isValidDay(day: number | null): day is number {
  return typeof day === "number" && Number.isInteger(day) && day >= 1 && day <= 30;
}
