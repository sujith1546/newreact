import "./StatsBand.css";

const STATS = [
  { value: "8.7", label: "CGPA" },
  { value: "15+", label: "Certifications" },
  { value: "10+", label: "Apps built" },
];

export default function StatsBand() {
  return (
    <dl className="stats-band">
      {STATS.map((stat) => (
        <div key={stat.label}>
          <dt>{stat.label}</dt>
          <dd>{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
