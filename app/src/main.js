import 'leaflet/dist/leaflet.css';
import './style.css';
import L from 'leaflet';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { t, setLang, getLang } from './i18n.js';
import { icon, catIcon } from './icons.js';
import * as api from './api.js';

// ຈຸດເລີ່ມຕົ້ນ: ນະຄອນຫຼວງວຽງຈັນ / default centre: Vientiane
const VIENTIANE = [17.9757, 102.6331];
const FALLBACK_CATS = ['road', 'traffic_light', 'water_leak', 'drain', 'garbage', 'streetlight', 'flood', 'other'];
const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTR = '&copy; OpenStreetMap';

const state = {
  tab: 'home',
  cats: FALLBACK_CATS,
  showAllCats: false,
  cat: 'road',
  desc: '',
  lat: null, lng: null, locStatus: 'locating',
  photoBlob: null, photoUrl: '',
  sending: false,
  reports: null, reportsError: false,
  name: '', phone: '', apiUrl: api.DEFAULT_API, mode: 'local',
};

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
let maps = [];

/* ---------- toast + modal ---------- */
function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.setAttribute('role', 'status');
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}
function modal(title, text) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-bg';
  wrap.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <h2>${esc(title)}</h2><p style="white-space:pre-line">${esc(text)}</p>
    <button class="btn-primary">${esc(t('close'))}</button></div>`;
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.tagName === 'BUTTON') wrap.remove(); });
  document.body.appendChild(wrap);
}

/* ---------- layout ---------- */
function header() {
  return `<header class="topbar">
    <button class="icon-btn" aria-label="Menu" data-go="profile">${icon.menu}</button>
    <div class="title"><h1><img src="/icon.svg" alt="" width="26" height="26">${esc(t('appTitle'))}</h1><p>${esc(t('tagline'))}</p></div>
    <button class="icon-btn bell" aria-label="Notifications" data-go="reports">${icon.bell}<span class="dot"></span></button>
  </header>`;
}
function nav() {
  const items = [['home', icon.home, 'home'], ['reports', icon.reports, 'myReports'], ['map', icon.map, 'map'], ['profile', icon.user, 'profile']];
  return `<nav class="tabbar" aria-label="Main">${items.map(([id, ic, key]) =>
    `<button data-go="${id}" class="${state.tab === id ? 'on' : ''}" ${state.tab === id ? 'aria-current="page"' : ''}>${ic}<span>${esc(t(key))}</span></button>`).join('')}</nav>`;
}

function homeView() {
  const cats = state.showAllCats ? state.cats : state.cats.slice(0, 5);
  const loc = state.lat == null
    ? `<span class="muted">${esc(t(state.locStatus === 'error' ? 'locationError' : 'locating'))}</span>`
    : `<span class="muted">${esc(t('lat'))} ${state.lat.toFixed(4)}, ${esc(t('lng'))} ${state.lng.toFixed(4)}</span>`;
  return `<main class="content">
    <section class="card map-card">
      <div class="map-wrap"><div id="homeMap" class="map"></div>
        <button class="locate" id="locateBtn" aria-label="Use my current location">${icon.locate}</button></div>
      <button class="loc-row" id="locRow">${icon.pin}<span class="grow"><b>${esc(t('currentLocation'))}</b>${loc}</span>${icon.chevron}</button>
    </section>

    <section class="block">
      <div class="row-head"><h2>${esc(t('selectCategory'))}</h2>
        <button class="link" id="seeAll">${esc(t(state.showAllCats ? 'showLess' : 'seeAll'))}</button></div>
      <div class="cats ${state.showAllCats ? 'wrap' : ''}">
        ${cats.map((c) => `<button class="cat ${state.cat === c ? 'on' : ''}" data-cat="${c}" aria-pressed="${state.cat === c}">
          ${catIcon[c] || catIcon.other}<span>${esc(t('cat_' + c))}</span></button>`).join('')}
      </div>
    </section>

    <section class="block">
      <label for="desc" class="h2">${esc(t('addDetails'))} <span class="muted">${esc(t('optional'))}</span></label>
      <div class="ta-wrap"><textarea id="desc" maxlength="200" placeholder="${esc(t('describe'))}">${esc(state.desc)}</textarea>
        <span class="count" id="count">${state.desc.length}/200</span></div>
    </section>

    <section class="block">
      <div class="row-head"><h2>${esc(t('addPhoto'))} <span class="muted">${esc(t('required'))}</span></h2>
        <button class="link" id="tips">${icon.sparkle} ${esc(t('photoTips'))}</button></div>
      <button class="photo" id="photoBtn">
        ${state.photoUrl
          ? `<img src="${state.photoUrl}" alt=""><span class="retake">${esc(t('retake'))}</span>`
          : `<span class="cam">${icon.camera}</span><span class="photo-label">${esc(t('tapPhoto'))}</span>`}
      </button>
      <input type="file" id="fileInput" accept="image/*" capture="environment" hidden>
    </section>

    <button class="btn-primary submit" id="submitBtn" ${state.sending ? 'disabled' : ''}>${icon.send}${esc(t(state.sending ? 'sending' : 'submit'))}</button>
  </main>`;
}

function statusBadge(s) { return `<span class="badge ${esc(s)}">${esc(t('status_' + s))}</span>`; }

function reportsView() {
  let body;
  if (state.reportsError) body = `<p class="empty">${esc(t('loadError'))}</p>`;
  else if (!state.reports) body = `<p class="empty">…</p>`;
  else if (!state.reports.length) body = `<p class="empty">${esc(t('noReports'))}</p>`;
  else body = state.reports.map((r) => `<article class="card report">
      ${r.photo_path ? `<img src="${esc(r._photo)}" alt="" loading="lazy">` : ''}
      <div class="grow"><div class="row-head"><b>${esc(t('cat_' + r.category))}</b>${statusBadge(r.status)}</div>
      <p>${esc(r.description || '')}</p>
      <span class="muted small">${esc(new Date(r.created_at.replace(' ', 'T') + 'Z').toLocaleString(getLang() === 'lo' ? 'lo-LA' : 'en-GB'))}</span></div>
    </article>`).join('');
  return `<main class="content"><h2 class="page-h">${esc(t('myReports'))}</h2>${body}</main>`;
}

function mapView() {
  return `<main class="content full"><div id="allMap" class="map big"></div></main>`;
}

function profileView() {
  const lang = getLang();
  return `<main class="content">
    <h2 class="page-h">${esc(t('profile'))}</h2>
    <section class="card form">
      <span class="h2">${esc(t('language'))}</span>
      <div class="seg" role="group" aria-label="${esc(t('language'))}">
        <button data-lang="lo" class="${lang === 'lo' ? 'on' : ''}" aria-pressed="${lang === 'lo'}">ລາວ</button>
        <button data-lang="en" class="${lang === 'en' ? 'on' : ''}" aria-pressed="${lang === 'en'}">English</button>
      </div>
      <label for="name">${esc(t('yourName'))}</label><input id="name" value="${esc(state.name)}">
      <label for="phone">${esc(t('phone'))}</label><input id="phone" type="tel" value="${esc(state.phone)}">
      <label for="apiUrl">${esc(t('serverUrl'))}</label><input id="apiUrl" type="url" value="${esc(state.apiUrl)}">
      <span class="muted small">${esc(t('serverHint'))}</span>
      <p class="mode-badge">${esc(t('mode_' + state.mode))}</p>
      <div class="btn-row"><button class="btn-primary" id="saveBtn">${esc(t('save'))}</button>
        <button class="btn-ghost" id="testBtn">${esc(t('testConn'))}</button></div>
    </section>
  </main>`;
}

/* ---------- render ---------- */
function render() {
  maps.forEach((m) => m.remove());
  maps = [];
  const views = { home: homeView, reports: reportsView, map: mapView, profile: profileView };
  $('#app').innerHTML = header() + views[state.tab]() + nav();
  bind();
  if (state.tab === 'home') initHomeMap();
  if (state.tab === 'map') initAllMap();
}

function initHomeMap() {
  const center = state.lat != null ? [state.lat, state.lng] : VIENTIANE;
  const m = L.map('homeMap', { zoomControl: false, attributionControl: true }).setView(center, 16);
  L.tileLayer(TILE, { maxZoom: 19, attribution: ATTR }).addTo(m);
  const halo = L.circle(center, { radius: 60, color: '#0B5CD6', weight: 0, fillOpacity: 0.15 }).addTo(m);
  const dot = L.circleMarker(center, { radius: 8, color: '#fff', weight: 3, fillColor: '#0B5CD6', fillOpacity: 1 }).addTo(m);
  // ແຕະແຜນທີ່ເພື່ອປ່ຽນຕຳແໜ່ງ / tap the map to move the pin
  m.on('click', (e) => { setLocation(e.latlng.lat, e.latlng.lng); dot.setLatLng(e.latlng); halo.setLatLng(e.latlng); });
  maps.push(m);
}

async function initAllMap() {
  const m = L.map('allMap').setView(VIENTIANE, 13);
  L.tileLayer(TILE, { maxZoom: 19, attribution: ATTR }).addTo(m);
  maps.push(m);
  try {
    const rows = await api.listReports({ limit: 500 });
    const colors = { new: '#E5383B', in_progress: '#E08A00', resolved: '#2DB463' };
    rows.forEach((r) => L.circleMarker([r.latitude, r.longitude], { radius: 8, color: '#fff', weight: 2, fillColor: colors[r.status] || '#0B5CD6', fillOpacity: 1 })
      .addTo(m).bindPopup(`<b>${esc(t('cat_' + r.category))}</b><br>${esc(r.description || '')}<br>${esc(t('status_' + r.status))}`));
  } catch { toast(t('loadError'), 'err'); }
}

/* ---------- actions ---------- */
function setLocation(lat, lng) {
  state.lat = lat; state.lng = lng; state.locStatus = 'ok';
  const row = $('#locRow .grow .muted');
  if (row) row.textContent = `${t('lat')} ${lat.toFixed(4)}, ${t('lng')} ${lng.toFixed(4)}`;
}

async function locate(recenter = true) {
  try {
    if (Capacitor.isNativePlatform()) await Geolocation.requestPermissions();
    const pos = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 15000 });
    setLocation(pos.coords.latitude, pos.coords.longitude);
    if (recenter && state.tab === 'home') render();
  } catch {
    state.locStatus = 'error';
    if (state.lat == null && state.tab === 'home') render();
  }
}

async function takePhoto() {
  if (!Capacitor.isNativePlatform()) return $('#fileInput').click();
  try {
    const p = await Camera.getPhoto({ resultType: CameraResultType.Uri, source: CameraSource.Prompt, quality: 70, width: 1600 });
    setPhoto(await (await fetch(p.webPath)).blob());
  } catch { /* ຜູ້ໃຊ້ຍົກເລີກ / user cancelled */ }
}
function setPhoto(blob) {
  if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
  state.photoBlob = blob;
  state.photoUrl = URL.createObjectURL(blob);
  render();
}

async function submit() {
  if (!state.photoBlob) return toast(t('needPhoto'), 'err');
  if (state.lat == null) return toast(t('needLocation'), 'err');
  state.sending = true; render();
  try {
    await api.createReport({ category: state.cat, description: state.desc, lat: state.lat, lng: state.lng, photoBlob: state.photoBlob, name: state.name, phone: state.phone });
    toast(t('sent'), 'ok');
    state.desc = ''; state.photoBlob = null; state.photoUrl = ''; state.reports = null;
  } catch (e) {
    toast(t('sendError') + e.message, 'err');
  } finally {
    state.sending = false; render();
  }
}

async function loadReports() {
  state.reportsError = false;
  try {
    const rows = await api.listReports({ device_id: await api.deviceId() });
    for (const r of rows) r._photo = await api.photoUrl(r.photo_path);
    state.reports = rows;
  } catch { state.reportsError = true; }
  if (state.tab === 'reports') render();
}

async function go(tab) {
  state.tab = tab;
  state.mode = await api.mode();
  render();
  if (tab === 'reports') loadReports();
}

function bind() {
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => go(b.dataset.go)));
  if (state.tab === 'home') {
    document.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { state.cat = b.dataset.cat; render(); }));
    $('#seeAll').onclick = () => { state.showAllCats = !state.showAllCats; render(); };
    $('#desc').oninput = (e) => { state.desc = e.target.value; $('#count').textContent = `${state.desc.length}/200`; };
    $('#tips').onclick = () => modal(t('photoTips'), t('tipsText'));
    $('#photoBtn').onclick = takePhoto;
    $('#fileInput').onchange = (e) => e.target.files[0] && setPhoto(e.target.files[0]);
    $('#locateBtn').onclick = () => locate(true);
    $('#locRow').onclick = () => locate(true);
    $('#submitBtn').onclick = submit;
  }
  if (state.tab === 'profile') {
    document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', async () => {
      setLang(b.dataset.lang); await api.setSetting('lang', b.dataset.lang); render();
    }));
    $('#saveBtn').onclick = async () => {
      state.name = $('#name').value.trim(); state.phone = $('#phone').value.trim(); state.apiUrl = $('#apiUrl').value.trim();
      await Promise.all([api.setSetting('name', state.name), api.setSetting('phone', state.phone), api.setSetting('apiUrl', state.apiUrl)]);
      state.mode = await api.mode();
      toast(t('saved'), 'ok');
      render();
    };
    $('#testBtn').onclick = async () => {
      await api.setSetting('apiUrl', $('#apiUrl').value.trim());
      try { await api.health(); toast(t('connOk'), 'ok'); } catch { toast(t('connFail'), 'err'); }
    };
  }
}

/* ---------- start ---------- */
(async function start() {
  setLang(await api.getSetting('lang', 'lo'));
  state.name = await api.getSetting('name');
  state.phone = await api.getSetting('phone');
  state.apiUrl = await api.getSetting('apiUrl', api.DEFAULT_API);
  state.mode = await api.mode();
  render();
  locate(true);
  try {
    const cats = await api.listCategories();
    if (Array.isArray(cats) && cats.length) { state.cats = cats.map((c) => c.code); if (state.tab === 'home') render(); }
  } catch { /* ໃຊ້ລາຍການສຳຮອງ / use the built-in list */ }
})();
