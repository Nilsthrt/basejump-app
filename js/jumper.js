// Le bonhomme des pages de lettres : debout au point de saut, en chute quand on fait défiler,
// puis sous voile, et enfin posé en courant à côté du dernier saut.
const poses = {
  stand: `<path d="M55 55 60 76 63 95H57" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M54 30 61 43 57 54" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><rect x="56" y="24" width="13" height="27" rx="5" fill="var(--suit)"/><path d="M51 30 53 52" fill="none" stroke="currentColor" stroke-width="17" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 55 46 76 49 95H43" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M49 30 43 44 45 57" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="48" cy="12" r="10" fill="currentColor"/><path d="M38.5 11.5H47V16H39.5z" fill="var(--visor)"/>`,
  fall: `<path d="M8 8V-14" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M30 -4V-42" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M53 4V-22" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M75 2V-52" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M98 6V-18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M40 32 48 17 38 7" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M72 36 88 32 99 15" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="43" y="17" width="27" height="13" rx="5" fill="var(--suit)" transform="rotate(6 56 24)"/><path d="M40 33Q56 42 72 36" fill="none" stroke="currentColor" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/><path d="M72 37 87 46 103 34" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M39 35 29 49 14 44" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="27" r="10" fill="currentColor"/><path d="M14.800 27.500 22 31 24 26.500 15.500 23.500z" fill="var(--visor)"/>`,
  sail: `<path d="M-7 134-18 124-13 109" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 134 18 124 13 109" fill="none" stroke="currentColor" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M-5 160-8 181-7 199" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 160 8 181 9 199" fill="none" stroke="currentColor" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><rect x="-10" y="127" width="20" height="35" rx="8" fill="currentColor"/><path d="M-6 130-5 150M6 130 5 150M-6 150H6" fill="none" stroke="var(--suit)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="0" cy="116" r="10" fill="currentColor"/><rect x="-6.500" y="113.500" width="13" height="5" rx="2.500" fill="var(--visor)"/>`,
};

const SIZE = 0.377;
const TOP = 232;       // haut du dessin dans ses propres unités
const OPEN = 0.6;      // la voile s'ouvre
const TOUCH = 0.985;   // il touche le sol
const RUN = 70;        // distance courue
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = v => Math.min(1, Math.max(0, v));
const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const mix = (a, b, t) => a + (b - a) * t;
const n1 = v => v.toFixed(1);

const sway = (angle, seconds, x, y) => calm.matches ? "" :
  `<animateTransform attributeName="transform" type="rotate" values="${-angle} ${x} ${y};${angle} ${x} ${y};${-angle} ${x} ${y}" keyTimes="0;.5;1" calcMode="spline" keySplines=".4 0 .6 1;.4 0 .6 1" dur="${seconds}s" repeatCount="indefinite"/>`;

const at = p => `${n1(p[0])} ${n1(p[1])}`;

// Voile de face, depuis les épaules (0,0) : sept caissons.
function front() {
  const point = (r, i) => { const a = (-40 + 80 * i / 7) * Math.PI / 180; return [r * Math.sin(a), 16 - r * Math.cos(a)]; };
  const bend = (r, i, j, lift) => { const p = point(r, i), q = point(r, j); return `Q${n1((p[0] + q[0]) / 2)} ${n1((p[1] + q[1]) / 2 - lift)} ${at(q)}`; };
  let out = "";
  for (let i = 0; i < 8; i++) out += `<path d="M${at(point(121, i))}L${i < 4 ? -6 : 6} 0" stroke="currentColor" stroke-width="1.6"/>`;
  for (let i = 0; i < 7; i++) out += `<path d="M${at(point(121, i))}L${at(point(147, i))}${bend(147, i, i + 1, 12)}L${at(point(121, i + 1))}${bend(121, i + 1, i, 5)}z" fill="${i % 2 ? "var(--suit)" : "currentColor"}" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/>`;
  return out;
}

