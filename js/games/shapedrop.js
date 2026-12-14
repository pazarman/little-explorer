"use strict";
// Spatial reasoning · spatial fitting — place shape pieces into matching cutout holes · age 2-4
// STEM objective: spatial fitting (form, and at tier 2 also size, determines fit). The classic
// shape-sorter-toy skill — choosing a piece and discovering through trial whether it belongs in a
// hole — learned by actively dragging, snapping, and getting a forgiving nudge, never a fail.
// Success = child drags every shape piece into the cutout it matches; the piece "clicks" home and
// the voice names the shape ("A circle! It fits!"). No fail state, big targets, auto-assist by ~3rd miss.

// A friendly face shared by every shape piece, so the whole cast feels awake (eyes-with-a-highlight,
// rosy cheeks). cy shifts a little per shape so the face sits inside the silhouette.
const SD_FACE = (cy = 50) => `
  <circle cx="40" cy="${cy}" r="6.2" fill="#fff"/><circle cx="60" cy="${cy}" r="6.2" fill="#fff"/>
  <circle cx="41" cy="${cy + 1}" r="3.2" fill="#2b2140"/><circle cx="61" cy="${cy + 1}" r="3.2" fill="#2b2140"/>
  <circle cx="39.6" cy="${cy - 1}" r="1.3" fill="#fff"/><circle cx="59.6" cy="${cy - 1}" r="1.3" fill="#fff"/>
  <circle cx="31" cy="${cy + 8}" r="4.4" fill="#ff7fb6" opacity=".5"/>
  <circle cx="69" cy="${cy + 8}" r="4.4" fill="#ff7fb6" opacity=".5"/>
  <path d="M43 ${cy + 9} Q50 ${cy + 15} 57 ${cy + 9}" fill="none" stroke="#2b2140" stroke-width="2.6" stroke-linecap="round"/>`;

// Each shape: a chunky rounded silhouette path on a 100x100 viewBox, a face offset, a saturated
// fill (+ lighter sheen), and its name in all three languages. `d` is reused for the piece, the
// cutout hole and the snap silhouette, so a piece and its hole are guaranteed the same form.
const SD_SHAPES = {
  circle:   { d: "M50 11 A39 39 0 1 1 49.99 11 Z", faceY: 48, fill: "#ff6f91", light: "#ffa9bd",
              name: { en: "circle",   es: "círculo",    yue: "圓形" } },
  square:   { d: "M20 20 H80 Q84 20 84 24 V76 Q84 80 80 80 H24 Q20 80 20 76 V24 Q20 20 24 20 Z", faceY: 46, fill: "#4fb0e6", light: "#9bd6f2",
              name: { en: "square",   es: "cuadrado",   yue: "正方形" } },
  triangle: { d: "M50 15 L84 76 Q86 82 80 82 H20 Q14 82 16 76 Z", faceY: 58, fill: "#ffc24b", light: "#ffdd8f",
              name: { en: "triangle", es: "triángulo",  yue: "三角形" } },
  star:     { d: "M50 12 L61 38 L89 40 L67 59 L74 87 L50 71 L26 87 L33 59 L11 40 L39 38 Z", faceY: 50, fill: "#8a6fe0", light: "#bdacf0",
              name: { en: "star",     es: "estrella",   yue: "星星" } },
  heart:    { d: "M50 84 C18 60 14 32 32 24 C44 19 50 30 50 34 C50 30 56 19 68 24 C86 32 82 60 50 84 Z", faceY: 44, fill: "#f2795c", light: "#ffb49e",
              name: { en: "heart",    es: "corazón",    yue: "心形" } }
};

