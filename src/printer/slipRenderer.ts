import { extractAddressParts } from '../db/customerDb';
import type { AppSettings, PrintSlipOptions } from '../types';

const FONT_STACK = `'Noto Sans Thai', 'Sarabun', 'Sukhumvit Set', 'Thonburi', sans-serif`;

/**
 * Wait briefly for web fonts so canvas text renders with Noto Sans Thai.
 * Never blocks indefinitely when offline.
 */
async function waitForFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.race([
      document.fonts.ready,
      new Promise<void>((resolve) => setTimeout(resolve, 600)),
    ]);
  } catch {
    // Proceed with fallback system Thai fonts
  }
}

/**
 * Segment text into word-like tokens using Thai Intl.Segmenter when available,
 * so Thai addresses wrap between words instead of cutting mid-syllable.
 */
function segmentText(text: string): string[] {
  const IntlAny = Intl as unknown as {
    Segmenter?: new (
      locale: string,
      options: { granularity: 'word' | 'grapheme' }
    ) => { segment: (input: string) => Iterable<{ segment: string }> };
  };

  if (typeof IntlAny.Segmenter === 'function') {
    const segmenter = new IntlAny.Segmenter('th', { granularity: 'word' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }

  return text.split(/(\s+)/).filter(Boolean);
}

/**
 * Wrap multi-line text onto lines that fit within maxWidth without truncating.
 */
function wrapParagraphs(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.replace(/\r\n/g, '\n').split('\n');
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trimEnd();
    if (!trimmed) {
      lines.push('');
      continue;
    }

    const tokens = segmentText(trimmed);
    let currentLine = '';

    for (const token of tokens) {
      const candidate = currentLine + token;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine.trim().length > 0) {
        lines.push(currentLine.trimEnd());
        currentLine = token.trimStart();
      } else {
        currentLine = token;
      }

      // If a single long token (e.g. house number / phone / URL) exceeds maxWidth,
      // split gracefully by character so nothing ever overflows or gets truncated.
      if (ctx.measureText(currentLine).width > maxWidth) {
        let charLine = '';
        for (const ch of Array.from(currentLine)) {
          if (ctx.measureText(charLine + ch).width > maxWidth && charLine.length > 0) {
            lines.push(charLine);
            charLine = ch;
          } else {
            charLine += ch;
          }
        }
        currentLine = charLine;
      }
    }

    if (currentLine.length > 0) {
      lines.push(currentLine.trimEnd());
    }
  }

  return lines;
}

interface DrawCommand {
  height: number;
  draw: (ctx: CanvasRenderingContext2D, y: number) => void;
}

/**
 * Prefix house number with "บ้าน - " unless already prefixed.
 */
export function formatHouseNumberForSlip(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  if (/^บ้าน\s*-/.test(clean)) return clean;
  const withoutOldPrefix = clean.replace(/^บ้านเลขที่\s*/, '').trim();
  return `บ้าน - ${withoutOldPrefix || clean}`;
}

/**
 * Render a high-contrast black-on-white thermal delivery slip onto an HTMLCanvasElement.
 * Width is 384px (58mm) or 576px (80mm).
 */
