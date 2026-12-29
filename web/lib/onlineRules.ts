import type { OnlineRules } from "./engine"

/** The rules in a few words, for the lobby and the match history. */
export function describeRules(rules: OnlineRules): string {
  const goal =
    rules.win === "targetScore"
      ? `First to ${rules.winValue}`
      : rules.win === "timeLimit"
        ? `Best score in ${rules.winValue}s`
        : "Last snake alive"
  const crashes = { on: null, headOnly: "only heads crash", off: "no snake crashes" }[rules.snakeCollision]
  return [
    goal,
    `${rules.cols}x${rules.rows}`,
    rules.walls === "wrap" ? "open walls" : "solid walls",
    `${rules.tickMs}ms per move`,
    rules.speedUp === "off" ? null : "speeds up",
    crashes,
  ]
    .filter(Boolean)
    .join(", ")
}