const sdL = obj => obj[curLang()] || obj.en;
const SD_TXT = {
  show0: { en: "🧩 Drag each shape into the hole that fits!", es: "🧩 ¡Arrastra cada figura al hueco que le toca!", yue: "🧩 將每個形狀拖入啱嘅窿度！" },
  show2: { en: "🧩 Match the shape AND the size!", es: "🧩 ¡Haz coincidir la figura Y el tamaño!", yue: "🧩 形狀同大細都要啱！" },
  say0:  { en: "Drag each shape to the hole shaped just like it.",
           es: "Arrastra cada figura al hueco con su misma forma.",
           yue: "將每個形狀拖去同佢一樣嘅窿度。" },
  say2:  { en: "Now the size matters too — the big shape needs the big hole!",
           es: "Ahora también importa el tamaño — ¡la figura grande va en el hueco grande!",
           yue: "宜家大細都重要——大形狀入大窿呀！" },
  fit:   { en: "A {s}! It fits!",            es: "¡Un {s}! ¡Encaja!",            yue: "{s}！啱晒！" },
  fitHe: { en: "A {s}! It fit right in!",    es: "¡Un {s}! ¡Entró justo!",       yue: "{s}！啱啱好入到！" },
  miss:  { en: "Hmm — that hole is a different shape. Try another one!",
           es: "Mmm — ese hueco es de otra figura. ¡Prueba otro!",
           yue: "咦——嗰個窿係第二個形狀。試吓第二個！" },
  missSz:{ en: "Close! Look for the hole that's the same SIZE too.",
           es: "¡Casi! Busca el hueco del mismo TAMAÑO también.",
           yue: "就快喇！搵吓同樣大細嘅窿。" },
  hint:  { en: "This hole is a {s} — find the {s}!", es: "Este hueco es un {s} — ¡busca el {s}!", yue: "呢個窿係{s}——搵個{s}！" },
  win:   { en: "You filled them all! Every shape found its home!",
           es: "¡Los llenaste todos! ¡Cada figura encontró su lugar!",
           yue: "你全部填晒喇！每個形狀都搵到屋企！" }
};

// One inner-SVG for a filled, smiling piece.
function sdPieceSVG(shape) {
  const s = SD_SHAPES[shape];
  return `<svg viewBox="0 0 100 100" width="100%" height="100%">
    <path d="${s.d}" fill="${s.fill}"/>
    <path d="${s.d}" fill="${s.light}" opacity=".45" transform="translate(0 -4) scale(1 .5)" transform-origin="50 40"/>
    ${SD_FACE(s.faceY)}
  </svg>`;
}
// The cutout: a dark recessed silhouette with a dashed rim, so it clearly reads as "a {shape}-shaped hole".
function sdHoleSVG(shape) {
  const s = SD_SHAPES[shape];
  return `<svg viewBox="0 0 100 100" width="100%" height="100%">
    <path d="${s.d}" fill="rgba(40,30,55,.26)"/>
    <path d="${s.d}" fill="none" stroke="#fff" stroke-width="3.5" stroke-dasharray="7 6" stroke-linejoin="round" opacity=".85"/>
  </svg>`;
}

