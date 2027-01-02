/* 皮肤「飞帖」（闲材，2027-01-02）。代号 feitie，登记名 xiancai-feitie。骨架、判定、出招时间都不动，只换样子。
   先得一眼看出是闲材：脸、眼睛、高马尾和橙色发带都是她自己的（hair.js），别改轮廓。
   加的：黛青驿差短褂、信纸色交领、腰上一叠封了火漆的密信；两把短刀换成拆信的薄刃，长短照旧。
   限定：遁地换成折起来的信使（斗篷合上），焚卷换成烧帖（信纸烧起来）。残血信散了、褂子撕口，补回来重新封上。 */
import { addLooks, tone, fill, line, dot, shaded, strand, skirt, face, eye, SHADE } from "./rig-looks.js?v=1798912574";
import { xiancaiHair, ribbonBow } from "./hair.js?v=1798912574";

const PI = Math.PI, sin = Math.sin;
const COAT = "#2f7d86", COATD = "#1d555c", PAPER = "#f6efd8", WAX = "#d4453a", INK = "#1a2428", TEAL = "#3d97a0";
const LEG = ["#1c3a40", 4.8, "#12282c", "#7aa0a4"];
const L0 = { low: 0, cut: [{ v: 0, k: 9 }, { v: 0, k: 9 }], form: 0, big: 0, led: 0, air: 0, hide: 0, jolt: 0 };
let M = { a: null, L: L0, F: 0, down: false };

function look(s) {
  const a = s && s.feitie ? s.feitie : null, L = (a && a.L) || L0, st = s ? s.st : "", down = st === "ko" || st === "dead";
  M = { a, L, F: down ? 0 : L.big > 0.5 ? 2 : L.form, down };
  return M;
}

function letter(g, x, y, rot, s, burn) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  fill(g, INK, "M-6 -4.2h12v8.4h-12z"); fill(g, burn ? "#e8a060" : PAPER, "M-5.2 -3.5h10.4v7h-10.4z");
  line(g, burn ? "#8a3a18" : "#c8b48a", 0.7, "M-3.4 -1.2h6.8M-3.4 0.6h5");
  dot(g, WAX, 0, 1.6, 1.5);
  g.restore();
}

function tear(g, L) {
  if (L.cut[0].v === 1) { fill(g, INK, "M-1 -26l14 3.2l-3.2 11.4l-12.6 -2.4z"); fill(g, "#6a2a28", "M0.6 -23.6l10.4 2.2l-2.2 7.6l-9.4 -1.8z"); letter(g, 14, -16, 0.9, 1.05, false); letter(g, -18, -14, -0.7, 0.95, false); }
  else if (L.cut[0].v === 2) { fill(g, PAPER, "M-0.4 -25.2l12.6 2.6l-2.4 9.4l-11.4 -2.2z"); fill(g, "#e7d7b0", "M1.2 -23.4l8.8 1.8l-1.4 5.6l-8.2 -1.6z"); dot(g, WAX, 6.4, -19.4, 2.6); }
  if (L.cut[1].v === 1) { fill(g, INK, "M-13 -42l11.4 2.2l-2.2 8.6l-10.6 -2z"); fill(g, "#6a2a28", "M-11.4 -39.6l8.2 1.6l-1.4 5.6l-7.6 -1.4z"); letter(g, -20, -20, 0.85, 1.1, false); letter(g, 12, -12, -0.4, 0.9, false); }
  else if (L.cut[1].v === 2) { fill(g, PAPER, "M-12.4 -41.2l10.2 1.8l-1.6 7.2l-9.6 -1.8z"); dot(g, WAX, -7.2, -36.8, 2.4); }
}

