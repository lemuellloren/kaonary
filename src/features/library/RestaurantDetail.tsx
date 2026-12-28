import { ArrowLeft, Plus, Utensils } from 'lucide-react';
import type { Restaurant } from '../../types/library';
import { LibraryMenu } from './LibraryFoodCard';
import { menuCount } from './restaurantUtils';
import './RestaurantDetail.css';

type Props = {
  restaurant: Restaurant;
  count: number;
  fromFavorites: boolean;
  locked: boolean;
  onBack: () => void;
  onAdd: () => void;
  onAction: (action: 'edit' | 'delete') => void;
};
export function RestaurantDetail({
  restaurant,
  count,
  fromFavorites,
  locked,
  onBack,
  onAdd,
  onAction,
}: Props) {
  return (
    <div className="restaurant-detail">
      <button type="button" className="restaurant-back" onClick={onBack}>
        <ArrowLeft size={16} />
        {fromFavorites ? 'Back to Favorites' : 'All restaurants'}
      </button>
      <div className="restaurant-heading">
        <div>
          <h2 tabIndex={-1}>{restaurant.name}</h2>
          <p>{menuCount(count)}</p>
        </div>
        <LibraryMenu restaurant name={restaurant.name} locked={locked} onAction={onAction} />
      </div>
      <button
        type="button"
        className="primary"
        aria-haspopup="dialog"
        disabled={locked}
        onClick={onAdd}
      >
        <Plus size={16} />
        Add menu item
      </button>
      {!count && (
        <div className="empty card">
          <span className="empty-icon">
            <Utensils size={20} />
          </span>
          <h3>No menu items yet</h3>
          <p>Add the first item to this restaurant’s menu.</p>
        </div>
      )}
    </div>
  );
}
