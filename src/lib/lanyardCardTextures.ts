import { PROFILE } from './profile';

const CARD_W = 1024;
const CARD_H = 1440;

// Back-face Buy Me a Coffee badge bounds in canvas px + matching UV space (v=1 top, v=0 bottom)
const COFFEE_BOX = { x: CARD_W - 80 - 80, y: CARD_H - 146, size: 80 };
const HIT_PAD = 20;
export const COFFEE_BADGE_UV = {
  uMin: (COFFEE_BOX.x - HIT_PAD) / CARD_W,
  uMax: (COFFEE_BOX.x + COFFEE_BOX.size + HIT_PAD) / CARD_W,
  vMin: 1 - (COFFEE_BOX.y + COFFEE_BOX.size + HIT_PAD) / CARD_H,
  vMax: 1 - (COFFEE_BOX.y - HIT_PAD) / CARD_H,
};

function drawCoffeeIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Delicate rising steam curls
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-7, -11);
  ctx.quadraticCurveTo(-10, -15.5, -7, -20);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(2, -11);
  ctx.quadraticCurveTo(-1, -15.5, 2, -20);
  ctx.stroke();

  // Minimal line-art rounded ceramic cup body
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(-14, -4);
  ctx.lineTo(10, -4);
  ctx.lineTo(10, 8);
  ctx.quadraticCurveTo(10, 17, 1, 17);
  ctx.lineTo(-5, 17);
  ctx.quadraticCurveTo(-14, 17, -14, 8);
  ctx.closePath();
  ctx.stroke();

  // Subtle curved handle on right
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(14.5, 0);
  ctx.arc(14.5, 5, 5, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(10, 10);
  ctx.stroke();

  // Clean base saucer line
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-14, 22);
  ctx.lineTo(11, 22);
  ctx.stroke();

  ctx.restore();
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawAtmosphericBackdrop(ctx: CanvasRenderingContext2D) {
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, '#365277');
  bg.addColorStop(0.45, '#1e2e45');
  bg.addColorStop(1, '#090c12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Subtle warm rim glow top-right
  const glow = ctx.createRadialGradient(CARD_W * 0.88, CARD_H * 0.12, 20, CARD_W * 0.88, CARD_H * 0.12, 520);
  glow.addColorStop(0, 'rgba(254, 240, 210, 0.22)');
  glow.addColorStop(1, 'rgba(254, 240, 210, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Subtle architectural grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1.5;
  const step = 128;
  for (let x = step; x < CARD_W; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CARD_H);
    ctx.stroke();
  }
  for (let y = step; y < CARD_H; y += step) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CARD_W, y);
    ctx.stroke();
  }

  // Tiny '+' crosshair markers
  ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
  ctx.font = '500 28px monospace';
  ctx.fillText('+', CARD_W - 86, 250);
  ctx.fillText('+', 64, 780);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line + (line ? ' ' : '') + words[i];
    const { width } = ctx.measureText(testLine);
    if (width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) ctx.fillText(line, x, currY);
  return currY + lineHeight;
}

