import { useEffect, useRef, useState } from "react";
export type Visitor = {
  member: string;
  x: number;
  y: number;
  color: number;
  pet: number;
  activity: string;
  available: boolean;
  region: string;
  place: string;
  room: boolean;
};
export const palette = [
  "#5ce9cf",
  "#fd8199",
  "#f6cb65",
  "#b695fa",
  "#629fff",
  "#e7f2ff",
];
const sprites = [
  [
    "  kk  kk  ",
    " kppkkppk ",
    " kppppppk ",
    " kkwkkwkk ",
    " kppwwppk ",
    "  kkkkkk  ",
  ],
  [
    "   ww     ",
    "  wppw    ",
    " kppppk   ",
    "kpwkwwpk  ",
    " kppppk   ",
    "  kkkk    ",
  ],
  [
    "   pw     ",
    "  kppk    ",
    " kppppk   ",
    "kkwkkwkk  ",
    "kkppppkk  ",
    " kkkkkk   ",
  ],
  ["   ww     ", "  wppw    ", " wpkkpw   ", "  wppw    ", "   ww     "],
];
const human = [
  "  kkkkk  ",
  " kpppppk ",
  "kpppwwwpk",
  "kpppppppk",
  "kksssskks",
  " ksksksk ",
  "  ksssk  ",
  " kppwppk ",
  "ksppwppsk",
  " kkkkkkk ",
  "  kk kk  ",
];
const gates = [
  { x: 3, label: "Contrats" },
  { x: 10, label: "Poker" },
  { x: 16, label: "Palmarès" },
];
export default function World({
  me,
  peers,
  move,
  who,
  open,
}: {
  me: Visitor;
  peers: Visitor[];
  move: (x: number, y: number) => void;
  who: (s: string) => string;
  open: (s: string) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [target, walk] = useState<[number, number]>([me.x, me.y]);
  useEffect(() => {
    const t = setTimeout(() => {
      if (target[0] !== me.x || target[1] !== me.y)
        move(
          me.x + Math.sign(target[0] - me.x),
          me.y + Math.sign(target[1] - me.y),
        );
    }, 95);
    return () => clearTimeout(t);
  }, [target, me.x, me.y]);
  useEffect(() => {
    const c = ref.current!,
      g = c.getContext("2d")!;
    const box = (x: number, y: number, w: number, h: number, col: string) => {
      g.fillStyle = col;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    function sprite(
      pattern: string[],
      x: number,
      y: number,
      p: string,
      scale: number,
    ) {
      const colors: Record<string, string> = {
        k: "#151326",
        p,
        w: "#fffacc",
        s: "#fec393",
      };
      pattern.forEach((row, j) =>
        [...row].forEach((ch, i) => {
          if (ch !== " ")
            box(x + i * scale, y + j * scale, scale, scale, colors[ch]);
        }),
      );
    }
    function paint() {
      const time = Date.now() / 500;
      box(0, 0, 640, 384, "#12152d");
      for (let j = 0; j < 20; j++)
        for (let i = 0; i < 22; i++) {
          const y = 114 + j * 14,
            x = i * 32 - (j % 2) * 16;
          box(
            x,
            y,
            31,
            13,
            ["#302543", "#362944", "#392d49"][(i * j + i + j) % 3],
          );
          box(x + 2, y, 27, 1, "#483559");
        }
      for (let i = 0; i < 40; i++) {
        const x = i * 16;
        box(x, 0, 15, 104, "#25213d");
        box(x, 96, 15, 12, "#513651");
      }
      for (const x of [18, 190, 396, 568]) {
        box(x, 12, 52, 76, "#14172e");
        box(x + 4, 16, 44, 68, "#385585");
        box(x + 4, 52, 44, 32, "#7660ab");
        for (let i = 0; i < 9; i++)
          box(
            x + 6 + ((i * 19) % 39),
            20 + i * 6,
            2,
            2,
            i % 2 ? "#fff1c1" : "#95dded",
          );
        box(x + 24, 14, 4, 70, "#191932");
        box(x, 49, 50, 4, "#191932");
      }
      box(78, 116, 484, 238, "#291b3f");
      box(82, 120, 476, 230, "#ad7653");
      box(85, 123, 470, 224, "#543755");
      box(93, 131, 454, 208, "#442b50");
      for (let x = 103; x < 545; x += 16) {
        box(x, 125, 5, 4, "#c18a65");
        box(x, 342, 5, 4, "#c18a65");
      }
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2;
        box(318 + 86 * Math.cos(a), 228 + 55 * Math.sin(a), 4, 3, "#866072");
      }
      for (const x of [12, 587])
        for (const y of [145, 278]) {
          box(x + 10, y + 30, 22, 18, "#965551");
          for (let j = 0; j < 4; j++)
            box(
              x + j * 5,
              y + Math.abs(2 - j) * 6,
              11,
              26,
              j % 2 ? "#287475" : "#4fa689",
            );
        }
      for (const { x, label } of gates) {
        const a = x * 32 + 16;
        box(a - 49, 32, 98, 63, "#855640");
        box(a - 46, 35, 92, 55, "#312439");
        if (x === 3)
          for (let i = 0; i < 3; i++) {
            box(a - 38 + i * 28, 41 + 4 * (i % 2), 21, 31, "#f8d3a0");
            box(a - 35 + i * 28, 50 + 4 * (i % 2), 14, 2, "#ac7655");
          }
        if (x === 10) {
          box(a - 38, 43, 76, 33, "#9d7163");
          box(a - 34, 46, 68, 26, "#26716d");
          for (let i = 0; i < 3; i++)
            box(a - 18 + i * 13, 51, 10, 14, "#fff9de");
        }
        if (x === 16)
          for (let i = -1; i <= 1; i++) {
            const b = a + i * 27,
              y = 41 + 8 * Math.abs(i);
            box(b - 9, y, 18, 14, "#f7be50");
            box(b - 3, y + 14, 6, 9, "#d59140");
            box(b - 9, y + 22, 18, 4, "#fee17b");
          }
        box(a - 50, 81, 100, 24, "#18172b");
        g.font = "bold 13px monospace";
        g.textAlign = "center";
        g.fillStyle = "#ffe5ab";
        g.fillText(label, a, 97);
      }
      for (const v of [
        ...peers.filter((v) => v.room && v.member !== me.member),
        me,
      ].sort((a, b) => a.y - b.y)) {
        const x = 16 + v.x * 32,
          y = 21 + v.y * 32;
        box(x - 14, y - 2, 28, 5, "#201631");
        sprite(human, x - 13, y - 33, palette[v.color], 3);
        sprite(
          sprites[v.pet],
          x < 580 ? x + 12 : x - 33,
          y - 16 + Math.sin(time + v.x) * 3,
          palette[(v.color + 2) % 6],
          2,
        );
        const label = who(v.member).slice(0, 14);
        g.font = "bold 12px monospace";
        g.textAlign = "center";
        const tx = Math.min(582, Math.max(58, x));
        box(tx - 54, y - 54, 108, 17, "#16162ddb");
        g.fillStyle = v.member === me.member ? "#8bffe3" : "white";
        g.fillText(label, tx, y - 41);
      }
    }
    paint();
    const t = setInterval(paint, 140);
    return () => clearInterval(t);
  }, [me, peers, who]);
  const clamp = (x: number, y: number) =>
    walk([Math.max(1, Math.min(18, x)), Math.max(4, Math.min(10, y))]);
  const gate = gates.find((g) => Math.abs(g.x - me.x) <= 1 && me.y === 4);
  return (
    <>
      <canvas
        ref={ref}
        width={640}
        height={384}
        aria-label="Salle ALYA, se déplacer avec les flèches ou au toucher"
        tabIndex={0}
        style={{
          width: "100%",
          imageRendering: "pixelated",
          borderRadius: 12,
          touchAction: "manipulation",
        }}
        onPointerDown={(e) => {
          e.currentTarget.focus();
          const r = e.currentTarget.getBoundingClientRect();
          clamp(
            Math.floor(((e.clientX - r.left) * 20) / r.width),
            Math.floor(((e.clientY - r.top) * 12) / r.height),
          );
        }}
        onKeyDown={(e) => {
          const a = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].indexOf(
            e.key,
          );
          if (a < 0) return;
          e.preventDefault();
          clamp(me.x + [-1, 1, 0, 0][a], me.y + [0, 0, -1, 1][a]);
        }}
      />
      {gate ? (
        <button onClick={() => open(gate.label)}>
          Ouvrir · {gate.label} ↗
        </button>
      ) : (
        <small>
          Touche le sol ou utilise les flèches. Approche un comptoir pour
          l’ouvrir.
        </small>
      )}
    </>
  );
}
