import 'leaflet/dist/leaflet.css';
import './style.css';
import L from 'leaflet';
import { Capacitor } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Geolocation } from '@capacitor/geolocation';
import { t, setLang, getLang } from './i18n.js';
import { icon, catIcon } from './icons.js';
import * as api from './api.js';
import { PROVINCES, reverseGeocode } from './address.js';

// ຈຸດເລີ່ມຕົ້ນ: ນະຄອນຫຼວງວຽງຈັນ / default centre: Vientiane
const VIENTIANE = [17.9757, 102.6331];
const APP_VERSION = '1.1';
const FALLBACK_CATS = ['road', 'traffic_light', 'water_leak', 'drain', 'garbage', 'streetlight', 'flood', 'other'];
const TILE = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTR = '&copy; OpenStreetMap';
// ພາບດາວທຽມ (ຟຣີ, ບໍ່ຕ້ອງມີ key) / free satellite imagery
const SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const SAT_LABELS = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const SAT_ATTR = 'Imagery &copy; Esri, Maxar, Earthstar Geographics';
let baseMode = 'map'; // 'map' | 'sat'

// ເພີ່ມແຜນທີ່ພື້ນ + ປຸ່ມສະຫຼັບ ແຜນທີ່ / ດາວທຽມ
function addBaseLayers(m, position = 'topleft') {
  const street = L.tileLayer(TILE, { maxZoom: 19, attribution: ATTR });
  const sat = L.layerGroup([
    L.tileLayer(SAT, { maxZoom: 19, maxNativeZoom: 18, attribution: SAT_ATTR }),
    L.tileLayer(SAT_LABELS, { maxZoom: 19, maxNativeZoom: 18 }),
  ]);
  const apply = () => {
    if (baseMode === 'sat') { m.removeLayer(street); sat.addTo(m); }
    else { m.removeLayer(sat); street.addTo(m); }
  };
  apply();
  const Ctl = L.Control.extend({
    onAdd() {
      const b = L.DomUtil.create('button', 'map-toggle');
      b.type = 'button';
      const label = () => { b.textContent = baseMode === 'sat' ? '🗺 ' + t('mapView') : '🛰 ' + t('satView'); };
      label();
      L.DomEvent.disableClickPropagation(b);
      L.DomEvent.on(b, 'click', (e) => {
        L.DomEvent.stop(e);
        baseMode = baseMode === 'sat' ? 'map' : 'sat';
        try { localStorage.setItem('baseMode', baseMode); } catch {}
        apply(); label();
      });
      return b;
    },
  });
  new Ctl({ position }).addTo(m);
}
try { if (localStorage.getItem('baseMode') === 'sat') baseMode = 'sat'; } catch {}

const state = {
  tab: 'home',
  cats: FALLBACK_CATS,
  showAllCats: false,
  cat: 'road',
  desc: '',
  province: '', district: '', village: '', addrEdited: false, addrLooking: false,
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
    <button class="icon-btn" aria-label="${esc(t('about'))}" id="menuBtn">${icon.menu}</button>
    <div class="title"><h1><img src="/icon.svg" alt="" width="26" height="26">${esc(t('appTitle'))}</h1><p>${esc(t('tagline'))}</p></div>
    <button class="lang-btn" id="langBtn" aria-label="${esc(t('language'))}">${getLang() === 'lo' ? 'EN' : 'ລາວ'}</button>
  </header>`;
}
function nav() {
  const items = [['home', icon.home, 'home'], ['reports', icon.reports, 'myReports'], ['map', icon.map, 'map']];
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
      <div class="row-head"><h2>${esc(t('address'))}</h2>
        <span class="muted small" id="addrHint">${esc(t(state.addrLooking ? 'addrLooking' : 'addrAuto'))}</span></div>
      <div class="addr">
        <label for="province">${esc(t('province'))} <span class="req">*</span></label>
        <select id="province">
          <option value="">${esc(t('chooseProvince'))}</option>
          ${PROVINCES.map(([lo, en]) => `<option value="${esc(lo)}" ${state.province === lo ? 'selected' : ''}>${esc(getLang() === 'lo' ? lo : en)}</option>`).join('')}
        </select>
        <label for="district">${esc(t('district'))} <span class="req">*</span></label>
        <input id="district" maxlength="60" value="${esc(state.district)}" placeholder="${esc(t('districtPh'))}">
        <label for="village">${esc(t('village'))}</label>
        <input id="village" maxlength="60" value="${esc(state.village)}" placeholder="${esc(t('villagePh'))}">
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

    <section class="block">
      <div class="row-head"><h2>${esc(t('contact'))} <span class="muted">${esc(t('optional'))}</span></h2></div>
      <div class="addr">
        <label for="cName">${esc(t('nameShort'))}</label>
        <input id="cName" maxlength="100" autocomplete="name" value="${esc(state.name)}" placeholder="${esc(t('namePh'))}">
        <label for="cPhone">${esc(t('phoneShort'))}</label>
        <input id="cPhone" type="tel" maxlength="30" autocomplete="tel" value="${esc(state.phone)}" placeholder="020 xxxx xxxx">
      </div>
      <span class="muted small">${esc(t('profileHint'))}</span>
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
      ${r.province ? `<span class="muted small">${esc([r.village && t('village') + ' ' + r.village, r.district && t('district') + ' ' + r.district, r.province].filter(Boolean).join(', '))}</span><br>` : ''}
      <span class="muted small">${esc(new Date(r.created_at.replace(' ', 'T') + 'Z').toLocaleString(getLang() === 'lo' ? 'lo-LA' : 'en-GB'))}</span></div>
    </article>`).join('');
  return `<main class="content"><h2 class="page-h">${esc(t('myReports'))}</h2>${body}</main>`;
}

