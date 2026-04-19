import React, { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { db } from '../firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { defaultSiteSettings } from '../cmsData';

export const WhatsAppButton: React.FC = () => {
  const { cart } = useCart();
  const [siteSettings, setSiteSettings] = useState(defaultSiteSettings);

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
      if (docSnap.exists()) {
        setSiteSettings(docSnap.data() as any);
      }
    });
    return () => unsub();
  }, []);

  const handleWhatsAppClick = (e: React.MouseEvent) => {
    e.preventDefault();
    let message = "Hi! I'm interested in your products.";
    
    if (cart && cart.length > 0) {
      message = "Hi! I'd like to order the following items:\n\n";
      cart.forEach(item => {
        message += `- ${item.name} (Qty: ${item.quantity})\n`;
      });
    }
    
    const encodedMessage = encodeURIComponent(message);
    let href = siteSettings.whatsapp || `https://wa.me/${siteSettings.phoneNumber.replace(/\D/g, '')}?text=${encodedMessage}`;
    if (href.includes('wa.me') && !href.includes('text=')) {
        href = href + `?text=${encodedMessage}`;
    }
    window.open(href, '_blank');
  };

  return (
    <div className="whatsapp-container">
      <div className="whatsapp-tooltip">Chat with us</div>
      <a href="#" onClick={handleWhatsAppClick} className="whatsapp-btn" aria-label="Chat on WhatsApp">
        <i className="fab fa-whatsapp"></i>
      </a>
    </div>
  );
};
