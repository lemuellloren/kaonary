import './water.css';

const count = 8;

export function WaterCapsules({ ratio }: { ratio: number }) {
  const filled = Math.min(1, Math.max(0, ratio)) * count;

  return (
    <div className="water-capsules" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => {
        const fraction = Math.min(1, Math.max(0, filled - index));
        return (
          <span key={index}>
            <i style={{ height: `${fraction * 100}%` }} />
          </span>
        );
      })}
    </div>
  );
}
