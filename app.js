import * as THREE from 'three';

const REPO = 'https://github.com/Oscar5858-sudo/sunline-1627';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
let stories = [];
let updated = null;
let pulse = 0;

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function fmt(d) {
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => t.classList.remove('show'), 2400);
}

function openStory(id) {
  const s = stories.find((x) => x.id === id);
  if (!s) return;
  const box = $('#storyBody');
  box.replaceChildren();
  box.append(el('p', 'meta', s.source + ' - ' + fmt(s.date)), el('h2', '', s.title), el('p', '', s.summary || ''));
  const a = el('a', 'btn', 'Read the full story');
  a.href = s.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  const sh = el('button', 'btn ghost', 'Copy share link');
  sh.type = 'button';
  sh.onclick = async () => {
    const u = location.origin + location.pathname + '#' + id;
    try { await navigator.clipboard.writeText(u); toast('Link copied'); } catch (e) { toast(u); }
  };
  const row = el('div', 'row');
  row.append(a, sh);
  box.append(row);
  const d = $('#story');
  if (!d.open) d.showModal();
  history.replaceState(null, '', '#' + id);
}

const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); pulse = 1; }
  });
}, { threshold: 0.25 });

function render() {
  const feed = $('#cards');
  feed.replaceChildren();
  if (!stories.length) {
    feed.append(el('p', 'empty', 'The feed is refreshing. Check back in a few hours.'));
    $('#count').textContent = '';
    return;
  }
  stories.forEach((s) => {
    const c = el('article', 'card');
    c.append(el('p', 'meta', s.source + ' - ' + fmt(s.date)), el('h3', '', s.title), el('p', '', s.summary || ''));
    const b = el('button', 'btn', 'Open');
    b.type = 'button';
    b.onclick = () => openStory(s.id);
    c.append(b);
    feed.append(c);
    io.observe(c);
  });
  $('#count').textContent = stories.length + ' stories' + (updated ? ', updated ' + fmt(updated) : '');
}

async function load() {
  try {
    const r = await fetch('data/stories.json', { cache: 'no-store' });
    const d = await r.json();
    stories = d.stories || [];
    updated = d.updated;
  } catch (e) {
    stories = [];
  }
  render();
  if (location.hash.length > 1) openStory(location.hash.slice(1));
}

function initScene() {
  const canvas = $('#bg');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch (e) {
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  cam.position.z = 6;
  const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4, 3), new THREE.MeshBasicMaterial({ color: 0xffc34d }));
  const halo = new THREE.Mesh(new THREE.SphereGeometry(2.1, 32, 32), new THREE.MeshBasicMaterial({ color: 0xff9a3c, transparent: true, opacity: 0.18, side: THREE.BackSide }));
  const N = 1600;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 3 + Math.random() * 9;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    pos[i * 3 + 2] = r * Math.cos(ph);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffe2a8, size: 0.03, transparent: true, opacity: 0.8 }));
  scene.add(sun, halo, pts);

  const resize = () => {
    renderer.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight;
    cam.updateProjectionMatrix();
  };
  resize();
  addEventListener('resize', resize);
  let mx = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; });

  const tick = (t) => {
    const max = document.documentElement.scrollHeight - innerHeight;
    const p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    $('#bar').style.transform = 'scaleX(' + p + ')';
    const time = reduce ? 0 : t / 1000;
    pulse *= 0.94;
    const k = 1 + pulse * 0.12;
    sun.scale.setScalar(k);
    halo.scale.setScalar(k);
    sun.rotation.y = p * 6 + time * 0.1;
    pts.rotation.y = p * 3 + time * 0.02;
    cam.position.z = 6 - p * 3;
    cam.position.x += (mx * 0.8 - cam.position.x) * 0.05;
    sun.material.color.setHSL(0.11 - p * 0.08, 0.95, 0.6);
    renderer.render(scene, cam);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

$('#openSubmit').onclick = () => $('#submit').showModal();
$('#closeSubmit').onclick = () => $('#submit').close();
$('#closeStory').onclick = () => $('#story').close();
$('#story').addEventListener('close', () => history.replaceState(null, '', location.pathname));
$('#submitForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = 'Link: ' + f.get('url') + '\n\n' + (f.get('note') || '');
  const url = REPO + '/issues/new?title=' + encodeURIComponent('Spark: ' + f.get('title')) + '&body=' + encodeURIComponent(body);
  window.open(url, '_blank', 'noopener');
  $('#submit').close();
  e.target.reset();
});

initScene();
load();
