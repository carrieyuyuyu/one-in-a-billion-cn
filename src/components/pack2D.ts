import { PackDef } from '../types/game';
import { PACK_H, PACK_W, loadPackArtFonts, paintPackArt } from './packArt';
import type { PackDrawParams } from './packGL';

/** Same printed pack and tear phases when a WebView cannot keep WebGL alive. */
export function createPack2DRenderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  let art: HTMLCanvasElement | null = null;
  let pack: PackDef | null = null;
  let disposed = false;
  loadPackArtFonts().then(() => { if (!disposed) art = null; });
  return {
    draw(p: PackDrawParams, width: number, height: number) {
      if (!art || pack !== p.pack) {
        art = paintPackArt(p.pack, false);
        pack = p.pack;
      }
      ctx.clearRect(0, 0, width, height);
      const w = height * 4.25 * (p.scale ?? 0.94) / 9;
      const h = w * PACK_H / PACK_W;
      const tear = Math.max(0, Math.min(1, p.tear ?? 0));
      const fly = p.fly ?? 0;
      const cut = w * tear;
      const seal = h * 0.125;
      ctx.save();
      ctx.globalAlpha = p.alpha ?? 1;
      ctx.translate(width / 2, height / 2);
      ctx.rotate(p.roll ?? 0);
      ctx.scale(Math.cos(p.yaw), Math.cos(p.pitch));
      ctx.translate(-w / 2, -h / 2);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, seal);
      ctx.lineTo(cut, seal);
      ctx.lineTo(cut, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.clip();
      ctx.drawImage(art, 0, 0, w, h);
      ctx.restore();
      if (tear > 0) {
        ctx.save();
        ctx.translate(cut + fly * w * 0.75, seal - fly * h * 0.9);
        ctx.rotate(tear * 0.75 + fly * 0.9);
        ctx.translate(-cut, -seal);
        ctx.beginPath();
        ctx.rect(0, 0, cut, seal);
        ctx.clip();
        ctx.drawImage(art, 0, 0, w, h);
        ctx.restore();
      }
      ctx.restore();
    },
    dispose() { disposed = true; art = null; pack = null; }
  };
}
