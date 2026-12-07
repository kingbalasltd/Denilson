'use strict';
(async () => {
  if (/[?&]demo\b/.test(location.search)) { await carregarDB(); if (!db) await demoRapido(); }
  iniciar();
})();
