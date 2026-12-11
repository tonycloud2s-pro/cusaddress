import React from 'react';
import type { AppSettings, Customer } from '../types';

interface ThermalPrintSheetProps {
  customer: Customer | null;
  settings: AppSettings;
  orderNote?: string;
}

/**
 * Print-friendly large-text DOM fallback rendered only during window.print().
 */
export const ThermalPrintSheet: React.FC<ThermalPrintSheetProps> = ({
  customer,
  settings,
  orderNote,
}) => {
  if (!customer) return null;

  return (
    <div id="thermal-print-fallback" className="hidden bg-white text-black">
      <div
        style={{
          maxWidth: settings.paperWidth === 80 ? '80mm' : '58mm',
          margin: '0 auto',
          fontFamily: "'Noto Sans Thai', 'Sarabun', sans-serif",
          color: '#000000',
        }}
      >
        {settings.shopName.trim() && (
          <div
            style={{
              textAlign: 'center',
              fontSize: '18pt',
              fontWeight: 700,
              borderBottom: '2px solid #000',
              paddingBottom: '6px',
              marginBottom: '10px',
            }}
          >
            {settings.shopName.trim()}
          </div>
        )}

        <div style={{ fontSize: '26pt', fontWeight: 800, lineHeight: 1.2, marginBottom: '8px' }}>
          {customer.name}
        </div>

        <div
          style={{
            fontSize: '30pt',
            fontWeight: 800,
            lineHeight: 1.25,
            whiteSpace: 'pre-line',
            marginBottom: '10px',
          }}
        >
          {customer.address}
        </div>

        {settings.printPhone && customer.phone.trim() && (
          <div style={{ fontSize: '20pt', fontWeight: 700, marginBottom: '10px' }}>
            โทร: {customer.phone.trim()}
          </div>
        )}

        {settings.printNote && customer.note.trim() && (
          <div
            style={{
              border: '3px solid #000',
              padding: '8px 10px',
              fontSize: '18pt',
              fontWeight: 700,
              marginBottom: '10px',
            }}
          >
            หมายเหตุ: {customer.note.trim()}
          </div>
        )}

        {orderNote && orderNote.trim() && (
          <div
            style={{
              borderTop: '2px dashed #000',
              paddingTop: '8px',
              fontSize: '18pt',
              fontWeight: 700,
            }}
          >
            ออเดอร์: {orderNote.trim()}
          </div>
        )}
      </div>
    </div>
  );
};