export async function renderSlipCanvas(options: PrintSlipOptions): Promise<HTMLCanvasElement> {
  await waitForFonts();

  const { customer, settings, orderNote } = options;
  const width = settings.paperWidth === 80 ? 576 : 384;
  const widthFactor = width === 576 ? 1.24 : 1.0;
  const scale = Math.max(0.75, Math.min(1.45, settings.fontScale || 1.0)) * widthFactor;

  const paddingX = width === 576 ? 20 : 12;
  const contentWidth = width - paddingX * 2;

  // Offscreen measurement context
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = width;
  measureCanvas.height = 100;
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Cannot initialize 2D canvas context');
  }

  // Guaranteed 1-line top blank space (~12mm on 58mm, ~15mm on 80mm)
  const topBlankMargin = Math.round(96 * widthFactor);
  const commands: DrawCommand[] = [];
  let totalHeight = topBlankMargin;

  const pushSpacer = (h: number) => {
    commands.push({ height: h, draw: () => {} });
    totalHeight += h;
  };

  const pushLine = (thickness: number, dashed = false) => {
    const h = thickness + 16;
    commands.push({
      height: h,
      draw: (ctx, y) => {
        ctx.save();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = thickness;
        if (dashed) {
          ctx.setLineDash([8, 6]);
        }
        ctx.beginPath();
        ctx.moveTo(paddingX, y + h / 2);
        ctx.lineTo(width - paddingX, y + h / 2);
        ctx.stroke();
        ctx.restore();
      },
    });
    totalHeight += h;
  };

  const pushTextBlock = (
    text: string,
    fontSize: number,
    fontWeight: number,
    lineHeightRatio: number,
    align: 'left' | 'center' = 'left'
  ) => {
    const font = `${fontWeight} ${Math.round(fontSize)}px ${FONT_STACK}`;
    mCtx.font = font;
    const lines = wrapParagraphs(mCtx, text, contentWidth);
    const lineHeight = Math.round(fontSize * lineHeightRatio);
    const blockHeight = Math.max(lineHeight, lines.length * lineHeight);

    commands.push({
      height: blockHeight,
      draw: (ctx, y) => {
        ctx.save();
        ctx.fillStyle = '#000000';
        ctx.font = font;
        ctx.textBaseline = 'top';
        ctx.textAlign = align;
        const drawX = align === 'center' ? width / 2 : paddingX;
        lines.forEach((line, idx) => {
          ctx.fillText(line, drawX, y + idx * lineHeight + 2);
        });
        ctx.restore();
      },
    });

    totalHeight += blockHeight;
  };

  // 1. Optional Shop Header
  const shopName = settings.shopName.trim();
  if (shopName) {
    pushTextBlock(shopName, 26 * scale, 700, 1.3, 'center');
    pushLine(2, false);
  }

  // Extract customer fields in requested print order:
  // 4.1 ชื่อหมู่บ้าน -> 4.2 บ้านเลขที่ <เลขที่บ้าน> -> ชื่อลูกค้า (ถ้ามี) -> เบอร์โทร (ถ้ามี)
  const parts = extractAddressParts(customer);
  const houseNumber = parts.houseNumber.trim();
  const villageName = parts.villageName.trim();
  const fallbackAddress = !houseNumber && !villageName ? customer.address.trim() : '';
  const houseLine = formatHouseNumberForSlip(houseNumber || fallbackAddress);

  // 4.1 Village / Project Name (First line, Extra Bold)
  if (villageName) {
    pushTextBlock(villageName, 48 * scale, 800, 1.24, 'left');
  }

  // 4.2 House Number prefixed with "บ้านเลขที่ " (Second line, Largest text, Extra Bold)
  if (houseLine) {
    if (villageName) pushSpacer(6);
    pushTextBlock(houseLine, 54 * scale, 800, 1.2, 'left');
  }

  // 3. Customer Name (optional, ~44px base, Bold)
  if (customer.name.trim()) {
    pushSpacer(10);
    pushTextBlock(customer.name.trim(), 44 * scale, 800, 1.24, 'left');
  }

  // 4. Phone Number (if enabled and present: ~38px base)
  if (settings.printPhone && customer.phone.trim()) {
    pushSpacer(10);
    pushTextBlock(`โทร: ${customer.phone.trim()}`, 38 * scale, 700, 1.25, 'left');
  }

  // 5. Customer Permanent Note inside a bold bordered box (~36px base)
  if (settings.printNote && customer.note.trim()) {
    pushSpacer(14);
    const noteFontSize = Math.round(33 * scale);
    const noteFont = `700 ${noteFontSize}px ${FONT_STACK}`;
    const boxPaddingX = 14;
    const boxPaddingY = 12;
    mCtx.font = noteFont;
    const noteLines = wrapParagraphs(mCtx, `หมายเหตุ: ${customer.note.trim()}`, contentWidth - boxPaddingX * 2);
    const noteLineH = Math.round(noteFontSize * 1.28);
    const boxHeight = noteLines.length * noteLineH + boxPaddingY * 2;

    commands.push({
      height: boxHeight,
      draw: (ctx, y) => {
        ctx.save();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 3;
        ctx.strokeRect(paddingX + 1.5, y + 1.5, contentWidth - 3, boxHeight - 3);
        ctx.fillStyle = '#000000';
        ctx.font = noteFont;
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        noteLines.forEach((line, idx) => {
          ctx.fillText(line, paddingX + boxPaddingX, y + boxPaddingY + idx * noteLineH);
        });
        ctx.restore();
      },
    });

    totalHeight += boxHeight;
  }

  // 6. Optional Order Note at bottom with thin separator line
  const cleanOrderNote = orderNote?.trim() ?? '';
  if (cleanOrderNote) {
    pushSpacer(10);
    pushLine(2, true);
    pushTextBlock(`ออเดอร์: ${cleanOrderNote}`, 35 * scale, 700, 1.28, 'left');
  }

  // 7. Guaranteed 1-line bottom blank space (~12.5mm on 58mm, ~15.5mm on 80mm) for clean tear clearance
  const bottomBlankMargin = Math.round(100 * widthFactor);
  totalHeight += bottomBlankMargin;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.ceil(totalHeight);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Cannot initialize output 2D canvas context');
  }

  // Pure white background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Tiny 2x2px anchor dot at top prevents printer firmware from stripping leading white raster rows
  ctx.fillStyle = '#000000';
  ctx.fillRect(paddingX, 0, 2, 2);

  let cursorY = topBlankMargin;
  for (const cmd of commands) {
    cmd.draw(ctx, cursorY);
    cursorY += cmd.height;
  }

  // Tiny 2x2px anchor dot at the very bottom prevents printer firmware from trimming trailing white raster rows
  ctx.fillStyle = '#000000';
  ctx.fillRect(paddingX, canvas.height - 2, 2, 2);

  return canvas;
}