function mapView() {
  return `<main class="content full"><div id="allMap" class="map big"></div></main>`;
}

function showAbout() {
  const wrap = document.createElement('div');
  wrap.className = 'modal-bg';
  wrap.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(t('about'))}">
    <h2>${esc(t('about'))}</h2><p>${esc(t('aboutText'))}</p>
    <h2>${esc(t('privacy'))}</h2><p style="white-space:pre-line">${esc(t('privacyText'))}</p>
    <p class="muted small">${esc(t('version'))} ${APP_VERSION}</p>
    <button class="btn-primary">${esc(t('close'))}</button></div>`;
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.tagName === 'BUTTON') wrap.remove(); });
  document.body.appendChild(wrap);
}

/* ---------- render ---------- */
function render() {
  maps.forEach((m) => m.remove());
  maps = [];
  const views = { home: homeView, reports: reportsView, map: mapView };
  $('#app').innerHTML = header() + views[state.tab]() + nav();
  bind();
  if (state.tab === 'home') initHomeMap();
  if (state.tab === 'map') initAllMap();
}

function initHomeMap() {
  const center = state.lat != null ? [state.lat, state.lng] : VIENTIANE;
  const m = L.map('homeMap', { zoomControl: false, attributionControl: true }).setView(center, 16);
  addBaseLayers(m, 'topleft');
  const halo = L.circle(center, { radius: 60, color: '#0B5CD6', weight: 0, fillOpacity: 0.15 }).addTo(m);
  const dot = L.circleMarker(center, { radius: 8, color: '#fff', weight: 3, fillColor: '#0B5CD6', fillOpacity: 1 }).addTo(m);
  // ແຕະແຜນທີ່ເພື່ອປ່ຽນຕຳແໜ່ງ / tap the map to move the pin
  m.on('click', (e) => { setLocation(e.latlng.lat, e.latlng.lng); dot.setLatLng(e.latlng); halo.setLatLng(e.latlng); });
  maps.push(m);
}

async function initAllMap() {
  const m = L.map('allMap').setView(VIENTIANE, 13);
  addBaseLayers(m, 'topright');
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
  lookupAddress(lat, lng);
}

// ຕື່ມແຂວງ/ເມືອງ/ບ້ານ ອັດຕະໂນມັດ (ບໍ່ທັບສິ່ງທີ່ຜູ້ໃຊ້ພິມເອງ)
let addrTimer = null;
function lookupAddress(lat, lng) {
  if (state.addrEdited) return;
  clearTimeout(addrTimer);
  addrTimer = setTimeout(async () => {
    state.addrLooking = true; updateAddrHint();
    const a = await reverseGeocode(lat, lng);
    state.addrLooking = false;
    if (a && !state.addrEdited) {
      state.province = a.province || state.province;
      state.district = a.district || state.district;
      state.village = a.village || state.village;
      if (state.tab === 'home') {
        const set = (id, v) => { const el = $('#' + id); if (el) el.value = v; };
        set('province', state.province); set('district', state.district); set('village', state.village);
      }
    }
    updateAddrHint();
  }, 600);
}
function updateAddrHint() {
  const h = $('#addrHint');
  if (h) h.textContent = t(state.addrLooking ? 'addrLooking' : 'addrAuto');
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
  if (!state.province || !state.district.trim()) return toast(t('needAddress'), 'err');
  state.sending = true; render();
  try {
    await api.createReport({ category: state.cat, description: state.desc, lat: state.lat, lng: state.lng, photoBlob: state.photoBlob, name: state.name.trim(), phone: state.phone.trim(),
      province: state.province, district: state.district.trim(), village: state.village.trim() });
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
  $('#menuBtn').onclick = showAbout;
  $('#langBtn').onclick = async () => {
    const next = getLang() === 'lo' ? 'en' : 'lo';
    setLang(next); await api.setSetting('lang', next); render();
  };
  if (state.tab === 'home') {
    document.querySelectorAll('[data-cat]').forEach((b) => b.addEventListener('click', () => { state.cat = b.dataset.cat; render(); }));
    $('#seeAll').onclick = () => { state.showAllCats = !state.showAllCats; render(); };
    $('#desc').oninput = (e) => { state.desc = e.target.value; $('#count').textContent = `${state.desc.length}/200`; };
    $('#tips').onclick = () => modal(t('photoTips'), t('tipsText'));
    $('#cName').oninput = (e) => { state.name = e.target.value; api.setSetting('name', state.name.trim()); };
    $('#cPhone').oninput = (e) => { state.phone = e.target.value; api.setSetting('phone', state.phone.trim()); };
    $('#province').onchange = (e) => { state.province = e.target.value; state.addrEdited = true; };
    $('#district').oninput = (e) => { state.district = e.target.value; state.addrEdited = true; };
    $('#village').oninput = (e) => { state.village = e.target.value; state.addrEdited = true; };
    $('#photoBtn').onclick = takePhoto;
    $('#fileInput').onchange = (e) => e.target.files[0] && setPhoto(e.target.files[0]);
    $('#locateBtn').onclick = () => locate(true);
    $('#locRow').onclick = () => locate(true);
    $('#submitBtn').onclick = submit;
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
