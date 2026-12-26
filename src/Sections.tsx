import { Calculator, ScanSearch, Dna } from "lucide-react";
const links = {
  utilities: ["Breeding", Dna],
  money: ["Rentabilité", Calculator],
  shinywars: ["Chasses", ScanSearch],
} as const;
export function Shortcut({
  group,
  close,
}: {
  group: string;
  close?: () => void;
}) {
  const link = links[group as keyof typeof links];
  if (!link) return null;
  const [label, Icon] = link;
  return (
    <button
      className={close ? "mobile-drawer-item" : "sidebar-group-item"}
      title={label}
      onClick={() => {
        close?.();
        window.dispatchEvent(new CustomEvent("alya.open", { detail: label }));
      }}
    >
      <Icon size={17} />
      <span className="nav-label">{label}</span>
    </button>
  );
}
export const sections: Record<string, string[]> = {
  Guilde: ["QG", "World", "Carte", "Raids", "Wiki", "Discord"],
  Équipe: ["Alertes", "Agenda", "Entraide", "Membres", "Poker"],
  "Shiny-Wars": ["Chasses", "Encyclopédie", "War Live", "Mur", "Palmarès"],
  Progression: ["ALYA Pass", "Contrats", "Duels", "Boutique", "Wrapped"],
  Outils: ["Breeding", "Rentabilité", "Chance", "Atelier"],
};