function loadMascot(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function generateLanyardCardTextures(): Promise<{
  frontImage: string;
  backImage: string;
  strapImage: string;
}> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback fonts
    }
  }

  const mascot = await loadMascot('/mascot/react_happy.webp');

  // ==================== FRONT TEXTURE ====================
  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = CARD_W;
  frontCanvas.height = CARD_H;
  const fctx = frontCanvas.getContext('2d');

  if (fctx) {
    drawAtmosphericBackdrop(fctx);

    // Full-bleed portrait blended into bottom vignette
    if (mascot) {
      const targetH = CARD_H * 0.78;
      const targetW = (mascot.width / mascot.height) * targetH;
      const dx = (CARD_W - targetW) / 2;
      const dy = CARD_H - targetH - 40;
      fctx.drawImage(mascot, dx, dy, targetW, targetH);
    }

    // Bottom dark gradient vignette for crisp white typography
    const vig = fctx.createLinearGradient(0, CARD_H * 0.44, 0, CARD_H);
    vig.addColorStop(0, 'rgba(8, 10, 16, 0)');
    vig.addColorStop(0.42, 'rgba(8, 10, 16, 0.72)');
    vig.addColorStop(1, 'rgba(7, 9, 14, 0.96)');
    fctx.fillStyle = vig;
    fctx.fillRect(0, CARD_H * 0.44, CARD_W, CARD_H * 0.56);

    // Top-left geometric globe mark + "Sohail / Studio"
    fctx.save();
    fctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    fctx.lineWidth = 4;
    const gx = 104;
    const gy = 148;
    const gr = 32;
    fctx.beginPath();
    fctx.arc(gx, gy, gr, 0, Math.PI * 2);
    fctx.stroke();
    fctx.beginPath();
    fctx.ellipse(gx, gy, 15, gr, 0, 0, Math.PI * 2);
    fctx.stroke();
    fctx.beginPath();
    fctx.moveTo(gx - gr, gy);
    fctx.lineTo(gx + gr, gy);
    fctx.stroke();

    fctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    fctx.font = '600 32px Inter, system-ui, sans-serif';
    fctx.fillText('Sohail', 156, 142);
    fctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    fctx.font = '500 30px Inter, system-ui, sans-serif';
    fctx.fillText('Studio', 156, 178);
    fctx.restore();

    // Top-right Available badge
    fctx.fillStyle = '#34d399';
    fctx.beginPath();
    fctx.arc(CARD_W - 226, 146, 8, 0, Math.PI * 2);
    fctx.fill();
    fctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    fctx.font = '500 28px Inter, system-ui, sans-serif';
    fctx.fillText(PROFILE.availability, CARD_W - 204, 155);

    // Bold "Developer" role headline
    fctx.fillStyle = '#ffffff';
    fctx.font = '600 116px Inter, system-ui, sans-serif';
    fctx.fillText('Developer', 76, CARD_H - 310);

    // Bottom-left two-line name
    fctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    fctx.font = '500 40px Inter, system-ui, sans-serif';
    fctx.fillText('Sohail', 76, CARD_H - 160);
    fctx.fillText('Akhtar', 76, CARD_H - 110);

    // Bottom-right two-line subtitle
    fctx.textAlign = 'right';
    fctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
    fctx.font = '400 30px Inter, system-ui, sans-serif';
    fctx.fillText('Creative & Full-Stack', CARD_W - 76, CARD_H - 155);
    fctx.fillText(PROFILE.location, CARD_W - 76, CARD_H - 112);
    fctx.textAlign = 'left';

    // Subtle bottom flip hint
    fctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
    fctx.font = '500 24px Inter, system-ui, sans-serif';
    fctx.fillText('Click to flip  ·  Drag to swing', 76, CARD_H - 52);
  }

  // ==================== BACK TEXTURE ====================
  const backCanvas = document.createElement('canvas');
  backCanvas.width = CARD_W;
  backCanvas.height = CARD_H;
  const bctx = backCanvas.getContext('2d');

  if (bctx) {
    drawAtmosphericBackdrop(bctx);

    // Darken back slightly for crisp reading
    bctx.fillStyle = 'rgba(6, 8, 13, 0.45)';
    bctx.fillRect(0, 0, CARD_W, CARD_H);

    // Header
    bctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    bctx.font = '600 26px ui-monospace, SFMono-Regular, monospace';
    bctx.fillText('ABOUT  //  PROFILE', 80, 230);

    // Allura signature
    bctx.fillStyle = '#ffffff';
    bctx.font = "400 112px 'Allura', cursive";
    bctx.fillText(PROFILE.name, 80, 355);

    // Role
    bctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
    bctx.font = '500 34px Inter, system-ui, sans-serif';
    bctx.fillText(PROFILE.role, 80, 412);

    // Divider
    bctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.moveTo(80, 462);
    bctx.lineTo(CARD_W - 80, 462);
    bctx.stroke();

    // Bio
    bctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    bctx.font = '400 40px Inter, system-ui, sans-serif';
    const nextY = wrapText(bctx, PROFILE.bio, 80, 545, CARD_W - 160, 58);

    // Core Stack
    const stackTop = Math.max(nextY + 46, 840);
    bctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    bctx.font = '600 24px ui-monospace, SFMono-Regular, monospace';
    bctx.fillText('CORE STACK', 80, stackTop);

    let px = 80;
    let py = stackTop + 36;
    bctx.font = '500 30px Inter, system-ui, sans-serif';
    for (const tech of PROFILE.stack) {
      const tw = bctx.measureText(tech).width + 52;
      if (px + tw > CARD_W - 80) {
        px = 80;
        py += 74;
      }
      drawRoundedRectPath(bctx, px, py, tw, 56, 14);
      bctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      bctx.fill();
      bctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      bctx.lineWidth = 2;
      bctx.stroke();

      bctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      bctx.fillText(tech, px + 26, py + 38);
      px += tw + 18;
    }

    // Bottom contact / resume bar
    bctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    bctx.beginPath();
    bctx.moveTo(80, CARD_H - 190);
    bctx.lineTo(CARD_W - 80, CARD_H - 190);
    bctx.stroke();

    bctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    bctx.font = '500 32px Inter, system-ui, sans-serif';
    bctx.fillText(PROFILE.email, 80, CARD_H - 120);

    bctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    bctx.font = '500 24px Inter, system-ui, sans-serif';
    bctx.fillText('Click to flip back', 80, CARD_H - 64);

    // Minimal monochrome glass Buy Me a Coffee button matching CORE STACK chips
    const { x: bx, y: by, size: bs } = COFFEE_BOX;
    drawRoundedRectPath(bctx, bx, by, bs, bs, bs / 2);
    bctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    bctx.fill();
    bctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    bctx.lineWidth = 2;
    bctx.stroke();
    drawCoffeeIcon(bctx, bx + bs / 2 - 1, by + bs / 2 + 1);
  }

  // ==========================================================
  // 3. WOVEN STRAP TEXTURE (620 x 192, tiles along band)
  // ==========================================================
  const strapCanvas = document.createElement('canvas');
  strapCanvas.width = 620;
  strapCanvas.height = 192;
  const sctx = strapCanvas.getContext('2d');
  if (sctx) {
    // Deep woven slate base
    sctx.fillStyle = '#1b1f29';
    sctx.fillRect(0, 0, 620, 192);

    // Subtle woven rib texture across the strap
    sctx.fillStyle = 'rgba(255, 255, 255, 0.045)';
    for (let x = 0; x < 620; x += 6) {
      sctx.fillRect(x, 0, 2, 192);
    }

    // Stitched selvedge borders (top & bottom edges of the horizontal image)
    sctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    for (let x = 8; x < 620; x += 20) {
      sctx.fillRect(x, 12, 10, 3);
      sctx.fillRect(x, 177, 10, 3);
    }

    // Crisp woven brand lettering sized to fit cleanly above the clamp
    sctx.textBaseline = 'middle';
    sctx.textAlign = 'center';
    sctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    sctx.font = '700 32px "Plus Jakarta Sans", Inter, system-ui, sans-serif';
    sctx.fillText('SOHAIL STUDIO', 185, 97);

    // Minimalist divider dot
    sctx.fillStyle = '#34d399';
    sctx.beginPath();
    sctx.arc(348, 96, 5, 0, Math.PI * 2);
    sctx.fill();

    // Secondary woven tag
    sctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    sctx.font = '600 26px ui-monospace, SFMono-Regular, monospace';
    sctx.fillText('CREATIVE DEV', 485, 97);
  }

  const toImageUrl = (canvas: HTMLCanvasElement): Promise<string> =>
    new Promise((resolve) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(URL.createObjectURL(blob));
          } else {
            resolve(canvas.toDataURL('image/webp', 0.92));
          }
        },
        'image/webp',
        0.92
      );
    });

  const [frontImage, backImage, strapImage] = await Promise.all([
    toImageUrl(frontCanvas),
    toImageUrl(backCanvas),
    toImageUrl(strapCanvas),
  ]);

  return { frontImage, backImage, strapImage };
}
