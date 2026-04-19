import React from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';

export const Wishlist: React.FC = () => {
  const { wishlist, toggleWishlist } = useWishlist();

  if (wishlist.length === 0) {
    return (
      <div className="container" style={{ padding: '40px', minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '64px', marginBottom: '20px', color: '#e74c3c' }}>❤</div>
          <h2 style={{ fontSize: '28px', marginBottom: '10px' }}>Your wishlist is empty</h2>
          <p style={{ color: 'var(--text-muted)', marginBottom: '30px' }}>Tap the heart on products you love.</p>
          <Link to="/" className="btn-primary">Explore Products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '40px', minHeight: '60vh' }}>
      <h1 className="section-title">Your Wishlist <i className="fas fa-heart" style={{ color: '#e74c3c' }}></i></h1>

      <div className="cart-grid" style={{ marginTop: '24px' }}>
        {wishlist.map(item => (
          <div key={item.id} className="cart-item">
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <img src={item.image} alt={item.name} style={{ width: '72px', height: '72px', objectFit: 'cover', borderRadius: '10px', flexShrink: 0 }} />
              <div>
                <h3>{item.name}</h3>
                <p>₹{item.price}</p>
              </div>
            </div>
            <button 
              type="button" 
              className="btn-primary" 
              onClick={() => toggleWishlist(item)}
              style={{ padding: '8px 16px', fontSize: '13px' }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <Link to="/" className="back-link">← Continue Shopping</Link>
    </div>
  );
};
