import { useState } from "react";
export function local<T>(k: string, initial: T) {
  const [x, set] = useState<T>(() => {
    try {
      return JSON.parse(localStorage.getItem(k) || "null") ?? initial;
    } catch {
      return initial;
    }
  });
  return [
    x,
    (v: T) => {
      localStorage.setItem(k, JSON.stringify(v));
      set(v);
    },
  ] as const;
}
const fmt = (n: number) => Math.round(n).toLocaleString("fr-FR") + " ₽";
export function Profit({ id }: { id: string }) {
  const [rows, save] = local<
    { name: string; net: number; min: number; date: string }[]
  >("farm." + id, []);
  const totals = [...new Set(rows.map((r) => r.name))]
    .map((name) => {
      const group = rows.filter((r) => r.name === name),
        net = group.reduce((a, r) => a + r.net, 0),
        min = group.reduce((a, r) => a + r.min, 0);
      return { name, net, min, rate: (net * 60) / min };
    })
    .sort((a, b) => b.rate - a.rate);
  return (
    <>
      <h2>Rentabilité</h2>
      <p>Journal personnel sur cet appareil</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          save([
            {
              name: String(f.get("name")).trim(),
              net: Number(f.get("in")) - Number(f.get("out")),
              min: Number(f.get("min")),
              date: new Date().toLocaleString("fr-FR"),
            },
            ...rows,
          ]);
          e.currentTarget.reset();
        }}
      >
        <input name="name" list="farms" required placeholder="Activité" />
        <datalist id="farms">
          {["Gym Rerun", "Baies", "Dittos", "Payday"].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </datalist>
        {["Revenus ₽", "Dépenses ₽", "Minutes"].map((n, i) => (
          <input
            key={n}
            name={["in", "out", "min"][i]}
            type="number"
            placeholder={n}
            required
            min={i === 2 ? 1 : 0}
          />
        ))}
        <button>Ajouter</button>
      </form>
      {totals.map((r) => (
        <article key={r.name}>
          <div className="crow">
            <strong>
              {r.name} · {fmt(r.rate)}/h
            </strong>
            {fmt(r.net)} en {r.min} min
          </div>
          <progress
            style={{ accentColor: r.net < 0 ? "salmon" : "#59dace" }}
            max={Math.max(1, ...totals.map((x) => Math.abs(x.rate)))}
            value={Math.abs(r.rate)}
          />
        </article>
      ))}
      {rows.map((r, i) => (
        <p key={i}>
          {r.date} · {r.name} · {fmt(r.net)} · {r.min} min{" "}
          <button onClick={() => save(rows.filter((_, j) => i !== j))}>
            Supprimer
          </button>
        </p>
      ))}
    </>
  );
}
export function Breed({ id }: { id: string }) {
  const [plan, set] = local("iv." + id, {
    iv: ["PV", "Vit"],
    nature: "",
    sex: "Libre",
    prices: [0, 0, 0, 0],
    checked: [] as string[],
  });
  const { iv, nature, sex, prices, checked } = plan;
  const n = iv.length,
    parents = n ? 2 ** (n - 1) * (nature ? 2 : 1) : 0,
    stones = nature ? n : 0,
    braces = Math.max(0, 2 * (parents - 1) - stones);
  const cost =
    parents * prices[0] +
    stones * prices[2] +
    braces * prices[1] +
    Math.max(0, parents - 2 + (sex === "Libre" ? 0 : 1)) * prices[3];
  function tree(
    stats: string[],
    nat: boolean,
    path: string,
    gender: string,
  ): React.ReactNode {
    const leaf = stats.length + (nat ? 1 : 0) <= 1;
    const a = nat ? stats.slice(1) : stats.slice(0, -1),
      b = nat ? stats : stats.slice(1);
    return (
      <details open={path === "1"}>
        <summary>
          {gender} · {stats.join(" / ")} {nat && nature}{" "}
          {leaf ? " · parent" : " · croisement"}{" "}
          {checked.includes(path) ? "✓" : ""}
        </summary>
        <label>
          <input
            type="checkbox"
            checked={checked.includes(path)}
            onChange={() =>
              set({
                ...plan,
                checked: checked.includes(path)
                  ? checked.filter((k) => k !== path)
                  : [...checked, path],
              })
            }
          />{" "}
          Prêt
        </label>
        {!leaf && (
          <div style={{ borderLeft: "2px solid #6b63ad", paddingLeft: 8 }}>
            <small>{nat ? "Pierre Stase" : "Bracelet " + stats[0]}</small>
            {tree(a, nat, path + "a", "♀")}
            <small>Bracelet {nat ? stats[0] : stats.at(-1)}</small>
            {tree(b, false, path + "b", "♂")}
          </div>
        )}
      </details>
    );
  }
  return (
    <>
      <h2>Breeding · IV à 31</h2>
      {["PV", "Att", "Déf", "Att Spé", "Déf Spé", "Vit"].map((s) => (
        <button
          key={s}
          aria-pressed={iv.includes(s)}
          onClick={() =>
            set({
              ...plan,
              checked: [],
              iv: iv.includes(s) ? iv.filter((x) => x !== s) : [...iv, s],
            })
          }
        >
          {s}
        </button>
      ))}
      <p>
        <input
          placeholder="Nature facultative"
          value={nature}
          onChange={(e) =>
            set({ ...plan, nature: e.target.value, checked: [] })
          }
        />
        <select
          value={sex}
          onChange={(e) => set({ ...plan, sex: e.target.value, checked: [] })}
        >
          {["Libre", "♀", "♂"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </p>
      <div className="cgrid">
        {["Parent", "Bracelet", "Pierre Stase", "Choix du sexe"].map((s, i) => (
          <label key={s}>
            {s} en ₽
            <input
              type="number"
              min={0}
              value={prices[i] || ""}
              placeholder="0"
              onChange={(e) =>
                set({
                  ...plan,
                  prices: prices.map((x, j) =>
                    j === i ? Math.max(0, +e.target.value) : x,
                  ),
                })
              }
            />
          </label>
        ))}
      </div>
      <article>
        {parents} parents · {braces} bracelets · {stones} pierres{" "}
        <h2>{fmt(cost)}</h2>Estimation avec parents compatibles à un IV ou
        porteurs de nature, sexes disponibles et tarifs unitaires saisis. Hors
        cas particuliers.
      </article>
      {n > 0 ? tree(iv, !!nature, "1", sex) : "Sélectionne un IV."}
    </>
  );
}
