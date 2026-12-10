/** Outlined tool badges. */
export default function Badges({ items }: { items: string[] }) {
  return (
    <ul className="wd-tools" data-lines="" aria-label="Tools">
      {items.map((t) => (
        <li key={t}>{t}</li>
      ))}
    </ul>
  );
}
