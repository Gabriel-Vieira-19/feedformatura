/*
  Tipos de colagem. Para criar um novo, adicione um item em `layouts`.
  Cada layout tem tamanho final (w x h em pixels) e a lista de quadros (slots) onde entram as fotos.
  Os quadros são calculados por helpers para manter margem e espaçamento iguais.
*/

export const themes = [
  { id: "noite", label: "Vinho", bg: "#230209", edge: "#fbead6", ink: "#f4e2cf", empty: "rgba(244,226,207,.09)" },
  { id: "ouro", label: "Creme", bg: "#fbead6", edge: "#230209", ink: "#230209", empty: "rgba(35,2,9,.12)" },
  { id: "creme", label: "Bordô", bg: "#710e20", edge: "#fbead6", ink: "#fbead6", empty: "rgba(251,234,214,.1)" },
  { id: "preto", label: "Preto", bg: "#0a0a0c", edge: "#f4e2cf", ink: "#f4e2cf", empty: "rgba(244,226,207,.09)" },
];

const W = 1080;

/** Grade de colunas x linhas dentro de uma área, com margem (pad) e espaço entre quadros (gap). */
function grid({ w, h, cols, rows, pad, gap, top = pad, bottom = pad }) {
  const cw = (w - pad * 2 - gap * (cols - 1)) / cols;
  const ch = (h - top - bottom - gap * (rows - 1)) / rows;
  const slots = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) slots.push({ x: pad + c * (cw + gap), y: top + r * (ch + gap), w: cw, h: ch });
  }
  return slots;
}

/* Faixa de rodapé com o capelo e o nome da formatura (desenhada em compose.js). */
const FOOT = 190;

export const layouts = [
  {
    id: "duplo", label: "Duplo", hint: "2 fotos", w: W, h: 1350 + FOOT, foot: FOOT, radius: 34,
    slots: grid({ w: W, h: 1350, cols: 1, rows: 2, pad: 56, gap: 36 }),
  },
  {
    id: "tira", label: "Tira de cabine", hint: "4 fotos", w: 660, h: 1700 + FOOT, foot: FOOT, radius: 18,
    slots: grid({ w: 660, h: 1700, cols: 1, rows: 4, pad: 48, gap: 28 }),
  },
  {
    id: "quadrado", label: "Quadrado", hint: "4 fotos", w: W, h: 1350 + FOOT, foot: FOOT, radius: 30,
    slots: grid({ w: W, h: 1350, cols: 2, rows: 2, pad: 52, gap: 32 }),
  },
  {
    id: "trio", label: "Trio", hint: "3 fotos", w: W, h: 1350 + FOOT, foot: FOOT, radius: 32,
    slots: (() => {
      const pad = 52, gap = 32, topH = 760;
      const bw = (W - pad * 2 - gap) / 2;
      return [
        { x: pad, y: pad, w: W - pad * 2, h: topH },
        { x: pad, y: pad + topH + gap, w: bw, h: 1350 - pad * 2 - topH - gap },
        { x: pad + bw + gap, y: pad + topH + gap, w: bw, h: 1350 - pad * 2 - topH - gap },
      ];
    })(),
  },
  {
    id: "quinteto", label: "Quinteto", hint: "5 fotos", w: W, h: 1920 + FOOT, foot: FOOT, radius: 30,
    slots: (() => {
      const pad = 52, gap = 30, topH = 880;
      const bw = (W - pad * 2 - gap) / 2, bh = (1920 - pad * 2 - topH - gap * 2) / 2;
      return [
        { x: pad, y: pad, w: W - pad * 2, h: topH },
        { x: pad, y: pad + topH + gap, w: bw, h: bh },
        { x: pad + bw + gap, y: pad + topH + gap, w: bw, h: bh },
        { x: pad, y: pad + topH + gap * 2 + bh, w: bw, h: bh },
        { x: pad + bw + gap, y: pad + topH + gap * 2 + bh, w: bw, h: bh },
      ];
    })(),
  },
  {
    id: "mosaico", label: "Mosaico", hint: "6 fotos", w: W, h: 1620 + FOOT, foot: FOOT, radius: 26,
    slots: grid({ w: W, h: 1620, cols: 2, rows: 3, pad: 48, gap: 28 }),
  },
  {
    id: "polaroid", label: "Lembrança", hint: "1 foto", w: W, h: 1350 + FOOT, foot: FOOT, radius: 18, matte: true,
    slots: [{ x: 96, y: 96, w: W - 192, h: 1350 - 96 - 150 }],
  },
];

export const getLayout = id => layouts.find(item => item.id === id) || layouts[0];
export const getTheme = id => themes.find(item => item.id === id) || themes[0];
