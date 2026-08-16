/* =========================================================
   PRISM — основной скрипт лендинга
   Разделы: утилиты, UI-интерактив, HERO 3D-сцена, 3D-вьюер продукта
   ========================================================= */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ---------- Утилиты ---------- */
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;

if (isCoarsePointer) document.body.classList.add('has-touch');

/* =========================================================
   ПРЕЛОАДЕР
   ========================================================= */
const loader = document.getElementById('loader');
function hideLoader() {
  loader.classList.add('is-hidden');
}
window.addEventListener('load', () => setTimeout(hideLoader, 500));
// подстраховка: если событие load задержится — не держим прелоадер бесконечно
setTimeout(hideLoader, 4000);

/* =========================================================
   КАСТОМНЫЙ КУРСОР
   ========================================================= */
(function initCursor() {
  if (isCoarsePointer) return;
  const dot = document.getElementById('cursor');
  const ring = document.getElementById('cursorRing');
  let mx = window.innerWidth / 2, my = window.innerHeight / 2;
  let rx = mx, ry = my;

  window.addEventListener('mousemove', (e) => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%,-50%)`;
  });

  function raf() {
    rx = lerp(rx, mx, 0.16);
    ry = lerp(ry, my, 0.16);
    ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%,-50%)`;
    requestAnimationFrame(raf);
  }
  raf();

  document.addEventListener('mouseover', (e) => {
    if (e.target.closest('[data-cursor="link"]')) ring.classList.add('is-active');
  });
  document.addEventListener('mouseout', (e) => {
    if (e.target.closest('[data-cursor="link"]')) ring.classList.remove('is-active');
  });
})();

/* =========================================================
   НАВИГАЦИЯ: шапка при скролле, бургер, скролл-спай
   ========================================================= */
const nav = document.getElementById('nav');
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
  nav.classList.toggle('nav--scrolled', window.scrollY > 40);
}, { passive: true });

burger.addEventListener('click', () => {
  const open = navLinks.classList.toggle('is-open');
  burger.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', String(open));
  document.body.style.overflow = open ? 'hidden' : '';
});
navLinks.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
  navLinks.classList.remove('is-open');
  burger.classList.remove('is-open');
  document.body.style.overflow = '';
}));

const sections = ['capabilities', 'viewer', 'process', 'work', 'contact']
  .map((id) => document.getElementById(id))
  .filter(Boolean);
const navAnchors = document.querySelectorAll('[data-nav]');

function scrollSpy() {
  let current = null;
  const y = window.scrollY + window.innerHeight * 0.4;
  sections.forEach((sec) => {
    if (sec.offsetTop <= y) current = sec.id;
  });
  navAnchors.forEach((a) => {
    a.classList.toggle('is-active', a.getAttribute('href') === `#${current}`);
  });
}
window.addEventListener('scroll', scrollSpy, { passive: true });
scrollSpy();

document.getElementById('scrollCue')?.addEventListener('click', () => {
  document.getElementById('capabilities')?.scrollIntoView({ behavior: 'smooth' });
});

/* =========================================================
   REVEAL ПРИ СКРОЛЛЕ
   ========================================================= */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.15, rootMargin: '0px 0px -60px 0px' });

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

/* =========================================================
   TILT-ЭФФЕКТ ДЛЯ КАРТОЧЕК
   ========================================================= */
if (!isCoarsePointer && !reduceMotion) {
  document.querySelectorAll('[data-tilt]').forEach((card) => {
    let raf = null;
    card.addEventListener('mousemove', (e) => {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        const rotY = px * 10;
        const rotX = -py * 10;
        card.style.transform = `perspective(700px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-4px)`;
      });
    });
    card.addEventListener('mouseleave', () => {
      if (raf) cancelAnimationFrame(raf);
      card.style.transform = 'perspective(700px) rotateX(0) rotateY(0) translateY(0)';
    });
  });
}

/* =========================================================
   СЧЁТЧИКИ СТАТИСТИКИ
   ========================================================= */
const statEls = document.querySelectorAll('.stat__num');
const statObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const el = entry.target;
    const target = parseFloat(el.dataset.target || '0');
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    if (reduceMotion) {
      el.textContent = target.toFixed(decimals) + suffix;
    } else {
      const duration = 1400;
      const start = performance.now();
      function tick(now) {
        const t = clamp((now - start) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
        el.textContent = (target * eased).toFixed(decimals) + suffix;
        if (t < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
    statObserver.unobserve(el);
  });
}, { threshold: 0.5 });
statEls.forEach((el) => statObserver.observe(el));

/* =========================================================
   СЛАЙДЕР ОТЗЫВОВ
   ========================================================= */
