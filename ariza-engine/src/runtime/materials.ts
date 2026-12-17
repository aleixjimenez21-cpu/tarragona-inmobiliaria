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

// ── Estilo "stop-motion de plastilina" ─────────────────────────────────────
// Textura de relieve procedural: grumos suaves + huellas de dedo + marcas de
// espátula. Se usa como bumpMap en personajes, ropa y atrezo.
let clayTex: THREE.Texture | null = null;
export function clayBump(): THREE.Texture {
  if (clayTex) return clayTex;
  const N = 512;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!;
  let seed = 1234;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // base gris + grumos (círculos difusos superpuestos, con continuidad en bordes)
  g.fillStyle = '#808080';
  g.fillRect(0, 0, N, N);
  const blob = (x: number, y: number, r: number, a: number, light: boolean) => {
    for (const dx of [-N, 0, N])
      for (const dy of [-N, 0, N]) {
        const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        const col = light ? '255,255,255' : '0,0,0';
        gr.addColorStop(0, `rgba(${col},${a})`);
        gr.addColorStop(1, `rgba(${col},0)`);
        g.fillStyle = gr;
        g.beginPath();
        g.arc(x + dx, y + dy, r, 0, Math.PI * 2);
        g.fill();
      }
  };
  for (let i = 0; i < 260; i++) blob(rnd() * N, rnd() * N, 10 + rnd() * 50, 0.05 + rnd() * 0.08, rnd() > 0.5);
  // huellas dactilares: arcos concéntricos finos
  for (let i = 0; i < 9; i++) {
    const x = rnd() * N, y = rnd() * N, rot = rnd() * Math.PI;
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.scale(1, 0.7);
    for (let k = 3; k < 26; k += 2.2) {
      g.strokeStyle = `rgba(0,0,0,${0.10 * (1 - k / 30)})`;
      g.lineWidth = 0.9;
      g.beginPath();
      g.arc(0, 0, k, Math.PI * (0.1 + rnd() * 0.2), Math.PI * (1.7 + rnd() * 0.2));
      g.stroke();
    }
    g.restore();
  }
  // marcas de espátula/modelado
  for (let i = 0; i < 40; i++) {
    const x = rnd() * N, y = rnd() * N, l = 8 + rnd() * 30, a = rnd() * Math.PI;
    g.strokeStyle = `rgba(${rnd() > 0.5 ? '0,0,0' : '255,255,255'},${0.08 + rnd() * 0.08})`;
    g.lineWidth = 1 + rnd() * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rnd() * 6, y + Math.sin(a) * l * 0.5 + rnd() * 6, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 2);
  clayTex = t;
  return t;
}

/** Plastilina (antes "vinilo"): mate, cálida, con relieve hecho a mano. Firma visual de los personajes. */
export function vinyl(color: string, rough = 0.5): THREE.MeshStandardMaterial {
  const k = key('clay', color, String(rough));
  if (!cache.has(k)) {
    cache.set(
      k,
      new THREE.MeshStandardMaterial({
        color,
        roughness: Math.min(0.92, 0.55 + rough * 0.45),
        metalness: 0,
        bumpMap: clayBump(),
        bumpScale: 4,
        envMapIntensity: 0.7,
      }),
    );
  }
  return cache.get(k) as THREE.MeshStandardMaterial;
}

/** Tela de plastilina (ropa): más rugosa, más relieve. */
export function cloth(color: string): THREE.MeshStandardMaterial {
  const k = key('cloth', color);
  if (!cache.has(k))
    cache.set(k, new THREE.MeshStandardMaterial({ color, roughness: 0.93, metalness: 0, bumpMap: clayBump(), bumpScale: 5, envMapIntensity: 0.6 }));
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