addLooks({
  "xiancai-feitie": {
    thin: true, under: true, th: "feitie", hand: "#f0d8bc",
    leg: LEG, arm: () => ({ col: COAT, w: 4.9, cuff: PAPER }),
    back(g, C, A) {
      look(A.s); const { L, F, a } = M;
      const fly = a ? a.fly : 0.4;
      if (!M.down && L.hide < 0.5) {
        g.save(); g.translate(-6, -96 - 10 * fly); g.rotate(-0.2 + 0.08 * sin(A.an * 4)); g.scale(1.35, 1.35);
        g.fillStyle = F === 2 ? "#e8a060" : PAPER; g.beginPath(); g.moveTo(0, -8); g.lineTo(14, 1); g.lineTo(0, 5); g.lineTo(-14, 1); g.closePath(); g.fill();
        g.fillStyle = F === 2 ? "#a84828" : COAT; g.beginPath(); g.moveTo(-2, 0); g.lineTo(-20, -6 - 3 * sin(A.an * 8)); g.lineTo(-8, 3); g.fill(); g.beginPath(); g.moveTo(2, 0); g.lineTo(20, -6 - 3 * sin(A.an * 8)); g.lineTo(8, 3); g.fill();
        g.restore();
        for (let i = 0; i < 3; i++) letter(g, -18 - i * 8, -46 - i * 2, -0.3, 1.05, F === 2);
      }
      strand(g, A, F === 2 ? "#c45a28" : PAPER, A.T(-7, -40), A.P.cloak * 0.4, 16, 3.6, 2.8, { wave: 0.2, ph: 0.5 });
      if (F === 1) fill(g, COATD, "M-12 -50Q-18 -30 -10 -8L8 -8Q14 -30 10 -50Z");
    },
    skirt(g, C, A) {
      look(A.s); const { L, F } = M;
      skirt(g, A, F === 2 ? "#6a2a18" : COATD, { len: 14, out: 4, x0: -8.6, x1: 10 });
      skirt(g, A, F === 2 ? "#a84828" : COAT, { len: 11.6, out: 3.6, x0: -8.4, x1: 9.8, trim: [PAPER, 1.5], hem: "wave", n: 5 });
      tear(g, L);
    },
    torso(g, C, A) {
      look(A.s); const { F, L } = M;
      shaded(g, F === 2 ? "#a84828" : TEAL, "M-8.8 -27Q-6.2 -37 -8 -56L9 -56Q8 -37.6 10.2 -27Z");
      fill(g, PAPER, "M1.4 -56L8.4 -56L5.6 -46.6Z");
      fill(g, F === 2 ? "#6a2a18" : COATD, "M-8 -38.4h17.4v5.2h-17.4z");
      letter(g, -9.2, -30, -0.2, 0.72, F === 2);
      letter(g, -6.4, -28.4, 0.15, 0.66, F === 2);
      tear(g, L);
    },
    head(g, C, A) {
      look(A.s); const { L, F, down } = M;
      face(g, C); eye(g, A, { w: 1.8, h: 2.4, shine: 0.64, y: -65.8, lid: L.jolt > 0.2 || L.hide > 0.4 ? [0.15, 0.08, 0] : [0.56, 0.8, 1], lash: true });
      xiancaiHair(g, C.hair, A); ribbonBow(g, C.glow);
      if (!down && L.hide < 0.45) {
        fill(g, F === 2 ? "#a84828" : PAPER, "M-10.6 -76Q-1 -84 9.4 -77L7.6 -72Q-1 -76.4 -9.6 -71.6Z");
        if (F === 1) fill(g, COAT, "M-12 -74Q-2 -88 12 -74L8 -68Q-1 -74 -10 -68Z");
      }
      if (!down && L.hide > 0.4) letter(g, 0, -74, 0.1, 1.1, false);
    },
    over(g, C, A) {
      look(A.s); const { L, F, a } = M;
      fill(g, F === 2 ? "#c45a28" : PAPER, "M-10.4 -48Q-11.4 -58.6 1 -58Q12.4 -58.4 11.6 -48L6 -50.2L2 -45.4L-3 -50Z");
      if (!M.down && L.hide < 0.5) {
        const fly = a ? a.fly : 0.4; g.save(); g.translate(8, -92 - 8 * fly); g.rotate(-0.15 + 0.1 * sin(A.an * 4)); g.scale(1.7, 1.7);
        g.fillStyle = INK; g.beginPath(); g.moveTo(0, -9); g.lineTo(15, 1); g.lineTo(0, 6); g.lineTo(-15, 1); g.closePath(); g.fill();
        g.fillStyle = F === 2 ? "#f0b070" : PAPER; g.beginPath(); g.moveTo(0, -7.4); g.lineTo(13, 0.6); g.lineTo(0, 4.6); g.lineTo(-13, 0.6); g.closePath(); g.fill();
        g.fillStyle = F === 2 ? "#a84828" : COAT; g.beginPath(); g.moveTo(-1, 0); g.lineTo(-22, -8 - 4 * sin(A.an * 8)); g.lineTo(-7, 3); g.closePath(); g.fill(); g.beginPath(); g.moveTo(1, 0); g.lineTo(22, -8 - 4 * sin(A.an * 8)); g.lineTo(7, 3); g.closePath(); g.fill();
        g.restore();
      }
    },
    weapon(g, C, tip) {
      fill(g, INK, `M-2.4 21L-2.4 ${tip - 8}L2.4 ${tip}L2.2 21Z`);
      fill(g, "#e7eef0", `M-1.6 21.4L-1.6 ${tip - 8}L1.8 ${tip - 0.6}L1.6 21.4Z`);
      line(g, WAX, 2.6, "M-4.4 20.4L4.4 20.4");
    },
    off(g, C, A, h, a, k) {
      g.save(); g.translate(h[0], h[1]); g.rotate(a + 2.6); if (k !== 1) g.scale(k, 1);
      fill(g, "#d5dee2", "M2 -1.6L17 -1.6L23 1.2L2 1.6Z"); line(g, WAX, 2.2, "M2.2 -3.6L2.2 3.6"); g.restore();
    }
  }
});
void PI;