(function initSlider() {
  const track = document.getElementById('sliderTrack');
  if (!track) return;
  const slides = Array.from(track.children);
  const dotsWrap = document.getElementById('sliderDots');
  const prevBtn = document.getElementById('sliderPrev');
  const nextBtn = document.getElementById('sliderNext');
  let index = 0;
  let timer = null;

  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    if (i === 0) dot.classList.add('is-active');
    dot.setAttribute('aria-label', `Отзыв ${i + 1}`);
    dot.addEventListener('click', () => goTo(i));
    dotsWrap.appendChild(dot);
  });
  const dots = Array.from(dotsWrap.children);

  function goTo(i) {
    slides[index].classList.remove('is-active');
    dots[index].classList.remove('is-active');
    index = (i + slides.length) % slides.length;
    slides[index].classList.add('is-active');
    dots[index].classList.add('is-active');
  }

  function autoplay() {
    if (reduceMotion) return;
    stop();
    timer = setInterval(() => goTo(index + 1), 6000);
  }
  function stop() { if (timer) clearInterval(timer); }

  prevBtn.addEventListener('click', () => { goTo(index - 1); autoplay(); });
  nextBtn.addEventListener('click', () => { goTo(index + 1); autoplay(); });
  const slider = document.getElementById('slider');
  slider.addEventListener('mouseenter', stop);
  slider.addEventListener('mouseleave', autoplay);
  slider.addEventListener('focusin', stop);
  slider.addEventListener('focusout', autoplay);

  autoplay();
})();

/* =========================================================
   ФОРМЫ (демо, без backend)
   ========================================================= */
const toast = document.getElementById('toast');
let toastTimer = null;
function showToast(text) {
  toast.textContent = text;
  toast.classList.add('is-visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 3200);
}

document.getElementById('ctaForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  showToast('Спасибо! Заявка отправлена (демо-режим — backend не подключён)');
  e.target.reset();
});
document.getElementById('newsletterForm')?.addEventListener('submit', (e) => {
  e.preventDefault();
  showToast('Готово! Вы подписаны на рассылку (демо-режим)');
  e.target.reset();
});

/* =========================================================
   GLSL: простой шум Ashima (simplex noise 3D)
   Используется для органичной деформации HERO-объекта
   ========================================================= */
