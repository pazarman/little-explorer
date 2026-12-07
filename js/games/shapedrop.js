"use strict";
/* LEVEL: Shape Drop (spatial fitting)
   STEM OBJECTIVE · Spatial reasoning · spatial fitting — form (and, at tier 2, size)
   determines fit · age 2–4 · Success = child drags each shape piece into the matching
   cutout hole through trial-and-error, learning that a shape only drops into its own hole.

   No fail states: a wrong hole just bounces back with a gentle word; dropping in empty
   space costs nothing. Three tiers (0 = 3 distinct shapes 1:1, 1 = a duplicated shape
   so she must match more carefully, 2 = two sizes of the same shape so form AND size must
   agree). Guided assist: after a couple of misses the right hole glows; and if she goes
   quiet, the buddy nudges, then gently demonstrates the fit so a passive player is never
   stuck. */

// Inner geometry per shape, drawn in a 0..100 viewBox. $A is swapped for the fill/stroke
// attributes so the same path serves both the solid piece and the dashed cutout hole.
const SHD_GEO = {
  circle:   `<circle cx="50" cy="50" r="40" $A/>`,
  square:   `<rect x="12" y="12" width="76" height="76" rx="13" $A/>`,
  triangle: `<polygon points="50,11 89,84 11,84" $A/>`,
  star:     `<polygon points="50,6 61.8,38.2 95.1,38.2 68.2,58.8 78.5,90.5 50,70.9 21.5,90.5 31.8,58.8 4.9,38.2 38.2,38.2" $A/>`,
  heart:    `<path d="M50,84 C20,62 8,40 24,26 C34,17 48,22 50,34 C52,22 66,17 76,26 C92,40 80,62 50,84 Z" $A/>`
};
const SHD_ORDER = ["circle", "square", "triangle", "star", "heart"];
// Saturated, cheerful fills (art guide: no muddy tones). A shape piece is ONE clear colour.
const SHD_FILLS = ["#ff5d73", "#ffb43d", "#3fb8ff", "#49c96d", "#b069e8", "#ff8ac2"];

const shdPiece = (key, fill) =>
  `<svg viewBox="0 0 100 100" class="shd-svg">${SHD_GEO[key].replace("$A",
    `fill="${fill}" stroke="rgba(0,0,0,.16)" stroke-width="2.5" stroke-linejoin="round"`)}</svg>`;
const shdHole = key =>
  `<svg viewBox="0 0 100 100" class="shd-svg">${SHD_GEO[key].replace("$A",
    `fill="rgba(255,255,255,.26)" stroke="#fff" stroke-width="4" stroke-dasharray="7 6" stroke-linejoin="round"`)}</svg>`;

const SHD_NUDGE_MS = 5200;   // quiet this long → a visible hint
const SHD_HELP_MS  = 2700;   // still quiet → the buddy gently demonstrates one fit

