"use strict";
/* LEVEL: Shape Drop (spatial fitting)
   STEM: Spatial reasoning · spatial fitting — form (and, at the top tier, size) determines
   fit · age 2-4 · Success = child drags a shape piece into the matching cutout hole and
   feels it "click" home; discovers that a shape belongs where its own outline is.
   The classic shape-sorter toy mechanic: choose a piece, try it, learn that form decides fit. */

const sdL = o => o[curLang()] || o.en;

// Shape name in each language (no isolated phonemes — every cue is a whole spoken word).
const SD_NAME = {
  circle:   { en: "circle",   es: "círculo",   yue: "圓形" },
  square:   { en: "square",   es: "cuadrado",  yue: "正方形" },
  triangle: { en: "triangle", es: "triángulo", yue: "三角形" },
  star:     { en: "star",     es: "estrella",  yue: "星形" },
  heart:    { en: "heart",    es: "corazón",   yue: "心形" },
};
const SD_SIZE = {
  big:   { en: "big",   es: "grande",  yue: "大" },
  small: { en: "small", es: "pequeño", yue: "細" },
};
// Signature colour per shape (2 tones: base + a lighter belly for soft volume).
const SD_COLOR = {
  circle:   { base: "#ef6f5c", lite: "#ff9683" },
  square:   { base: "#4f9fe0", lite: "#84c0ef" },
  triangle: { base: "#6ac36a", lite: "#9ad99a" },
  star:     { base: "#f2c53d", lite: "#ffe08a" },
  heart:    { base: "#e86aa6", lite: "#ff9ac8" },
};

// The outline path for each shape, on a 0..100 viewBox. One source of truth so a piece
// and its hole are the exact same silhouette.
const SD_PATH = {
  circle:   `<circle cx="50" cy="51" r="39"/>`,
  square:   `<rect x="13" y="14" width="74" height="74" rx="13"/>`,
  triangle: `<path d="M50 11 L89 83 L11 83 Z"/>`,
  star:     `<path d="M50 9 L61 39 L93 40 L67 59 L77 90 L50 71 L23 90 L33 59 L7 40 L39 39 Z"/>`,
  heart:    `<path d="M50 88 C14 62 12 36 30 26 C42 19 50 30 50 36 C50 30 58 19 70 26 C88 36 86 62 50 88 Z"/>`,
};
// Where a friendly face sits inside each shape, and how big — the triangle/star/heart
// have their visual mass lower, so the face drops to match.
const SD_FACE_AT = {
  circle:   { cx: 50, cy: 49, s: 1.0 },
  square:   { cx: 50, cy: 50, s: 1.0 },
  triangle: { cx: 50, cy: 62, s: 0.82 },
  star:     { cx: 50, cy: 52, s: 0.72 },
  heart:    { cx: 50, cy: 50, s: 0.92 },
};

// A round, awake face per the art guide: eye-white + pupil + highlight dot, rosy cheeks,
// a soft smile. This is what makes each piece a little character, not a flat tile.
function sdFace(shape) {
  const f = SD_FACE_AT[shape];
  return `<g transform="translate(${f.cx},${f.cy}) scale(${f.s})">
    <circle cx="-12" cy="-4" r="6.4" fill="#fff"/><circle cx="12" cy="-4" r="6.4" fill="#fff"/>
    <circle cx="-11" cy="-3" r="3.4" fill="#2a2140"/><circle cx="13" cy="-3" r="3.4" fill="#2a2140"/>
    <circle cx="-12.5" cy="-5.5" r="1.5" fill="#fff"/><circle cx="11.5" cy="-5.5" r="1.5" fill="#fff"/>
    <circle cx="-18" cy="6" r="4.8" fill="#ff7fb6" opacity=".5"/><circle cx="18" cy="6" r="4.8" fill="#ff7fb6" opacity=".5"/>
    <path d="M-8 6 Q0 15 8 6" fill="none" stroke="#2a2140" stroke-width="3" stroke-linecap="round"/>
  </g>`;
}

