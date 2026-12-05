import * as THREE from 'three';

let cachedPalmTex: THREE.CanvasTexture | null = null;
let cachedFernTex: THREE.CanvasTexture | null = null;
let cachedCloudTex: THREE.CanvasTexture | null = null;
let cachedFoliageBarkTex: THREE.CanvasTexture | null = null;

/**
 * Gera uma textura procedural de alta definição (alpha cutout) para frondes de palmeira tropical
 * com ráquis central e folíolos individuais arqueados (referência visual Far Cry 3 / Canaima).
 */
export function getPalmFrondTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  if (cachedPalmTex) return cachedPalmTex;
  const W = 256;
  const H = 512;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);

  // Ráquis central (talo principal da fronde)
  const stemGrad = ctx.createLinearGradient(0, H, 0, 0);
  stemGrad.addColorStop(0, '#4f6d24');
  stemGrad.addColorStop(0.5, '#5d822a');
  stemGrad.addColorStop(1, '#7ea839');
  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H - 6);
  ctx.lineTo(W * 0.5, 16);
  ctx.stroke();

  // 26 pares de folíolos plumosos afiados com variação de brilho solar
  const pairs = 26;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1); // 0 na base, 1 na ponta
    const y = H - 22 - t * (H - 44);
    const env = Math.sin(Math.pow(t, 0.72) * Math.PI);
    const len = (24 + env * 96) * (0.92 + Math.sin(i * 3.7) * 0.08);
    const baseW = 7.5 + env * 5.0;
    const droop = 10 + (1 - t) * 24 + env * 12;

    for (const side of [-1, 1]) {
      const tipX = W * 0.5 + side * len;
      const tipY = y - 18 + droop * 0.45;
      const cpX = W * 0.5 + side * len * 0.55;
      const cpY = y - 16 - env * 6;

      const g = ctx.createLinearGradient(W * 0.5, y, tipX, tipY);
      const shade = (i % 3 === 0 ? 12 : 0) + Math.round(t * 24);
      g.addColorStop(0, `rgb(${42 + shade}, ${88 + shade}, ${26 + Math.round(shade * 0.4)})`);
      g.addColorStop(0.55, `rgb(${62 + shade}, ${126 + shade}, ${34 + Math.round(shade * 0.5)})`);
      g.addColorStop(1, `rgb(${98 + shade}, ${156 + shade}, ${44 + Math.round(shade * 0.6)})`);

      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(W * 0.5, y + baseW * 0.45);
      ctx.quadraticCurveTo(cpX, cpY - baseW * 0.55, tipX, tipY);
      ctx.quadraticCurveTo(cpX, cpY + baseW * 0.55, W * 0.5, y - baseW * 0.45);
      ctx.closePath();
      ctx.fill();

      // Nervura luminosa sutil em cada folíolo
      ctx.strokeStyle = 'rgba(186, 224, 96, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(W * 0.5, y);
      ctx.quadraticCurveTo(cpX, cpY, tipX, tipY);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  cachedPalmTex = tex;
  return tex;
}

/**
 * Gera uma textura procedural de samambaia tropical exuberante (alpha cutout) para primeiro plano,
 * trilhas úmidas e margens da cachoeira.
 */
export function getFernFrondTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  if (cachedFernTex) return cachedFernTex;
  const W = 256;
  const H = 384;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);

  ctx.strokeStyle = '#3f6820';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(W * 0.5, H - 4);
  ctx.lineTo(W * 0.5, 14);
  ctx.stroke();

  const pairs = 19;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = H - 22 - t * (H - 40);
    const env = Math.sin(Math.pow(t, 0.65) * Math.PI);
    const len = 16 + env * 102;
    const width = 9 + env * 7;

    for (const side of [-1, 1]) {
      const tipX = W * 0.5 + side * len;
      const tipY = y - 14 - t * 6;
      const midX = W * 0.5 + side * len * 0.52;
      const midY = y - 10;

      const grad = ctx.createLinearGradient(W * 0.5, y, tipX, tipY);
      grad.addColorStop(0, '#27591d');
      grad.addColorStop(0.6, '#438c2b');
      grad.addColorStop(1, '#7bbf3b');
      ctx.fillStyle = grad;

      ctx.beginPath();
      ctx.moveTo(W * 0.5, y + width * 0.45);
      ctx.quadraticCurveTo(midX, midY - width * 0.72, tipX, tipY);
      ctx.quadraticCurveTo(midX, midY + width * 0.65, W * 0.5, y - width * 0.42);
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  cachedFernTex = tex;
  return tex;
}

/**
 * Gera uma textura procedural de nuvem/bruma fibrosa multi-oitava (FBM) para as nuvens
 * que abraçam o cume do Monte Roraima e o spray fino da cachoeira.
 */