// Voile de profil : une aile, bord d'attaque à gauche (sens de la marche), bord de fuite à droite.
// `down` va de 0 (en vol) à 1 (affalée derrière lui).
const THICK = [9, 20, 24, 22.5, 18, 11, 2.5];
const HEAP = [9, 24, 15, 27, 16, 22, 7];
function profile(down, ground) {
  const fall = smooth(down / 0.62), heap = smooth((down - 0.42) / 0.58);
  const angle = (-6 + 92 * fall) * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
  const turn = ([x, y]) => [x * cos - y * sin, Math.min(ground, x * sin + y * cos)];
  const top = [], low = [];
  for (let i = 0; i < 7; i++) {
    const s = i / 6, x = mix(-52, 46, s), y = -112 - 5 * Math.sin(Math.PI * s), gx = mix(146, 58, s);
    const a = turn([x + (i ? 0 : 1), y - THICK[i]]), b = turn([x + (i ? 0 : 7), y + (i ? 0 : 1)]);
    top.push([mix(a[0], gx + 3, heap), mix(a[1], ground - HEAP[i], heap)]);
    low.push([mix(b[0], gx, heap), mix(b[1], ground, heap)]);
  }
  // Courbe souple passant par tous les points.
  const curve = pts => pts.slice(1).map((q, i) => {
    const o = pts[i - 1] ?? pts[i], p = pts[i], r = pts[i + 2] ?? q;
    return `C${at([p[0] + (q[0] - o[0]) / 6, p[1] + (q[1] - o[1]) / 6])} ${at([q[0] - (r[0] - p[0]) / 6, q[1] - (r[1] - p[1]) / 6])} ${at(q)}`;
  }).join("");
  const band = (k0, k1) => {
    const pick = k => low.map((p, i) => [mix(p[0], top[i][0], k), mix(p[1], top[i][1], k)]);
    return `M${at(pick(k1)[0])}${curve(pick(k1))}L${at(pick(k0)[6])}${curve(pick(k0).reverse())}z`;
  };
  let out = `<path d="${[1, 2, 4, 5].map(i => `M${at(low[i])}L3 0`).join("")}M${at(low[6])}L3 0" fill="none" stroke="currentColor" stroke-width="1.6"/>`;
  out += `<path d="${band(0, 1)}" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>`;
  out += `<path d="${band(0.3, 0.62)}" fill="var(--suit)" opacity="${n1(1 - heap)}"/>`;
  // Au sol, le tissu en tas laisse voir les autres caissons.
  if (heap > 0.05) for (const i of [1, 3, 5])
    out += `<path d="M${at(low[i])}L${at(top[i])}L${at(top[i + 1] ?? top[i])}L${at(low[i + 1] ?? low[i])}z" fill="var(--suit)" opacity="${n1(heap)}"/>`;
  return out;
}

