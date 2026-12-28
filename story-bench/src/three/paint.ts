import * as THREE from "three";
/** The colours of the workshop, read from the tokens, so that 3D never has a palette of its own. */
export const paint = (name: string) => new THREE.Color(getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim() || "#93a9ad");

let grain: THREE.CanvasTexture | null = null;
/** Faint lines of wood. Drawn once, always the same. */
export function wood(): THREE.CanvasTexture {
  if (grain) return grain;
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) {
    const x = (i * 97) % 256, dark = 0.04 + ((i * 37) % 10) / 90;
    g.strokeStyle = `rgba(0,0,0,${dark})`; g.lineWidth = 1 + (i % 3);
    g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 9 * Math.sin(i), 85, x - 9 * Math.cos(i), 170, x, 256); g.stroke();
  }
  grain = new THREE.CanvasTexture(c);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.colorSpace = THREE.SRGBColorSpace; grain.anisotropy = 4;
  return grain;
}

/** Wood that soaked something up: dark runs, always the same, from none (0) to all of them (1). Paints into `old` when there is one. */
export function stained(amount: number, old?: THREE.CanvasTexture): THREE.CanvasTexture {
  const c = old ? (old.image as HTMLCanvasElement) : document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!, dark = `#${paint("hull-deep").getHexString()}`, pale = `#${paint("ink-soft").getHexString()}`;
  g.drawImage(wood().image as HTMLCanvasElement, 0, 0);
  for (let i = 0; i < 40; i++) {
    const x = (i * 83) % 256, w = 2 + ((i * 29) % 8), from = ((i * 61) % 100) - 40, long = 90 + ((i * 47) % 170);
    g.globalAlpha = amount * (0.35 + ((i * 13) % 10) / 18); g.fillStyle = i % 3 ? dark : pale;
    g.beginPath(); g.moveTo(x - w, from); g.bezierCurveTo(x - w * 0.5, from + long * 0.4, x - w * 0.9, from + long * 0.8, x, from + long); g.bezierCurveTo(x + w * 0.9, from + long * 0.8, x + w * 0.4, from + long * 0.4, x + w, from); g.fill();
  }
  g.globalAlpha = 1;
  const t = old ?? new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
}
