import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot } from 'firebase/firestore';

export const AnnouncementBanner: React.FC = () => {
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [dismissed, setDismissed] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('dismissed_announcements') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'announcements'), (snapshot) => {
      const anns = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAnnouncements(anns);
    });
    return () => unsub();
  }, []);

  // Filter active announcements
  const activeAnnouncements = announcements.filter(ann => {
    if (!ann.active) return false;
    if (dismissed.includes(ann.id)) return false;
    
    const now = new Date();
    if (ann.startDate && new Date(ann.startDate) > now) return false;
    if (ann.endDate && new Date(ann.endDate) < now) return false;
    
    return true;
  }).sort((a,b) => {
    const pA = a.priority || 1;
    const pB = b.priority || 1;
    return pB - pA;
  });

  if (activeAnnouncements.length === 0) return null;

  // Show the first valid announcement
  const banner = activeAnnouncements[0];

  const handleDismiss = () => {
    const updated = [...dismissed, banner.id];
    setDismissed(updated);
    localStorage.setItem('dismissed_announcements', JSON.stringify(updated));
  };

  return (
    <div style={{
      background: 'var(--dark)',
      color: '#fff',
      padding: '8px 16px',
      textAlign: 'center',
      fontSize: '14px',
      position: 'relative',
      zIndex: 100
    }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
        <span>{banner.message}</span>
        <button 
          onClick={handleDismiss}
          style={{ 
            background: 'none', 
            border: 'none', 
            color: '#fff', 
            position: 'absolute', 
            right: '16px', 
            cursor: 'pointer',
            padding: '4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
          aria-label="Close announcement"
        >
          <i className="fas fa-times"></i>
        </button>
      </div>
    </div>
  );
};