// La course, de profil vers la gauche. `stride` avance avec la distance, `effort` retombe à l'arrêt.
function runner(stride, effort, hang = 0) {
  const line = (points, width) => `<path d="M${points.map(p => p.map(n1).join(" ")).join("L")}" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const step = ([x, y], length, angle) => [x - length * Math.sin(angle), y + length * Math.cos(angle)];
  const leg = phase => {
    const thigh = 0.85 * Math.sin(phase) * effort + 0.12 + hang * (0.2 + 0.16 * Math.sin(phase + 1)), knee = step([53, 55], 21, thigh);
    const foot = step(knee, 21, thigh - (0.25 + 1.1 * Math.max(0, Math.cos(phase))) * effort - 0.12);
    return line([[53, 55], knee, foot, [foot[0] - 5, foot[1]]], 9.5);
  };
  const arm = phase => {
    if (hang) return line([[51, 31], [mix(45, 41, hang), 24], [mix(46, 41, hang), 10]], 7);
    const upper = 0.9 * Math.sin(phase) * effort + 0.1, elbow = step([51, 31], 14, upper);
    return line([[51, 31], elbow, step(elbow, 13, upper + 0.2 + 1.2 * effort)], 7);
  };
  return `<g transform="rotate(${n1(-9 * effort)} 53 95)">${arm(stride)}${leg(stride + Math.PI)}
    <rect x="56" y="24" width="11" height="25" rx="5" fill="var(--suit)"/>${line([[51, 30], [53, 52]], 17)}${leg(stride)}${arm(stride + Math.PI)}
    <circle cx="48" cy="12" r="10" fill="currentColor"/><path d="M38.5 11.5H47V16H39.5z" fill="var(--visor)"/></g>`;
}

// `scroller` absent : page sans saut, il reste debout.
export function addJumper(art, spot, scroller) {
  const root = document.createElementNS("http://www.w3.org/2000/svg", "g");
  root.setAttribute("class", "jumper");
  root.style.cssText = `color:${spot.body};--suit:${spot.suit};--visor:${spot.visor}`;
  // Chaque pose est centrée sur le buste, pour passer de l'une à l'autre sans saccade.
  root.innerHTML = `<path class="floor" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0"/>
    <g class="man">
      <g data-pose="stand"><g transform="translate(-52 -55)">${poses.stand}</g></g>
      <g data-pose="fall"><g>${sway(3, 2.4, 0, 0)}<g transform="translate(-58 -32)">${poses.fall}</g></g></g>
      <g data-pose="sail"><g>${sway(3.5, 5, 0, -140)}<g transform="translate(0 -16)"><g class="wing">${front()}</g></g><g transform="translate(0 -150)">${poses.sail}</g></g></g>
      <g data-pose="run"><g transform="translate(1 -23)" class="drape"></g><g transform="translate(-52 -55)" class="legs"></g></g>
    </g>`;
  art.append(root);
  const $ = selector => root.querySelector(selector);
  const man = $(".man"), floor = $(".floor"), sailWing = $(".wing"), drape = $(".drape"), legs = $(".legs");
  const pose = Object.fromEntries([...man.children].map(g => [g.dataset.pose, g]));
  const flip = spot.right ? -1 : 1;
  const start = { x: spot.x, y: spot.y - 42 * SIZE };
  const last = scroller?.querySelector("li:last-child b");
  const alone = scroller?.querySelectorAll("li").length === 1;
  let opened = 0, landed = 0, frame = 0, before = 0;

  function draw(now) {
    frame = 0;
    const box = art.getBoundingClientRect();
    if (!box.width) return;
    const passed = before ? Math.min(40, now - before) : 16;
    before = 0;
    const range = scroller ? scroller.scrollHeight - scroller.clientHeight : 0;
    const p = range > 0 ? clamp(scroller.scrollTop / range) : 0;
    const keepGoing = () => { before = now; request(); };

    // La course se joue seule une fois au sol, et se rembobine si on remonte.
    const grounded = p >= TOUCH;
    if (calm.matches) landed = grounded ? 1 : 0;
    else if (grounded && landed < 1) { landed = Math.min(1, landed + passed / 1900); keepGoing(); }
    else if (!grounded && landed > 0) { landed = Math.max(0, landed - passed / 450); keepGoing(); }

    let x = start.x, y = start.y, name = "stand", squeeze = 1, sailing = false;
    if (p >= 0.015) {
      // Arrivée : à droite du dernier numéro, les pieds sur la ligne du texte.
      const scale = Math.max(box.width / 390, box.height / 612), text = last.getBoundingClientRect();
      // Un saut unique reste collé en bas de l'écran : il est déjà à sa place.
      const toEnd = alone ? 0 : scroller.scrollTop - range;
      const goal = { x: (text.right - box.left - box.width / 2) / scale + 195 + 21, feet: (text.bottom + toEnd - box.top) / scale + TOP - 6 };
      const touch = { x: goal.x + RUN, y: goal.feet - 45 * SIZE };
      const height = start.y + (touch.y - start.y) * 0.56;
      if (landed > 0) {
        name = "run";
        const u = clamp(landed / 0.72), gone = 1 - (1 - u) ** 2;
        x = touch.x - RUN * gone;
        y = goal.feet - 45 * SIZE;
        const down = clamp((landed - 0.08) / 0.8);
        drape.innerHTML = profile(down, 68);
        drape.setAttribute("transform", "translate(1 -23)");
        legs.innerHTML = runner(gone * 17, 1 - smooth((u - 0.6) / 0.4));
        floor.setAttribute("d", `M${n1(goal.x - 9)} ${n1(goal.feet + 1.5)}H${n1(goal.x + 72)}`);
      } else if (p < OPEN) {
        name = "fall";
        const f = p / OPEN, aside = clamp(f / 0.25);
        x = mix(start.x, spot.lane, aside * (2 - aside)) + ((spot.end ?? spot.lane) - spot.lane) * clamp((f - 0.25) / 0.75);
        y = mix(start.y, height, f);
      } else {
        name = "sail";
        sailing = true;
        const g = (p - OPEN) / (TOUCH - OPEN);
        x = mix(spot.end ?? spot.lane, touch.x, smooth(g));
        y = mix(height, touch.y, g);
        // Il pivote vers le numéro : la voile passe de face à profil.
        const heading = smooth((g - 0.08) / 0.3) * Math.PI / 2;
        squeeze = Math.max(0.05, Math.cos(heading));
        if (heading > 0.9) {
          name = "run";
          drape.innerHTML = profile(0, 68);
          drape.setAttribute("transform", `translate(1 -23) scale(${Math.sin(heading).toFixed(3)} 1)`);
          legs.innerHTML = runner(0.6, 0, 1);
        }
      }
    }
    floor.setAttribute("opacity", n1(smooth(landed * 4)));
    for (const key in pose) pose[key].setAttribute("opacity", key === name ? 1 : 0);
    const turn = name === "stand" || name === "fall" ? flip : 1;
    man.setAttribute("transform", `translate(${n1(x)} ${n1(y)}) scale(${SIZE * turn} ${SIZE})`);
    // Devant une partie sombre du décor, ses deux couleurs s'échangent.
    const dark = spot.shade && name !== "stand" && x > spot.shade[0] && x < spot.shade[1];
    root.style.color = dark ? spot.suit : spot.body;
    root.style.setProperty("--suit", dark ? spot.body : spot.suit);
    root.style.setProperty("--visor", dark ? spot.body : spot.visor);

    // Ouverture douce de la voile.
    if (name === "run") opened = 1;
    else if (!sailing) opened = 0;
    else if (calm.matches) opened = 1;
    else if (opened < 1) { opened = Math.min(1, opened + passed / 550); keepGoing(); }
    const e = 1 - (1 - opened) ** 3;
    sailWing.setAttribute("transform", `scale(${((0.12 + 0.88 * e) * squeeze).toFixed(3)} ${(0.35 + 0.65 * e).toFixed(3)})`);
  }
  function request() { frame ||= requestAnimationFrame(draw); }
  scroller?.addEventListener("scroll", request, { passive: true });
  const watcher = new ResizeObserver(() => art.isConnected ? request() : watcher.disconnect());
  watcher.observe(art);
  draw(0);
}