export function getWispyCloudTexture(): THREE.CanvasTexture {
  if (cachedCloudTex) return cachedCloudTex;
  const N = 128;
  const cv = document.createElement('canvas');
  cv.width = N;
  cv.height = N;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(N, N);

  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const vnoise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash(ix, iy);
    const b = hash(ix + 1, iy);
    const c = hash(ix, iy + 1);
    const d = hash(ix + 1, iy + 1);
    return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy;
  };
  const fbm = (x: number, y: number) => {
    let v = 0;
    let amp = 0.54;
    let freq = 1;
    for (let o = 0; o < 4; o++) {
      v += amp * vnoise(x * freq, y * freq);
      freq *= 2.05;
      amp *= 0.48;
    }
    return v;
  };

  for (let j = 0; j < N; j++) {
    for (let i = 0; i < N; i++) {
      const nx = (i / (N - 1)) * 2 - 1;
      const ny = (j / (N - 1)) * 2 - 1;
      const r = Math.hypot(nx * 0.92, ny * 1.15);
      const radial = Math.max(0, 1 - r);
      const softRadial = radial * radial * (3 - 2 * radial);
      const n = fbm(nx * 2.4 + 4.3, ny * 2.8 + 1.9);
      const wisp = Math.max(0, Math.min(1, (n - 0.24) * 1.65));
      const alpha = Math.max(0, Math.min(1, softRadial * (0.45 + 0.75 * wisp)));
      // Leve sombreamento interno: topo mais claro, base levemente azulada
      const lit = Math.max(0, Math.min(1, 0.72 + (-ny) * 0.22 + (n - 0.5) * 0.28));
      const idx = (j * N + i) * 4;
      img.data[idx] = Math.round(234 + lit * 21);
      img.data[idx + 1] = Math.round(236 + lit * 19);
      img.data[idx + 2] = Math.round(244 + lit * 11);
      img.data[idx + 3] = Math.round(alpha * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cachedCloudTex = tex;
  return tex;
}

/**
 * Textura procedural de casca fibrosa para troncos de palmeiras e árvores tropicais.
 */
export function getBarkTexture(maxAnisotropy = 4): THREE.CanvasTexture {
  if (cachedFoliageBarkTex) return cachedFoliageBarkTex;
  const W = 128;
  const H = 256;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#5a4332';
  ctx.fillRect(0, 0, W, H);

  // Estrias verticais e anéis naturais de palmeira/casca tropical
  for (let y = 0; y < H; y += 12) {
    ctx.fillStyle = 'rgba(28, 19, 13, 0.34)';
    ctx.fillRect(0, y, W, 2 + (y % 3));
    ctx.fillStyle = 'rgba(130, 102, 76, 0.22)';
    ctx.fillRect(0, y + 3, W, 2);
  }
  for (let x = 0; x < W; x += 4) {
    ctx.fillStyle = x % 8 === 0 ? 'rgba(30, 22, 16, 0.22)' : 'rgba(125, 105, 78, 0.16)';
    ctx.fillRect(x, 0, 2, H);
  }
  // Musgo úmido salpicado
  for (let i = 0; i < 60; i++) {
    const mx = (Math.sin(i * 41.3) * 0.5 + 0.5) * W;
    const my = (Math.cos(i * 19.7) * 0.5 + 0.5) * H;
    ctx.fillStyle = 'rgba(58, 96, 36, 0.24)';
    ctx.beginPath();
    ctx.ellipse(mx, my, 8, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  cachedFoliageBarkTex = tex;
  return tex;
}

/**
 * Cria um mapa de ambiente IBL (PMREM) externo fiel à hora dourada de Canaima/Roraima:
 * zênite azul atmosférico, horizonte dourado-pêssego, disco solar intenso e rebote esmeralda da selva.
 * Substitui o RoomEnvironment cinzento para dar reflexos PBR realistas na água e nas rochas úmidas.
 */
export function createCanaimaEnvironment(renderer: THREE.WebGLRenderer, sunDir: THREE.Vector3): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uSun: { value: sunDir.clone().normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSun;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float y = d.y;
        // Céu de fim de tarde dourado com rebote de selva tropical na hemisfera inferior
        vec3 zenith = vec3(0.24, 0.48, 0.86);
        vec3 horizon = vec3(0.96, 0.82, 0.66);
        vec3 warmGlow = vec3(1.15, 0.78, 0.46);
        vec3 jungleGround = vec3(0.11, 0.22, 0.13);
        vec3 emeraldCanopy = vec3(0.18, 0.34, 0.18);

        vec3 col;
        if (y >= 0.0) {
          col = mix(horizon, zenith, pow(y, 0.55));
          float s = max(dot(d, normalize(uSun)), 0.0);
          col += warmGlow * pow(s, 6.0) * 0.55;
          col += vec3(3.2, 2.4, 1.5) * pow(s, 96.0);
        } else {
          col = mix(emeraldCanopy, jungleGround, smoothstep(0.0, 0.45, -y));
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const dome = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), skyMat);
  envScene.add(dome);

  const rt = pmrem.fromScene(envScene, 0.02);
  dome.geometry.dispose();
  skyMat.dispose();
  pmrem.dispose();
  return rt.texture;
}
