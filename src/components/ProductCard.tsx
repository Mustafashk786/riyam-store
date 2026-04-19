import React from 'react';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useOffers } from '../context/OffersContext';
import { trackEvent } from '../services/analyticsService';

interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  originalPrice: number;
  discount: string;
  imagePrimary: string;
  imageHover: string;
  category: string;
  reviews: number;
  rating: number;
  stock?: number;
}

export const ProductSkeleton: React.FC = () => {
  return (
    <div className="skeleton-card">
      <div className="skeleton skeleton-img"></div>
      <div className="skeleton-info">
        <div className="skeleton skeleton-text"></div>
        <div className="skeleton skeleton-text short"></div>
        <div className="skeleton skeleton-text price"></div>
      </div>
    </div>
  );
};

export const ProductCard: React.FC<ProductCardProps> = ({
  id, name, price: basePrice, originalPrice, discount: baseDiscount, imagePrimary, imageHover, category, reviews, rating, stock = 999
}) => {
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { getActiveOfferForProduct } = useOffers();

  const activeOffer = getActiveOfferForProduct(id);
  
  // Calculate final price and discount
  let price = basePrice;
  let discount = baseDiscount;
  let isOfferActive = false;

  if (activeOffer) {
     const discountAmount = originalPrice * (activeOffer.discountPercentage / 100);
     price = Math.round(originalPrice - discountAmount);
     discount = `${Math.round(activeOffer.discountPercentage)}%`;
     isOfferActive = true;
  }

  const handleAddToCart = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart({ id, name, price, image: imagePrimary });
    trackEvent('addToCart', id);
  };

  const handleWishlist = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist({ id, name, price, image: imagePrimary });
  };

  const isSaved = isInWishlist(id);
  const isOutOfStock = stock === 0;

  const handleProductClick = () => {
    trackEvent('productView', id);
    try {
      const viewed = JSON.parse(localStorage.getItem('recently_viewed') || '[]');
      // Remove if already exists to move it to the front
      const filtered = viewed.filter((p: any) => p.id !== id);
      // Add to front
      filtered.unshift({ id, name, price, originalPrice, discount, imagePrimary, imageHover, category, reviews, rating });
      // Keep only last 5
      if (filtered.length > 5) filtered.pop();
      localStorage.setItem('recently_viewed', JSON.stringify(filtered));
    } catch (e) {
      console.error('Failed to save recently viewed', e);
    }
  };

  return (
    <div className="product-card" data-cat={category} onClick={handleProductClick}>
      <div className="product-card__image">
        <img src={imagePrimary} alt={name} className="img-primary" loading="lazy" />
        <img src={imageHover} alt={name} className="img-hover" loading="lazy" />
        <div className="badge-list" style={{ display: 'flex', flexDirection: 'column', gap: '4px', alignItems: 'flex-start' }}>
          {isOfferActive && (
            <span className="badge badge--sale" style={{ background: 'var(--primary)', color: 'white' }}>⏳ Flash Offer</span>
          )}
          {discount && discount !== '0%' && (
            <span className="badge badge--sale">{discount} OFF</span>
          )}
        </div>
        <button  
          className={`wishlist-btn ${isSaved ? 'active' : ''}`} 
          aria-label="Add to wishlist"
          onClick={handleWishlist}
        >
          <i className={isSaved ? "fas fa-heart" : "far fa-heart"}></i>
        </button>
        <button className="quick-add-bar" onClick={handleAddToCart} disabled={isOutOfStock} style={{ opacity: isOutOfStock ? 0.5 : 1, cursor: isOutOfStock ? 'not-allowed' : 'pointer' }}>
          {isOutOfStock ? 'Out of Stock' : 'Quick Add'}
        </button>
      </div>
      <div className="product-card__info">
        <div className="product-card__title"><a href="#">{name}</a></div>
        <div className="stars">
          {[...Array(Math.floor(rating))].map((_, i) => <i key={`full-${i}`} className="fas fa-star"></i>)}
          {rating % 1 !== 0 && <i className="fas fa-star-half-alt"></i>}
          {[...Array(5 - Math.ceil(rating))].map((_, i) => <i key={`empty-${i}`} className="far fa-star"></i>)}
          <span>({reviews} reviews)</span>
        </div>
        <div className="price-row">
          <span className="price-sale">₹{price}</span>
          {originalPrice > price && (
            <>
              <span className="price-compare">₹{originalPrice}</span>
              <span className="price-off">{discount} Off</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
