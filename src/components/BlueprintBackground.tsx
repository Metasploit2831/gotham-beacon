export function BlueprintBackground({ grid }: { grid: boolean }) {
  return (
    <div className={`blueprint ${grid ? "with-grid" : ""}`} aria-hidden="true">
      <div className="night-backdrop">
        <div className="night-mist" />
      </div>
      <div className="paper-grain" />
      <div className="cloud cloud-left" />
      <div className="cloud cloud-right" />
      <span className="draft-cross cross-one" />
      <span className="draft-cross cross-two" />
      <span className="draft-cross cross-three" />
    </div>
  );
}
