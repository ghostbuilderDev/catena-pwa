const assert = require('node:assert/strict');
const fs = require('node:fs');
const {types} = require('../site/model.js');
const drawing = fs.readFileSync('site/drawing.js', 'utf8');
assert.deepEqual(types, ['feeder','support','volante','encadrement','self','rail']);
for (const name of types) assert.ok(drawing.includes("id: '"+name+"'"));
for (const part of ['arc','label','a','b','symbol']) assert.ok(drawing.includes('data-part="'+part+'"'));
for (const file of ['app.js','drawing.js','model.js','pwa.js','sw.js']) {
  new (require('node:vm').Script)(fs.readFileSync('site/'+file, 'utf8'),{filename:file});
}
console.log("PEC · six symboles, arc, étiquettes et scripts vérifiés.");
