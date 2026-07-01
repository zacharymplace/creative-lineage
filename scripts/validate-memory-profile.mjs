import fs from "node:fs";

const schema = JSON.parse(fs.readFileSync("memory/profile/profile.schema.json", "utf8"));
const profile = JSON.parse(fs.readFileSync("memory/profile/profile.json", "utf8"));

for (const key of schema.required) {
  if (!(key in profile)) throw new Error(`Missing profile field: ${key}`);
}

if (!Array.isArray(profile.tasteVectors)) throw new Error("tasteVectors must be an array.");
if (!Array.isArray(profile.avoidances)) throw new Error("avoidances must be an array.");
if (!Array.isArray(profile.currentFocus)) throw new Error("currentFocus must be an array.");
if (typeof profile.explorationTolerance !== "number") throw new Error("explorationTolerance must be numeric.");

console.log(JSON.stringify({
  ok: true,
  profile: "memory/profile/profile.json",
  schema: "memory/profile/profile.schema.json"
}, null, 2));
