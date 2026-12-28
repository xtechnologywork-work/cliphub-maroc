// The Moroccan gate: nested horseshoe arches, black in the middle. A still picture, drawn once per screen.
// Red on the first screen, dark red behind the questions, green on the thank-you screen.
const gate = (() => {
  const canvas = document.querySelector("#gate");
  const ctx = canvas.getContext("2d");
  const home = document.querySelector("#home"), flow = document.querySelector("#flow");
  const places = {
    home: { box: home, top: home.querySelector(".logo"), rgb: [245, 20, 45] },
    flow: { box: flow, rgb: [165, 13, 31] },
    done: { box: flow, top: document.querySelector("#mark"), rgb: [24, 163, 58] }
  };
  let place = places.home;

  // Pointed horseshoe arch, 1 unit = half its widest point.
  const arch = new Path2D();
  {
    const c = 0.22, r = 1 + c, leg = 0.84, cy = -0.12;
    const spring = Math.acos((leg + c) / r), tip = Math.acos(c / r);
    arch.moveTo(leg, 9);
    arch.arc(-c, cy, r, spring, -tip, true);
    arch.arc(c, cy, r, Math.PI + tip, Math.PI - spring, true);
    arch.lineTo(-leg, 9);
    arch.closePath();
  }

  function draw() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight, seen = place.box.clientHeight;
    const phone = w < 600;
    const step = phone ? 1.13 : 1.17;   // size of each arch compared with the one inside it
    let inner, y;                       // half the width of the black opening, and the height of its centre
    if (place === places.flow) {
      // Questions need more room: the tip sits at the top edge.
      inner = Math.max(Math.min(w * 0.48, seen * 0.5), phone ? 0 : place.box.offsetWidth * 0.44);
      y = 4 + inner * 1.31;
    } else {
      inner = Math.min(w * 0.47, seen * 0.44);
      y = place.top.offsetTop + inner * 0.96;
    }
    const full = Math.hypot(w / 2, Math.max(y, h - y));
    const outer = place === places.flow && phone ? Math.hypot(w / 2, y) * 0.88 : full * 0.82;
    const colour = (size) => {
      const t = Math.min(1, Math.max(0, (size - inner) / (outer - inner))) ** 1.25;
      return `rgb(${place.rgb.map((v) => v * t | 0).join(" ")})`;
    };

    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = colour(full * 2);
    ctx.fillRect(0, 0, w, h);
    for (let k = Math.ceil(Math.log(full * 2 / inner) / Math.log(step)); k >= 0; k--) {
      const size = inner * step ** k;
      ctx.setTransform(ratio * size, 0, 0, ratio * size, ratio * w / 2, ratio * y);
      ctx.fillStyle = colour(size);
      ctx.fill(arch);
    }
  }

  addEventListener("resize", draw);
  draw();
  document.fonts.ready.then(draw);

  return { show(name) { place = places[name]; draw(); } };
})();
