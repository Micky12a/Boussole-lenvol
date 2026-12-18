// Chaque changement de page s'ouvre avec une courte transition
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page main">{children}</div>;
}
