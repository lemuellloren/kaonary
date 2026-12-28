import { Star } from 'lucide-react';
import './FavoriteButton.css';
type Props = {
  id: string;
  label: string;
  favorite: boolean;
  locked: boolean;
  onToggle: () => void;
};
export function FavoriteButton({ id, label, favorite, locked, onToggle }: Props) {
  return (
    <button
      type="button"
      className="library-star"
      data-id={id}
      aria-label={'Favorite ' + label}
      aria-pressed={favorite}
      disabled={locked}
      onClick={onToggle}
    >
      <Star size={18} aria-hidden="true" fill={favorite ? 'currentColor' : 'none'} />
    </button>
  );
}
