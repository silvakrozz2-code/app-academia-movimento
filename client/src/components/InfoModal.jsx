import React from 'react';
import BottomSheet from './BottomSheet.jsx';

// items: [{ icon, title, text }]
export default function InfoModal({ open, onClose, title, items = [], footer }) {
  return (
    <BottomSheet open={open} onClose={onClose} title={title}>
      <div className="info-sections">
        {items.map((it, i) => (
          <div className="info-section" key={i}>
            <div className="info-section-head">
              <i className={`ti ${it.icon}`} />
              <strong>{it.title}</strong>
            </div>
            <p>{it.text}</p>
          </div>
        ))}
      </div>
      {footer}
    </BottomSheet>
  );
}
