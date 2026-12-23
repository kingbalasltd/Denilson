'use strict';
(async () => {
  if (/[?&]demo\b/.test(location.search)) { await carregarDB(); if (!db) await demoRapido(); }
  iniciar();
  // confirma o arranque logo que há um ecrã desenhado (senão, fechar depressa parecia uma versão avariada)
  if (window.hd?.arranqueOk) {
    const ver = setInterval(() => { if (document.querySelector('#f-login, #f-assistente, #f-ligar, .lateral, .porta')) { clearInterval(ver); hd.arranqueOk(); } }, 200);
  }
})();
