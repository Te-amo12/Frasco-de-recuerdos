// Dibujos originales hechos con SVG: marco, rosa y mariposa (más los dibujos de img/)
(() => {
  'use strict';
  const svg = (caja, contenido) => `<svg viewBox="${caja}" aria-hidden="true">${contenido}</svg>`;

  const rosa = svg('0 0 120 220', `<path d="M62 70Q48 140 70 218" fill="none" stroke="#4f5b32" stroke-width="5"/>
    <path d="M58 130Q10 130 8 102Q48 96 58 130ZM61 166Q110 164 114 134Q70 132 61 166Z" fill="#59663a" stroke="#333d1f" stroke-width="2"/>
    <g stroke="#3d0612" stroke-width="2"><circle cx="60" cy="48" r="42" fill="#8e1028"/><path d="M22 40Q30 90 62 88Q96 86 100 42Q80 70 60 62Q40 70 22 40Z" fill="#a8152f"/>
    <path d="M32 40Q40 6 74 14Q96 30 82 54Q66 68 46 56Z" fill="#7a0c20"/><path d="M46 38Q56 20 74 32Q76 52 58 52Q46 50 54 38Q62 32 66 42" fill="none" stroke="#e8798c"/></g>`);

  const mariposa = svg('0 0 100 80', `<g fill="#8e1028" stroke="#2b1210" stroke-width="3"><path d="M50 40Q30-4 6 12Q2 42 50 44Z"/><path d="M50 40Q70-4 94 12Q98 42 50 44Z"/>
    <path d="M50 44Q12 44 18 66Q36 80 50 48Z"/><path d="M50 44Q88 44 82 66Q64 80 50 48Z"/></g>
    <path d="M50 26V64M50 28Q42 10 34 10M50 28Q58 10 66 10" fill="none" stroke="#2b1210" stroke-width="3" stroke-linecap="round"/>`);

  const esquina = svg('0 0 100 100', `<g fill="none" stroke="#9a5b2c" stroke-width="2" stroke-linecap="round">
    <path d="M4 98V22Q4 4 22 4H98M10 70Q34 62 28 42Q20 28 14 42Q16 54 28 42M70 10Q62 34 42 28Q28 20 42 14Q54 16 42 28M12 12Q40 24 40 40Q24 40 12 12Z"/></g>
    <g fill="#9a5b2c"><circle cx="48" cy="48" r="3"/><circle cx="10" cy="82" r="3"/><circle cx="82" cy="10" r="3"/></g>`);

  function poner(clase, html) {
    const e = document.createElement('div');
    e.className = clase;
    e.innerHTML = html;
    document.body.append(e);
  }
  ['si', 'sd', 'ii', 'id'].forEach(p => poner(`adorno esquina ${p}`, esquina));
  poner('adorno rosa', rosa);
  poner('adorno mariposa', mariposa);
  // Dibujos de Bruce
  const dibujo = archivo => `<img src="img/${archivo}" alt="">`;
  poner('adorno mio amor-1', dibujo('mi-amor.png'));
  poner('adorno mio bufanda', dibujo('bufanda.png'));
  poner('adorno mio parejita', dibujo('parejita.png'));
})();
