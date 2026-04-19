import React, { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { doc, onSnapshot } from 'firebase/firestore';
import { defaultSiteSettings } from '../cmsData';

const getLogoUrl = (settings: any) => settings?.logo || settings?.logoUrl || '';

export const Footer: React.FC = () => {
  const [siteSettings, setSiteSettings] = useState(defaultSiteSettings);

  useEffect(() => {
    const unsubSettings = onSnapshot(doc(db, 'settings', 'global'), (docSnap) => {
      if (docSnap.exists()) {
        setSiteSettings(docSnap.data() as any);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, 'settings/global'));

    return () => unsubSettings();
  }, []);

  return (
    <footer className="footer">
      <div className="footer-inner fade-up visible">
        <div className="footer-col">
          {getLogoUrl(siteSettings) ? (
            <img src={getLogoUrl(siteSettings)} alt={siteSettings.siteName} style={{ height: '40px', objectFit: 'contain', marginBottom: '16px' }} />
          ) : (
            <span className="footer-logo">{siteSettings.siteName}</span>
          )}
          <div className="support-time">⏰ Support: {siteSettings.openingHours}</div>
          <p><strong>Address:</strong> {siteSettings.shopAddress}</p>
          <p><strong>Phone:</strong> {siteSettings.phoneNumber}</p>
          <p><strong>Email:</strong> {siteSettings.contactEmail}</p>
        </div>

        <div className="footer-col">
          <h4>Explore</h4>
          <a href="#">Shop All</a>
          <a href="#">FAQ</a>
          <a href="#">Contact Us</a>
          <a href="#">Our Story</a>
          <a href="#">Core Values</a>
          <a href="#">Blogs</a>
        </div>

        <div className="footer-col">
          <h4>Policies & Help</h4>
          <a href="#">Privacy Policy</a>
          <a href="#">Terms & Conditions</a>
          <a href="#">Shipping Policy</a>
          <a href="#">Return / Exchange</a>
          <a href="#">Delete Account</a>
          <a href="#">Return Products</a>
        </div>

        <div className="footer-col">
          <h4>Also Available On</h4>
          <a href="#">Amazon</a>
          <a href="#">Myntra</a>
          <a href="#">Flipkart</a>
          <a href="#">Blinkit</a>
          <a href="#">Zepto</a>
          <a href="#">Nykaa</a>
        </div>

        <div className="footer-col">
          <h4>Newsletter</h4>
          <p>Sign up for new stories and personal offers</p>
          <div className="newsletter-footer">
            <input type="email" placeholder="E-mail" />
            <button type="button">Subscribe →</button>
          </div>
        </div>
      </div>

      <div className="footer-bottom fade-up visible">
        <div className="footer-copy">© {new Date().getFullYear()}, {siteSettings.siteName}. All rights reserved.</div>
        <div className="social-links">
          {siteSettings.instagram && <a href={siteSettings.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><i className="fab fa-instagram"></i></a>}
          {siteSettings.whatsapp && <a href={siteSettings.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp"><i className="fab fa-whatsapp"></i></a>}
        </div>
        <div className="payment-icons">
          <span className="payment-icon">UPI</span>
          <span className="payment-icon">Visa</span>
          <span className="payment-icon">MC</span>
          <span className="payment-icon">RuPay</span>
          <span className="payment-icon">NetBank</span>
          <span className="payment-icon">COD</span>
        </div>
      </div>
    </footer>
  );
};
