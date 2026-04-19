import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getUserOrders, Order } from '../services/orderService';

export const OrderHistory: React.FC = () => {
  const { user, isAuthenticated, isAuthReady } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrders = async () => {
      if (!isAuthReady) return;

      if (!isAuthenticated || !user?.id) {
        setIsLoading(false);
        setError('You must be logged in to view your orders.');
        return;
      }

      try {
        setIsLoading(true);
        setError(null);
        const userOrders = await getUserOrders(user.id);
        setOrders(userOrders);
      } catch (err) {
        console.error('Error fetching orders:', err);
        setError(err instanceof Error ? err.message : 'Failed to load orders. Please try again later.');
        setOrders([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrders();
  }, [user?.id, isAuthenticated, isAuthReady]);

  if (!isAuthReady) {
    return (
      <div className="container" style={{ padding: '40px 24px', minHeight: '60vh', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="container" style={{ padding: '40px 24px', minHeight: '60vh' }}>
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>You must be logged in to view your orders.</p>
          <Link to="/" className="btn-primary">Go Home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '40px 24px', minHeight: '60vh' }}>
      <h1 className="section-title">Order History 📦</h1>
      
      {isLoading && (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <p style={{ color: 'var(--text-muted)' }}>Loading your orders...</p>
        </div>
      )}

      {error && (
        <div style={{ padding: '20px', background: '#fee', borderRadius: '8px', color: '#c33', marginBottom: '20px' }}>
          <p>{error}</p>
        </div>
      )}

      {!isLoading && orders.length === 0 && !error && (
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <p style={{ color: 'var(--text-muted)', marginBottom: '20px' }}>You haven't placed any orders yet.</p>
          <Link to="/" className="btn-primary">Start Shopping</Link>
        </div>
      )}

      {!isLoading && orders.length > 0 && (
        <div className="orders-list" style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '800px', margin: '0 auto' }}>
          {orders.map(order => (
            <div key={order.id} className="order-card" style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: '12px', padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '16px', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h3 style={{ fontSize: '16px', marginBottom: '4px' }}>Order #{order.id.substring(0, 8)}</h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                    {order.createdAt.toLocaleDateString()} at {order.createdAt.toLocaleTimeString()}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: '18px', fontWeight: 600 }}>₹{order.total}</p>
                  <span style={{ 
                    display: 'inline-block', 
                    padding: '4px 8px', 
                    background: order.status === 'completed' ? '#2ed57320' : '#ffa00020',
                    color: order.status === 'completed' ? '#2ed573' : '#ff6b00',
                    borderRadius: '4px', 
                    fontSize: '12px', 
                    fontWeight: 600, 
                    marginTop: '4px',
                    textTransform: 'capitalize'
                  }}>
                    {order.status}
                  </span>
                </div>
              </div>
              
              <div className="order-items" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {order.items.map((item: any) => (
                  <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <img src={item.image} alt={item.name} style={{ width: '60px', height: '60px', objectFit: 'cover', borderRadius: '8px' }} />
                    <div style={{ flex: 1 }}>
                      <p style={{ fontSize: '15px', fontWeight: 500, marginBottom: '4px' }}>{item.name}</p>
                      <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Qty: {item.quantity} × ₹{item.price}</p>
                    </div>
                    <div style={{ fontSize: '15px', fontWeight: 600 }}>
                      ₹{item.price * item.quantity}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
