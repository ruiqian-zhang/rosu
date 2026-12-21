export function gradeFor({ accuracy, maxCombo, mods, grade, healthDepleted }, objectCount) {
  if (mods?.nf && healthDepleted) return "F";
  // Earlier scores omitted combo, but S and SS already required zero misses.
  const fullCombo = maxCombo == null
    ? accuracy === 100 || grade === "S" || grade === "SS"
    : objectCount > 0 && maxCombo === objectCount;
  if (fullCombo && accuracy === 100) return "SS";
  if (fullCombo && accuracy >= 95) return "S";
  if (accuracy >= 90) return "A";
  if (accuracy >= 80) return "B";
  if (accuracy >= 70) return "C";
  return "D";
}

export function medalFor(grade, mods) {
  if (grade !== "S" && grade !== "SS") return "";
  const { easy, hard, hidden, mirror, pitch, speed = 1, nf } = mods ?? {};
  return easy || hard || hidden || mirror || pitch || speed !== 1 || nf
    ? "silver"
    : "gold";
}