const shapedropLevel = {
  theme: "theme-shapedrop", rounds: 5,
  shapeName(key) { return t("shd_" + key); },
  startRound() {
    this.mistakes = 0;
    this.helping = false;
    this.clearNudge();
    const tier = state.tier;
    this.sizeMatters = tier === 2;

    // Build the set of {key,size} slots for this round.
    let slots;
    if (tier === 0) {
      // 3 maximally distinct shapes, one hole each.
      slots = shuffle(["circle", "square", "triangle"]).map(key => ({ key, size: "md" }));
    } else if (tier === 1) {
      // 4 pieces where one shape appears twice, so she can't just match by elimination.
      const picks = shuffle(SHD_ORDER).slice(0, 3);
      slots = picks.map(key => ({ key, size: "md" }));
      slots.push({ key: rand(picks), size: "md" });
    } else {
      // 2 shapes, each in a big and a small copy: form AND size must agree.
      const picks = shuffle(SHD_ORDER.slice(0, 4)).slice(0, 2);
      slots = [];
      picks.forEach(key => { slots.push({ key, size: "lg" }); slots.push({ key, size: "sm" }); });
    }

    // Same colour for every copy of a shape so colour never becomes the thing she sorts by.
    const fillFor = {};
    SHD_ORDER.forEach((k, i) => { fillFor[k] = SHD_FILLS[i % SHD_FILLS.length]; });

    setInstruction("🔷 " + t("shd_show"),
      this.sizeMatters ? t("shd_say2") : t("shd_say"));

    const holesHtml = shuffle(slots).map(s =>
      `<div class="shd-hole shd-${s.size}" data-key="${s.key}" data-size="${s.size}">${shdHole(s.key)}</div>`
    ).join("");

    $("playArea").innerHTML =
      scene.html("meadow", { seed: 61 + state.round * 5, layers: ["canopy", "far", "drift", "mid", "motes", "frame"] }) +
      `<div class="shd-stage">
         <div class="shd-board" id="shdBoard">${holesHtml}</div>
         <div class="shd-tray" id="shdTray"></div>
       </div>`;

    this.holes = [...$("shdBoard").querySelectorAll(".shd-hole")];
    this.remaining = slots.length;
    this.pieces = [];
    shuffle(slots).forEach(s => {
      const b = document.createElement("button");
      b.className = "shd-piece shd-" + s.size;
      b.dataset.key = s.key; b.dataset.size = s.size;
      b.innerHTML = shdPiece(s.key, fillFor[s.key]);
      makeDraggable(b, (el, ev, info) => this.release(el, ev, info));
      $("shdTray").appendChild(b);
      this.pieces.push(b);
    });

    this.armNudge(SHD_NUDGE_MS);
  },

  release(el, ev, info) {
    if (state.busy) { info.reset(); return; }
    const key = el.dataset.key, size = el.dataset.size;
    // A tap (no real drag) just names the shape — a free, no-penalty reminder.
    if (!info.moved) {
      info.reset();
      speak(this.shapeName(key));
      return;
    }
    const c = centerOf(el);
    const over = this.holes.find(h => inside(c, h));
    if (!over || over.classList.contains("shd-filled")) { info.reset(); return; }

    const ok = over.dataset.key === key && (!this.sizeMatters || over.dataset.size === size);
    if (ok) {
      this.placeInto(el, over, ev);
      speak(t("shd_fit", { shape: this.shapeName(key) }));
      this.resetNudge();
      if (this.remaining <= 0) { this.clearNudge(); speak(praise(), { queue: true }); roundComplete(); }
    } else {
      this.mistakes++;
      info.reset(); sfx.bad(); wiggle(el);
      const target = this.matchHole(key, size);
      if (this.mistakes === 2 && target) target.classList.add("hint-highlight");
      else if (this.mistakes >= 3 && target) { target.classList.add("hint-highlight"); wiggle(target); }
      speak(t("shd_try", { shape: this.shapeName(key) }));
    }
  },

  matchHole(key, size) {
    return this.holes.find(h => !h.classList.contains("shd-filled") &&
      h.dataset.key === key && (!this.sizeMatters || h.dataset.size === size));
  },

  placeInto(el, hole, ev) {
    el.classList.add("on-plate");
    el.style.position = "static"; el.style.left = el.style.top = el.style.zIndex = "";
    hole.appendChild(el);
    hole.classList.add("shd-filled");
    this.holes.forEach(h => h.classList.remove("hint-highlight"));
    sfx.tap(); tone(560, 0, .14, "sine", .15);
    if (ev) miniStar(ev.clientX, ev.clientY);
    const cc = centerOf(hole); floaters(["✨"], cc.x, cc.y, 3);
    this.remaining--;
  },

  /* ----- inactivity assist: nudge, then gently demonstrate so she's never stuck ----- */
  armNudge(ms) { this.clearNudge(); this.nid = core.wait(() => this.nudge(), ms); },
  clearNudge() { if (this.nid) { clearTimeout(this.nid); core.timers.delete(this.nid); this.nid = null; } },
  resetNudge() { this.helping = false; this.armNudge(SHD_NUDGE_MS); },
  nudge() {
    if (state.busy) { this.armNudge(SHD_HELP_MS); return; }
    if (this.remaining <= 0) return;
    const piece = this.pieces.find(p => !p.classList.contains("on-plate"));
    if (!piece) return;
    const key = piece.dataset.key, size = piece.dataset.size;
    const hole = this.matchHole(key, size);
    if (!hole) return;
    if (!this.helping) {
      // First: a visible hint, and a beat to let her do it herself.
      this.helping = true;
      hole.classList.add("hint-highlight"); wiggle(piece);
      speak(t("shd_hint", { shape: this.shapeName(key) }));
      this.armNudge(SHD_HELP_MS);
    } else {
      // Still quiet: show the fit for her. No fail, just help.
      this.placeInto(piece, hole, null);
      speak(t("shd_help", { shape: this.shapeName(key) }));
      if (this.remaining <= 0) { this.clearNudge(); speak(praise(), { queue: true }); roundComplete(); }
      else this.armNudge(SHD_HELP_MS);
    }
  }
};

registerGame({
  id: "shapedrop", world: "shape", icon: "🔷",
  name: "Shape Drop", es: "Encaja Formas", yue: "放形狀",
  lvl: 1, v: 55, cue: "wood", level: shapedropLevel
});
