import fs from 'node:fs';import assert from 'node:assert/strict';
const s=JSON.parse(fs.readFileSync('dist/sheets.json')),missing=[];
for(const [name,rows]of Object.entries(s)){const cols=[...new Set(rows.flatMap(Object.keys))];for(const [i,row]of rows.entries())for(const col of cols)if(row[col]===undefined||row[col]===null||row[col]==='')missing.push(`${name}[${i}].${col}`);}
const people=new Set([...s.characters,...s.customCharacters,...s.challengeCharacters].map(r=>r.id));
for(const table of ['portraitAnimation','actorArt','multiAiStyles','characterOpenings','matchCommentary','commentaryVariety','reviewVoices'])for(const row of s[table])if(!/^player-(south|north|east|west)$/.test(row.id)&&!people.has(row.id.replace(/-\d+$/,''))&&!people.has(row.character))missing.push(`${table}: unresolved character ${row.id}`);
for(const row of s.puzzles){if(!s.pieces.some(r=>r.id===row.reward))missing.push(`${row.id}: unknown reward`);if(!people.has(row.opponent))missing.push(`${row.id}: unknown opponent`);}
for(const row of s.actorOverrides)if(!fs.existsSync('dist/'+row.file))missing.push(`actorOverrides: missing ${row.file}`);
for(const row of s.multiSeats){if(!people.has(row.defaultCharacter))missing.push(`${row.id}: unknown default character`);if(!s.customPiecePalettes.some(r=>r.id===row.defaultColor))missing.push(`${row.id}: unknown palette`);}
for(const row of s.captureDeployEncounters){if(!people.has(row.id)||!s.puzzles.some(q=>q.opponent===row.id&&q.reward===row.reward))missing.push('captureDeployEncounters: unresolved '+row.id);for(const type of row.eligible)if(!s.pieces.some(p=>p.id===type))missing.push('captureDeployEncounters: unknown piece '+type);}
for(const row of s.signatureChallenges){if(!s.characters.some(c=>c.id===row.id))missing.push('signatureChallenges: unknown opponent '+row.id);for(const variant of row.variants)if(!s.sandboxVariants.some(v=>v.id===variant))missing.push('signatureChallenges: unknown variant '+variant);}
assert.deepEqual(missing,[],'Unfilled cells or unresolved references');console.log('PREFLIGHT clean: every row/column filled, character/piece/palette references and override assets resolve');
