import './KaryCompanion.css';

type Props = { artwork: string; message: string };

export function KaryCompanion({ artwork, message }: Props) {
  return (
    <div className="kary-companion">
      <img src={artwork} alt="" draggable={false} />
      <div className="kary-speech">
        <strong>Kary</strong>
        <p>{message}</p>
      </div>
    </div>
  );
}
