// Bimster cloud code for Parse Server. Deploy alongside the schema.
// - Stamps the category server-side before save, so the client value can never
//   disagree with the thresholds.
// - Rejects impossible readings outright.
Parse.Cloud.beforeSave("Reading", (req) => {
  const r = req.object
  const s = r.get("sys")
  const d = r.get("dia")
  if (!(s >= 50 && s <= 300)) throw "systolic outside 50 to 300"
  if (!(d >= 30 && d <= 200)) throw "diastolic outside 30 to 200"
  if (s <= d) throw "systolic is not above diastolic"
  const p = r.get("pulse")
  if (p != null && !(p >= 25 && p <= 250)) throw "pulse outside 25 to 250"
  r.set("cat", s > 180 || d > 120 ? "Severe" : s >= 140 || d >= 90 ? "Stage 2" : s >= 130 || d >= 80 ? "Stage 1" : s < 90 || d < 60 ? "Low" : s >= 120 ? "Elevated" : "Normal")
})