const shapedropLevel = {
  theme: "theme-shapedrop", rounds: 4,

  startRound() {
    this.cleanup();
    this.done = false;
    this.reduced = reducedMotion();
    this.misses = 0;
    this.placed = 0;
    this.drag = null;                 // the piece currently in hand

    const board = this.buildBoard();  // { pieces:[{id,shape,size,key}], holes:[...same keys, shuffled] }
    this.pieces = board.pieces;
    this.holes = board.holes;

    setInstruction(sdL(state.tier === 2 ? SD_TXT.show2 : SD_TXT.show0),
                   sdL(state.tier === 2 ? SD_TXT.say2 : SD_TXT.say0));

    const sizePx = sz => sz === "sm" ? "clamp(48px,12.5vmin,92px)" : sz === "lg" ? "clamp(64px,19vmin,138px)" : "clamp(56px,16vmin,116px)";

    const holesHTML = this.holes.map(h =>
      `<div class="sd-hole" data-key="${h.key}" style="width:${sizePx(h.size)};height:${sizePx(h.size)}">${sdHoleSVG(h.shape)}</div>`
    ).join("");
    const trayHTML = this.pieces.map(p =>
      `<div class="sd-slot" data-id="${p.id}" style="width:${sizePx(p.size)};height:${sizePx(p.size)}">
         <button class="sd-piece" data-id="${p.id}" data-key="${p.key}" aria-label="${sdL(SD_SHAPES[p.shape].name)}">${sdPieceSVG(p.shape)}</button>
       </div>`).join("");

    $("playArea").innerHTML =
      scene.html("cozy", { seed: 14 + state.round * 6, layers: ["canopy", "far", "drift", "motes", "frame"] }) +
      `<style>
        .sd-stage{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:space-between;
                  padding:7% 4% 5%;z-index:5;touch-action:none;-webkit-user-select:none;user-select:none}
        .sd-board{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:clamp(10px,3.5vmin,34px);
                  background:rgba(255,255,255,.34);border-radius:26px;padding:clamp(10px,3vmin,26px);
                  box-shadow:inset 0 0 0 4px rgba(255,255,255,.5),0 6px 14px rgba(90,60,30,.18)}
        .sd-hole{display:flex;align-items:center;justify-content:center;border-radius:14px;transition:box-shadow .2s,transform .2s}
        .sd-hole.sd-hint{box-shadow:0 0 0 5px #ffd54f,0 0 18px rgba(255,213,79,.85);border-radius:18px}
        .sd-hole.sd-near{transform:scale(1.07)}
        .sd-hole.sd-filled{box-shadow:none}
        .sd-tray{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:clamp(10px,4vmin,40px)}
        .sd-slot{position:relative;display:flex;align-items:center;justify-content:center}
        .sd-piece{position:absolute;inset:0;border:none;background:none;padding:0;cursor:grab;
                  filter:drop-shadow(0 5px 6px rgba(70,40,20,.3));touch-action:none}
        .sd-piece:active{cursor:grabbing}
        .sd-piece.sd-lift{transition:none;z-index:70}
        .sd-piece.sd-bob{animation:sdBob 2.6s ease-in-out infinite}
        @keyframes sdBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
        .sd-piece.sd-home{position:absolute;inset:0}
        .sd-piece.sd-pop{animation:sdPop .45s ease}
        @keyframes sdPop{0%{transform:scale(.72)}55%{transform:scale(1.12)}100%{transform:scale(1)}}
        .sd-piece.sd-return{transition:left .3s ease,top .3s ease}
        .sd-piece.sd-wrong{animation:sdWrong .4s ease}
        @keyframes sdWrong{0%,100%{transform:translateX(0)}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
      </style>
      <div class="sd-stage" id="sdStage">
        <div class="sd-board" id="sdBoard">${holesHTML}</div>
        <div class="sd-tray" id="sdTray">${trayHTML}</div>
      </div>`;

    this._stage = $("sdStage");
    // hole elements as a list; each is marked data-taken when a piece seats in it
    this._holeList = Array.from(this._stage.querySelectorAll(".sd-hole"));

    this._pieceEls = {};
    this.pieces.forEach(p => {
      const el = this._stage.querySelector(`.sd-piece[data-id="${p.id}"]`);
      this._pieceEls[p.id] = el;
      if (!this.reduced) el.classList.add("sd-bob");
      el.addEventListener("pointerdown", ev => this.grab(p, ev));
    });
    this._move = ev => this.move(ev);
    this._up = ev => this.drop(ev);
    window.addEventListener("pointermove", this._move);
    window.addEventListener("pointerup", this._up);
    window.addEventListener("pointercancel", this._up);

    // Assist ladder: a gentle hole-glow if she stalls, then auto-seat a piece so a passive
    // player is never stranded on a screen with nothing happening.
    this.hintT = core.wait(() => this.showHint(), 5200);
    this.autoT = core.wait(() => this.autoPlace(), 9500);
  },

  buildBoard() {
    let defs;
    if (state.tier === 2) {
      // form AND size: two shapes, each in a big and a small copy — the big piece fits only the big hole.
      const two = shuffle(Object.keys(SD_SHAPES)).slice(0, 2);
      defs = [];
      two.forEach(sh => { defs.push({ shape: sh, size: "lg" }); defs.push({ shape: sh, size: "sm" }); });
    } else if (state.tier === 1) {
      defs = shuffle(Object.keys(SD_SHAPES)).slice(0, 4).map(sh => ({ shape: sh, size: "md" }));
    } else {
      // tier 0: three maximally distinct shapes, one obvious hole each.
      defs = shuffle(["circle", "square", "triangle"]).map(sh => ({ shape: sh, size: "md" }));
    }
    const pieces = shuffle(defs).map((d, i) => ({ id: i, shape: d.shape, size: d.size, key: d.shape + "-" + d.size }));
    // holes carry the same keys but are laid out in their own shuffled order
    const holes = shuffle(pieces.map(p => ({ id: p.id, shape: p.shape, size: p.size, key: p.key })));
    return { pieces, holes };
  },

  grab(p, ev) {
    if (this.done || state.busy) return;
    const el = this._pieceEls[p.id];
    if (!el || el.dataset.seated) return;
    ev.preventDefault();
    try { el.setPointerCapture(ev.pointerId); } catch (_) {}
    // real engagement — hold off the passive-rescue timers
    this.clearTimers();
    el.classList.remove("sd-bob", "sd-return");
    el.classList.add("sd-lift");
    const r = el.getBoundingClientRect();
    el.style.position = "fixed";
    el.style.width = r.width + "px"; el.style.height = r.height + "px";
    el.style.left = r.left + "px"; el.style.top = r.top + "px";
    el.style.margin = "0";
    this.drag = { p, el, dx: ev.clientX - r.left, dy: ev.clientY - r.top, w: r.width, h: r.height };
  },

  move(ev) {
    if (!this.drag) return;
    ev.preventDefault();
    const { el, dx, dy } = this.drag;
    el.style.left = (ev.clientX - dx) + "px";
    el.style.top = (ev.clientY - dy) + "px";
    // live preview: highlight the hole the piece is hovering
    const near = this.holeUnder(ev.clientX, ev.clientY);
    this._holeList.forEach(h => h.classList.toggle("sd-near", h === near && !h.dataset.taken));
  },

  drop(ev) {
    if (!this.drag) return;
    const { p, el } = this.drag;
    this.drag = null;
    this._holeList.forEach(h => h.classList.remove("sd-near"));
    const cx = (parseFloat(el.style.left) + el.offsetWidth / 2);
    const cy = (parseFloat(el.style.top) + el.offsetHeight / 2);
    const hole = this.holeUnder(cx, cy);
    if (hole && !hole.dataset.taken && hole.dataset.key === p.key) return this.seat(p, el, hole);
    if (hole && !hole.dataset.taken) return this.wrong(p, el, hole);
    // released over empty space (or an already-filled hole) — no penalty, just float home
    this.returnPiece(el);
    this.rearmTimers();
  },

  // the empty hole whose centre is nearest the point, within a generous snap radius
  holeUnder(x, y) {
    let best = null, bestD = Infinity;
    this._holeList.forEach(h => {
      if (h.dataset.taken) return;
      const r = h.getBoundingClientRect();
      const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
      const radius = Math.max(r.width, r.height) * 0.78;   // forgiving for small fingers
      if (d < radius && d < bestD) { bestD = d; best = h; }
    });
    return best;
  },

  seat(p, el, hole) {
    el.dataset.seated = "1";
    hole.dataset.taken = "1";
    hole.classList.add("sd-filled");
    // drop the piece into the hole, filling it
    el.classList.remove("sd-lift", "sd-return");
    el.style.cssText = "";
    el.classList.add("sd-home");
    if (!this.reduced) el.classList.add("sd-pop");
    hole.innerHTML = "";
    hole.appendChild(el);
    playCue(state.level);            // the game's signature cue (a warm wooden "fits!" tock)
    const c = centerOf(hole); miniStar(c.x, c.y);
    speak(sdL(SD_TXT.fit).replace(/\{s\}/g, sdL(SD_SHAPES[p.shape].name)));
    this.placed++;
    if (this.placed >= this.pieces.length) this.win();
    else this.rearmTimers();
  },

  wrong(p, el, hole) {
    this.misses++;
    sfx.bad();                       // gentle wooden "tock"; also nudges the perf model down
    el.classList.add("sd-wrong");
    core.wait(() => el.classList.remove("sd-wrong"), 420);
    speak(sdL(state.tier === 2 && hole.dataset.key.split("-")[0] === p.key.split("-")[0] ? SD_TXT.missSz : SD_TXT.miss));
    this.returnPiece(el);
    if (this.misses >= 2) this.showHint();
    if (this.misses >= 3) { core.wait(() => this.autoPlace(), 900); return; }
    this.rearmTimers();
  },

  // float the lifted piece back to its tray slot
  returnPiece(el) {
    const slot = this._stage.querySelector(`.sd-slot[data-id="${el.dataset.id}"]`);
    if (!slot) { el.style.cssText = ""; return; }
    const r = slot.getBoundingClientRect();
    if (this.reduced) { el.style.cssText = ""; return; }
    el.classList.add("sd-return");
    el.style.left = r.left + "px"; el.style.top = r.top + "px";
    core.wait(() => {
      el.classList.remove("sd-return", "sd-lift");
      el.style.cssText = "";
      if (!this.done) el.classList.add("sd-bob");
    }, 320);
  },

  showHint() {
    const next = this.pieces.find(p => !this._pieceEls[p.id].dataset.seated);
    if (!next) return;
    const hole = this._holeList.find(h => !h.dataset.taken && h.dataset.key === next.key);
    if (hole) hole.classList.add("sd-hint");
    speak(sdL(SD_TXT.hint).replace(/\{s\}/g, sdL(SD_SHAPES[next.shape].name)));
  },

  // passive rescue: glide the next unplaced piece into its hole so progress never stalls
  autoPlace() {
    if (this.done || this.drag) return;
    const next = this.pieces.find(p => !this._pieceEls[p.id].dataset.seated);
    if (!next) return;
    const el = this._pieceEls[next.id];
    const hole = this._holeList.find(h => !h.dataset.taken && h.dataset.key === next.key);
    if (!hole) return;
    hole.classList.remove("sd-hint");
    this.seat(next, el, hole);
  },

  win() {
    if (this.done) return;
    this.done = true;
    this.cleanupInput();
    this.clearTimers();
    const r = $("sdBoard").getBoundingClientRect();
    floaters(["✨", "🧩", "⭐", "🎉"], r.left + r.width / 2, r.top + r.height / 2, 6);
    speak(sdL(SD_TXT.win) + " " + praise());
    roundComplete();
  },

  clearTimers() {
    if (this.hintT) { clearTimeout(this.hintT); this.hintT = null; }
    if (this.autoT) { clearTimeout(this.autoT); this.autoT = null; }
  },
  rearmTimers() {
    this.clearTimers();
    if (this.done) return;
    this.hintT = core.wait(() => this.showHint(), 5200);
    this.autoT = core.wait(() => this.autoPlace(), 9500);
  },

  cleanupInput() {
    if (this._move) { window.removeEventListener("pointermove", this._move); this._move = null; }
    if (this._up) {
      window.removeEventListener("pointerup", this._up);
      window.removeEventListener("pointercancel", this._up);
      this._up = null;
    }
  },

  cleanup() {
    this.clearTimers();
    this.cleanupInput();
    this.drag = null;
    this._stage = null; this._pieceEls = null; this._holeList = null;
  }
};

registerGame({
  id: "shapedrop", world: "shape", icon: "🧩", name: "Shape Drop", es: "Encaja la Figura", yue: "放形狀",
  lvl: 0, v: 55, cue: "wood", level: shapedropLevel
});
