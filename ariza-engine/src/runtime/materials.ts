import * as THREE from 'three';

/**
 * Paleta oficial "Ariza Universe".
 * Mediterráneo cálido + aluminio frío + un naranja de señal que solo usa la marca.
 */
export const PALETTE = {
  // Marca
  signal: '#FF5A1F',     // Naranja Ariza (acento, nunca de fondo)
  graphite: '#1B1F24',   // Texto, contornos
  alu: '#C9CED6',        // Aluminio natural
  aluDark: '#3A3F46',    // Aluminio antracita (RAL 7016 aprox.)
  cream: '#F4EBDD',      // Paredes de piso español
  terracotta: '#C8553D', // Baldosa / cerámica
  sea: '#2F7DD1',        // Azul mediterráneo
  butter: '#FFD23F',     // Amarillo subrayado / palabra activa
  olive: '#7A8B3A',
  // Pieles (variedad realista)
  skinA: '#E9B48F',
  skinB: '#D99A72',
  skinC: '#C68863',
  skinD: '#F1C7A5',
};

const cache = new Map<string, THREE.Material>();

function key(kind: string, color: string, extra = '') {
  return `${kind}:${color}:${extra}`;
}

/** Vinilo: plástico suave con barniz. Es la firma visual de los personajes. */
export function vinyl(color: string, rough = 0.5): THREE.MeshPhysicalMaterial {
  const k = key('vinyl', color, String(rough));
  if (!cache.has(k)) {
    cache.set(
      k,
      new THREE.MeshPhysicalMaterial({
        color,
        roughness: rough,
        metalness: 0,
        clearcoat: 0.35,
        clearcoatRoughness: 0.45,
        sheen: 0.25,
        sheenRoughness: 0.6,
        sheenColor: new THREE.Color('#ffffff'),
      }),
    );
  }
  return cache.get(k) as THREE.MeshPhysicalMaterial;
}

/** Tela mate (ropa). */
export function cloth(color: string): THREE.MeshStandardMaterial {
  const k = key('cloth', color);
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.88, metalness: 0 }));
  return cache.get(k) as THREE.MeshStandardMaterial;
}

/** Superficies de escenario. */
export function matte(color: string, rough = 0.8): THREE.MeshStandardMaterial {
  const k = key('matte', color, String(rough));
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }));
  return cache.get(k) as THREE.MeshStandardMaterial;
}

/** Aluminio (el producto). Necesita environment map para lucir. */
export function aluminium(color = PALETTE.alu, rough = 0.28): THREE.MeshStandardMaterial {
  const k = key('alu', color, String(rough));
  if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 1 }));
  return cache.get(k) as THREE.MeshStandardMaterial;
}

export function glass(): THREE.MeshPhysicalMaterial {
  const k = 'glass';
  if (!cache.has(k)) {
    cache.set(
      k,
      new THREE.MeshPhysicalMaterial({
        color: '#dfefff',
        roughness: 0.05,
        metalness: 0,
        transparent: true,
        opacity: 0.18,
        clearcoat: 1,
        envMapIntensity: 1.6,
        depthWrite: false,
      }),
    );
  }
  return cache.get(k) as THREE.MeshPhysicalMaterial;
}

export function emissive(color: string, intensity = 1): THREE.MeshStandardMaterial {
  const k = key('emi', color, String(intensity));
  if (!cache.has(k))
    cache.set(k, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 1 }));
  return cache.get(k) as THREE.MeshStandardMaterial;
}

export function flat(color: string): THREE.MeshBasicMaterial {
  const k = key('flat', color);
  if (!cache.has(k)) cache.set(k, new THREE.MeshBasicMaterial({ color }));
  return cache.get(k) as THREE.MeshBasicMaterial;
}

/** Textura procedural de baldosas (canvas) — sin assets externos. */
export function tileTexture(a: string, b: string, grout = '#e8e1d6', n = 8, style: 'check' | 'plain' | 'hydraulic' = 'check') {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  const s = 512 / n;
  g.fillStyle = grout;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      g.fillStyle = style === 'check' ? ((i + j) % 2 ? a : b) : a;
      g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4);
      if (style === 'hydraulic') {
        g.fillStyle = b;
        g.beginPath();
        g.arc(i * s + s / 2, j * s + s / 2, s * 0.28, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = a;
        g.beginPath();
        g.arc(i * s + s / 2, j * s + s / 2, s * 0.14, 0, Math.PI * 2);
        g.fill();
        for (const [cx, cy] of [[0, 0], [s, 0], [0, s], [s, s]]) {
          g.fillStyle = b;
          g.beginPath();
          g.arc(i * s + cx, j * s + cy, s * 0.22, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function texturedMatte(tex: THREE.Texture, repeat: [number, number], rough = 0.6) {
  const t = tex.clone();
  t.needsUpdate = true;
  t.repeat.set(repeat[0], repeat[1]);
  return new THREE.MeshStandardMaterial({ map: t, roughness: rough, metalness: 0 });
}

/** Textura de madera procedural. */
export function woodTexture(base = '#9a6b45', dark = '#7a5133') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1024;
  const g = c.getContext('2d')!;
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 1024);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = dark;
    g.globalAlpha = 0.08 + rnd() * 0.18;
    g.lineWidth = 1 + rnd() * 4;
    const x = rnd() * 256;
    g.beginPath();
    g.moveTo(x, 0);
    for (let y = 0; y <= 1024; y += 32) g.lineTo(x + Math.sin(y * 0.01 + i) * 6 * rnd(), y);
    g.stroke();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
