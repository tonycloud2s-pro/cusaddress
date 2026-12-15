import React from 'react';
import { extractAddressParts } from '../db/customerDb';
import { formatHouseNumberForSlip } from '../printer/slipRenderer';
import type { AppSettings, Customer } from '../types';

interface ThermalPrintSheetProps {
  customer?: Customer | null;
  grabOrderCode?: string;
  settings: AppSettings;
  orderNote?: string;
}

/**
 * Print-friendly large-text DOM fallback rendered only during window.print().
 */
export const ThermalPrintSheet: React.FC<ThermalPrintSheetProps> = ({
  customer,
  grabOrderCode,
  settings,
  orderNote,
}) => {
  if (!customer && !grabOrderCode) return null;

  if (grabOrderCode) {
    const trimmed = grabOrderCode.trim();
    const formattedCode = /^gf-/i.test(trimmed) ? `GF-${trimmed.slice(3)}` : `GF-${trimmed}`;
    return (
      <div id="thermal-print-fallback" className="hidden bg-white text-black">
        <div
          style={{
            maxWidth: settings.paperWidth === 80 ? '80mm' : '58mm',
            margin: '0 auto',
            paddingBottom: '12px',
            fontFamily: "'Noto Sans Thai', 'Sarabun', sans-serif",
            color: '#000000',
          }}
        >
          {/* 1-line explicit blank space at top so text does not touch upper paper edge */}
          <div aria-hidden="true" style={{ fontSize: '18pt', lineHeight: 1.5, userSelect: 'none' }}>
            <div style={{ fontSize: '4pt', lineHeight: 1 }}>.</div>
            <div>&nbsp;</div>
          </div>

          <div style={{ fontSize: '20pt', fontWeight: 700, lineHeight: 1.2, marginBottom: '6px' }}>
            GrabFood
          </div>
          <div style={{ fontSize: '42pt', fontWeight: 800, lineHeight: 1.15 }}>
            {formattedCode}
          </div>

          {/* 1-line explicit blank space at the end for tear/cut clearance */}
          <div aria-hidden="true" style={{ fontSize: '18pt', lineHeight: 1.5, userSelect: 'none' }}>
            <div>&nbsp;</div>
            <div style={{ fontSize: '4pt', lineHeight: 1 }}>.</div>
          </div>
        </div>
      </div>
    );
  }

  if (!customer) return null;

  const parts = extractAddressParts(customer);
  const houseNumber = parts.houseNumber.trim();
  const villageName = parts.villageName.trim();
  const fallbackAddress = !houseNumber && !villageName ? customer.address.trim() : '';
  const houseLine = formatHouseNumberForSlip(houseNumber || fallbackAddress);

  return (
    <div id="thermal-print-fallback" className="hidden bg-white text-black">
      <div
        style={{
          maxWidth: settings.paperWidth === 80 ? '80mm' : '58mm',
          margin: '0 auto',
          paddingBottom: '12px',
          fontFamily: "'Noto Sans Thai', 'Sarabun', sans-serif",
          color: '#000000',
        }}
      >
        {/* 1-line explicit blank space at top so text does not touch upper paper edge */}
        <div aria-hidden="true" style={{ fontSize: '18pt', lineHeight: 1.5, userSelect: 'none' }}>
          <div style={{ fontSize: '4pt', lineHeight: 1 }}>.</div>
          <div>&nbsp;</div>
        </div>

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

        {villageName && (
          <div
            style={{
              fontSize: '26pt',
              fontWeight: 800,
              lineHeight: 1.25,
              whiteSpace: 'pre-line',
              marginBottom: '6px',
            }}
          >
            {villageName}
          </div>
        )}

        {houseLine && (
          <div
            style={{
              fontSize: '28pt',
              fontWeight: 800,
              lineHeight: 1.2,
              whiteSpace: 'pre-line',
              marginBottom: '8px',
            }}
          >
            {houseLine}
          </div>
        )}

        {customer.name.trim() && (
          <div style={{ fontSize: '24pt', fontWeight: 800, lineHeight: 1.25, marginBottom: '8px' }}>
            {customer.name.trim()}
          </div>
        )}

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
              whiteSpace: 'pre-line',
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
              whiteSpace: 'pre-line',
            }}
          >
            ออเดอร์: {orderNote.trim()}
          </div>
        )}

        {/* 1-line explicit blank space at the end for tear/cut clearance */}
        <div aria-hidden="true" style={{ fontSize: '18pt', lineHeight: 1.5, userSelect: 'none' }}>
          <div>&nbsp;</div>
          <div style={{ fontSize: '4pt', lineHeight: 1 }}>.</div>
        </div>
      </div>
    </div>
  );
};