// A piece: the shape drawn in its signature colour with a lighter belly and a face.
function sdPieceSVG(shape) {
  const c = SD_COLOR[shape];
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
    <g fill="${c.base}" stroke="${c.base}" stroke-width="2" stroke-linejoin="round">${SD_PATH[shape]}</g>
    <g fill="${c.lite}" opacity=".45" stroke="none" transform="translate(0,-6) scale(0.62)" style="transform-origin:50px 50px">${SD_PATH[shape]}</g>
    ${sdFace(shape)}
  </svg>`;
}

// A hole: the same silhouette, recessed and neutral (dark fill + dashed rim). Neutral on
// purpose — the child matches SHAPE to shape, so colour must not do the work for them.
function sdHoleSVG(shape) {
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
    <g fill="rgba(60,40,25,.42)" stroke="rgba(255,255,255,.75)" stroke-width="3.2"
       stroke-dasharray="7 6" stroke-linejoin="round">${SD_PATH[shape]}</g>
  </svg>`;
}

const SD_POOL = ["circle", "square", "triangle", "star", "heart"];

const shapedropLevel = {
  theme: "theme-shapedrop", rounds: 4,
  pieces: [], holes: [], remaining: 0, mistakes: 0, sized: false, nudgeId: null,

  // What this round asks for: an array of { shape, size }.
  roundSpecs(tier) {
    if (tier === 0) {
      return shuffle(["circle", "square", "triangle"]).map(shape => ({ shape, size: "md" }));
    }
    if (tier === 1) {
      // 5 holes with a repeated shape, so she must scan more carefully (still shape-only).
      const picked = shuffle(SD_POOL).slice(0, 4);
      const dup = rand(picked);
      return shuffle([...picked, dup]).map(shape => ({ shape, size: "md" }));
    }
    // tier 2: two shapes, each in a big and a small — now FORM and SIZE must both match.
    const two = shuffle(["circle", "square", "triangle", "star"]).slice(0, 2);
    const specs = [];
    two.forEach(shape => { specs.push({ shape, size: "big" }); specs.push({ shape, size: "small" }); });
    return shuffle(specs);
  },

  startRound() {
    this.mistakes = 0;
    this.sized = state.tier === 2;
    this.clearNudge();
    const specs = this.roundSpecs(state.tier);

    setInstruction(
      "🧩 " + sdL({ en: "Find the right hole!", es: "¡Encuentra el hueco!", yue: "搵啱個窿！" }),
      sdL({
        en: "Drag each shape into the hole that is just its shape!",
        es: "¡Arrastra cada figura al hueco que tiene su misma forma!",
        yue: "將每個形狀拖入同佢一樣形狀嘅窿！",
      })
    );

    // Holes draw from the specs in their own order; pieces are an independent shuffle so
    // a piece is never sitting right under its hole.
    const holeSpecs = shuffle(specs.slice());
    const pieceSpecs = shuffle(specs.slice());

    $("playArea").innerHTML =
      // board + tray fill the screen, so the scene only needs its back layers
      scene.html("cozy", { seed: 31 + state.round * 5, layers: ["canopy", "far", "drift", "motes"] }) +
      `<style>
        .sd-stage{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;
          justify-content:space-between;padding:clamp(8px,2.2vmin,22px);gap:2vmin;box-sizing:border-box}
        .sd-board{background:linear-gradient(#caa06a,#a97c45);border-radius:clamp(14px,3vmin,26px);
          box-shadow:inset 0 3px 0 rgba(255,255,255,.35),inset 0 -5px 10px rgba(0,0,0,.22),0 5px 14px rgba(0,0,0,.2);
          padding:clamp(10px,3vmin,26px);display:flex;flex-wrap:wrap;justify-content:center;align-items:center;
          gap:clamp(10px,3.4vmin,30px);max-width:min(94vw,760px);margin:0 auto}
        .sd-hole{width:var(--sd-hb,20vmin);height:var(--sd-hb,20vmin);display:flex;align-items:center;
          justify-content:center;border-radius:14px;transition:transform .18s}
        .sd-hole.sd-sm{--sd-hb:13vmin}
        .sd-hole.sd-hint{animation:sdHintPulse 1s ease-in-out infinite}
        .sd-hole.sd-full{opacity:.65}
        @keyframes sdHintPulse{0%,100%{transform:scale(1);filter:none}50%{transform:scale(1.12);filter:drop-shadow(0 0 10px #fff)}}
        .sd-tray{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;
          gap:clamp(10px,3.4vmin,30px);padding:1vmin;max-width:min(94vw,760px);margin:0 auto}
        .sd-piece{border:none;background:none;padding:0;margin:0;cursor:grab;touch-action:none;
          width:var(--sd-pb,19vmin);height:var(--sd-pb,19vmin);min-width:60px;min-height:60px;
          filter:drop-shadow(0 4px 5px rgba(0,0,0,.28));transition:transform .15s}
        .sd-piece.sd-sm{--sd-pb:12.5vmin;min-width:52px;min-height:52px}
        .sd-piece:active{cursor:grabbing}
        .sd-piece.sd-set{filter:none;cursor:default;width:100%;height:100%;min-width:0;min-height:0}
        .sd-piece.sd-set svg{animation:sdPop .32s ease}
        @keyframes sdPop{0%{transform:scale(.72)}60%{transform:scale(1.08)}100%{transform:scale(1)}}
        .sd-piece.shake{animation:shake .4s}
        @media (prefers-reduced-motion:reduce){
          .sd-hole.sd-hint{animation:none;filter:drop-shadow(0 0 9px #fff);transform:scale(1.08)}
          .sd-piece.sd-set svg,.sd-piece.shake{animation:none}
        }
      </style>
      <div class="sd-stage">
        <div class="sd-board" id="sdBoard"></div>
        <div class="sd-tray" id="sdTray"></div>
      </div>`;

    // Build holes
    this.holes = holeSpecs.map(spec => {
      const h = document.createElement("div");
      h.className = "sd-hole" + (spec.size === "small" ? " sd-sm" : "");
      h.dataset.shape = spec.shape; h.dataset.size = spec.size;
      h.innerHTML = sdHoleSVG(spec.shape);
      $("sdBoard").appendChild(h);
      return { el: h, shape: spec.shape, size: spec.size, filled: false };
    });

    // Build draggable pieces
    this.pieces = pieceSpecs.map(spec => {
      const p = document.createElement("button");
      p.className = "sd-piece" + (spec.size === "small" ? " sd-sm" : "");
      p.dataset.shape = spec.shape; p.dataset.size = spec.size;
      p.setAttribute("aria-label", sdL(SD_NAME[spec.shape]));
      p.innerHTML = sdPieceSVG(spec.shape);
      makeDraggable(p, (el, ev, info) => { this.armNudge(); this.release(el, ev, info); });
      // any touch on a piece restarts the idle clock — she is engaged, back off
      p.addEventListener("pointerdown", () => this.armNudge());
      $("sdTray").appendChild(p);
      return { el: p, shape: spec.shape, size: spec.size };
    });

    this.remaining = this.pieces.length;
    this.armNudge();
  },

  fits(pieceEl, hole) {
    return pieceEl.dataset.shape === hole.shape && (!this.sized || pieceEl.dataset.size === hole.size);
  },

  // The first empty hole that this piece belongs in (for hints and tests).
  matchHole(pieceEl) {
    return this.holes.find(h => !h.filled && this.fits(pieceEl, h)) || null;
  },

  release(el, ev, info) {
    if (state.busy || el.classList.contains("sd-set")) { info.reset(); return; }
    const c = centerOf(el);
    const hole = this.holes.find(h => inside(c, h.el));
    if (!hole) { info.reset(); return; }               // dropped in open space — no harm, no penalty
    if (hole.filled) {                                  // right idea, that spot is taken
      info.reset();
      speak(sdL({ en: "That one is full! Find another spot.", es: "¡Ese está lleno! Busca otro.", yue: "嗰個滿咗！搵第二個。" }));
      return;
    }
    if (this.fits(el, hole)) this.place(el, hole, ev);
    else { info.reset(); this.miss(el); }
  },

  place(pieceEl, hole, ev) {
    hole.filled = true;
    hole.el.classList.remove("sd-hint");
    pieceEl.classList.add("sd-set");
    pieceEl.style.position = "static"; pieceEl.style.left = pieceEl.style.top = pieceEl.style.zIndex = "";
    hole.el.appendChild(pieceEl);
    sfx.tap(); tone(560, 0, .14, "sine", .14);
    if (ev && typeof ev.clientX === "number") miniStar(ev.clientX, ev.clientY);
    const cc = centerOf(hole.el); floaters(["✨"], cc.x, cc.y, 3);
    this.remaining--;
    speak(this.fitLine(pieceEl.dataset));
    if (this.remaining <= 0) { this.clearNudge(); speak(praise()); roundComplete(); }
    else this.armNudge();
  },

  miss(pieceEl) {
    this.mistakes++;
    sfx.bad(); wiggle(pieceEl);
    // Guided assist: by the 2nd miss the right hole lights up; by the 3rd it also wiggles.
    if (this.mistakes >= 2) this.hintFor(pieceEl);
    if (this.mistakes >= 3) { const h = this.matchHole(pieceEl); if (h) wiggle(h.el); }
    speak(this.missLine(pieceEl.dataset));
    this.armNudge();
  },

  hintFor(pieceEl) {
    this.holes.forEach(h => h.el.classList.remove("sd-hint"));
    const h = this.matchHole(pieceEl);
    if (h) h.el.classList.add("sd-hint");
  },

  // --- Passive-player rescue: if nothing is dragged for a while, light the next hole and
  // say where a piece wants to go, so a child who just watches is never stuck. ---
  armNudge() {
    this.clearNudge();
    this.nudgeId = core.wait(() => this.nudge(), 6000);
  },
  clearNudge() {
    if (this.nudgeId) { clearTimeout(this.nudgeId); this.nudgeId = null; }
  },
  nudge() {
    const piece = this.pieces.find(p => !p.el.classList.contains("sd-set"));
    if (!piece) return;
    this.hintFor(piece.el);
    speak(sdL({
      en: `Can you find the ${SD_NAME[piece.shape].en} hole? Drag it here!`,
      es: `¿Puedes encontrar el hueco del ${SD_NAME[piece.shape].es}? ¡Arrástralo aquí!`,
      yue: `搵唔搵到${SD_NAME[piece.shape].yue}嘅窿呀？拖去呢度！`,
    }));
    this.armNudge();
  },

  fitLine(d) {
    const name = SD_NAME[d.shape];
    if (this.sized) {
      const sz = SD_SIZE[d.size] || SD_SIZE.big;
      return sdL({
        en: `The ${sz.en} ${name.en}! It fits the ${sz.en} hole!`,
        es: `¡El ${name.es} ${sz.es}! ¡Entra en el hueco ${sz.es}!`,
        yue: `${sz.yue}${name.yue}！啱啱好入到${sz.yue}窿！`,
      });
    }
    return sdL({
      en: `A ${name.en}! It fits right in!`,
      es: `¡Un ${name.es}! ¡Entra justo!`,
      yue: `一個${name.yue}！啱啱好入到！`,
    });
  },
  missLine(d) {
    const name = SD_NAME[d.shape];
    return sdL({
      en: `That is a ${name.en}. Find the hole shaped like a ${name.en}!`,
      es: `Eso es un ${name.es}. ¡Busca el hueco con forma de ${name.es}!`,
      yue: `嗰個係${name.yue}。搵個${name.yue}形嘅窿！`,
    });
  },
};

registerGame({
  id: "shapedrop", world: "shape", icon: "🧩",
  name: "Shape Drop", es: "Encaja la Figura", yue: "放形狀",
  lvl: 0, v: 55, cue: "wood", level: shapedropLevel,
});
