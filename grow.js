/* a background worker that grows animal bodies away from the screen: it gets [form, detail] and sends back the finished mesh */
importScripts('body.js', 'forms.js', 'ancientsea.js', 'reptiles.js', 'dinosaurs.js', 'birds.js', 'mammals.js', 'safari.js', 'sealife.js', 'mesozoic.js', 'dawn.js');
onmessage = e => { const [k, q] = e.data, b = packBody(growForm(F[k], q)); postMessage([k, q, b], [...new Set(['pos', 'nor', 'act', 'piv', 'kne', 'tint', 'mix', 'foot', 'dye', 'idx', 'leggy', 'hock'].map(n => b[n].buffer))]); };