const noiseGLSL = `
vec3 mod289(vec3 x){return x - floor(x * (1.0/289.0)) * 289.0;}
vec4 mod289(vec4 x){return x - floor(x * (1.0/289.0)) * 289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

/* =========================================================
   HERO: морфящийся кристалл + частицы
   ========================================================= */
function initHero() {
  const canvas = document.getElementById('heroCanvas');
  const heroEl = document.getElementById('hero');
  if (!canvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 100);
  camera.position.set(0, 0, 6.2);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearColor(0x08080c, 1);

  // ---- Морфящийся объект ----
  const geo = new THREE.IcosahedronGeometry(1.7, 5);
  const uniforms = {
    uTime: { value: 0 },
    uAmp: { value: reduceMotion ? 0 : 0.22 },
    uColorA: { value: new THREE.Color(0x7c5cff) },
    uColorB: { value: new THREE.Color(0x22d3ee) },
    uOpacity: { value: 1 },
  };
  const vertexShader = `
    uniform float uTime;
    uniform float uAmp;
    varying vec3 vNormal;
    varying float vNoise;
    ${noiseGLSL}
    void main(){
      vNormal = normalize(normalMatrix * normal);
      float n = snoise(position * 1.15 + uTime * 0.22);
      vNoise = n;
      vec3 displaced = position + normal * n * uAmp;
      vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
      gl_Position = projectionMatrix * mvPosition;
    }
  `;
  const fragmentShader = `
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform float uOpacity;
    varying vec3 vNormal;
    varying float vNoise;
    void main(){
      float fresnel = pow(1.0 - abs(vNormal.z), 2.1);
      vec3 color = mix(uColorA, uColorB, clamp(vNoise * 0.5 + 0.5, 0.0, 1.0));
      color += fresnel * 0.55;
      gl_FragColor = vec4(color, uOpacity);
    }
  `;
  const wireMat = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader,
    wireframe: true, transparent: true,
  });
  const fillMat = new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const wireMesh = new THREE.Mesh(geo, wireMat);
  const fillMesh = new THREE.Mesh(geo, fillMat);
  fillMesh.scale.setScalar(0.97);
  fillMat.uniforms.uOpacity.value = 0.12;

  const crystalGroup = new THREE.Group();
  crystalGroup.add(wireMesh, fillMesh);
  scene.add(crystalGroup);

  // ---- Частицы ----
  const particleCount = window.innerWidth < 700 ? 500 : 1600;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const palette = [new THREE.Color(0x7c5cff), new THREE.Color(0x22d3ee), new THREE.Color(0xff5fa2)];
  for (let i = 0; i < particleCount; i++) {
    const r = 4 + Math.random() * 5;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(Math.random() * 2 - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
    const c = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const particleMat = new THREE.PointsMaterial({
    size: 0.035, sizeAttenuation: true, transparent: true, opacity: 0.75,
    vertexColors: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const particles = new THREE.Points(particleGeo, particleMat);
  scene.add(particles);

  // ---- Взаимодействие: мышь / скролл ----
  let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
  window.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseY = (e.clientY / window.innerHeight) * 2 - 1;
  });

  let scrollRatio = 0;
  function updateScroll() {
    const h = heroEl.offsetHeight || 1;
    scrollRatio = clamp(window.scrollY / h, 0, 1.4);
    canvas.style.opacity = String(1 - Math.min(scrollRatio, 1) * 0.85);
    canvas.style.transform = `translateY(${scrollRatio * 60}px)`;
  }
  window.addEventListener('scroll', updateScroll, { passive: true });

  // ---- Размеры ----
  function resize() {
    const w = heroEl.clientWidth, h = heroEl.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);

  // ---- Видимость: пауза рендера вне экрана / вкладки ----
  let isVisible = true;
  new IntersectionObserver((entries) => {
    entries.forEach((e) => { isVisible = e.isIntersecting; });
  }, { threshold: 0 }).observe(heroEl);

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    if (!isVisible || document.hidden) return;

    const dt = clock.getDelta();
    uniforms.uTime.value += dt;

    targetX = lerp(targetX, mouseX, 0.03);
    targetY = lerp(targetY, mouseY, 0.03);

    if (!reduceMotion) {
      crystalGroup.rotation.y += dt * 0.12 + targetX * 0.002;
      crystalGroup.rotation.x = lerp(crystalGroup.rotation.x, targetY * 0.25, 0.05);
      particles.rotation.y += dt * 0.02;
      particles.rotation.x += dt * 0.008;
    }

    camera.position.x = lerp(camera.position.x, targetX * 0.4, 0.05);
    camera.position.y = lerp(camera.position.y, -targetY * 0.3, 0.05);
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  }
  animate();
}

/* =========================================================
   ВЬЮЕР ПРОДУКТА: интерактивный 3D-объект с пресетами
   ========================================================= */
function initViewer() {
  const frame = document.getElementById('viewerFrame');
  const canvas = document.getElementById('viewerCanvas');
  const hint = document.getElementById('viewerHint');
  const tabsWrap = document.getElementById('presetTabs');
  if (!frame || !canvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0.4, 4.2);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  // ---- Окружение для реалистичных отражений (один раз при старте) ----
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // ---- Свет ----
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 2);
  scene.add(key);
  scene.add(new THREE.AmbientLight(0xffffff, 0.25));

  // ---- Контролы ----
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = false;
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.autoRotate = !reduceMotion;
  controls.autoRotateSpeed = 1.6;
  controls.minPolarAngle = Math.PI / 3;
  controls.maxPolarAngle = Math.PI - Math.PI / 3;

  let resumeTimer = null;
  controls.addEventListener('start', () => {
    controls.autoRotate = false;
    hint?.classList.add('is-hidden');
    if (resumeTimer) clearTimeout(resumeTimer);
  });
  controls.addEventListener('end', () => {
    if (resumeTimer) clearTimeout(resumeTimer);
    resumeTimer = setTimeout(() => { if (!reduceMotion) controls.autoRotate = true; }, 2600);
  });

  // ---- Пресеты материалов/форм ----
  const presets = {
    crystal: {
      geometry: () => new THREE.IcosahedronGeometry(1.15, 1),
      material: () => new THREE.MeshPhysicalMaterial({
        color: 0x7c5cff, roughness: 0.15, metalness: 0.05,
        clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 1.1,
      }),
    },
    flow: {
      geometry: () => new THREE.TorusKnotGeometry(0.72, 0.24, 180, 24),
      material: () => new THREE.MeshPhysicalMaterial({
        color: 0x22d3ee, roughness: 0.28, metalness: 0.65,
        clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 1.2,
      }),
    },
    core: {
      geometry: () => new THREE.SphereGeometry(1.1, 48, 48),
      material: () => new THREE.MeshPhysicalMaterial({
        color: 0xff5fa2, roughness: 0.2, metalness: 0.1,
        clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 1,
      }),
    },
  };

  const mesh = new THREE.Mesh(presets.crystal.geometry(), presets.crystal.material());
  scene.add(mesh);

  // декоративная тонкая обёртка-кольцо
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.55, 0.008, 12, 100),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.15 }),
  );
  ring.rotation.x = Math.PI / 2.3;
  scene.add(ring);

  function applyPreset(name) {
    const preset = presets[name];
    if (!preset) return;
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.geometry = preset.geometry();
    mesh.material = preset.material();
  }

  tabsWrap?.addEventListener('click', (e) => {
    const btn = e.target.closest('.viewer__tab');
    if (!btn) return;
    tabsWrap.querySelectorAll('.viewer__tab').forEach((t) => {
      t.classList.remove('is-active');
      t.setAttribute('aria-selected', 'false');
    });
    btn.classList.add('is-active');
    btn.setAttribute('aria-selected', 'true');
    applyPreset(btn.dataset.preset);
  });

  // ---- Размеры ----
  function resize() {
    const w = frame.clientWidth, h = frame.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(frame);

  // ---- Пауза вне экрана / вкладки ----
  let isVisible = true;
  new IntersectionObserver((entries) => {
    entries.forEach((e) => { isVisible = e.isIntersecting; });
  }, { threshold: 0.05 }).observe(frame);

  function animate() {
    requestAnimationFrame(animate);
    if (!isVisible || document.hidden) return;
    controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

initHero();
initViewer();