/**
 * Render a sample test slip for verifying paper width and printer alignment.
 */
export async function renderTestSlipCanvas(settings: AppSettings): Promise<HTMLCanvasElement> {
  return renderSlipCanvas({
    customer: {
      id: 'test-print',
      houseNumber: '99/123 ซอย 5',
      villageName: 'หมู่บ้านตัวอย่าง เฟส 1',
      name: 'ทดสอบเครื่องพิมพ์ (Test)',
      address: '99/123 ซอย 5\nหมู่บ้านตัวอย่าง เฟส 1',
      phone: '081-234-5678',
      note: 'วางหน้าประตูได้เลย',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      printCount: 1,
      lastPrintedAt: Date.now(),
    },
    settings,
    orderNote: '2 กล่อง · จ่ายเงินแล้ว',
  });
}

/**
 * Render a GrabFood order slip ("GrabFood" + extra-large "GF-XXX") with 1-line top & bottom clearance.
 */
export async function renderGrabOrderSlipCanvas(
  rawOrderCode: string,
  settings: AppSettings
): Promise<HTMLCanvasElement> {
  await waitForFonts();

  const trimmed = rawOrderCode.trim();
  const orderCode = /^gf-/i.test(trimmed)
    ? `GF-${trimmed.slice(3)}`
    : `GF-${trimmed}`;

  const width = settings.paperWidth === 80 ? 576 : 384;
  const widthFactor = width === 576 ? 1.24 : 1.0;
  const scale = Math.max(0.75, Math.min(1.45, settings.fontScale || 1.0)) * widthFactor;

  const paddingX = width === 576 ? 20 : 12;
  const contentWidth = width - paddingX * 2;

  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = width;
  measureCanvas.height = 100;
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Cannot initialize 2D canvas context');
  }

  const headerFontSize = Math.round(42 * scale);
  const headerFont = `700 ${headerFontSize}px ${FONT_STACK}`;
  const headerHeight = Math.round(headerFontSize * 1.2);

  let orderFontSize = Math.round(92 * scale);
  const minOrderFontSize = Math.round(34 * widthFactor);
  while (orderFontSize > minOrderFontSize) {
    mCtx.font = `800 ${orderFontSize}px ${FONT_STACK}`;
    if (mCtx.measureText(orderCode).width <= contentWidth) {
      break;
    }
    orderFontSize -= 2;
  }

  const orderFont = `800 ${orderFontSize}px ${FONT_STACK}`;
  const orderHeight = Math.round(orderFontSize * 1.15);

  // Guaranteed 1-line top blank space (~16mm on 58mm, ~20mm on 80mm) and 1-line bottom tear clearance
  const topBlankMargin = Math.round(128 * widthFactor);
  const gapY = Math.round(10 * widthFactor);
  const bottomBlankMargin = Math.round(100 * widthFactor);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.ceil(topBlankMargin + headerHeight + gapY + orderHeight + bottomBlankMargin);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Cannot initialize output 2D canvas context');
  }

  // Pure white background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#000000';
  // Tiny 2x2px anchor dot at top prevents printer firmware from stripping leading white raster rows
  ctx.fillRect(paddingX, 0, 2, 2);

  // Line 1: GrabFood
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.font = headerFont;
  ctx.fillText('GrabFood', paddingX, topBlankMargin);

  // Line 2: GF-<order>
  ctx.font = orderFont;
  ctx.fillText(orderCode, paddingX, topBlankMargin + headerHeight + gapY);

  // Tiny 2x2px anchor dot at bottom prevents firmware from trimming trailing blank feed
  ctx.fillRect(paddingX, canvas.height - 2, 2, 2);

  return canvas;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob);
      } else {
        reject(new Error('Failed to export slip canvas to PNG'));
      }
    }, 'image/png');
  });
}
