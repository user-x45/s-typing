const IS_TOUCH_DEVICE = document.documentElement.classList.contains("is-touch");
const realtimeCaptureEl = document.getElementById("realtime-capture");
const customAlertOverlayEl = document.getElementById("custom-alert-overlay");
const customAlertMessageEl = document.getElementById("custom-alert-message");
const customAlertBtnEl = document.getElementById("custom-alert-btn");

function showCustomAlert(message){
  customAlertMessageEl.textContent = message;
  customAlertOverlayEl.classList.add("visible");
}

customAlertBtnEl.addEventListener("click", () => {
  customAlertOverlayEl.classList.remove("visible");
});

const nameInputOverlayEl = document.getElementById("name-input-overlay");
const nameInputFieldEl = document.getElementById("name-input-field");
const nameInputBtnEl = document.getElementById("name-input-btn");
const nameInputStatusEl = document.getElementById("name-input-status");
let nameInputCallback = null;
const guestImportRowEl = document.getElementById("guest-import-row");
const guestImportCheckEl = document.getElementById("guest-import-check");
let nameInputBusy = false;

function normalizePlayerName(raw){
  const trimmed = (raw || "").trim().slice(0, 6);
  return trimmed.length === 0 ? "GUEST" : trimmed;
}

const AVATAR_LIMITS = [3, 6, 10, 11, 8, 4, 7, 5, 13, 8, 10];
const AVATAR_SKINS = ["#fde3d2", "#f8d0b0", "#ebb78f", "#d39a6c", "#a96d43", "#7a4b2d"];
const AVATAR_HAIR_COLORS = ["#2a2022", "#5a3a28", "#8a5a32", "#c58b3a", "#e8c76a", "#c8483a", "#4c6fb5", "#b8b8c4", "#ff8fb3", "#47c7b0", "#8d6bff"];
const AVATAR_OUTFIT_COLORS = ["#e0563f", "#f2a33a", "#4caf6a", "#2fa5c4", "#4468d0", "#8a5cd0", "#e06a9a", "#3a3f4a", "#f4f1ea", "#8a8f98", "#f2c230", "#ff4f9a", "#3ecf9a"];
const AVATAR_BG_COLORS = ["#dfe9f5", "#f7e1de", "#e1f0e3", "#f6efd8", "#ebe1f5", "#e3e6ea", "#2d3250", "#ffe08a", "#b8f0e0", "#ffc6dd"];
const AVATAR_PARTS = [
  { label: "性別", options: ["女性", "男性", "指定なし"] },
  { label: "肌の色", colors: AVATAR_SKINS },
  { label: "髪型", options: ["ショート", "ボブ", "ロング", "ツインテール", "ポニーテール", "つんつん", "七三分け", "ぼうず", "おだんご", "ふわふわ"] },
  { label: "髪の色", colors: AVATAR_HAIR_COLORS },
  { label: "目", options: ["まる", "ほそめ", "つりめ", "たれめ", "にっこり", "きらきら", "ほしめ", "ハートめ"] },
  { label: "まゆ", options: ["ふつう", "ふとめ", "あがり", "さがり"] },
  { label: "口", options: ["にっこり", "えがお", "まじめ", "ちいさめ", "おどろき", "ぺろり", "ねこぐち"] },
  { label: "服", options: ["Tシャツ", "えり付き", "パーカー", "ジャージ", "スーツ"] },
  { label: "服の色", colors: AVATAR_OUTFIT_COLORS },
  { label: "小物", options: ["なし", "めがね", "ヘッドホン", "ほっぺ", "サングラス", "ねこみみ", "ハチマキ", "おうかん"] },
  { label: "背景", colors: AVATAR_BG_COLORS }
];
const DEFAULT_AVATARS = [
  [0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0],
  [1, 2, 5, 0, 0, 1, 1, 1, 4, 0, 1],
  [0, 0, 3, 3, 5, 0, 5, 0, 6, 3, 2],
  [1, 3, 6, 1, 2, 2, 2, 2, 7, 1, 3],
  [2, 1, 4, 5, 3, 3, 3, 0, 2, 2, 4],
  [0, 4, 2, 6, 4, 0, 4, 1, 3, 0, 5],
  [1, 5, 7, 0, 1, 1, 0, 2, 1, 2, 0],
  [2, 2, 1, 4, 5, 3, 5, 0, 5, 0, 3]
];

function parseAvatar(value){
  let list = null;
  if(Array.isArray(value)) list = value;
  else if(typeof value === "string" && value.length <= 40) list = value.split(".");
  if(!list || list.length !== AVATAR_LIMITS.length) return null;
  const out = [];
  for(let i = 0; i < list.length; i++){
    const text = String(list[i]);
    if(!/^\d{1,2}$/.test(text)) return null;
    const n = Number(text);
    if(n >= AVATAR_LIMITS[i]) return null;
    out.push(n);
  }
  return out;
}

function avatarToString(list){
  return list.join(".");
}

function randomAvatarList(){
  return AVATAR_LIMITS.map((limit, part) => {
    const ok = [];
    for(let i = 0; i < limit; i++){
      if(isAvatarOptionUnlocked(part, i)) ok.push(i);
    }
    return ok[Math.floor(Math.random() * ok.length)];
  });
}

function shadeColor(hex, amount){
  const n = parseInt(hex.slice(1), 16);
  const adjust = (v) => Math.max(0, Math.min(255, Math.round(amount < 0 ? v * (1 + amount) : v + (255 - v) * amount)));
  const r = adjust((n >> 16) & 255);
  const g = adjust((n >> 8) & 255);
  const b = adjust(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

function starPath(cx, cy, outer, inner){
  const pts = [];
  for(let i = 0; i < 10; i++){
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}z`;
}

function avatarSvg(value){
  const c = parseAvatar(value) || DEFAULT_AVATARS[0];
  const gender = c[0];
  const skin = AVATAR_SKINS[c[1]];
  const hairStyle = c[2];
  const hair = AVATAR_HAIR_COLORS[c[3]];
  const eyes = c[4];
  const brows = c[5];
  const mouth = c[6];
  const outfitStyle = c[7];
  const outfit = AVATAR_OUTFIT_COLORS[c[8]];
  const accessory = c[9];
  const bg = AVATAR_BG_COLORS[c[10]];
  const ink = "#2b2a2e";
  const skinShade = shadeColor(skin, -0.14);
  const browColor = shadeColor(hair, -0.3);
  const faceRx = gender === 1 ? 14 : gender === 0 ? 13 : 13.5;
  const halfBody = gender === 1 ? 27 : gender === 0 ? 21 : 24;
  const browWidth = gender === 1 ? 2.1 : 1.5;
  const lx = 26.5;
  const rx = 37.5;
  const ey = 33;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="${bg}"/>`;

  if(hairStyle === 1){
    s += `<path d="M16.5 32C14 13 25 8 32 8s18 5 15.5 24l1.5 11c0 3-3 4-5 3H20c-2 1-5 0-5-3z" fill="${hair}"/>`;
  } else if(hairStyle === 2){
    s += `<path d="M16 32C13.5 12 25 7.5 32 7.5s18.5 4.5 16 24.5l2 25c0 3-4 4-6 2H20c-2 2-6 1-6-2z" fill="${hair}"/>`;
  } else if(hairStyle === 3){
    s += `<ellipse cx="11.5" cy="41" rx="5.5" ry="11" transform="rotate(10 11.5 41)" fill="${hair}"/><ellipse cx="52.5" cy="41" rx="5.5" ry="11" transform="rotate(-10 52.5 41)" fill="${hair}"/>`;
  } else if(hairStyle === 4){
    s += `<path d="M44 20c15-3 17 15 11 28-1-8-4-14-11-17z" fill="${hair}"/>`;
  } else if(hairStyle === 8){
    s += `<circle cx="32" cy="7.5" r="6.3" fill="${hair}"/>`;
  } else if(hairStyle === 9){
    s += `<g fill="${hair}"><circle cx="16" cy="23" r="7"/><circle cx="23.5" cy="13.5" r="8"/><circle cx="32" cy="10.5" r="8"/><circle cx="40.5" cy="13.5" r="8"/><circle cx="48" cy="23" r="7"/><circle cx="14.5" cy="31" r="4.5"/><circle cx="49.5" cy="31" r="4.5"/></g>`;
  }

  s += `<rect x="27.5" y="40" width="9" height="12" fill="${skinShade}"/>`;
  s += `<path d="M${32 - halfBody} 64C${32 - halfBody} 55 ${32 - halfBody + 8} 48.5 32 48.5S${32 + halfBody} 55 ${32 + halfBody} 64z" fill="${outfit}"/>`;

  if(outfitStyle === 0){
    s += `<path d="M25.5 48.7Q32 56 38.5 48.7z" fill="${skinShade}"/>`;
  } else if(outfitStyle === 1){
    s += `<path d="M27 48.7L32 56l5-7.3z" fill="${skinShade}"/><path d="M23.5 48L31 57.5l-3.5-9.5zM40.5 48L33 57.5l3.5-9.5z" fill="#fff" stroke="${shadeColor(outfit, -0.25)}" stroke-width=".6" stroke-linejoin="round"/>`;
  } else if(outfitStyle === 2){
    s += `<path d="M26 48.7Q32 54 38 48.7z" fill="${skinShade}"/><path d="M21.5 49Q32 61 42.5 49" fill="none" stroke="${shadeColor(outfit, -0.22)}" stroke-width="3.6" stroke-linecap="round"/><path d="M29 55.5v5M35 55.5v5" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/>`;
  } else if(outfitStyle === 3){
    s += `<path d="M27.5 48.7Q32 54.5 36.5 48.7z" fill="${skinShade}"/><path d="M24 48.4L30.5 52l1.5-3.4zM40 48.4L33.5 52 32 48.6z" fill="${shadeColor(outfit, -0.22)}"/><path d="M32 52V64" stroke="#fff" stroke-width="1.2"/><path d="M${32 - halfBody + 6} 57V64M${32 + halfBody - 6} 57V64" stroke="#fff" stroke-width="1.8"/>`;
  } else {
    s += `<path d="M27 48.7L32 57l5-8.3z" fill="#fff"/><path d="M20.5 55L28 48.8l3.8 8.7zM43.5 55L36 48.8l-3.8 8.7z" fill="${shadeColor(outfit, -0.3)}"/><path d="M30.6 53.8h2.8l-.5 2h-1.8z" fill="#b8323f"/><path d="M31.1 55.8h1.8l1 8h-3.8z" fill="#b8323f"/>`;
  }

  s += `<circle cx="18.8" cy="33.5" r="2.7" fill="${skin}"/><circle cx="45.2" cy="33.5" r="2.7" fill="${skin}"/>`;
  s += `<ellipse cx="32" cy="32.5" rx="${faceRx}" ry="14.5" fill="${skin}"/>`;

  if(hairStyle === 5){
    s += `<path d="M17 32L15 19.5l6.5 2.5L22 11l6.5 5.5L32 8l3.5 8.5L42 11l.5 11 6.5-2.5L47 32c-1.5-5-4.5-8-9-9-3 1.5-9 1.5-12 0-4.5 1-7.5 4-9 9z" fill="${hair}"/>`;
  } else if(hairStyle === 6){
    s += `<path d="M17 32C14 14 26 9 33 9c9 0 17 6 14.5 23-1-5-2.5-9-5.5-11-6 2-13 .5-19 3.5-3 1.5-5 4.5-6 7.5z" fill="${hair}"/><path d="M33 9.5c-3 3-6 7-9 11" stroke="${shadeColor(hair, -0.25)}" stroke-width=".8" fill="none" stroke-linecap="round"/>`;
  } else if(hairStyle === 7){
    s += `<path d="M18 28C17.5 18 24 13 32 13s14.5 5 14 15c-2.5-4.5-7.5-7.5-14-7.5S20.5 23.5 18 28z" fill="${hair}" opacity=".9"/>`;
  } else {
    s += `<path d="M17 32.5C14.5 14 25.5 9 32 9s17.5 5 15 23.5c-1.5-5-4-8.5-8.5-10-3.5 2-9.5 2-13.5 0-3.5 1.5-6.5 4.5-8 10z" fill="${hair}"/>`;
    if(hairStyle === 3){
      s += `<circle cx="14.5" cy="30" r="2.2" fill="${outfit}"/><circle cx="49.5" cy="30" r="2.2" fill="${outfit}"/>`;
    }
    if(hairStyle === 4){
      s += `<circle cx="45" cy="23.5" r="2.2" fill="${outfit}"/>`;
    }
    if(hairStyle === 8){
      s += `<ellipse cx="32" cy="11.6" rx="5.2" ry="1.7" fill="${outfit}"/>`;
    }
  }

  const lash = gender === 0 ? `<path d="M23.8 31.8l-1.6-1.3M40.2 31.8l1.6-1.3" stroke="${ink}" stroke-width="1.1" stroke-linecap="round"/>` : "";
  if(eyes === 0){
    s += `<circle cx="${lx}" cy="${ey}" r="1.9" fill="${ink}"/><circle cx="${rx}" cy="${ey}" r="1.9" fill="${ink}"/><circle cx="${lx + .6}" cy="${ey - .7}" r=".6" fill="#fff"/><circle cx="${rx + .6}" cy="${ey - .7}" r=".6" fill="#fff"/>${lash}`;
  } else if(eyes === 1){
    s += `<ellipse cx="${lx}" cy="${ey}" rx="2.1" ry="1.1" fill="${ink}"/><ellipse cx="${rx}" cy="${ey}" rx="2.1" ry="1.1" fill="${ink}"/>${lash}`;
  } else if(eyes === 2){
    s += `<ellipse cx="${lx}" cy="${ey}" rx="2.3" ry="1.6" transform="rotate(-14 ${lx} ${ey})" fill="${ink}"/><ellipse cx="${rx}" cy="${ey}" rx="2.3" ry="1.6" transform="rotate(14 ${rx} ${ey})" fill="${ink}"/>${lash}`;
  } else if(eyes === 3){
    s += `<ellipse cx="${lx}" cy="${ey}" rx="2.3" ry="1.6" transform="rotate(14 ${lx} ${ey})" fill="${ink}"/><ellipse cx="${rx}" cy="${ey}" rx="2.3" ry="1.6" transform="rotate(-14 ${rx} ${ey})" fill="${ink}"/>${lash}`;
  } else if(eyes === 4){
    s += `<path d="M24.3 34.3Q26.5 31 28.7 34.3M35.3 34.3Q37.5 31 39.7 34.3" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`;
  } else if(eyes === 5){
    s += `<circle cx="${lx}" cy="${ey}" r="2.7" fill="${ink}"/><circle cx="${rx}" cy="${ey}" r="2.7" fill="${ink}"/><circle cx="${lx + .9}" cy="${ey - 1}" r="1" fill="#fff"/><circle cx="${rx + .9}" cy="${ey - 1}" r="1" fill="#fff"/><circle cx="${lx - .8}" cy="${ey + 1}" r=".5" fill="#fff"/><circle cx="${rx - .8}" cy="${ey + 1}" r=".5" fill="#fff"/>${lash}`;
  } else if(eyes === 6){
    s += `<path d="${starPath(lx, ey, 3.3, 1.4)}" fill="#ffc933" stroke="${ink}" stroke-width=".7" stroke-linejoin="round"/><path d="${starPath(rx, ey, 3.3, 1.4)}" fill="#ffc933" stroke="${ink}" stroke-width=".7" stroke-linejoin="round"/>`;
  } else {
    s += `<path d="M${lx} ${ey + 2.6}C${lx - 4.4} ${ey - 0.2} ${lx - 2.6} ${ey - 3.3} ${lx} ${ey - 1.2}C${lx + 2.6} ${ey - 3.3} ${lx + 4.4} ${ey - 0.2} ${lx} ${ey + 2.6}z" fill="#e8446d"/><path d="M${rx} ${ey + 2.6}C${rx - 4.4} ${ey - 0.2} ${rx - 2.6} ${ey - 3.3} ${rx} ${ey - 1.2}C${rx + 2.6} ${ey - 3.3} ${rx + 4.4} ${ey - 0.2} ${rx} ${ey + 2.6}z" fill="#e8446d"/>`;
  }

  let browPath = "M23.5 28.8Q26.5 27 29.5 28.8M34.5 28.8Q37.5 27 40.5 28.8";
  let browW = browWidth;
  if(brows === 1) browW = browWidth + 1;
  else if(brows === 2) browPath = "M23.5 27.2L29.5 29M34.5 29L40.5 27.2";
  else if(brows === 3) browPath = "M23.5 29.2L29.5 27.5M34.5 27.5L40.5 29.2";
  s += `<path d="${browPath}" fill="none" stroke="${browColor}" stroke-width="${browW}" stroke-linecap="round"/>`;

  if(mouth === 0){
    s += `<path d="M28.5 39.5Q32 43.5 35.5 39.5" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>`;
  } else if(mouth === 1){
    s += `<path d="M28 39Q32 40.2 36 39Q35 44.8 32 44.8T28 39z" fill="#8a2b2b"/><path d="M30 43.2Q32 41.8 34 43.2Q32 44.6 30 43.2z" fill="#e8737d"/>`;
  } else if(mouth === 2){
    s += `<path d="M29.5 41.2h5" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>`;
  } else if(mouth === 3){
    s += `<path d="M30 40.5Q32 42.4 34 40.5" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/>`;
  } else if(mouth === 4){
    s += `<ellipse cx="32" cy="41.5" rx="2" ry="2.6" fill="#8a2b2b"/>`;
  } else if(mouth === 5){
    s += `<path d="M28.5 39.5Q32 43 35.5 39.5" fill="none" stroke="${ink}" stroke-width="1.5" stroke-linecap="round"/><path d="M31 42Q31 45.8 33.6 44.9Q34.2 43.2 33.8 41.8z" fill="#e8737d"/>`;
  } else {
    s += `<path d="M27.3 39.6Q29.6 42.6 32 40.4Q34.4 42.6 36.7 39.6" fill="none" stroke="${ink}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  if(accessory === 1){
    s += `<g fill="rgba(255,255,255,.28)" stroke="${ink}" stroke-width="1.1"><circle cx="${lx}" cy="${ey}" r="4.3"/><circle cx="${rx}" cy="${ey}" r="4.3"/></g><path d="M30.8 32.5Q32 31.6 33.2 32.5M22.2 32.5L19.5 31.5M41.8 32.5L44.5 31.5" fill="none" stroke="${ink}" stroke-width="1.1" stroke-linecap="round"/>`;
  } else if(accessory === 2){
    s += `<path d="M16.5 32C15 7.5 49 7.5 47.5 32" fill="none" stroke="#3a3f4a" stroke-width="2.4" stroke-linecap="round"/><rect x="13" y="29.5" width="5.5" height="10" rx="2.6" fill="#3a3f4a"/><rect x="45.5" y="29.5" width="5.5" height="10" rx="2.6" fill="#3a3f4a"/><rect x="14.3" y="31" width="2" height="7" rx="1" fill="${outfit}"/><rect x="47.7" y="31" width="2" height="7" rx="1" fill="${outfit}"/>`;
  } else if(accessory === 3){
    s += `<ellipse cx="22.2" cy="38.2" rx="2.8" ry="1.7" fill="#ff7a8a" opacity=".5"/><ellipse cx="41.8" cy="38.2" rx="2.8" ry="1.7" fill="#ff7a8a" opacity=".5"/>`;
  } else if(accessory === 4){
    s += `<g fill="${ink}"><rect x="21" y="29.3" width="10" height="6.8" rx="2.8"/><rect x="33" y="29.3" width="10" height="6.8" rx="2.8"/></g><path d="M31 31.4h2M21 30.8l-3-1M43 30.8l3-1" stroke="${ink}" stroke-width="1.2" stroke-linecap="round"/><path d="M23 31l2.4-.1M35 31l2.4-.1" stroke="rgba(255,255,255,.5)" stroke-width="1" stroke-linecap="round"/>`;
  } else if(accessory === 5){
    s += `<path d="M18.5 19L17 5l12 6.2z" fill="${hair}"/><path d="M45.5 19L47 5l-12 6.2z" fill="${hair}"/><path d="M19.8 15.5L19.2 9l5 2.7zM44.2 15.5L44.8 9l-5 2.7z" fill="#ff9fb0"/>`;
  } else if(accessory === 6){
    s += `<path d="M17.2 24.5Q32 19.5 46.8 24.5L47 28.2Q32 23.5 17 28.2z" fill="#e8402f"/><circle cx="32" cy="23.7" r="2.4" fill="#fff"/><circle cx="32" cy="23.7" r="1.2" fill="#e8402f"/><path d="M46.6 26l6.4 2.6-1.4 3zM46.6 26l5.2-3.4 1.2 3z" fill="#e8402f"/>`;
  } else if(accessory === 7){
    s += `<path d="M20.5 18.5L19.5 7l6.5 5.2L32 5l6 7.2L44.5 7l-1 11.5z" fill="#f2c230" stroke="#c99a12" stroke-width=".8" stroke-linejoin="round"/><circle cx="32" cy="14.2" r="1.6" fill="#e8446d"/><circle cx="25.5" cy="15.2" r="1" fill="#4468d0"/><circle cx="38.5" cy="15.2" r="1" fill="#4caf6a"/>`;
  }

  return s + "</svg>";
}

function avatarHtml(value, size, extraClass){
  return `<span class="avatar${extraClass ? ` ${extraClass}` : ""}" style="width:${size}px;height:${size}px">${avatarSvg(value)}</span>`;
}

function setNameInputStatus(text, isError){
  nameInputStatusEl.textContent = text || "";
  nameInputStatusEl.classList.toggle("error", !!isError);
}

function setNameInputBusy(busy){
  nameInputBusy = busy;
  nameInputFieldEl.disabled = busy;
  nameInputBtnEl.disabled = busy;
}

function collectGuestData(){
  const highScores = {};
  for(let i = 0; i < localStorage.length; i++){
    const key = localStorage.key(i);
    const score = key && key.startsWith("highScore_") ? parseInt(localStorage.getItem(key), 10) : 0;
    if(score > 0) highScores[key] = score;
  }
  let keyStats = null;
  try{ keyStats = JSON.parse(localStorage.getItem(GUEST_KEY_STATS_KEY) || "null"); }catch(e){}
  return { highScores, playRecords: getGuestPlayRecords(), titles: loadGuestTitles(), keyStats, avatar: loadGuestAvatar(), inputMode: localStorage.getItem(GUEST_INPUT_MODE_KEY), displaySettings: getGuestDisplaySettings() };
}

function hasGuestData(){
  const data = collectGuestData();
  return Object.keys(data.highScores).length > 0
    || Boolean(data.avatar || data.inputMode)
    || [SHOW_ROMAJI_KEY, SHOW_HIRAGANA_KEY, ROMAJI_UPPERCASE_KEY, SHOW_KEYBOARD_KEY].some(key => localStorage.getItem(key) !== null)
    || guestGhostKeys().length > 0
    || data.playRecords.length > 0
    || data.titles.owned.some(id => Number(id) !== 0)
    || Object.keys(data.titles.counts || {}).length > 0
    || Boolean(data.keyStats && data.keyStats.k && Object.keys(data.keyStats.k).length > 0);
}

function clearImportedGuestData(){
  try{
    Object.keys(localStorage)
      .filter(key => /^highScore_(hiragana|katakana|sentence)_(beginner|intermediate|advanced)$/.test(key))
      .forEach(key => localStorage.removeItem(key));
    [GUEST_PLAY_RECORDS_KEY, GUEST_TITLES_KEY, GUEST_KEY_STATS_KEY, GUEST_NAME_KEY, GUEST_AVATAR_KEY, GUEST_INPUT_MODE_KEY, SHOW_ROMAJI_KEY, SHOW_HIRAGANA_KEY, ROMAJI_UPPERCASE_KEY, SHOW_KEYBOARD_KEY, GHOST_GUEST_ID_KEY].forEach(key => localStorage.removeItem(key));
  }catch(e){}
}

function getGuestImportChoice(){
  return guestImportCheckEl.checked && hasGuestData() ? collectGuestData() : null;
}

function showNameInputModal(callback, prefill, offerGuestImport){
  guestImportCheckEl.checked = true;
  const guestName = localStorage.getItem(GUEST_NAME_KEY);
  const owner = guestName && guestName !== "GUEST" ? `「${guestName}」` : "ゲスト";
  document.getElementById("guest-import-text").textContent = `${owner}でのプレイデータを引き継ぐ（ハイスコア・プレイ記録・称号・キー入力の記録・アバター・設定・ゴースト）。引き継ぐと、この端末のゲストのデータは初期化されます`;
  guestImportRowEl.classList.toggle("hidden", !(offerGuestImport && hasGuestData()));
  if(!offerGuestImport) guestImportCheckEl.checked = false;
  nameInputCallback = callback;
  const savedName = offerGuestImport ? localStorage.getItem(GUEST_NAME_KEY) : "";
  nameInputFieldEl.value = prefill || (savedName && savedName !== "GUEST" ? savedName : "");
  setNameInputStatus("", false);
  setNameInputBusy(false);
  nameInputOverlayEl.classList.add("visible");
  nameInputFieldEl.focus();
}

async function confirmNameInput(){
  if(nameInputBusy || !nameInputCallback) return;
  const name = normalizePlayerName(nameInputFieldEl.value);
  setNameInputBusy(true);
  setNameInputStatus("チェック中...", false);
  let result;
  try{
    result = await nameInputCallback(name);
  }catch(e){
    result = { ok: false, message: "通信に失敗しました" };
  }
  if(result && result.ok){
    nameInputCallback = null;
    nameInputOverlayEl.classList.remove("visible");
    setNameInputStatus("", false);
    setNameInputBusy(false);
    if(typeof result.after === "function") await result.after();
    return;
  }
  setNameInputBusy(false);
  setNameInputStatus((result && result.message) || "この名前は使用できません", true);
  nameInputFieldEl.focus();
  nameInputFieldEl.select();
}

nameInputBtnEl.addEventListener("click", confirmNameInput);
nameInputFieldEl.addEventListener("keydown", (e) => {
  if(e.key === "Enter"){
    e.preventDefault();
    confirmNameInput();
  }
});

nameInputFieldEl.addEventListener("input", () => {
  if(nameInputStatusEl.classList.contains("error")) setNameInputStatus("", false);
});

const inputModeToggleBtnEl = document.getElementById("input-mode-toggle-btn");
const inputModeOverlayEl = document.getElementById("input-mode-overlay");
const inputModeCloseBtnEl = document.getElementById("input-mode-close-btn");

inputModeToggleBtnEl.addEventListener("click", () => {
  document.getElementById("input-mode-longtext-note").classList.toggle("hidden", currentMode !== "longtext");
  inputModeOverlayEl.classList.add("visible");
});

inputModeCloseBtnEl.addEventListener("click", () => {
  inputModeOverlayEl.classList.remove("visible");
});

const playRecordsToggleBtnEl = document.getElementById("play-records-toggle-btn");
const playRecordsOverlayEl = document.getElementById("play-records-overlay");
const playRecordsCloseBtnEl = document.getElementById("play-records-close-btn");
const playRecordsListEl = document.getElementById("play-records-list");

const PLAY_RECORD_TYPE_LABELS = { online: "オンライン対戦", friend: "フレンド対戦", ghost: "ゴースト対戦" };
const PLAY_RECORD_RESULT_LABELS = { win: "しょうり", lose: "はいせん", draw: "ひきわけ" };

function getGuestPlayRecords(){
  try{
    const raw = localStorage.getItem(GUEST_PLAY_RECORDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  }catch(e){
    return [];
  }
}

function saveGuestPlayRecords(records){
  localStorage.setItem(GUEST_PLAY_RECORDS_KEY, JSON.stringify(records.slice(0, PLAY_RECORD_MAX)));
}

function addGuestPlayRecord(record){
  const records = getGuestPlayRecords();
  records.unshift(record);
  saveGuestPlayRecords(records);
}

function formatPlayRecordTime(playedAt){
  const date = new Date(playedAt);
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function renderPlayRecords(records){
  if(!playRecordsListEl) return;
  if(!records || records.length === 0){
    playRecordsListEl.innerHTML = `<li class="play-records-empty">まだ記録がありません</li>`;
    return;
  }
  playRecordsListEl.innerHTML = records.map(r => {
    const modeLabel = modeLabels[r.mode] || r.mode;
    const levelLabel = levelLabels[r.level] || r.level;
    const typeLabel = PLAY_RECORD_TYPE_LABELS[r.matchType] || "";
    const resultLabel = PLAY_RECORD_RESULT_LABELS[r.result] || "";
    const matchLine = typeLabel ? `<div class="play-record-stats"><span>${typeLabel}${r.opponent ? ` vs ${escapeHtml(r.opponent)}` : ""}</span>${resultLabel ? `<span>${resultLabel}</span>` : ""}</div>` : "";
    return `
      <li class="play-record-item">
        <div class="play-record-top">
          <span>${modeLabel}・${levelLabel}</span>
          <span class="play-record-time">${formatPlayRecordTime(r.playedAt)}</span>
        </div>
        ${matchLine}
        <div class="play-record-stats">
          <span>スコア ${r.score !== undefined ? r.score : "-"}</span>
          <span>正誤率 ${r.accuracy}%</span>
          <span>${r.speed} 文字/分</span>
          <span>ミス ${r.miss}</span>
        </div>
      </li>
    `;
  }).join("");
}

async function fetchAccountPlayRecords(token){
  try{
    const res = await fetch(`${RANKING_API_URL}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "getPlayRecords", token })
    });
    const data = await res.json();
    return Array.isArray(data.playRecords) ? data.playRecords : [];
  }catch(e){
    return [];
  }
}

async function openPlayRecords(){
  playRecordsOverlayEl.classList.add("visible");
  playRecordsListEl.innerHTML = `<li class="play-records-empty">読み込み中...</li>`;
  const isLoggedIn = !logoutBtnEl.classList.contains("hidden");
  const records = isLoggedIn ? await fetchAccountPlayRecords(getSessionToken()) : getGuestPlayRecords();
  renderPlayRecords(records);
}

async function recordPlayResult(mode, level, accuracy, speed, miss, score, extra){
  const isLoggedIn = !logoutBtnEl.classList.contains("hidden");
  if(isLoggedIn){
    const token = getSessionToken();
    await fetchWithRetry(`${RANKING_API_URL}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "addPlayRecord", token, mode, level, accuracy, speed, miss, score, ...(extra || {}) })
    }, 4);
  } else {
    addGuestPlayRecord({ mode, level, playedAt: Date.now(), accuracy, speed, miss, score, ...(extra || {}) });
  }
}

playRecordsToggleBtnEl.addEventListener("click", () => {
  openPlayRecords();
});

playRecordsCloseBtnEl.addEventListener("click", () => {
  playRecordsOverlayEl.classList.remove("visible");
});

const GUEST_TITLES_KEY = "guestTitles";
const GUEST_KEY_STATS_KEY = "guestKeyStats";
const TITLE_MIN_CHARS = 30;

const TITLE_RARITY = {
  1: { label: "かんたん", stars: "★" },
  2: { label: "ふつう", stars: "★★" },
  3: { label: "むずかしい", stars: "★★★" },
  4: { label: "超むずかしい", stars: "★★★★" }
};

const TITLES = [
  ["かけだしタイパー", 1],
  ["キーボード初心者", 1, [["plays", 1]]],
  ["指ならし中", 1, [["plays", 3]]],
  ["コツコツ練習生", 1, [["plays", 5]]],
  ["今日もタイピング", 1, [["days", 2]]],
  ["ひらがな見習い", 1, [["m_hiragana", 1]]],
  ["カタカナ見習い", 1, [["m_katakana", 1]]],
  ["文章読みの卵", 1, [["m_sentence", 1]]],
  ["長文ことはじめ", 1, [["m_longtext", 1]]],
  ["まずは一歩", 1, [["chars", 100]]],
  ["指先ウォーミングアップ", 1, [["chars", 500]]],
  ["キー探検隊", 1, [["chars", 1000]]],
  ["お茶のおとも", 1, [["tea", 3]]],
  ["今日の一本", 1, [["evening", 3]]],
  ["ホームポジション探検家", 1, [["plays", 8]]],
  ["もぐもぐタイパー", 1, [["plays", 10]]],
  ["のんびりタイパー", 1, [["weekend", 2]]],
  ["好奇心旺盛", 1, [["m_hiragana", 1], ["m_katakana", 1], ["m_sentence", 1]]],
  ["練習は裏切らない", 1, [["days", 3]]],
  ["初級チャレンジャー", 1, [["l_beginner", 3]]],
  ["ひらがなマスター候補", 2, [["m_hiragana", 10]]],
  ["カタカナ職人", 2, [["m_katakana", 10]]],
  ["文章スイスイ", 2, [["m_sentence", 10]]],
  ["長文ランナー", 2, [["m_longtext", 5]]],
  ["ミスなんて気にしない", 2, [["miss5", 5]]],
  ["夜ふかしタイパー", 2, [["night", 5]]],
  ["早起きタイパー", 2, [["morning", 5]]],
  ["休日のタイパー", 2, [["weekend", 8]]],
  ["ランチタイムの指さばき", 2, [["lunch", 5]]],
  ["安定のリズム", 2, [["good", 3]]],
  ["打鍵のリズマー", 2, [["chars", 5000]]],
  ["ミス少なめ", 2, [["lowmiss", 3]]],
  ["三日坊主卒業", 2, [["days", 4]]],
  ["初級の達人", 2, [["l_beginner", 15]]],
  ["春のそよ風タイパー", 2, [["s_spring", 5]]],
  ["夏のスピードスター", 2, [["s_summer", 5]]],
  ["秋の実りタイパー", 2, [["s_autumn", 5]]],
  ["こたつタイパー", 2, [["s_winter", 5]]],
  ["ミスの先に光あり", 2, [["bestups", 1]]],
  ["正確無比", 3, [["great", 10]]],
  ["ノーミスの使い手", 3, [["perfects", 5]]],
  ["疾風の指先", 3, [["bestups", 5]]],
  ["音速タイパー", 3, [["bestups", 15]]],
  ["上級者の風格", 3, [["l_advanced", 20]]],
  ["中級突破", 3, [["l_intermediate", 15]]],
  ["長文の旅人", 3, [["m_longtext", 20]]],
  ["言の葉の使い手", 3, [["m_longtext", 40]]],
  ["百戦錬磨", 3, [["plays", 50]]],
  ["ひらがなの覇者", 3, [["ml_hiragana_advanced", 15]]],
  ["カタカナの覇者", 3, [["ml_katakana_advanced", 15]]],
  ["文章の覇者", 3, [["ml_sentence_advanced", 15]]],
  ["真夜中の達人", 3, [["night", 20]]],
  ["朝活タイパー", 3, [["morning", 20]]],
  ["打鍵音の芸術家", 3, [["chars", 30000]]],
  ["毎日の習慣", 3, [["days", 20]]],
  ["一文字入魂", 3, [["perfects", 15]]],
  ["神速のキーボードウォーカー", 4, [["bestups", 40]]],
  ["完全無欠", 4, [["perfects", 40]]],
  ["千本ノック", 4, [["plays", 150]]],
  ["タイピングの求道者", 4, [["plays", 300]]],
  ["文豪の指", 4, [["m_longtext", 100]]],
  ["キーボードの申し子", 4, [["chars", 100000]]],
  ["伝説のタイパー", 4, [["days", 100]]],
  ["指が勝手に動く", 4, [["great", 100]]],
  ["対戦デビュー", 1, [["battles", 1]]],
  ["はじめてのライバル", 1, [["battles", 3]]],
  ["友だちと初対戦", 1, [["friend", 1]]],
  ["手に汗にぎる", 1, [["close", 1]]],
  ["対戦ざんまい", 2, [["battles", 10]]],
  ["接戦のドラマ", 2, [["close", 3]]],
  ["友だちはライバル", 2, [["friend", 8]]],
  ["対戦の常連", 3, [["battles", 30]]],
  ["接戦の主役", 3, [["close", 10]]],
  ["かけがえのない好敵手", 3, [["friend", 20]]],
  ["対戦の鬼", 4, [["battles", 100]]],
  ["名勝負メーカー", 4, [["close", 30]]],
  ["ゴーストと初対戦", 1, [["ghost", 1]]],
  ["影を追うもの", 1, [["ghost", 3]]],
  ["AIとはじめまして", 1, [["ghost_ai", 1]]],
  ["ゴースト初勝利", 1, [["ghost_win", 1]]],
  ["ゴースト常連", 2, [["ghost", 10]]],
  ["AIキラー", 2, [["ghost_ai_win", 5]]],
  ["くせを見抜く者", 2, [["ghost_learned", 3]]],
  ["ゴースト接戦", 2, [["ghost_close", 3]]],
  ["幽霊ハンター", 3, [["ghost_win", 25]]],
  ["学習ゴースト撃破", 3, [["ghost_learned_win", 10]]],
  ["ノーミスで幽霊退治", 3, [["ghost_flawless", 3]]],
  ["AIマスター", 3, [["ghost_ai_win", 30]]],
  ["ゴーストバスター", 4, [["ghost_win", 100]]],
  ["影を超えし者", 4, [["ghost_learned_win", 40]]],
  ["初陣の勝利", 1, [["battle_win", 1]]],
  ["勝利の味", 1, [["battle_win", 3]]],
  ["友だちに初勝利", 1, [["friend_win", 1]]],
  ["勝ち星コレクター", 2, [["battle_win", 10]]],
  ["友だちより一歩先", 2, [["friend_win", 5]]],
  ["接戦を制す", 2, [["close_win", 3]]],
  ["勝利の常連", 3, [["battle_win", 30]]],
  ["フレンド最強", 3, [["friend_win", 20]]],
  ["接戦の覇者", 3, [["close_win", 10]]],
  ["完璧な勝利", 3, [["win_perfect", 3]]],
  ["対戦の覇者", 4, [["battle_win", 100]]],
  ["無傷の勝者", 4, [["win_perfect", 15]]],
  ["フレンドの頂点", 4, [["friend_win", 50]]]
].map((t, id) => ({ id, name: t[0], r: t[1], need: t[2] || null }));

let titleState = { owned: [0], selected: 0, counts: {} };

function isLoggedInNow(){
  return !logoutBtnEl.classList.contains("hidden");
}

const COUNT_KEY_RE = /^[a-z0-9_]{1,40}$/;

function normalizeTitleState(raw){
  const out = { owned: [0], selected: 0, counts: {} };
  if(!raw || typeof raw !== "object") return out;
  const set = new Set([0]);
  if(Array.isArray(raw.owned)){
    raw.owned.forEach(v => {
      const n = Number(v);
      if(Number.isInteger(n) && n >= 0 && n < TITLES.length) set.add(n);
    });
  }
  out.owned = [...set].sort((a, b) => a - b);
  const sel = Number(raw.selected);
  out.selected = Number.isInteger(sel) && set.has(sel) ? sel : 0;
  if(raw.counts && typeof raw.counts === "object"){
    Object.keys(raw.counts).forEach(key => {
      const v = Math.round(Number(raw.counts[key]));
      if(COUNT_KEY_RE.test(key) && Number.isFinite(v) && v > 0) out.counts[key] = v;
    });
  }
  const legacyPlays = Math.round(Number(raw.plays));
  if(!out.counts.plays && Number.isFinite(legacyPlays) && legacyPlays > 0) out.counts.plays = legacyPlays;
  return out;
}

function loadGuestTitles(){
  try{
    return normalizeTitleState(JSON.parse(localStorage.getItem(GUEST_TITLES_KEY) || "null"));
  }catch(e){
    return normalizeTitleState(null);
  }
}

async function persistTitleState(){
  if(isLoggedInNow()){
    try{
      await fetch(`${RANKING_API_URL}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "syncTitles", token: getSessionToken(), ids: titleState.owned, selected: titleState.selected, counts: titleState.counts })
      });
    }catch(e){}
  }else{
    try{ localStorage.setItem(GUEST_TITLES_KEY, JSON.stringify(titleState)); }catch(e){}
  }
}

async function initAccountTitles(serverTitles){
  if(serverTitles){
    titleState = normalizeTitleState(serverTitles);
  }else{
    titleState = loadGuestTitles();
    await persistTitleState();
  }
}

function getEquippedTitle(){
  return TITLES[titleState.selected] || TITLES[0];
}

function titleLabelHtml(t){
  return `<span class="title-r${t.r}">${escapeHtml(t.name)}</span>`;
}

function updateTitleLabels(){
  const btn = document.getElementById("current-title-btn");
  if(btn){
    const t = getEquippedTitle();
    btn.textContent = t.name;
    btn.className = `title-chip title-r${t.r}`;
  }
}

function setTitleTag(el, id){
  if(!el) return;
  const t = TITLES[Number(id)];
  if(id === "" || id === null || id === undefined || !t){
    el.textContent = "";
    el.className = "player-title-tag";
    return;
  }
  el.textContent = t.name;
  el.className = `player-title-tag title-r${t.r}`;
}

const TITLE_BUCKETS = {
  night: { label: "夜(22〜4時)", test: h => h >= 22 || h < 4 },
  morning: { label: "朝(4〜8時)", test: h => h >= 4 && h < 8 },
  lunch: { label: "昼(11〜14時)", test: h => h >= 11 && h < 14 },
  tea: { label: "おやつの時間(14〜17時)", test: h => h >= 14 && h < 17 },
  evening: { label: "夕方(18〜22時)", test: h => h >= 18 && h < 22 }
};
const TITLE_SEASONS = { spring: [3, 4, 5], summer: [6, 7, 8], autumn: [9, 10, 11], winter: [12, 1, 2] };
const TITLE_SEASON_LABELS = { spring: "春(3〜5月)", summer: "夏(6〜8月)", autumn: "秋(9〜11月)", winter: "冬(12〜2月)" };

function describeNeed(key, n){
  if(key === "titles") return `称号を${n}個獲得`;
  if(key === "battles") return `対戦を${n}回プレイ`;
  if(key === "friend") return `フレンド対戦を${n}回プレイ`;
  if(key === "ghost") return `ゴースト対戦を${n}回プレイ`;
  if(key === "ghost_win") return `ゴースト対戦に${n}回勝利`;
  if(key === "ghost_ai") return `AIゴーストと${n}回対戦`;
  if(key === "ghost_ai_win") return `AIゴーストに${n}回勝利`;
  if(key === "ghost_learned") return `学習ゴーストと${n}回対戦`;
  if(key === "ghost_learned_win") return `学習ゴーストに${n}回勝利`;
  if(key === "ghost_close") return `ゴースト相手に得点差2以内の接戦を${n}回プレイ`;
  if(key === "ghost_flawless") return `ゴースト対戦にノーミスで${n}回勝利`;
  if(key === "battle_win") return `オンライン・フレンド対戦に${n}回勝利`;
  if(key === "friend_win") return `フレンド対戦に${n}回勝利`;
  if(key === "close_win") return `得点差2以内の接戦を${n}回制する`;
  if(key === "win_perfect") return `ノーミスで対戦に${n}回勝利`;
  if(key === "close") return `得点差2以内の接戦を${n}回プレイ`;
  if(key === "plays") return `${n}回プレイ`;
  if(key === "chars") return `合計${n}文字入力`;
  if(key === "days") return `${n}日プレイ`;
  if(key === "perfects") return `ノーミスで${n}回終了`;
  if(key === "good") return `正解率90%以上で${n}回終了`;
  if(key === "great") return `正解率95%以上で${n}回終了`;
  if(key === "lowmiss") return `ミス3回以内で${n}回終了`;
  if(key === "miss5") return `ミス5回以上で${n}回終了`;
  if(key === "bestups") return `自己ベスト(速さ)を${n}回更新`;
  if(key === "weekend") return `土日に${n}回プレイ`;
  if(TITLE_BUCKETS[key]) return `${TITLE_BUCKETS[key].label}に${n}回プレイ`;
  if(key.startsWith("s_")) return `${TITLE_SEASON_LABELS[key.slice(2)]}に${n}回プレイ`;
  if(key.startsWith("m_")) return `${modeLabels[key.slice(2)]}を${n}回プレイ`;
  if(key.startsWith("l_")) return `${levelLabels[key.slice(2)]}を${n}回プレイ`;
  if(key.startsWith("ml_")){
    const [mode, level] = key.slice(3).split("_");
    return `${modeLabels[mode]}・${levelLabels[level]}を${n}回プレイ`;
  }
  return "";
}

function describeTitleNeed(need){
  if(!need) return "";
  return need.map(([key, n]) => `${describeNeed(key, n)}（${Math.min(n, titleState.counts[key] || 0)}/${n}）`).join(" / ");
}

function describeTitleCondition(t){
  if(!t.need) return "はじめからもっている称号";
  return t.need.map(([key, n]) => describeNeed(key, n)).join(" / ");
}

const AVATAR_UNLOCKS = {
  "2:8": ["おだんご", [["plays", 10]]],
  "2:9": ["ふわふわ", [["plays", 30]]],
  "3:8": ["ピンク", [["days", 3]]],
  "3:9": ["ミント", [["days", 7]]],
  "3:10": ["むらさき", [["days", 14]]],
  "4:6": ["ほしめ", [["perfects", 3]]],
  "4:7": ["ハートめ", [["chars", 5000]]],
  "6:6": ["ねこぐち", [["plays", 20]]],
  "7:3": ["ジャージ", [["plays", 5]]],
  "7:4": ["スーツ", [["titles", 15]]],
  "8:10": ["きんいろ", [["titles", 30]]],
  "8:11": ["ネオンピンク", [["bestups", 3]]],
  "8:12": ["ミントグリーン", [["chars", 2000]]],
  "9:4": ["サングラス", [["good", 5]]],
  "9:5": ["ねこみみ", [["plays", 15]]],
  "9:6": ["ハチマキ", [["bestups", 5]]],
  "9:7": ["おうかん", [["titles", 40]]],
  "10:6": ["よぞら", [["night", 5]]],
  "10:7": ["ひだまり", [["morning", 5]]],
  "10:8": ["ミントソーダ", [["weekend", 5]]],
  "10:9": ["さくら", [["titles", 20]]]
};

function getNeedCount(key){
  return key === "titles" ? titleState.owned.length : (titleState.counts[key] || 0);
}

function isAvatarOptionUnlocked(part, val){
  const entry = AVATAR_UNLOCKS[`${part}:${val}`];
  if(!entry) return true;
  return entry[1].every(([key, n]) => getNeedCount(key) >= n);
}

function describeAvatarNeed(part, val){
  const entry = AVATAR_UNLOCKS[`${part}:${val}`];
  if(!entry) return "";
  return entry[1].map(([key, n]) => `${describeNeed(key, n)}（${Math.min(n, getNeedCount(key))}/${n}）`).join(" / ");
}

function avatarUnlockedKeys(){
  return Object.keys(AVATAR_UNLOCKS).filter(key => {
    const [part, val] = key.split(":").map(Number);
    return isAvatarOptionUnlocked(part, val);
  });
}

function avatarUnlockSummary(){
  const keys = Object.keys(AVATAR_UNLOCKS);
  return `着せ替え解放 ${avatarUnlockedKeys().length} / ${keys.length}`;
}

function titleEarned(t){
  if(!t.need) return false;
  return t.need.every(([key, n]) => (titleState.counts[key] || 0) >= n);
}

function bumpTitleCounts(ctx){
  const c = titleState.counts;
  const inc = (key, n) => { c[key] = (c[key] || 0) + (n === undefined ? 1 : n); };
  const now = new Date();
  const today = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  inc("plays");
  inc("chars", ctx.chars);
  if(ctx.battle){
    inc("battles");
    if(ctx.battle.friend) inc("friend");
    if(ctx.battle.close) inc("close");
    if(ctx.battle.win){
      inc("battle_win");
      if(ctx.battle.friend) inc("friend_win");
      if(ctx.battle.close) inc("close_win");
      if(ctx.miss === 0) inc("win_perfect");
    }
  }
  if(ctx.ghost){
    inc("ghost");
    if(ctx.ghost.ai) inc("ghost_ai");
    if(ctx.ghost.learned) inc("ghost_learned");
    if(ctx.ghost.close) inc("ghost_close");
    if(ctx.ghost.win){
      inc("ghost_win");
      if(ctx.ghost.ai) inc("ghost_ai_win");
      if(ctx.ghost.learned) inc("ghost_learned_win");
      if(ctx.miss === 0) inc("ghost_flawless");
    }
  }
  if(today > (c.lastday || 0)){
    inc("days");
    c.lastday = today;
  }
  inc(`m_${ctx.mode}`);
  inc(`l_${ctx.level}`);
  inc(`ml_${ctx.mode}_${ctx.level}`);
  if(ctx.accuracy !== null){
    if(ctx.accuracy >= 90) inc("good");
    if(ctx.accuracy >= 95) inc("great");
  }
  if(ctx.miss !== null){
    if(ctx.miss === 0) inc("perfects");
    if(ctx.miss <= 3) inc("lowmiss");
    if(ctx.miss >= 5) inc("miss5");
  }
  if(ctx.speed > 0){
    const bestKey = `bs_${ctx.mode}`;
    if(c[bestKey] && ctx.speed > c[bestKey]) inc("bestups");
    if(ctx.speed > (c[bestKey] || 0)) c[bestKey] = ctx.speed;
  }
  const hour = now.getHours();
  Object.keys(TITLE_BUCKETS).forEach(key => { if(TITLE_BUCKETS[key].test(hour)) inc(key); });
  const month = now.getMonth() + 1;
  Object.keys(TITLE_SEASONS).forEach(key => { if(TITLE_SEASONS[key].includes(month)) inc(`s_${key}`); });
  if(now.getDay() === 0 || now.getDay() === 6) inc("weekend");
}

const titleDropEl = document.getElementById("title-drop");

function hideTitleDrop(){
  titleDropEl.classList.remove("visible");
  titleDropEl.innerHTML = "";
}

function showTitleDrop(list, items){
  const rows = list.map(t => `<div class="title-drop-row"><span class="title-drop-name title-r${t.r}">${escapeHtml(t.name)}</span><button class="title-drop-btn" data-equip="${t.id}">つける</button></div>`).join("");
  let html = list.length > 0 ? `<div class="title-drop-label">称号を獲得しました！</div>${rows}` : "";
  if(items.length > 0){
    const itemRows = items.map(key => {
      const [part, val] = key.split(":").map(Number);
      return `<div class="title-drop-row"><span class="title-drop-name">${escapeHtml(AVATAR_PARTS[part].label)}「${escapeHtml(AVATAR_UNLOCKS[key][0])}」</span></div>`;
    }).join("");
    html += `<div class="title-drop-label">着せ替えが解放されました！</div>${itemRows}<div class="title-drop-row"><button class="title-drop-btn" data-open-avatar="1">着せ替えを見る</button></div>`;
  }
  titleDropEl.innerHTML = html;
  titleDropEl.classList.add("visible");
}

titleDropEl.addEventListener("click", (e) => {
  if(e.target.closest("[data-open-avatar]")){
    openAvatarEditor();
    return;
  }
  const btn = e.target.closest("[data-equip]");
  if(!btn || btn.disabled) return;
  equipTitle(Number(btn.dataset.equip));
  titleDropEl.querySelectorAll("[data-equip]").forEach(el => {
    el.disabled = el === btn;
    el.textContent = el === btn ? "つけています" : "つける";
  });
});

function rollTitleDrop(ctx){
  hideTitleDrop();
  if(!ctx || ctx.chars < TITLE_MIN_CHARS) return;
  const unlockedBefore = new Set(avatarUnlockedKeys());
  bumpTitleCounts(ctx);
  const owned = new Set(titleState.owned);
  const earned = TITLES.filter(t => !owned.has(t.id) && titleEarned(t));
  earned.forEach(t => titleState.owned.push(t.id));
  persistTitleState();
  const newItems = avatarUnlockedKeys().filter(key => !unlockedBefore.has(key));
  if(earned.length > 0 || newItems.length > 0) showTitleDrop(earned, newItems);
}

function equipTitle(id){
  if(!titleState.owned.includes(id) || !TITLES[id]) return;
  titleState.selected = id;
  persistTitleState();
  updateTitleLabels();
  renderTitleList();
}

const titleOverlayEl = document.getElementById("title-overlay");
const titleListEl = document.getElementById("title-list");
const titleSummaryEl = document.getElementById("title-summary");

function renderTitleList(){
  const scrollTop = titleListEl.scrollTop;
  const owned = new Set(titleState.owned);
  const current = getEquippedTitle();
  titleSummaryEl.innerHTML = `獲得 <b>${owned.size}</b> / ${TITLES.length}　つけている称号：<span class="title-r${current.r}"><b>${escapeHtml(current.name)}</b></span>`;
  const ownedList = TITLES.filter(t => owned.has(t.id)).sort((x, y) => y.r - x.r || x.id - y.id);
  let html = `<div class="title-group-head">獲得済みの称号（タップでつけかえ）</div>`;
  ownedList.forEach(t => {
    const selected = t.id === titleState.selected;
    html += `<button class="title-item owned${selected ? " selected" : ""}" data-title-id="${t.id}"><span class="title-item-main"><span class="title-item-name title-r${t.r}">${escapeHtml(t.name)}</span><span class="title-item-cond">${escapeHtml(describeTitleCondition(t))}</span></span><span class="title-item-state">${selected ? "つけている" : "つける"}</span></button>`;
  });
  const lockedAll = TITLES.filter(t => !owned.has(t.id));
  if(lockedAll.length > 0){
    html += `<div class="title-group-head title-group-locked">未獲得の称号</div>`;
    [4, 3, 2, 1].forEach(r => {
      const group = TITLES.filter(t => t.r === r);
      const locked = group.filter(t => !owned.has(t.id));
      if(locked.length === 0) return;
      html += `<div class="title-group-head">${TITLE_RARITY[r].stars} ${TITLE_RARITY[r].label}（${group.length - locked.length}/${group.length}）</div>`;
      locked.forEach(t => {
        html += `<div class="title-item locked"><span class="title-item-name">？？？？？</span><span class="title-item-hint">${escapeHtml(describeTitleNeed(t.need))}</span></div>`;
      });
    });
  }
  titleListEl.innerHTML = html;
  titleListEl.scrollTop = scrollTop;
}

function openTitlePicker(){
  renderTitleList();
  titleListEl.scrollTop = 0;
  titleOverlayEl.classList.add("visible");
}

titleListEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-title-id]");
  if(btn) equipTitle(Number(btn.dataset.titleId));
});
document.getElementById("title-toggle-btn").addEventListener("click", openTitlePicker);
document.getElementById("current-title-btn").addEventListener("click", openTitlePicker);
document.getElementById("title-close-btn").addEventListener("click", () => {
  titleOverlayEl.classList.remove("visible");
});

const KS_ROWS = ["qwertyuiop-", "asdfghjkl", "zxcvbnm"];
const KS_OFFSET = [0, 0.5, 1];
const KS_POS = {};
KS_ROWS.forEach((row, r) => [...row].forEach((ch, c) => { KS_POS[ch] = { x: c + KS_OFFSET[r], y: r }; }));
const KS_FINGER = {};
[
  ["左小指", "qaz"], ["左薬指", "wsx"], ["左中指", "edc"], ["左人差し指", "rfvtgb"],
  ["右人差し指", "yhnujm"], ["右中指", "ik"], ["右薬指", "ol"], ["右小指", "p-"]
].forEach(([finger, keys]) => [...keys].forEach(k => { KS_FINGER[k] = finger; }));
const KS_MIN_ATTEMPTS = 8;
const KEY_RE = /^[a-z-]$/;

function keysAdjacent(a, b){
  const pa = KS_POS[a];
  const pb = KS_POS[b];
  if(!pa || !pb || a === b) return false;
  return Math.hypot(pa.x - pb.x, pa.y - pb.y) <= 1.2;
}

function emptyKeyStats(){
  return { k: {}, p: {} };
}

function normalizeKeyStats(raw){
  const out = emptyKeyStats();
  if(!raw || typeof raw !== "object") return out;
  if(raw.k && typeof raw.k === "object"){
    Object.keys(raw.k).forEach(key => {
      const v = raw.k[key];
      if(KEY_RE.test(key) && v && typeof v === "object"){
        const n = Math.max(0, Math.round(Number(v.n)) || 0);
        const m = Math.min(n, Math.max(0, Math.round(Number(v.m)) || 0));
        if(n > 0) out.k[key] = { n, m };
      }
    });
  }
  if(raw.p && typeof raw.p === "object"){
    Object.keys(raw.p).forEach(key => {
      const c = Math.max(0, Math.round(Number(raw.p[key])) || 0);
      if(/^[a-z-]>[a-z-]$/.test(key) && c > 0) out.p[key] = c;
    });
  }
  return out;
}

function mergeKeyStats(base, delta){
  Object.keys(delta.k).forEach(key => {
    const cur = base.k[key] || { n: 0, m: 0 };
    base.k[key] = { n: cur.n + delta.k[key].n, m: cur.m + delta.k[key].m };
  });
  Object.keys(delta.p).forEach(key => {
    base.p[key] = (base.p[key] || 0) + delta.p[key];
  });
  const pairKeys = Object.keys(base.p);
  if(pairKeys.length > 150){
    pairKeys.sort((a, b) => base.p[b] - base.p[a]);
    const kept = {};
    pairKeys.slice(0, 150).forEach(key => { kept[key] = base.p[key]; });
    base.p = kept;
  }
  return base;
}

let playKeyDelta = emptyKeyStats();

function recordKeyPress(expected, typed, missed){
  const key = missed ? expected : typed;
  if(!KEY_RE.test(key)) return;
  const entry = playKeyDelta.k[key] || (playKeyDelta.k[key] = { n: 0, m: 0 });
  entry.n++;
  if(missed){
    entry.m++;
    if(KEY_RE.test(typed)){
      const pair = `${expected}>${typed}`;
      playKeyDelta.p[pair] = (playKeyDelta.p[pair] || 0) + 1;
    }
  }
}

function takePlayKeyDelta(){
  const delta = playKeyDelta;
  playKeyDelta = emptyKeyStats();
  return delta;
}

function commitKeyStats(delta){
  if(!delta || Object.keys(delta.k).length === 0) return;
  if(isLoggedInNow()){
    try{
      fetch(`${RANKING_API_URL}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "keyStats", token: getSessionToken(), delta }),
        keepalive: true
      }).catch(() => {});
    }catch(e){}
  }else{
    try{
      const stats = normalizeKeyStats(JSON.parse(localStorage.getItem(GUEST_KEY_STATS_KEY) || "null"));
      localStorage.setItem(GUEST_KEY_STATS_KEY, JSON.stringify(mergeKeyStats(stats, delta)));
    }catch(e){}
  }
}

function startPlayTracking(){
  takePlayKeyDelta();
  hideTitleDrop();
  const el = document.getElementById("result-keymiss");
  if(el) el.innerHTML = "";
}

function renderResultKeyMiss(delta){
  const el = document.getElementById("result-keymiss");
  if(!el) return;
  const misses = Object.keys(delta.k).filter(k => delta.k[k].m > 0).sort((a, b) => delta.k[b].m - delta.k[a].m).slice(0, 3);
  if(Object.keys(delta.k).length === 0){
    el.innerHTML = "";
    return;
  }
  if(misses.length === 0){
    el.innerHTML = "ミスしたキーはありませんでした！";
    return;
  }
  const chips = misses.map(k => `<span class="km-chip">${escapeHtml(k.toUpperCase())} ×${delta.k[k].m}</span>`).join("");
  el.innerHTML = `ミスが多かったキー ${chips}<br><button class="km-link" id="result-keystats-link">ミスキー分析を見る</button>`;
}

document.getElementById("result-keymiss").addEventListener("click", (e) => {
  if(e.target.closest("#result-keystats-link")) openKeyStats();
});

const keystatsOverlayEl = document.getElementById("keystats-overlay");
const keystatsBodyEl = document.getElementById("keystats-body");
let keystatsCurrent = emptyKeyStats();

function rankWeakKeys(stats){
  return Object.keys(stats.k)
    .map(key => ({ key, n: stats.k[key].n, m: stats.k[key].m, rate: stats.k[key].m / stats.k[key].n }))
    .filter(e => e.n >= KS_MIN_ATTEMPTS && e.m > 0)
    .sort((a, b) => b.rate - a.rate || b.m - a.m);
}

function topConfusionFor(stats, key){
  let best = null;
  Object.keys(stats.p).forEach(pair => {
    if(pair[0] !== key) return;
    if(!best || stats.p[pair] > best.count) best = { typed: pair[2], count: stats.p[pair] };
  });
  return best;
}

function buildKeyInsights(stats, weak, total){
  const lines = [];
  if(weak.length === 0){
    lines.push(total >= 100 ? "ミスの目立つキーはありません。この調子で続けましょう！" : "もう少し打つと、苦手なキーが見えてきます。");
    return lines;
  }
  const top = weak[0];
  let line = `いちばん苦手なのは「${top.key.toUpperCase()}」です（ミス率 ${Math.round(top.rate * 100)}%）。`;
  const conf = topConfusionFor(stats, top.key);
  if(conf){
    line += `「${conf.typed.toUpperCase()}」と打ち間違えることが多く、${keysAdjacent(top.key, conf.typed) ? "隣のキーに指がずれているようです。" : "指の割り当てを見直してみましょう。"}`;
  }
  lines.push(line);
  const fingers = {};
  Object.keys(stats.k).forEach(key => {
    const f = KS_FINGER[key];
    if(!f) return;
    const e = fingers[f] || (fingers[f] = { n: 0, m: 0 });
    e.n += stats.k[key].n;
    e.m += stats.k[key].m;
  });
  const fingerList = Object.keys(fingers).filter(f => fingers[f].n >= 30 && fingers[f].m > 0).sort((a, b) => fingers[b].m / fingers[b].n - fingers[a].m / fingers[a].n);
  if(fingerList.length > 0){
    const f = fingerList[0];
    lines.push(`指別では${f}のミス率が最も高めです（${Math.round(fingers[f].m / fingers[f].n * 100)}%）。`);
  }
  return lines;
}

function renderKeyStats(stats){
  keystatsCurrent = stats;
  const keys = Object.keys(stats.k);
  const total = keys.reduce((sum, k) => sum + stats.k[k].n, 0);
  const miss = keys.reduce((sum, k) => sum + stats.k[k].m, 0);
  if(total === 0){
    keystatsBodyEl.innerHTML = `<div class="ks-empty">まだデータがありません。<br>ひらがな・カタカナ・文章モードでキーボード入力をすると、ミスしたキーが集計されます。</div>`;
    return;
  }
  const weak = rankWeakKeys(stats);
  const rows = KS_ROWS.map((row, r) => {
    const cells = [...row].map(ch => {
      const e = stats.k[ch];
      if(!e || e.n < 5) return `<button class="ks-key nodata" data-ks="${ch}">${ch.toUpperCase()}</button>`;
      const rate = e.m / e.n;
      const pct = Math.round(Math.min(1, rate / 0.25) * 100);
      return `<button class="ks-key" data-ks="${ch}" style="background:color-mix(in srgb, var(--miss) ${pct}%, var(--sheet-2))">${ch.toUpperCase()}<small>${Math.round(rate * 100)}%</small></button>`;
    }).join("");
    return `<div class="ks-row r${r}">${cells}</div>`;
  }).join("");
  const maxRate = weak.length ? weak[0].rate : 1;
  const rankHtml = weak.slice(0, 5).map(e => `<li><span class="ks-rank-key">${escapeHtml(e.key.toUpperCase())}</span><div class="ks-bar"><span style="width:${Math.max(4, Math.round(e.rate / maxRate * 100))}%"></span></div><span class="ks-rank-val">${Math.round(e.rate * 100)}%（${e.m}/${e.n}）</span></li>`).join("");
  const pairs = Object.keys(stats.p).sort((a, b) => stats.p[b] - stats.p[a]).slice(0, 5);
  const pairHtml = pairs.map(pair => `<li><span class="ks-rank-label">${escapeHtml(pair[0].toUpperCase())} → ${escapeHtml(pair[2].toUpperCase())}</span><div class="ks-bar"><span style="width:${Math.max(4, Math.round(stats.p[pair] / stats.p[pairs[0]] * 100))}%"></span></div><span class="ks-rank-val">${stats.p[pair]}回${keysAdjacent(pair[0], pair[2]) ? "・隣" : ""}</span></li>`).join("");
  const insights = buildKeyInsights(stats, weak, total).map(t => `<p class="ks-insight">${escapeHtml(t)}</p>`).join("");
  keystatsBodyEl.innerHTML = `
    <div class="stat-grid">
      <div class="stat-box"><div class="stat-value">${total}</div><div class="stat-label">打鍵数</div></div>
      <div class="stat-box"><div class="stat-value">${miss}</div><div class="stat-label">ミス数</div></div>
      <div class="stat-box"><div class="stat-value">${Math.round(miss / total * 1000) / 10}%</div><div class="stat-label">ミス率</div></div>
    </div>
    ${insights}
    <div class="ks-section" style="margin-top:14px">キーごとのミス率</div>
    <div class="ks-legend">少ない<i></i>多い</div>
    <div class="ks-kb">${rows}</div>
    <div class="ks-detail" id="ks-detail">キーをタップすると詳しい数が見られます</div>
    ${weak.length ? `<div class="ks-section">苦手キー TOP${Math.min(5, weak.length)}</div><ul class="ks-rank">${rankHtml}</ul>` : ""}
    ${pairs.length ? `<div class="ks-section">よくある打ち間違い（正しいキー → 押したキー）</div><ul class="ks-rank">${pairHtml}</ul>` : ""}`;
}

keystatsBodyEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-ks]");
  if(!btn) return;
  const key = btn.dataset.ks;
  keystatsBodyEl.querySelectorAll(".ks-key").forEach(el => el.classList.toggle("selected", el === btn));
  const detail = document.getElementById("ks-detail");
  const entry = keystatsCurrent.k[key];
  if(!detail) return;
  if(!entry){
    detail.textContent = `${key.toUpperCase()}：まだデータがありません`;
    return;
  }
  const conf = topConfusionFor(keystatsCurrent, key);
  detail.textContent = `${key.toUpperCase()}：${entry.n}回中 ${entry.m}回ミス（${Math.round(entry.m / entry.n * 100)}%）${conf ? `・「${conf.typed.toUpperCase()}」と間違えがち` : ""}`;
});

async function openKeyStats(){
  keystatsOverlayEl.classList.add("visible");
  keystatsBodyEl.innerHTML = `<div class="ks-empty">読み込み中...</div>`;
  let stats = emptyKeyStats();
  if(isLoggedInNow()){
    try{
      const res = await fetch(`${RANKING_API_URL}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "keyStats", token: getSessionToken() })
      });
      const data = await res.json();
      stats = normalizeKeyStats(data.keyStats);
    }catch(e){}
  }else{
    try{
      stats = normalizeKeyStats(JSON.parse(localStorage.getItem(GUEST_KEY_STATS_KEY) || "null"));
    }catch(e){}
  }
  const pending = playKeyDelta;
  if(Object.keys(pending.k).length > 0) stats = mergeKeyStats(stats, JSON.parse(JSON.stringify(pending)));
  renderKeyStats(stats);
}

document.getElementById("keystats-toggle-btn").addEventListener("click", openKeyStats);
document.getElementById("keystats-close-btn").addEventListener("click", () => {
  keystatsOverlayEl.classList.remove("visible");
});

const GOOGLE_CLIENT_ID = "7365893755-eqm3coij6otohorig4bgq4mtoen1q7sf.apps.googleusercontent.com";
const X_CLIENT_ID = "UjYwZ1NXM0JBamtyVjhwWno4Ujk6MTpjaQ";
const DISCORD_CLIENT_ID = "1562590068269391973";
const LINE_CHANNEL_ID = "2011967727";
const FACEBOOK_APP_ID = "1102163979219229";
const GITHUB_CLIENT_ID = "Ov23lir193cZSwg32bcj";
const SESSION_TOKEN_KEY = "sessionToken";
const GUEST_NAME_KEY = "guestPlayerName";
const GUEST_AVATAR_KEY = "guestAvatar";
const GUEST_INPUT_MODE_KEY = "guestInputMode";
const SHOW_ROMAJI_KEY = "showRomaji";
const SHOW_HIRAGANA_KEY = "showHiragana";
const ROMAJI_UPPERCASE_KEY = "romajiUppercase";
const GUEST_PLAY_RECORDS_KEY = "guestPlayRecords";
const SHOW_KEYBOARD_KEY = "showKeyboard";
const PLAY_RECORD_MAX = 20;
const currentPlayerLabelEl = document.getElementById("current-player-label");
const logoutBtnEl = document.getElementById("logout-btn");
const loginOpenBtnEl = document.getElementById("login-open-btn");
const googleLoginBtnEl = document.getElementById("google-login-btn");
const xLoginBtnEl = document.getElementById("x-login-btn");
const discordLoginBtnEl = document.getElementById("discord-login-btn");
const lineLoginBtnEl = document.getElementById("line-login-btn");
const facebookLoginBtnEl = document.getElementById("facebook-login-btn");
const githubLoginBtnEl = document.getElementById("github-login-btn");
const loginSelectOverlayEl = document.getElementById("login-select-overlay");
const loginSelectCloseBtnEl = document.getElementById("login-select-close-btn");
const authTabLoginEl = document.getElementById("auth-tab-login");
const authTabRegisterEl = document.getElementById("auth-tab-register");
const authIdFieldEl = document.getElementById("auth-id-field");
const authPasswordFieldEl = document.getElementById("auth-password-field");
const authShowPasswordEl = document.getElementById("auth-show-password");
const authPasswordConfirmFieldEl = document.getElementById("auth-password-confirm-field");
const authStatusEl = document.getElementById("auth-status");
const authSubmitBtnEl = document.getElementById("auth-submit-btn");
const editNameBtnEl = document.getElementById("edit-name-btn");
const currentAvatarHolderEl = document.getElementById("current-avatar-holder");
const editAvatarBtnEl = document.getElementById("edit-avatar-btn");
const avatarOverlayEl = document.getElementById("avatar-overlay");
const avatarPreviewEl = document.getElementById("avatar-preview");
const avatarPresetsEl = document.getElementById("avatar-presets");
const avatarOptionsEl = document.getElementById("avatar-options");
const avatarStatusEl = document.getElementById("avatar-status");
const avatarRandomBtnEl = document.getElementById("avatar-random-btn");
const avatarCancelBtnEl = document.getElementById("avatar-cancel-btn");
const avatarSaveBtnEl = document.getElementById("avatar-save-btn");
const menuToggleBtnEl = document.getElementById("menu-toggle-btn");
const menuAuthPanelEl = document.getElementById("menu-auth-panel");
const shareCopyBtnEl = document.getElementById("footer-share-copy-btn");
const shareXBtnEl = document.getElementById("footer-share-x-btn");
const shareFacebookBtnEl = document.getElementById("footer-share-facebook-btn");
const resultShareXBtnEl = document.getElementById("result-share-x-btn");
const resultShareFacebookBtnEl = document.getElementById("result-share-facebook-btn");
const resultShareCopyBtnEl = document.getElementById("result-share-copy-btn");

const SITE_URL = "https://s-typing.f5.si/";
const SITE_SHARE_TEXT = "シンプルタイピング｜登録不要の無料タイピング練習・オンライン対戦";

const SHARE_HASHTAG = "シンプルタイピング";

function buildXShareUrl(text){
  return `https://x.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(SITE_URL)}&hashtags=${encodeURIComponent(SHARE_HASHTAG)}&via=simple_typing`;
}

function buildFacebookShareUrl(text){
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SITE_URL)}&quote=${encodeURIComponent(text)}&hashtag=${encodeURIComponent(`#${SHARE_HASHTAG}`)}`;
}

async function copyToClipboard(text){
  try{
    await navigator.clipboard.writeText(text);
    showCustomAlert("コピーしました");
  }catch(err){
    showCustomAlert("コピーに失敗しました");
  }
}

const LINK_BANNER_URL = `${SITE_URL}img/banner.png`;
const linkUsBannerCodeEl = document.getElementById("link-us-banner-code");
const linkUsTextCodeEl = document.getElementById("link-us-text-code");
linkUsBannerCodeEl.value = `<a href="${SITE_URL}" target="_blank" rel="noopener"><img src="${LINK_BANNER_URL}" alt="シンプルタイピング" width="233" height="75"></a>`;
linkUsTextCodeEl.value = `<a href="${SITE_URL}" target="_blank" rel="noopener">シンプルタイピング</a>`;
[linkUsBannerCodeEl, linkUsTextCodeEl].forEach(el => el.addEventListener("focus", () => el.select()));

async function copyWithFeedback(btn, field){
  const original = btn.dataset.label || btn.innerHTML;
  btn.dataset.label = original;
  let ok = false;
  try{
    await navigator.clipboard.writeText(field.value);
    ok = true;
  }catch(err){
    try{
      field.focus();
      field.select();
      ok = document.execCommand("copy");
    }catch(e){}
  }
  clearTimeout(btn.copyTimerId);
  btn.classList.toggle("copied", ok);
  btn.innerHTML = ok ? `<i class="fas fa-check"></i> コピーしました` : `<i class="fas fa-xmark"></i> コピーできませんでした`;
  btn.copyTimerId = setTimeout(() => {
    btn.innerHTML = original;
    btn.classList.remove("copied");
  }, 1800);
}

document.getElementById("link-us-banner-copy").addEventListener("click", (e) => copyWithFeedback(e.currentTarget, linkUsBannerCodeEl));
document.getElementById("link-us-text-copy").addEventListener("click", (e) => copyWithFeedback(e.currentTarget, linkUsTextCodeEl));

shareXBtnEl.href = buildXShareUrl(SITE_SHARE_TEXT);
shareFacebookBtnEl.href = buildFacebookShareUrl(SITE_SHARE_TEXT);

let resultShareText = SITE_SHARE_TEXT;

function updateResultShareLinks(text){
  resultShareText = `${text}\n${SITE_URL}\n#${SHARE_HASHTAG}`;
  resultShareXBtnEl.href = buildXShareUrl(text);
  resultShareFacebookBtnEl.href = buildFacebookShareUrl(text);
}

shareCopyBtnEl.addEventListener("click", () => copyToClipboard(`${SITE_SHARE_TEXT}\n${SITE_URL}\n#${SHARE_HASHTAG}`));

resultShareCopyBtnEl.addEventListener("click", () => copyToClipboard(resultShareText));

menuToggleBtnEl.addEventListener("click", () => {
  menuAuthPanelEl.classList.toggle("hidden");
});

function nameErrorMessage(data, fallback){
  if(data && data.error === "name_blocked") return "この名前は使用できません";
  if(data && data.error === "name_check_failed") return "名前の確認に失敗しました。しばらくしてからもう一度お試しください";
  return fallback;
}

editNameBtnEl.addEventListener("click", () => {
  const prefill = currentPlayerName || "";
  showNameInputModal(async (name) => {
    const isLoggedIn = !logoutBtnEl.classList.contains("hidden");
    let data;
    try{
      const body = isLoggedIn
        ? { action: "setName", token: getSessionToken(), name }
        : { action: "renameGuest", name, gid: getGhostGuestId() };
      const res = await fetch(`${RANKING_API_URL}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      data = await res.json();
    }catch(e){
      return { ok: false, message: "通信に失敗しました" };
    }
    if(isLoggedIn){
      if(!data.name) return { ok: false, message: nameErrorMessage(data, "名前の変更に失敗しました") };
      currentPlayerName = data.name;
    } else {
      if(!data.ok) return { ok: false, message: nameErrorMessage(data, "名前の変更に失敗しました") };
      currentPlayerName = name;
      localStorage.setItem(GUEST_NAME_KEY, name);
    }
    updatePlayerNameLabel();
    updateSetupHighScore();
    loadRanking(true);
    return { ok: true };
  }, prefill);
});

const LOCK_ICON_SVG = '<svg class="lock-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor"/></svg>';

let avatarDraft = null;
let avatarBusy = false;

function buildAvatarEditor(){
  avatarPresetsEl.innerHTML = DEFAULT_AVATARS.map((preset, i) => `<button type="button" class="avatar-preset-btn" data-preset="${i}" aria-label="デフォルト${i + 1}">${avatarHtml(preset, 34)}</button>`).join("");
  avatarOptionsEl.innerHTML = AVATAR_PARTS.map((part, partIndex) => {
    const items = part.colors
      ? part.colors.map((color, i) => `<button type="button" class="avatar-swatch${isAvatarOptionUnlocked(partIndex, i) ? "" : " locked"}" data-part="${partIndex}" data-val="${i}" style="background:${color}" aria-label="${part.label}${i + 1}">${isAvatarOptionUnlocked(partIndex, i) ? "" : LOCK_ICON_SVG}</button>`).join("")
      : part.options.map((label, i) => `<button type="button" class="avatar-opt${isAvatarOptionUnlocked(partIndex, i) ? "" : " locked"}" data-part="${partIndex}" data-val="${i}">${isAvatarOptionUnlocked(partIndex, i) ? "" : LOCK_ICON_SVG}${label}</button>`).join("");
    return `<div class="avatar-group"><div class="avatar-group-label">${part.label}</div><div class="avatar-opts">${items}</div></div>`;
  }).join("");
}

function syncAvatarEditor(){
  avatarPreviewEl.innerHTML = avatarHtml(avatarDraft, 80);
  const draftText = avatarToString(avatarDraft);
  avatarPresetsEl.querySelectorAll(".avatar-preset-btn").forEach(btn => {
    btn.classList.toggle("active", avatarToString(DEFAULT_AVATARS[Number(btn.dataset.preset)]) === draftText);
  });
  avatarOptionsEl.querySelectorAll("[data-part]").forEach(btn => {
    btn.classList.toggle("active", avatarDraft[Number(btn.dataset.part)] === Number(btn.dataset.val));
  });
}

function setAvatarStatus(text, isError){
  avatarStatusEl.textContent = text || avatarUnlockSummary();
  avatarStatusEl.classList.toggle("error", !!isError);
}

function setAvatarBusy(busy){
  avatarBusy = busy;
  avatarSaveBtnEl.disabled = busy;
  avatarRandomBtnEl.disabled = busy;
  avatarCancelBtnEl.disabled = busy;
}

function openAvatarEditor(){
  buildAvatarEditor();
  avatarDraft = parseAvatar(currentPlayerAvatar) || DEFAULT_AVATARS[0].slice();
  setAvatarStatus("", false);
  setAvatarBusy(false);
  syncAvatarEditor();
  avatarOptionsEl.scrollTop = 0;
  avatarOverlayEl.classList.add("visible");
}

function closeAvatarEditor(){
  if(avatarBusy) return;
  avatarOverlayEl.classList.remove("visible");
}

async function saveAvatarDraft(){
  if(avatarBusy || !avatarDraft) return;
  const text = avatarToString(avatarDraft);
  const isLoggedIn = !logoutBtnEl.classList.contains("hidden");
  setAvatarBusy(true);
  setAvatarStatus("保存中...", false);
  if(isLoggedIn){
    let ok = false;
    try{
      ok = await postAvatarToServer(getSessionToken(), text);
    }catch(e){
      ok = false;
    }
    if(!ok){
      setAvatarBusy(false);
      setAvatarStatus("保存に失敗しました", true);
      return;
    }
  } else {
    localStorage.setItem(GUEST_AVATAR_KEY, text);
  }
  currentPlayerAvatar = text;
  updatePlayerNameLabel();
  setAvatarBusy(false);
  setAvatarStatus("", false);
  closeAvatarEditor();
}

editAvatarBtnEl.addEventListener("click", openAvatarEditor);
avatarCancelBtnEl.addEventListener("click", closeAvatarEditor);
avatarSaveBtnEl.addEventListener("click", saveAvatarDraft);
avatarRandomBtnEl.addEventListener("click", () => {
  avatarDraft = randomAvatarList();
  setAvatarStatus("", false);
  syncAvatarEditor();
});
avatarPresetsEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".avatar-preset-btn");
  if(!btn || !avatarDraft) return;
  avatarDraft = DEFAULT_AVATARS[Number(btn.dataset.preset)].slice();
  setAvatarStatus("", false);
  syncAvatarEditor();
});
avatarOptionsEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-part]");
  if(!btn || !avatarDraft) return;
  const part = Number(btn.dataset.part);
  const val = Number(btn.dataset.val);
  if(!isAvatarOptionUnlocked(part, val)){
    const entry = AVATAR_UNLOCKS[`${part}:${val}`];
    setAvatarStatus(`「${entry[0]}」は未解放：${describeAvatarNeed(part, val)}`, true);
    return;
  }
  avatarDraft[part] = val;
  setAvatarStatus("", false);
  syncAvatarEditor();
});
avatarOverlayEl.addEventListener("click", (e) => {
  if(e.target === avatarOverlayEl) closeAvatarEditor();
});

let currentPlayerName = null;
let currentPlayerAvatar = avatarToString(DEFAULT_AVATARS[0]);
let serverHighScores = null;

function getPlayerName(){
  return currentPlayerName;
}

function getSessionToken(){
  return localStorage.getItem(SESSION_TOKEN_KEY);
}

function setSessionToken(token){
  localStorage.setItem(SESSION_TOKEN_KEY, token);
}

const ACCOUNT_UID_KEY = "accountUid";

function ghostStorageKey(base){
  const uid = localStorage.getItem(ACCOUNT_UID_KEY);
  return uid && getSessionToken() ? `account:${uid}:${base}` : base;
}

function guestGhostKeys(){
  return Object.keys(localStorage).filter(key => key.startsWith("myGhost:") || key.startsWith("ghostRef:"));
}

async function adoptAccountScope(token, moveGuestGhosts, knownUid){
  try{
    let uid = knownUid;
    if(!uid){
      const res = await fetch(`${RANKING_API_URL}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "verify", token })
      });
      uid = (await res.json()).uid;
    }
    if(!uid) return;
    localStorage.setItem(ACCOUNT_UID_KEY, uid);
    if(!moveGuestGhosts) return;
    guestGhostKeys().forEach(key => {
      localStorage.setItem(`account:${uid}:${key}`, localStorage.getItem(key));
      localStorage.removeItem(key);
    });
  }catch(e){}
}

function clearSessionToken(){
  localStorage.removeItem(SESSION_TOKEN_KEY);
  try{ localStorage.removeItem(ACCOUNT_UID_KEY); }catch(e){}
}

function updatePlayerNameLabel(){
  currentPlayerLabelEl.textContent = currentPlayerName ? currentPlayerName : "";
  currentAvatarHolderEl.innerHTML = avatarHtml(currentPlayerAvatar, 38);
  updateTitleLabels();
}

function getPlayerAvatar(){
  return currentPlayerAvatar;
}

function loadGuestAvatar(){
  const stored = localStorage.getItem(GUEST_AVATAR_KEY);
  return parseAvatar(stored) ? stored : null;
}

async function postAvatarToServer(token, avatar){
  const res = await fetch(`${RANKING_API_URL}/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "setAvatar", token, avatar })
  });
  const data = await res.json();
  return data && data.ok === true;
}

async function loadServerHighScores(token){
  try{
    const res = await fetch(`${RANKING_API_URL}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "getHighScores", token })
    });
    const data = await res.json();
    serverHighScores = data.highScores || {};
  }catch(e){
    serverHighScores = {};
  }
}

async function showLoggedInUi(name, token, inputModeFromAccount, displaySettingsFromAccount, avatarFromAccount, titlesFromAccount){
  if(!localStorage.getItem(ACCOUNT_UID_KEY)) await adoptAccountScope(token, false);
  currentPlayerName = name;
  if(parseAvatar(avatarFromAccount)){
    currentPlayerAvatar = avatarFromAccount;
  } else {
    const guestAvatar = loadGuestAvatar();
    currentPlayerAvatar = guestAvatar || avatarToString(DEFAULT_AVATARS[0]);
    if(guestAvatar) postAvatarToServer(token, guestAvatar).catch(() => {});
  }
  await loadServerHighScores(token);
  logoutBtnEl.classList.remove("hidden");
  await initAccountTitles(titlesFromAccount);
  updatePlayerNameLabel();
  updateSetupHighScore();
  loginOpenBtnEl.classList.add("hidden");
  logoutBtnEl.classList.remove("hidden");
  applyInputMode(inputModeFromAccount || "realtime");
  applyDisplaySettings(displaySettingsFromAccount || getGuestDisplaySettings());
}

function showLoggedOutUi(){
  currentPlayerName = localStorage.getItem(GUEST_NAME_KEY) || "GUEST";
  currentPlayerAvatar = loadGuestAvatar() || avatarToString(DEFAULT_AVATARS[0]);
  serverHighScores = null;
  titleState = loadGuestTitles();
  updatePlayerNameLabel();
  updateSetupHighScore();
  loginOpenBtnEl.classList.remove("hidden");
  logoutBtnEl.classList.add("hidden");
  applyInputMode(localStorage.getItem(GUEST_INPUT_MODE_KEY) || "realtime");
  applyDisplaySettings(getGuestDisplaySettings());
}

async function verifySession(){
  const token = getSessionToken();
  if(!token){
    showLoggedOutUi();
    return;
  }
  try{
    const res = await fetch(`${RANKING_API_URL}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "verify", token })
    });
    const data = await res.json();
    if(data.valid){
      if(!localStorage.getItem(ACCOUNT_UID_KEY)) await adoptAccountScope(token, true, data.uid);
      await showLoggedInUi(data.name, token, data.inputMode, data.displaySettings, data.avatar, data.titles);
    } else {
      clearSessionToken();
      showLoggedOutUi();
    }
  }catch(e){
    showLoggedOutUi();
  }
}

async function handleLoginResponse(loginBody){
  loginSelectOverlayEl.classList.remove("visible");
  let data;
  try{
    const res = await fetch(`${RANKING_API_URL}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(loginBody)
    });
    data = await res.json();
  }catch(e){
    showCustomAlert("ログインに失敗しました");
    return;
  }
  if(data.error){
    showCustomAlert("ログインに失敗しました");
    return;
  }
  if(data.isNewUser){
    showNameInputModal(async (name) => {
      let regData;
      try{
        const regRes = await fetch(`${RANKING_API_URL}/auth`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "register", pendingToken: data.pendingToken, name, guest: getGuestImportChoice() })
        });
        regData = await regRes.json();
      }catch(e){
        return { ok: false, message: "通信に失敗しました" };
      }
      if(!regData.token){
        return { ok: false, message: nameErrorMessage(regData, "登録に失敗しました") };
      }
      return {
        ok: true,
        after: async () => {
          setSessionToken(regData.token);
          await adoptAccountScope(regData.token, regData.imported);
          if(regData.imported) clearImportedGuestData();
          if(!regData.avatar){
            regData.avatar = avatarToString(DEFAULT_AVATARS[0]);
            postAvatarToServer(regData.token, regData.avatar).catch(() => {});
          }
          await showLoggedInUi(regData.name, regData.token, regData.inputMode, regData.displaySettings, regData.avatar, regData.titles);
        }
      };
    }, "", true);
  } else {
    setSessionToken(data.token);
    await showLoggedInUi(data.name, data.token, data.inputMode, data.displaySettings, data.avatar, data.titles);
  }
}

async function handleGoogleCredential(idToken){
  await handleLoginResponse({ action: "login", idToken });
}

async function handleXCredential(code, codeVerifier, redirectUri){
  await handleLoginResponse({ action: "login", provider: "x", code, codeVerifier, redirectUri });
}

async function handleDiscordCredential(code, codeVerifier, redirectUri){
  await handleLoginResponse({ action: "login", provider: "discord", code, codeVerifier, redirectUri });
}

async function handleLineCredential(code, codeVerifier, redirectUri){
  await handleLoginResponse({ action: "login", provider: "line", code, codeVerifier, redirectUri });
}

async function handleFacebookCredential(code, redirectUri){
  await handleLoginResponse({ action: "login", provider: "facebook", code, redirectUri });
}

async function handleGithubCredential(code, redirectUri){
  await handleLoginResponse({ action: "login", provider: "github", code, redirectUri });
}

const GOOGLE_AUTH_NONCE_KEY = "googleAuthNonce";
const X_AUTH_STATE_KEY = "xAuthState";
const X_AUTH_VERIFIER_KEY = "xAuthVerifier";
const DISCORD_AUTH_STATE_KEY = "discordAuthState";
const DISCORD_AUTH_VERIFIER_KEY = "discordAuthVerifier";
const DISCORD_STATE_PREFIX = "discord_";
const LINE_AUTH_STATE_KEY = "lineAuthState";
const LINE_AUTH_VERIFIER_KEY = "lineAuthVerifier";
const LINE_STATE_PREFIX = "line_";
const FACEBOOK_AUTH_STATE_KEY = "facebookAuthState";
const FACEBOOK_STATE_PREFIX = "facebook_";
const GITHUB_AUTH_STATE_KEY = "githubAuthState";
const GITHUB_STATE_PREFIX = "github_";

function generateGoogleAuthNonce(){
  if(window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function startGoogleLogin(){
  const nonce = generateGoogleAuthNonce();
  sessionStorage.setItem(GOOGLE_AUTH_NONCE_KEY, nonce);
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "id_token",
    scope: "openid",
    nonce,
    prompt: "select_account"
  });
  window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

function decodeGoogleIdTokenPayload(idToken){
  const payloadPart = idToken.split(".")[1];
  const base64 = payloadPart.replace(/-/g, "+").replace(/_/g, "/");
  return JSON.parse(atob(base64));
}

async function processGoogleAuthRedirect(){
  const hash = window.location.hash;
  if(!hash || !hash.includes("id_token")) return false;
  const params = new URLSearchParams(hash.substring(1));
  const idToken = params.get("id_token");
  const error = params.get("error");
  history.replaceState(null, "", window.location.pathname + window.location.search);
  if(error || !idToken) return false;
  const expectedNonce = sessionStorage.getItem(GOOGLE_AUTH_NONCE_KEY);
  sessionStorage.removeItem(GOOGLE_AUTH_NONCE_KEY);
  try{
    const payload = decodeGoogleIdTokenPayload(idToken);
    if(expectedNonce && payload.nonce !== expectedNonce){
      showCustomAlert("ログインに失敗しました");
      return true;
    }
  }catch(e){
    showCustomAlert("ログインに失敗しました");
    return true;
  }
  await handleGoogleCredential(idToken);
  return true;
}

function generateXAuthState(){
  if(window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function base64UrlEncode(buffer){
  let binary = "";
  const bytes = new Uint8Array(buffer);
  for(let i = 0; i < bytes.byteLength; i++){
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function generateXCodeVerifier(){
  const array = new Uint8Array(64);
  crypto.getRandomValues(array);
  return base64UrlEncode(array.buffer);
}

async function generateXCodeChallenge(verifier){
  const encoder = new TextEncoder();
  const data = encoder.encode(verifier);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return base64UrlEncode(digest);
}

async function startXLogin(){
  const state = generateXAuthState();
  const codeVerifier = generateXCodeVerifier();
  const codeChallenge = await generateXCodeChallenge(codeVerifier);
  sessionStorage.setItem(X_AUTH_STATE_KEY, state);
  sessionStorage.setItem(X_AUTH_VERIFIER_KEY, codeVerifier);
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    response_type: "code",
    client_id: X_CLIENT_ID,
    redirect_uri: redirectUri,
    scope: "users.read tweet.read",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256"
  });
  window.location.href = `https://x.com/i/oauth2/authorize?${params.toString()}`;
}

async function startDiscordLogin(){
  const state = `${DISCORD_STATE_PREFIX}${generateXAuthState()}`;
  const codeVerifier = generateXCodeVerifier();
  const codeChallenge = await generateXCodeChallenge(codeVerifier);
  sessionStorage.setItem(DISCORD_AUTH_STATE_KEY, state);
  sessionStorage.setItem(DISCORD_AUTH_VERIFIER_KEY, codeVerifier);
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    response_type: "code",
    client_id: DISCORD_CLIENT_ID,
    redirect_uri: redirectUri,
    scope: "identify",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256"
  });
  window.location.href = `https://discord.com/oauth2/authorize?${params.toString()}`;
}

async function startLineLogin(){
  const state = `${LINE_STATE_PREFIX}${generateXAuthState()}`;
  const codeVerifier = generateXCodeVerifier();
  const codeChallenge = await generateXCodeChallenge(codeVerifier);
  sessionStorage.setItem(LINE_AUTH_STATE_KEY, state);
  sessionStorage.setItem(LINE_AUTH_VERIFIER_KEY, codeVerifier);
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    response_type: "code",
    client_id: LINE_CHANNEL_ID,
    redirect_uri: redirectUri,
    scope: "profile",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256"
  });
  window.location.href = `https://access.line.me/oauth2/v2.1/authorize?${params.toString()}`;
}

async function processLineAuthRedirect(){
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const state = params.get("state");
  const error = params.get("error");
  if(!state || !state.startsWith(LINE_STATE_PREFIX)) return false;
  if(!code && !error) return false;
  history.replaceState(null, "", window.location.pathname);
  const expectedState = sessionStorage.getItem(LINE_AUTH_STATE_KEY);
  const codeVerifier = sessionStorage.getItem(LINE_AUTH_VERIFIER_KEY);
  sessionStorage.removeItem(LINE_AUTH_STATE_KEY);
  sessionStorage.removeItem(LINE_AUTH_VERIFIER_KEY);
  if(error) return false;
  if(!codeVerifier || !expectedState || state !== expectedState){
    showCustomAlert("ログインに失敗しました");
    return true;
  }
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  await handleLineCredential(code, codeVerifier, redirectUri);
  return true;
}

async function processDiscordAuthRedirect(){
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const state = params.get("state");
  const error = params.get("error");
  if(!state || !state.startsWith(DISCORD_STATE_PREFIX)) return false;
  if(!code && !error) return false;
  history.replaceState(null, "", window.location.pathname);
  const expectedState = sessionStorage.getItem(DISCORD_AUTH_STATE_KEY);
  const codeVerifier = sessionStorage.getItem(DISCORD_AUTH_VERIFIER_KEY);
  sessionStorage.removeItem(DISCORD_AUTH_STATE_KEY);
  sessionStorage.removeItem(DISCORD_AUTH_VERIFIER_KEY);
  if(error) return false;
  if(!codeVerifier || !expectedState || state !== expectedState){
    showCustomAlert("ログインに失敗しました");
    return true;
  }
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  await handleDiscordCredential(code, codeVerifier, redirectUri);
  return true;
}

async function startFacebookLogin(){
  const state = `${FACEBOOK_STATE_PREFIX}${generateXAuthState()}`;
  sessionStorage.setItem(FACEBOOK_AUTH_STATE_KEY, state);
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    client_id: FACEBOOK_APP_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "public_profile",
    state
  });
  window.location.href = `https://www.facebook.com/v22.0/dialog/oauth?${params.toString()}`;
}

async function startGithubLogin(){
  const state = `${GITHUB_STATE_PREFIX}${generateXAuthState()}`;
  sessionStorage.setItem(GITHUB_AUTH_STATE_KEY, state);
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams({
    client_id: GITHUB_CLIENT_ID,
    redirect_uri: redirectUri,
    scope: "read:user",
    state
  });
  window.location.href = `https://github.com/login/oauth/authorize?${params.toString()}`;
}

async function processStatePrefixedAuthRedirect(prefix, stateKey, onCode){
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const state = params.get("state");
  const error = params.get("error");
  if(!state || !state.startsWith(prefix)) return false;
  if(!code && !error) return false;
  history.replaceState(null, "", window.location.pathname);
  const expectedState = sessionStorage.getItem(stateKey);
  sessionStorage.removeItem(stateKey);
  if(error) return false;
  if(!expectedState || state !== expectedState){
    showCustomAlert("ログインに失敗しました");
    return true;
  }
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  await onCode(code, redirectUri);
  return true;
}

function processFacebookAuthRedirect(){
  return processStatePrefixedAuthRedirect(FACEBOOK_STATE_PREFIX, FACEBOOK_AUTH_STATE_KEY, handleFacebookCredential);
}

function processGithubAuthRedirect(){
  return processStatePrefixedAuthRedirect(GITHUB_STATE_PREFIX, GITHUB_AUTH_STATE_KEY, handleGithubCredential);
}

async function processXAuthRedirect(){
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  const state = params.get("state");
  const error = params.get("error");
  if(!code && !error) return false;
  if(state && (state.startsWith(DISCORD_STATE_PREFIX) || state.startsWith(LINE_STATE_PREFIX) || state.startsWith(FACEBOOK_STATE_PREFIX) || state.startsWith(GITHUB_STATE_PREFIX))) return false;
  history.replaceState(null, "", window.location.pathname);
  if(error){
    sessionStorage.removeItem(X_AUTH_STATE_KEY);
    sessionStorage.removeItem(X_AUTH_VERIFIER_KEY);
    return false;
  }
  const expectedState = sessionStorage.getItem(X_AUTH_STATE_KEY);
  const codeVerifier = sessionStorage.getItem(X_AUTH_VERIFIER_KEY);
  sessionStorage.removeItem(X_AUTH_STATE_KEY);
  sessionStorage.removeItem(X_AUTH_VERIFIER_KEY);
  if(!codeVerifier || (expectedState && state !== expectedState)){
    showCustomAlert("ログインに失敗しました");
    return true;
  }
  const redirectUri = `${window.location.origin}${window.location.pathname}`;
  await handleXCredential(code, codeVerifier, redirectUri);
  return true;
}

let authMode = "login";
let authBusy = false;

function setAuthStatus(text, isError){
  authStatusEl.textContent = text;
  authStatusEl.classList.toggle("error", Boolean(isError));
}

const authEmailFieldEl = document.getElementById("auth-email-field");
const authCodeFieldEl = document.getElementById("auth-code-field");
const authResetEl = document.getElementById("auth-reset");
let authMethod = "email";
let authVerifyToken = "";

function refreshAuthView(){
  const byEmail = authMethod === "email";
  const isRegister = authMode === "register";
  const reset = byEmail && !isRegister && authResetEl.checked;
  const inCode = Boolean(authVerifyToken);
  document.getElementById("auth-method-email").classList.toggle("active", byEmail);
  document.getElementById("auth-method-id").classList.toggle("active", !byEmail);
  document.querySelectorAll(".auth-email-only").forEach(el => el.classList.toggle("hidden", !byEmail));
  document.querySelectorAll(".auth-id-only").forEach(el => el.classList.toggle("hidden", byEmail));
  document.querySelectorAll(".auth-register-only").forEach(el => el.classList.toggle("hidden", !(isRegister || reset)));
  if(!isRegister && !byEmail) document.querySelectorAll(".auth-register-only").forEach(el => el.classList.add("hidden"));
  document.getElementById("auth-id-warning").classList.toggle("hidden", byEmail || !isRegister);
  document.getElementById("auth-reset-row").classList.toggle("hidden", !byEmail || isRegister);
  document.getElementById("auth-form").classList.toggle("hidden", inCode);
  document.getElementById("auth-code-step").classList.toggle("hidden", !inCode);
  document.getElementById("auth-social").classList.toggle("hidden", inCode);
  authPasswordFieldEl.autocomplete = isRegister || reset ? "new-password" : "current-password";
  authSubmitBtnEl.textContent = inCode ? "認証する" : byEmail && (isRegister || reset) ? "認証コードを送る" : isRegister ? "次へ" : "ログイン";
}

function resetAuthStep(){
  authVerifyToken = "";
  authCodeFieldEl.value = "";
  refreshAuthView();
  setAuthStatus("", false);
}

function setAuthMethod(method){
  if(authBusy) return;
  authMethod = method;
  resetAuthStep();
}

function setAuthBusy(busy){
  authEmailFieldEl.disabled = busy;
  authCodeFieldEl.disabled = busy;
  authResetEl.disabled = busy;
  authBusy = busy;
  authSubmitBtnEl.disabled = busy;
  authIdFieldEl.disabled = busy;
  authPasswordFieldEl.disabled = busy;
  authPasswordConfirmFieldEl.disabled = busy;
}

function setAuthMode(mode){
  authMode = mode;
  const isRegister = mode === "register";
  authTabLoginEl.classList.toggle("active", !isRegister);
  authTabRegisterEl.classList.toggle("active", isRegister);
  authPasswordConfirmFieldEl.value = "";
  authResetEl.checked = false;
  resetAuthStep();
}

function setAuthOverlayVisible(visible){
  if(!visible) loginSelectOverlayEl.style.top = "";
  loginSelectOverlayEl.classList.toggle("visible", visible);
  document.documentElement.classList.toggle("auth-open", visible);
}

let authLayoutWidth = 0;

function authViewportHeight(){
  return Math.round(window.visualViewport ? window.visualViewport.height : window.innerHeight);
}

function applyAuthViewport(){
  const vv = window.visualViewport;
  const height = authViewportHeight();
  loginSelectOverlayEl.style.setProperty("--auth-h", height + "px");
  loginSelectOverlayEl.style.top = (vv ? Math.round(vv.offsetTop) : 0) + "px";
  loginSelectOverlayEl.classList.toggle("auth-short", height <= 640);
  loginSelectOverlayEl.classList.toggle("auth-tiny", height <= 520);
}

function freezeAuthLayout(){
  authLayoutWidth = window.innerWidth;
  applyAuthViewport();
}

function revealAuthFocusedField(){
  const el = document.activeElement;
  if(!el || !loginSelectOverlayEl.contains(el) || !/^(INPUT|TEXTAREA)$/.test(el.tagName)) return;
  try{ el.scrollIntoView({ block: "center", behavior: "smooth" }); }catch(e){ el.scrollIntoView(); }
}

function onAuthViewportChange(){
  if(!loginSelectOverlayEl.classList.contains("visible")) return;
  applyAuthViewport();
  setTimeout(revealAuthFocusedField, 50);
}

window.addEventListener("resize", () => {
  if(loginSelectOverlayEl.classList.contains("visible") && window.innerWidth !== authLayoutWidth){
    freezeAuthLayout();
  }
});

if(window.visualViewport){
  window.visualViewport.addEventListener("resize", onAuthViewportChange);
  window.visualViewport.addEventListener("scroll", onAuthViewportChange);
}

loginSelectOverlayEl.addEventListener("focusin", () => {
  setTimeout(onAuthViewportChange, 300);
});

function openAuthModal(){
  authIdFieldEl.value = "";
  authEmailFieldEl.value = "";
  authMethod = "email";
  authPasswordFieldEl.value = "";
  authPasswordConfirmFieldEl.value = "";
  authShowPasswordEl.checked = false;
  authPasswordFieldEl.type = "password";
  authPasswordConfirmFieldEl.type = "password";
  setAuthBusy(false);
  setAuthMode("login");
  freezeAuthLayout();
  setAuthOverlayVisible(true);
  loginSelectOverlayEl.querySelector(".auth-scroll").scrollTop = 0;
}

function closeAuthModal(){
  if(authBusy) return;
  setAuthOverlayVisible(false);
  authPasswordFieldEl.value = "";
  authPasswordConfirmFieldEl.value = "";
}

function isValidUserIdInput(id){
  return /^[a-z0-9_]{4,16}$/.test(id);
}

function isValidPasswordInput(password){
  if(password.length < 8 || password.length > 64) return false;
  if(!/^[\x21-\x7e]+$/.test(password)) return false;
  let kinds = 0;
  if(/[A-Z]/.test(password)) kinds++;
  if(/[a-z]/.test(password)) kinds++;
  if(/[0-9]/.test(password)) kinds++;
  return kinds >= 2;
}

function isWeakPassword(password, id){
  const lower = password.toLowerCase();
  if(new Set(lower).size < 5 || /(.)\1{3}/.test(lower) || /^(.+)\1+$/.test(lower)) return true;
  if(id && lower.includes(id)) return true;
  const words = ["password", "passw", "pass", "qwerty", "qwertyuiop", "asdfgh", "asdfghjkl", "zxcvbn", "admin", "welcome", "iloveyou", "letmein", "dragon", "monkey", "test", "login", "abc", "abcd", "aaaa", "sakura", "typing", "styping", "simpletyping"];
  const letters = lower.replace(/[^a-z]/g, "");
  const unleet = lower.replace(/@/g, "a").replace(/0/g, "o").replace(/\$/g, "s").replace(/[^a-z]/g, "");
  if(words.includes(letters) || words.includes(unleet)) return true;
  const rows = ["0123456789", "abcdefghijklmnopqrstuvwxyz", "qwertyuiop", "asdfghjkl", "zxcvbnm", "1qaz", "2wsx", "3edc"];
  const runs = rows.concat(rows.map(r => [...r].reverse().join("")));
  let rest = "";
  for(let i = 0; i < lower.length;){
    let len = 0;
    for(let n = lower.length - i; n >= 3; n--){
      if(runs.some(r => r.includes(lower.slice(i, i + n)))){
        len = n;
        break;
      }
    }
    if(len){
      i += len;
    }else{
      rest += lower[i];
      i++;
    }
  }
  return rest.length < 4;
}

function authErrorMessage(data, fallback){
  const emailErrors = {
    invalid_email: "メールアドレスの形式が正しくありません",
    email_taken: "このメールアドレスはすでに登録されています",
    invalid_code: "認証コードが違います",
    code_expired: "認証コードが無効になりました。入力し直してください",
    mail_failed: "メールを送信できませんでした。時間をおいてお試しください",
    mail_limit: "本日のメール送信数が上限に達しました。明日以降にお試しください"
  };
  if(data && emailErrors[data.error]) return emailErrors[data.error];
  if(data && data.error === "weak_password") return "簡単すぎるパスワードです。連続した文字、同じ文字の繰り返し、よくある単語、IDを含むものは避けてください";
  if(data && data.error === "locked"){
    const minutes = Math.max(1, Math.ceil((Number(data.retryAfterSeconds) || 0) / 60));
    return `試行回数が多すぎます。${minutes}分ほど待ってからもう一度お試しください`;
  }
  if(data && data.error === "id_taken") return "このIDはすでに使われています";
  if(data && data.error === "invalid_id") return "IDは英語の小文字・数字・_で4〜16文字にしてください";
  if(data && data.error === "invalid_password") return "パスワードは8文字以上で、大文字・小文字・数字のうち2種類以上を組み合わせてください";
  if(data && data.error === "invalid_credentials") return "IDまたはパスワードが違います";
  return fallback;
}

async function postAuth(body){
  const res = await fetch(`${RANKING_API_URL}/auth`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  let data = {};
  try{ data = await res.json(); }catch(e){}
  return data;
}

function finishAuthRegister(pendingToken){
  setAuthBusy(false);
  setAuthOverlayVisible(false);
  authPasswordFieldEl.value = "";
  authPasswordConfirmFieldEl.value = "";
    showNameInputModal(async (name) => {
      let regData;
      try{
        regData = await postAuth({ action: "register", pendingToken: pendingToken, name, guest: getGuestImportChoice() });
      }catch(e){
        return { ok: false, message: "通信に失敗しました" };
      }
      if(!regData.token){
        return { ok: false, message: authErrorMessage(regData, nameErrorMessage(regData, "登録に失敗しました")) };
      }
      return {
        ok: true,
        after: async () => {
          setSessionToken(regData.token);
          await adoptAccountScope(regData.token, regData.imported);
          if(regData.imported) clearImportedGuestData();
          if(!regData.avatar){
            regData.avatar = avatarToString(DEFAULT_AVATARS[0]);
            postAvatarToServer(regData.token, regData.avatar).catch(() => {});
          }
          await showLoggedInUi(regData.name, regData.token, regData.inputMode, regData.displaySettings, regData.avatar, regData.titles);
        }
      };
    }, "", true);
}

async function finishAuthLogin(data){
  setSessionToken(data.token);
  setAuthBusy(false);
  setAuthOverlayVisible(false);
  authPasswordFieldEl.value = "";
  authPasswordConfirmFieldEl.value = "";
  await showLoggedInUi(data.name, data.token, data.inputMode, data.displaySettings, data.avatar, data.titles);
}

async function requestAuth(body, busyText){
  setAuthBusy(true);
  setAuthStatus(busyText, false);
  try{
    return await postAuth(body);
  }catch(e){
    setAuthBusy(false);
    setAuthStatus("通信に失敗しました", true);
    return null;
  }
}

function failAuth(data, fallback){
  setAuthBusy(false);
  setAuthStatus(authErrorMessage(data, fallback), true);
}

async function submitAuthCode(){
  const code = authCodeFieldEl.value.normalize("NFKC").trim();
  if(!/^[0-9]{6}$/.test(code)){
    setAuthStatus("6桁の数字を入力してください", true);
    return;
  }
  const data = await requestAuth({ action: "emailVerify", verifyToken: authVerifyToken, code }, "確認中...");
  if(!data) return;
  if(data.pendingToken){
    resetAuthStep();
    finishAuthRegister(data.pendingToken);
  } else if(data.token){
    resetAuthStep();
    await finishAuthLogin(data);
  } else {
    failAuth(data, "認証に失敗しました");
  }
}

async function submitAuth(){
  if(authBusy) return;
  if(authVerifyToken) return submitAuthCode();
  const byEmail = authMethod === "email";
  const isRegister = authMode === "register";
  const reset = byEmail && !isRegister && authResetEl.checked;
  const id = authIdFieldEl.value.trim();
  const email = authEmailFieldEl.value.trim().toLowerCase();
  const password = authPasswordFieldEl.value;
  if(byEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
    setAuthStatus("メールアドレスの形式が正しくありません", true);
    return;
  }
  if(!byEmail && !isValidUserIdInput(id)){
    setAuthStatus("IDは英語の小文字・数字・_で4〜16文字にしてください", true);
    return;
  }
  if(isRegister || reset){
    if(!isValidPasswordInput(password)){
      setAuthStatus("パスワードは8文字以上で、大文字・小文字・数字のうち2種類以上を組み合わせてください", true);
      return;
    }
    const local = email.split("@")[0];
    if(isWeakPassword(password, byEmail ? (local.length >= 4 ? local : "") : id)){
      setAuthStatus("簡単すぎるパスワードです。連続した文字、同じ文字の繰り返し、よくある単語、IDやメールアドレスを含むものは避けてください", true);
      return;
    }
    if(password !== authPasswordConfirmFieldEl.value){
      setAuthStatus("パスワードが一致しません", true);
      return;
    }
  } else if(password.length === 0){
    setAuthStatus("パスワードを入力してください", true);
    return;
  }
  const action = byEmail
    ? (isRegister ? "emailRegisterStart" : reset ? "emailResetStart" : "emailLogin")
    : (isRegister ? "idRegisterStart" : "idLogin");
  const body = byEmail ? { action, email, password } : { action, id, password };
  const data = await requestAuth(body, isRegister || reset ? "確認中..." : "ログイン中...");
  if(!data) return;
  if(data.verifyToken){
    authVerifyToken = data.verifyToken;
    setAuthBusy(false);
    refreshAuthView();
    setAuthStatus("", false);
    authCodeFieldEl.focus();
  } else if(data.pendingToken){
    finishAuthRegister(data.pendingToken);
  } else if(data.token){
    await finishAuthLogin(data);
  } else if(byEmail && data.error === "invalid_credentials"){
    failAuth(null, "メールアドレスまたはパスワードが違います");
  } else {
    failAuth(data, isRegister ? "登録に失敗しました" : "ログインに失敗しました");
  }
}

document.getElementById("auth-method-email").addEventListener("click", () => setAuthMethod("email"));
document.getElementById("auth-method-id").addEventListener("click", () => setAuthMethod("id"));
document.getElementById("auth-code-back").addEventListener("click", () => { if(!authBusy) resetAuthStep(); });
authResetEl.addEventListener("change", () => { refreshAuthView(); setAuthStatus("", false); });

loginOpenBtnEl.addEventListener("click", openAuthModal);
loginSelectCloseBtnEl.addEventListener("click", closeAuthModal);
authTabLoginEl.addEventListener("click", () => { if(!authBusy) setAuthMode("login"); });
authTabRegisterEl.addEventListener("click", () => { if(!authBusy) setAuthMode("register"); });
authSubmitBtnEl.addEventListener("click", submitAuth);
authShowPasswordEl.addEventListener("change", () => {
  const type = authShowPasswordEl.checked ? "text" : "password";
  authPasswordFieldEl.type = type;
  authPasswordConfirmFieldEl.type = type;
});
[authEmailFieldEl, authCodeFieldEl, authIdFieldEl, authPasswordFieldEl, authPasswordConfirmFieldEl].forEach(el => {
  el.addEventListener("keydown", (e) => {
    if(e.key === "Enter"){
      e.preventDefault();
      submitAuth();
    }
  });
  el.addEventListener("input", () => {
    if(authStatusEl.classList.contains("error")) setAuthStatus("", false);
  });
});

googleLoginBtnEl.addEventListener("click", () => {
  startGoogleLogin();
});

xLoginBtnEl.addEventListener("click", () => {
  startXLogin();
});

discordLoginBtnEl.addEventListener("click", () => {
  startDiscordLogin();
});

lineLoginBtnEl.addEventListener("click", () => {
  startLineLogin();
});

facebookLoginBtnEl.addEventListener("click", () => {
  startFacebookLogin();
});

githubLoginBtnEl.addEventListener("click", () => {
  startGithubLogin();
});

logoutBtnEl.addEventListener("click", () => {
  const token = getSessionToken();
  clearSessionToken();
  showLoggedOutUi();
  if(token){
    fetch(`${RANKING_API_URL}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout", token })
    }).catch(() => {});
  }
});

const appLoadingOverlayEl = document.getElementById("app-loading-overlay");
let appLoadingCount = 1;

function showAppLoadingOverlay(){
  appLoadingCount++;
  appLoadingOverlayEl.classList.remove("hidden");
}

function hideAppLoadingOverlay(){
  appLoadingCount = Math.max(0, appLoadingCount - 1);
  if(appLoadingCount === 0) appLoadingOverlayEl.classList.add("hidden");
}

window.addEventListener("load", async () => {
  let handledRedirect = await processGoogleAuthRedirect();
  if(!handledRedirect) handledRedirect = await processDiscordAuthRedirect();
  if(!handledRedirect) handledRedirect = await processLineAuthRedirect();
  if(!handledRedirect) handledRedirect = await processFacebookAuthRedirect();
  if(!handledRedirect) handledRedirect = await processGithubAuthRedirect();
  if(!handledRedirect) await processXAuthRedirect();
  const sessionLoadPromise = currentPlayerName ? Promise.resolve() : verifySession();
  sessionLoadPromise.finally(hideAppLoadingOverlay);
});


function katakanaToHiragana(str){
  return (str || '').replace(/[\u30a1-\u30f6]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0x60));
}

const wordListCache = {};
const sentenceReadingCache = {};

async function fetchJson(url){
  const response = await fetch(url);
  if(!response.ok) throw new Error("failed to load data");
  return response;
}

async function fetchWordList(mode, level){
  const cacheKey = `${mode}-${level}`;
  if(wordListCache[cacheKey]) return wordListCache[cacheKey];
  const res = await fetchJson(`words/${cacheKey}.json`);
  const list = await res.json();
  wordListCache[cacheKey] = list;
  return list;
}

async function ensureSentenceReadings(level, words){
  if(sentenceReadingCache[level]) return sentenceReadingCache[level];
  try{
    const res = await fetchJson(`words/sentence-${level}2.json`);
    const readings = await res.json();
    const map = {};
    (words || []).forEach((word, i) => {
      map[word] = readings[i] !== undefined ? readings[i] : word;
    });
    sentenceReadingCache[level] = map;
    return map;
  }catch(e){
    sentenceReadingCache[level] = {};
    return sentenceReadingCache[level];
  }
}

async function ensureWordList(mode, level){
  const cacheKey = `${mode}-${level}`;
  let list = wordListCache[cacheKey];
  if(!list){
    while(!list){
      try{
        list = await fetchWordList(mode, level);
      }catch(e){
        await new Promise(resolve => setTimeout(resolve, 1500));
      }
    }
  }
  if(mode === "sentence" && !sentenceReadingCache[level]){
    await ensureSentenceReadings(level, list);
  }
  return list;
}

function prefetchWordList(){
  if(currentMode !== "longtext") ensureWordList(currentMode, currentLevel);
}

window.addEventListener("load", prefetchWordList);

function getCurrentWordReading(){
  if(currentMode === "katakana") return katakanaToHiragana(currentWord);
  if(currentMode === "sentence"){
    const map = sentenceReadingCache[currentLevel] || {};
    return map[currentWord] || currentWord;
  }
  return currentWord;
}


const levelLabels = { beginner:"初級", intermediate:"中級", advanced:"上級" };
const modeLabels = { hiragana:"ひらがな", katakana:"カタカナ", sentence:"文章", longtext:"長文" };

const RUBY_RE = /\{([^|{}]+)\|([^|{}]+)\}/g;
let currentLongtextSegments = [];
let longtextStartedAt = 0;
let longtextEndedAt = 0;
let longtextTimeLimit = 0;
let longtextStats = { ok: 0, ng: 0, chars: 0 };
let longtextExam = true;
let longtextExamRun = false;
let longtextExamResult = null;
let examCursorIndex = -1;
let ltLinesCache = null;
let examRefCache = null;
const LONGTEXT_EXAM_INITIAL_CHARS = 1200;
const LONGTEXT_EXAM_APPEND_CHARS = 800;
const LONGTEXT_EXAM_MARGIN_CHARS = 600;
const LONGTEXT_GRADES = [[150, "特級"], [120, "1級"], [100, "2級"], [80, "3級"], [60, "4級"], [40, "5級"]];

function parseRubyText(raw){
  const segments = [];
  let last = 0;
  let m;
  RUBY_RE.lastIndex = 0;
  while((m = RUBY_RE.exec(raw)) !== null){
    if(m.index > last) segments.push({ base: raw.slice(last, m.index), ruby: "" });
    segments.push({ base: m[1], ruby: m[2] });
    last = m.index + m[0].length;
  }
  if(last < raw.length) segments.push({ base: raw.slice(last), ruby: "" });
  return segments;
}

function insertLongtextBreaks(segments){
  const out = [];
  segments.forEach(seg => {
    if(seg.ruby){
      out.push(seg);
      return;
    }
    seg.base.split("\n").forEach((part, i) => {
      if(i > 0) out.push({ base: "\n", ruby: "", nl: true });
      if(part !== "") out.push({ base: part, ruby: "" });
    });
  });
  const last = out[out.length - 1];
  if(last && last.nl) out.pop();
  return out;
}

function isLongtextNewlineExpected(value){
  return currentWord[value.length] === "\n" && currentWord.startsWith(value);
}

function renderLongtextWord(){
  ltLinesCache = null;
  examRefCache = null;
  wordDisplayEl.innerHTML = currentLongtextSegments.map(seg => {
    if(seg.nl) return `<span class="char nl-mark" aria-hidden="true">↵</span><br>`;
    const chars = [...seg.base].map(c => `<span class="char">${escapeHtml(c)}</span>`).join("");
    return seg.ruby ? `<ruby>${chars}<rt>${escapeHtml(seg.ruby)}</rt></ruby>` : chars;
  }).join("");
  wordDisplayEl.scrollTop = 0;
  scrollLongtextToCursor();
}

function appendExamPassages(minChars){
  let added = 0;
  for(let guard = 0; added < minChars && guard < 400; guard++){
    const segs = insertLongtextBreaks(parseRubyText(pickWord()));
    if(currentLongtextSegments.length > 0) currentLongtextSegments.push({ base: "\n", ruby: "", nl: true });
    segs.forEach(seg => {
      currentLongtextSegments.push(seg);
      added += seg.base.length;
    });
  }
  currentWord = currentLongtextSegments.map(seg => seg.base).join("");
}

function extendExamText(){
  appendExamPassages(LONGTEXT_EXAM_APPEND_CHARS);
  renderLongtextWord();
  updateProgressHighlight(inputEl.value);
}

function alignExamProgress(typed, ref){
  const wrong = [];
  const n = typed.length;
  let p = 0;
  for(let i = 0; i < n && p < ref.length; i++){
    const c = typed[i];
    if(c === ref[p]){
      p++;
      continue;
    }
    if(c === ref[p + 1] && (i + 1 >= n || typed[i + 1] === ref[p + 2])){
      wrong.push(p);
      p += 2;
      continue;
    }
    if(i + 1 < n && typed[i + 1] === ref[p] && (i + 2 >= n || typed[i + 2] === ref[p + 1])){
      continue;
    }
    wrong.push(p);
    p++;
  }
  return { p, wrong };
}

function isExamBlankChar(el){
  return el.classList.contains("nl-mark") || el.textContent.trim() === "";
}

function measureLongtextLines(){
  const chars = [...wordDisplayEl.querySelectorAll(".char")];
  if(chars.length === 0) return [];
  const baseTop = wordDisplayEl.getBoundingClientRect().top - wordDisplayEl.scrollTop;
  const threshold = (parseFloat(getComputedStyle(wordDisplayEl).fontSize) || 16) * 0.5;
  const lines = [];
  chars.forEach((el, i) => {
    const r = el.getBoundingClientRect();
    const top = r.top - baseTop;
    const bottom = r.bottom - baseTop;
    const last = lines[lines.length - 1];
    if(!last || top - last.top > threshold){
      lines.push({ top, bottom, first: i });
    }else{
      last.bottom = Math.max(last.bottom, bottom);
    }
  });
  return lines;
}

function scrollLongtextToCursor(){
  if(!wordDisplayEl.classList.contains("longtext")) return;
  wordDisplayEl.style.maxHeight = "none";
  wordDisplayEl.style.height = "auto";
  wordDisplayEl.style.clipPath = "";
  let spacer = wordDisplayEl.querySelector(".lt-spacer");
  if(!spacer){
    spacer = document.createElement("div");
    spacer.className = "lt-spacer";
    spacer.setAttribute("aria-hidden", "true");
    wordDisplayEl.appendChild(spacer);
  }
  spacer.style.height = "0px";
  if(!ltLinesCache) ltLinesCache = measureLongtextLines();
  const lines = ltLinesCache;
  const pad = 4;
  const visibleLines = IS_TOUCH_DEVICE ? 3 : 5;
  if(lines.length <= visibleLines){
    wordDisplayEl.scrollTop = 0;
    if(lines.length > 0) wordDisplayEl.style.height = `${Math.ceil(lines[lines.length - 1].bottom + pad)}px`;
    return;
  }
  const last = lines.length - 1;
  const startOf = (k) => k > 0 ? lines[k - 1].bottom : 0;
  const needed = (k) => lines[Math.min(k + visibleLines - 1, last)].bottom + pad - startOf(k);
  let maxHeight = 0;
  for(let k = 0; k <= last; k++){
    maxHeight = Math.max(maxHeight, needed(k));
  }
  wordDisplayEl.style.height = `${Math.ceil(maxHeight)}px`;
  spacer.style.height = `${Math.ceil(maxHeight)}px`;
  const chars = wordDisplayEl.querySelectorAll(".char");
  let idx;
  if(longtextExamRun && examCursorIndex >= 0){
    idx = Math.min(examCursorIndex, chars.length - 1);
  }else{
    const target = wordDisplayEl.querySelector(".char.current, .char.wrong") || [...wordDisplayEl.querySelectorAll(".char.done")].pop() || chars[0];
    idx = [...chars].indexOf(target);
  }
  if(idx < 0) idx = 0;
  let cur = 0;
  for(let k = 0; k < lines.length; k++){
    if(lines[k].first <= idx) cur = k;
  }
  wordDisplayEl.scrollTop = startOf(cur);
  const hidden = Math.floor(maxHeight - needed(cur));
  if(hidden > 0) wordDisplayEl.style.clipPath = `inset(0 0 ${hidden}px 0)`;
}

function updateLongtextSetupUI(){
  setupEl.classList.toggle("longtext-mode", currentMode === "longtext");
}

function prefetchLongtext(level){
  fetchWordList("longtext", level).catch(() => {});
}

function onModeOrLevelChanged(){
  updateLongtextSetupUI();
  if(inputUiReady) applyInputMode(preferredInputMode);
  if(currentMode === "longtext") prefetchLongtext(currentLevel);
  else if(document.readyState === "complete") prefetchWordList();
}

function enterLongtextGame(){
  longtextExamRun = longtextExam;
  examCursorIndex = -1;
  ltLinesCache = null;
  gameEl.classList.toggle("exam", longtextExamRun);
  inputEl = longtextInputEl;
  standardInputEl.classList.add("hidden");
  longtextInputEl.classList.remove("hidden");
  longtextInputEl.value = "";
  gameEl.classList.add("longtext");
}

function leaveLongtextGame(){
  longtextInputEl.value = "";
  longtextInputEl.classList.remove("shake");
  inputEl = standardInputEl;
  standardInputEl.classList.remove("hidden");
  longtextInputEl.classList.add("hidden");
  gameEl.classList.remove("longtext");
  gameEl.classList.remove("exam");
  wordDisplayEl.classList.remove("longtext");
  wordDisplayEl.style.height = "";
  wordDisplayEl.style.maxHeight = "";
}

function formatClock(totalSec){
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, "0")}`;
}

function describeLongtextMismatch(typed){
  const n = Math.min(typed.length, currentWord.length);
  for(let i = 0; i < n; i++){
    if(typed[i] !== currentWord[i]) return `${i + 1}文字目が違います`;
  }
  if(typed.length < currentWord.length) return "まだ最後まで入力できていません";
  return "文字が多すぎます";
}

function scoreExamText(typedRaw, refRaw){
  const typed = [...typedRaw.replace(/\s/g, "")];
  const n = typed.length;
  if(n === 0) return { typed: 0, errors: 0, net: 0 };
  const refAll = [...refRaw.replace(/\s/g, "")];
  const ref = refAll.slice(0, n + 600);
  const m = ref.length;
  let prev = new Uint16Array(m + 1);
  let cur = new Uint16Array(m + 1);
  for(let j = 0; j <= m; j++) prev[j] = j;
  for(let i = 1; i <= n; i++){
    cur[0] = i;
    const t = typed[i - 1];
    for(let j = 1; j <= m; j++){
      const sub = prev[j - 1] + (t === ref[j - 1] ? 0 : 1);
      const del = prev[j] + 1;
      const ins = cur[j - 1] + 1;
      cur[j] = sub < del ? (sub < ins ? sub : ins) : (del < ins ? del : ins);
    }
    const swap = prev;
    prev = cur;
    cur = swap;
  }
  let errors = n;
  for(let j = 0; j <= m; j++){
    if(prev[j] < errors) errors = prev[j];
  }
  return { typed: n, errors, net: Math.max(0, n - errors) };
}

function longtextGradeLabel(speed){
  for(const [min, name] of LONGTEXT_GRADES){
    if(speed >= min) return `${name}相当`;
  }
  return "5級未満";
}

function finalizeLongtextRun(){
  let end = Date.now();
  if(longtextTimeLimit > 0) end = Math.min(end, longtextStartedAt + longtextTimeLimit * 1000);
  longtextEndedAt = end;
  if(longtextExamRun){
    longtextExamResult = scoreExamText(longtextInputEl.value, currentWord);
    return longtextExamResult.typed > 0;
  }
  const typed = longtextInputEl.value.trim();
  let prefix = 0;
  while(prefix < typed.length && prefix < currentWord.length && typed[prefix] === currentWord[prefix]) prefix++;
  longtextStats.chars += prefix;
  return longtextStats.ok + longtextStats.ng > 0 || typed !== "";
}

function startLongtextTimer(){
  longtextStartedAt = Date.now();
  longtextEndedAt = longtextStartedAt;
  longtextStats = { ok: 0, ng: 0, chars: 0 };
  longtextExamResult = null;
  const limitMs = longtextTimeLimit * 1000;
  const render = () => {
    const elapsed = Date.now() - longtextStartedAt;
    if(limitMs > 0){
      const left = Math.max(0, Math.ceil((limitMs - elapsed) / 1000));
      timeLabelEl.textContent = `残り ${formatClock(left)}`;
      timeLabelEl.classList.toggle("time-warning", left <= 10);
      if(elapsed >= limitMs) endGame(finalizeLongtextRun());
    }else{
      timeLabelEl.textContent = `経過 ${formatClock(Math.floor(elapsed / 1000))}`;
      timeLabelEl.classList.remove("time-warning");
    }
  };
  render();
  clearInterval(timerId);
  timerId = setInterval(render, 250);
}

function renderLongtextExamResult(){
  const r = longtextExamResult;
  const elapsedSec = Math.max(1, Math.round((longtextEndedAt - longtextStartedAt) / 1000));
  const speed = Math.round((r.net / elapsedSec) * 60);
  const accuracy = r.typed === 0 ? 0 : Math.round((r.net / r.typed) * 100);
  const limitLabel = longtextTimeLimit > 0 ? `${longtextTimeLimit / 60}分` : "なし";
  document.getElementById("lt-elapsed").textContent = formatClock(elapsedSec);
  document.getElementById("lt-typed").textContent = r.typed;
  document.getElementById("lt-errors").textContent = r.errors;
  document.getElementById("lt-accuracy").textContent = `${accuracy}%`;
  document.getElementById("lt-net").textContent = r.net;
  document.getElementById("lt-speed").textContent = speed;
  document.getElementById("lt-speed-label").textContent = "正味 文字/分";
  const gradeEl = document.getElementById("lt-grade");
  gradeEl.innerHTML = `判定：${longtextGradeLabel(speed)}<small>正味文字数（入力文字数−誤字数）÷時間で判定します。級の基準はこのサイト独自の目安です。</small>`;
  resultSubEl.textContent = `長文・${levelLabels[currentLevel]} ／ 検定形式 ／ 制限時間 ${limitLabel}`;
  updateResultShareLinks(`シンプルタイピングで長文（検定形式）・${levelLabels[currentLevel]}をプレイして、正味${speed}文字/分、誤字${r.errors}でした！`);
  rollTitleDrop({ mode: "longtext", level: currentLevel, accuracy, speed, miss: r.errors, chars: r.net });
}

function renderLongtextResult(){
  if(longtextExamRun && longtextExamResult){
    renderLongtextExamResult();
    return;
  }
  document.getElementById("lt-speed-label").textContent = "文字/分";
  const st = longtextStats;
  const elapsedSec = Math.max(1, Math.round((longtextEndedAt - longtextStartedAt) / 1000));
  const attempts = st.ok + st.ng;
  const accuracyText = attempts === 0 ? "—" : `${Math.round((st.ok / attempts) * 100)}%`;
  const speed = Math.round((st.chars / elapsedSec) * 60);
  const limitLabel = longtextTimeLimit > 0 ? `${longtextTimeLimit / 60}分` : "なし";
  document.getElementById("lt-elapsed").textContent = formatClock(elapsedSec);
  document.getElementById("lt-accuracy").textContent = accuracyText;
  document.getElementById("lt-speed").textContent = speed;
  resultSubEl.textContent = `長文・${levelLabels[currentLevel]} ／ 制限時間 ${limitLabel}`;
  updateResultShareLinks(`シンプルタイピングで長文・${levelLabels[currentLevel]}をプレイして、正解率${accuracyText}、1分あたり${speed}文字でした！`);
  rollTitleDrop({ mode: "longtext", level: currentLevel, accuracy: attempts === 0 ? null : Math.round((st.ok / attempts) * 100), speed, miss: st.ng, chars: st.chars });
}

(function initLongtextTimeLimit(){
  const wrap = document.getElementById("time-limit-btns");
  const btns = [...wrap.querySelectorAll(".level-btn")];
  const apply = (value) => {
    longtextTimeLimit = value;
    btns.forEach(b => b.classList.toggle("active", Number(b.dataset.limit) === value));
  };
  let saved = 600;
  try{
    const raw = localStorage.getItem("longtextTimeLimit");
    if(raw !== null) saved = parseInt(raw, 10);
  }catch(e){}
  apply([0, 180, 300, 600].includes(saved) ? saved : 600);
  btns.forEach(b => {
    b.addEventListener("click", () => {
      apply(Number(b.dataset.limit));
      try{ localStorage.setItem("longtextTimeLimit", String(longtextTimeLimit)); }catch(e){}
    });
  });
})();


(function initLongtextExamStyle(){
  const wrap = document.getElementById("exam-style-btns");
  const btns = [...wrap.querySelectorAll(".level-btn")];
  const limitWrap = wrap.closest(".time-limits");
  const apply = (on) => {
    longtextExam = on;
    btns.forEach(b => b.classList.toggle("active", (b.dataset.exam === "1") === on));
    limitWrap.classList.toggle("exam-on", on);
    if(on && longtextTimeLimit === 0){
      const defaultBtn = limitWrap.querySelector('#time-limit-btns [data-limit="600"]');
      if(defaultBtn) defaultBtn.click();
    }
  };
  let saved = true;
  try{ saved = localStorage.getItem("longtextExam") !== "0"; }catch(e){}
  apply(saved);
  btns.forEach(b => {
    b.addEventListener("click", () => {
      apply(b.dataset.exam === "1");
      try{ localStorage.setItem("longtextExam", longtextExam ? "1" : "0"); }catch(e){}
    });
  });
})();

let currentMode = "hiragana";
let currentLevel = "beginner";
let inputMode = "realtime";
let typingText = null;
let currentWord = "";
let usedWords = [];
let score = 0;
let missCount = 0;
let totalCharsTyped = 0;
let timeLeft = 100;
let timerId = null;
let isComposing = false;

const setupEl = document.getElementById("setup");
const gameEl = document.getElementById("game");
const resultEl = document.getElementById("result");
const wordDisplayEl = document.getElementById("word-display");
const sentenceReadingDisplayEl = document.getElementById("sentence-reading-display");
const romajiDisplayEl = document.getElementById("romaji-display");
const inputRowEl = document.querySelector(".input-row");
const standardInputEl = document.getElementById("typing-input");
const longtextInputEl = document.getElementById("longtext-input");
let inputEl = standardInputEl;
window.addEventListener("resize", () => {
  ltLinesCache = null;
  if(currentMode === "longtext" && gameEl.classList.contains("visible")) scrollLongtextToCursor();
});
["wheel", "touchmove"].forEach(type => {
  wordDisplayEl.addEventListener(type, (e) => {
    if(currentMode === "longtext") e.preventDefault();
  }, { passive: false });
});
const scoreLabelEl = document.getElementById("score-label");
const timeLabelEl = document.getElementById("time-label");
const timerFillEl = document.getElementById("timer-fill");
const levelLabelEl = document.getElementById("level-label");
const hintLabelEl = document.getElementById("hint-label");
const resultScoreEl = document.getElementById("result-score");
const resultSubEl = document.getElementById("result-sub");
const statAccuracyEl = document.getElementById("stat-accuracy");
const statSpeedEl = document.getElementById("stat-speed");
const statMissEl = document.getElementById("stat-miss");
const imeSpacerEl = document.getElementById("ime-spacer");
const headerEl = document.getElementById("site-header");
const opponentScoreLabelEl = document.getElementById("opponent-score-label");
const searchingEl = document.getElementById("searching");
const searchCountLabelEl = document.getElementById("search-count-label");
const searchTitleEl = document.getElementById("search-title");
const searchHintEl = document.getElementById("search-hint");
const matchWaitBannerEl = document.getElementById("match-wait-banner");
const cancelSearchBtn = document.getElementById("cancel-search-btn");
const countdownEl = document.getElementById("countdown");
const countdownNumberEl = document.getElementById("countdown-number");
const friendMenuEl = document.getElementById("friend-menu");
const friendCreateEl = document.getElementById("friend-create");
const friendJoinEl = document.getElementById("friend-join");
const friendWaitingEl = document.getElementById("friend-waiting");
const ghostMenuEl = document.getElementById("ghost-menu");
const ghostListEl = document.getElementById("ghost-list");
const ghostComboEl = document.getElementById("ghost-menu-combo");
const ghostListTitleEl = document.getElementById("ghost-list-title");
const ghostFilterNameEl = document.getElementById("ghost-filter-name");
const ghostFilterSortEl = document.getElementById("ghost-filter-sort");
const ghostFilterMinEl = document.getElementById("ghost-filter-min");
const matchIntroTitleEl = document.getElementById("match-intro-title");
const matchIntroGhostInfoEl = document.getElementById("match-intro-ghost-info");
const friendCodeLabelEl = document.getElementById("friend-code-label");
const friendCodeInputEl = document.getElementById("friend-code-input");
const friendNearbyEl = document.getElementById("friend-nearby");
const friendNearbyListEl = document.getElementById("friend-nearby-list");
const friendNearbyVisibleEl = document.getElementById("friend-nearby-visible-check");
let friendNearbyTimerId = null;
let friendNearbyRequestId = 0;
friendCodeInputEl.addEventListener("input", () => {
  friendCodeInputEl.value = friendCodeInputEl.value.replace(/[^0-9]/g, "");
});

const ONLINE_SERVER_URL = "wss://key-onl.user-x45.workers.dev";
const RANKING_API_URL = ONLINE_SERVER_URL.replace(/^wss:/, "https:").replace(/^ws:/, "http:");

const ONLINE_SEARCH_INITIAL_SECONDS = 10;
const ONLINE_SEARCH_TOTAL_SECONDS = 70;
const SEARCH_NOTICE_MS = 5000;
const SEARCH_TICK_MS = 250;

document.getElementById("info-search-initial").textContent = ONLINE_SEARCH_INITIAL_SECONDS;
document.getElementById("info-search-total").textContent = ONLINE_SEARCH_TOTAL_SECONDS;

const clickSoundEl = new Audio();
const keySoundEl = new Audio();
const correctSoundEl = new Audio();
const incorrectSoundEl = new Audio();

function loadSounds(){
  [[clickSoundEl, "click"], [keySoundEl, "key"], [correctSoundEl, "correct"], [incorrectSoundEl, "incorrect"]].forEach(([el, name]) => {
    if(el.getAttribute("src")) return;
    el.preload = "auto";
    el.src = `sounds/${name}.mp3`;
  });
}

["pointerdown", "keydown", "touchstart"].forEach(type => {
  window.addEventListener(type, loadSounds, { once: true, passive: true });
});
let isMuted = localStorage.getItem("isMuted") === "true";

let audioCtx = null;
const soundBuffers = {};
const soundEls = { click: clickSoundEl, key: keySoundEl, correct: correctSoundEl, incorrect: incorrectSoundEl };

function initAudio(){
  if(audioCtx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if(!AC) return;
  audioCtx = new AC({ latencyHint: "interactive" });
  Object.keys(soundEls).forEach(async name => {
    try{
      const res = await fetch(`sounds/${name}.mp3`);
      const buf = await res.arrayBuffer();
      soundBuffers[name] = await new Promise((ok, ng) => audioCtx.decodeAudioData(buf, ok, ng));
    }catch(e){}
  });
}

["touchend", "click", "keydown"].forEach(type => {
  window.addEventListener(type, () => {
    initAudio();
    if(audioCtx && audioCtx.state !== "running") audioCtx.resume();
  }, { passive: true });
});

function playSound(baseAudio){
  if(isMuted) return;
  const name = Object.keys(soundEls).find(k => soundEls[k] === baseAudio);
  const buf = name && soundBuffers[name];
  if(buf && audioCtx && audioCtx.state === "running"){
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    src.connect(audioCtx.destination);
    src.start(0);
    return;
  }
  baseAudio.cloneNode().play().catch(() => {});
}

document.addEventListener("click", (e) => {
  if(e.target.closest("button")){
    playSound(clickSoundEl);
  }
});

[standardInputEl, longtextInputEl].forEach(el => {
  el.addEventListener("keydown", () => {
    playSound(keySoundEl);
  });
});

const muteBtn = document.getElementById("mute-btn");
muteBtn.checked = isMuted;
muteBtn.addEventListener("change", () => {
  isMuted = muteBtn.checked;
  localStorage.setItem("isMuted", isMuted);
});

const rankingBoxEl = document.getElementById("ranking-box");
const rankingListEl = document.getElementById("ranking-list");
const rankingTitleEl = document.querySelector(".ranking-title");
const resultRankBadgeEl = document.getElementById("result-rank-badge");
const setupHighScoreEl = document.getElementById("setup-high-score");
const resultHighScoreEl = document.getElementById("result-high-score");
const newRecordBadgeEl = document.getElementById("new-record-badge");
const rankingSubmittingIndicatorEl = document.getElementById("ranking-submitting-indicator");

function getHighScoreKey(mode, level){
  return `highScore_${mode}_${level}`;
}

function getHighScore(mode, level){
  const key = getHighScoreKey(mode, level);
  if(serverHighScores){
    return serverHighScores[key] || 0;
  }
  const value = localStorage.getItem(key);
  return value ? parseInt(value, 10) : 0;
}

function setHighScore(mode, level, newScore){
  const key = getHighScoreKey(mode, level);
  if(serverHighScores){
    serverHighScores[key] = newScore;
    const token = getSessionToken();
    if(token){
      fetch(`${RANKING_API_URL}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setHighScore", token, mode, level, score: newScore })
      }).catch(() => {});
    }
    return;
  }
  localStorage.setItem(key, String(newScore));
}

function updateSetupHighScore(){
  setupHighScoreEl.textContent = `ハイスコア ${getHighScore(currentMode, currentLevel)}`;
}

let rankingRequestId = 0;
let currentRankingPeriod = "total";
const RANKING_DISPLAY_MAX = 20;
const RANKING_PERIOD_LABELS = { total: "全期間", month: "今月", week: "今週", today: "今日" };
const RANKING_TODAY_START = "2026-10-29";
function isTodayRankingActive(){
  const jst = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return jst.toISOString().slice(0, 10) >= RANKING_TODAY_START;
}
function getRankingPeriods(){
  const list = ["total", "month", "week"];
  if(isTodayRankingActive()) list.push("today");
  return list;
}
(function showTodayTab(){
  if(!isTodayRankingActive()) return;
  const tab = document.querySelector('#ranking-tabs .ranking-tab[data-period="today"]');
  if(tab) tab.classList.remove("hidden");
})();
const RANKING_PERIOD_NOTES = { total: "", today: "毎日 0:00にリセット", month: "毎月1日 0:00にリセット", week: "毎週日曜 0:00にリセット" };

function escapeHtml(str){
  return String(str).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function renderRanking(scores){
  if(!Array.isArray(scores)){
    rankingBoxEl.classList.add("hidden");
    rankingListEl.innerHTML = "";
    return;
  }
  if(scores.length === 0){
    rankingListEl.innerHTML = `<li class="ranking-loading">まだ記録がありません</li>`;
    rankingBoxEl.classList.remove("hidden");
    return;
  }
  rankingListEl.innerHTML = scores.map((s, i) => {
    const rank = i + 1;
    const entryScore = typeof s === "object" && s !== null ? s.score : s;
    const entryName = typeof s === "object" && s !== null && s.name ? s.name : "GUEST";
    return `<li class="ranking-item${rank <= 3 ? " top3" : ""}"><span class="rank">${rank}位</span><span class="name">${escapeHtml(entryName)}</span><span class="score">${entryScore}</span></li>`;
  }).join("");
  rankingBoxEl.classList.remove("hidden");
}

async function loadRanking(keepBox){
  const requestId = ++rankingRequestId;
  if(currentMode === "longtext"){
    rankingBoxEl.classList.add("hidden");
    rankingListEl.innerHTML = "";
    return;
  }
  const mode = currentMode;
  const level = currentLevel;
  const period = currentRankingPeriod;
  const modeLabel = modeLabels[mode] || "ひらがな";
  document.getElementById("ranking-period-note").textContent = RANKING_PERIOD_NOTES[period] || "";
  rankingTitleEl.innerHTML = `<i class="fas fa-trophy"></i> ランキング TOP20（${modeLabel}・${levelLabels[level]}）`;
  if(keepBox === true){
    rankingListEl.innerHTML = `<li class="ranking-loading">読み込み中...</li>`;
  } else {
    rankingListEl.innerHTML = `<li class="ranking-loading">読み込み中...</li>`;
    rankingBoxEl.classList.remove("hidden");
  }
  try{
    const res = await fetch(`${RANKING_API_URL}/ranking?mode=${mode}&level=${level}&period=${period}&force=normal`);
    if(requestId !== rankingRequestId) return;
    if(!res.ok){
      rankingBoxEl.classList.add("hidden");
      rankingListEl.innerHTML = "";
      return;
    }
    const data = await res.json();
    if(requestId !== rankingRequestId) return;
    renderRanking(data.scores);
  }catch(e){
    if(requestId !== rankingRequestId) return;
    rankingBoxEl.classList.add("hidden");
    rankingListEl.innerHTML = "";
  }
}

function logPlay(mode, level, matchType, opponent){
  const name = normalizePlayerName(getPlayerName());
  fetch(`${RANKING_API_URL}/playlog`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, mode, level, matchType: matchType || "solo", opponent: opponent || "" })
  }).catch(() => {});
}

async function fetchWithRetry(url, options, attempts){
  for(let i = 0; i < attempts; i++){
    try{
      const res = await fetch(url, options);
      if(res.ok) return res;
    }catch(e){
    }
    if(i < attempts - 1){
      await new Promise(resolve => setTimeout(resolve, 1000 * (i + 1)));
    }
  }
  return null;
}


async function submitScoreToRanking(score, mode, level, name){
  const res = await fetchWithRetry(`${RANKING_API_URL}/ranking?mode=${mode}&level=${level}&force=normal`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({
      score,
      name,
      token: getSessionToken()
    }, isLoggedInNow() ? {} : { gid: getGhostGuestId() }))
  }, 1);
  if(!res){
    showRankingError();
    return;
  }
  try{
    const data = await res.json();
    const periods = data.periods || {};
    if(mode === currentMode && level === currentLevel){
      const shown = periods[currentRankingPeriod];
      renderRanking(shown ? shown.top20 : data.top20);
    }
    const ranked = getRankingPeriods()
      .filter(p => periods[p] && periods[p].rank)
      .map(p => `${RANKING_PERIOD_LABELS[p]}${periods[p].rank}位`);
    if(ranked.length > 0){
      resultRankBadgeEl.innerHTML = `<i class="fas fa-trophy"></i> ランキング ${ranked.join("・")}にランクインしました！`;
      resultRankBadgeEl.classList.add("visible");
    }
  }catch(e){
  }
}

async function periodRankQualifies(score, mode, level, period){
  try{
    const res = await fetch(`${RANKING_API_URL}/ranking?mode=${mode}&level=${level}&period=${period}&force=normal`);
    if(!res.ok) return true;
    const data = await res.json();
    const scores = data.scores;
    if(!Array.isArray(scores)) return true;
    if(scores.length < RANKING_DISPLAY_MAX) return true;
    const lowestEntry = scores[scores.length - 1];
    const lowestScore = typeof lowestEntry === "object" && lowestEntry !== null ? lowestEntry.score : lowestEntry;
    return score >= lowestScore;
  }catch(e){
    return true;
  }
}

async function checkRankQualifies(score, mode, level){
  const results = await Promise.all(
    getRankingPeriods().map(period => periodRankQualifies(score, mode, level, period))
  );
  return results.some(Boolean);
}

function showRankingError(){
  resultRankBadgeEl.textContent = "通信の都合でランキングに登録できませんでした";
  resultRankBadgeEl.classList.add("visible");
}

async function handleRankingSubmission(mode, level, score){
  const qualifies = await checkRankQualifies(score, mode, level);
  if(!qualifies) return;
  const name = normalizePlayerName(getPlayerName());
  if(rankingSubmittingIndicatorEl) rankingSubmittingIndicatorEl.classList.add("visible");
  await submitScoreToRanking(score, mode, level, name);
  if(rankingSubmittingIndicatorEl) rankingSubmittingIndicatorEl.classList.remove("visible");
}

document.getElementById("ranking-tabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".ranking-tab");
  if(!btn) return;
  const period = btn.dataset.period;
  if(period === currentRankingPeriod) return;
  currentRankingPeriod = period;
  document.querySelectorAll("#ranking-tabs .ranking-tab").forEach(node => {
    node.classList.toggle("active", node === btn);
  });
  loadRanking(true);
});


let ws = null;
let ghostMatch = null;
let ghostRec = null;
let ghostTimerId = null;
let ghostMiss = 0;
let matchId = null;
let myRole = null;
let opponentName = "";
let opponentAvatar = "";
let opponentTitle = "";
let roomPlayers = [];
let matchSize = 2;
let matchPick = { mode: "hiragana", level: "beginner" };
let matchPickTimerId = null;
let isOnlineMode = false;
let onlineWordDeck = [];
let onlineIndex = 0;
let onlineScore = 0;
let onlineMiss = 0;
let onlineChars = 0;
let friendWs = null;
let friendRole = null;
let friendCode = "";
let friendMatched = false;

function leaveFriendRoom(){
  const code = friendCode;
  const role = friendRole;
  const matched = friendMatched;
  friendCode = "";
  friendMatched = false;
  if(!code || !role || !matched) return;
  try{
    fetch(`${RANKING_API_URL}/friend/${code}?role=${role}&leave=1`, { mode: "no-cors", keepalive: true }).catch(() => {});
  }catch(e){}
}

function setFriendRematchUi(show){
  document.getElementById("friend-rematch-btn").classList.toggle("hidden", !show);
  document.getElementById("retry-btn").textContent = show ? "退出して戻る" : "もう一度";
}

window.addEventListener("pagehide", leaveFriendRoom);
let opponentScore = 0;
let lobbyWs = null;
let lobbySearch = null;
let searchTickTimer = null;
let searchNotice = "";
let searchNoticeTimer = null;
let soloRunId = 0;
let soloCountdownResolve = null;
let onlineTimerId = null;
let onlineTimeLeft = 100;
let countdownTimerId = null;

let captureComposing = false;

function canAcceptRealtimeInput(){
  return inputMode === "realtime" && gameEl.classList.contains("visible");
}

function feedRealtimeText(text){
  for(const raw of text){
    const ch = raw === "ー" || raw === "－" ? "-" : raw;
    if(!/^[a-zA-Z\-]$/.test(ch)) continue;
    if(!canAcceptRealtimeInput()) return;
    handleRealtimeKey(ch.toLowerCase());
  }
}

function drainCaptureInput(){
  const text = realtimeCaptureEl.value;
  realtimeCaptureEl.value = "";
  feedRealtimeText(text);
}

function primeKeyboard(){
  if(!IS_TOUCH_DEVICE) return;
  realtimeCaptureEl.setAttribute("inputmode", inputMode === "realtime" ? "url" : "text");
  try{ realtimeCaptureEl.focus({ preventScroll:true }); }catch(e){}
}

function focusTypingTarget(){
  const target = inputMode === "realtime" ? (IS_TOUCH_DEVICE ? realtimeCaptureEl : null) : inputEl;
  if(!target) return;
  try{ target.focus({ preventScroll:true }); }catch(e){ target.focus(); }
  updateTapHint();
}

function releaseKeyboard(){
  if(!IS_TOUCH_DEVICE) return;
  const active = document.activeElement;
  if(active && active !== document.body && typeof active.blur === "function") active.blur();
}

function updateTapHint(){
  if(!IS_TOUCH_DEVICE) return;
  const typing = document.activeElement === realtimeCaptureEl || document.activeElement === inputEl;
  gameEl.classList.toggle("needs-focus", !typing);
  countdownEl.classList.toggle("needs-focus", !typing);
}

function syncViewportHeight(){
  const height = window.visualViewport ? window.visualViewport.height : window.innerHeight;
  document.documentElement.style.setProperty("--vvh", `${Math.round(height)}px`);
  if(document.body.classList.contains("game-active")) window.scrollTo(0, 0);
}

if(IS_TOUCH_DEVICE){
  realtimeCaptureEl.addEventListener("compositionstart", () => { captureComposing = true; });
  realtimeCaptureEl.addEventListener("compositionend", () => {
    captureComposing = false;
    drainCaptureInput();
  });
  realtimeCaptureEl.addEventListener("input", (e) => {
    if(captureComposing || e.isComposing) return;
    drainCaptureInput();
  });
  document.addEventListener("focusin", updateTapHint);
  document.addEventListener("focusout", () => setTimeout(updateTapHint, 0));
  gameEl.addEventListener("click", (e) => {
    if(e.target.closest("button")) return;
    focusTypingTarget();
  });
  countdownEl.addEventListener("click", focusTypingTarget);
  const submitBtnEl = document.getElementById("submit-btn");
  submitBtnEl.addEventListener("pointerdown", (e) => e.preventDefault());
  submitBtnEl.addEventListener("click", () => {
    if(inputMode === "textbox" && gameEl.classList.contains("visible")) submitTextboxAnswer();
  });
  syncViewportHeight();
  window.addEventListener("resize", syncViewportHeight);
  window.addEventListener("orientationchange", syncViewportHeight);
  if(window.visualViewport){
    window.visualViewport.addEventListener("resize", syncViewportHeight);
    window.visualViewport.addEventListener("scroll", syncViewportHeight);
  }
  updateTapHint();
}

function fitSpacerToViewport(){
  if(IS_TOUCH_DEVICE){
    imeSpacerEl.style.height = "0px";
    return;
  }
  imeSpacerEl.style.height = "0px";
  requestAnimationFrame(() => {
    const contentHeight = document.documentElement.scrollHeight;
    const available = window.innerHeight - contentHeight;
    imeSpacerEl.style.height = `${Math.max(0, available)}px`;
  });
}

window.addEventListener("resize", fitSpacerToViewport);
window.addEventListener("resize", fitWordDisplayFontSize);
window.addEventListener("resize", fitRomajiDisplayFontSize);
window.addEventListener("resize", scrollRomajiDisplayToTypedPosition);
if(window.visualViewport){
  window.visualViewport.addEventListener("resize", fitSpacerToViewport);
  window.visualViewport.addEventListener("resize", fitWordDisplayFontSize);
  window.visualViewport.addEventListener("resize", fitRomajiDisplayFontSize);
  window.visualViewport.addEventListener("resize", scrollRomajiDisplayToTypedPosition);
}

document.querySelectorAll(".mode-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".mode-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    currentMode = btn.dataset.mode;
    currentLevel = "beginner";
    onModeOrLevelChanged();
    document.querySelectorAll(".levels").forEach(row => {
      row.classList.toggle("hidden", row.dataset.row !== currentMode);
      row.querySelectorAll(".level-btn").forEach((lb, i) => {
        lb.classList.toggle("active", i === 0);
      });
    });
    loadRanking();
    updateUrlHash();
    updateSetupHighScore();
  });
});

document.querySelectorAll(".levels").forEach(row => {
  row.querySelectorAll(".level-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      row.querySelectorAll(".level-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentLevel = btn.dataset.level;
      onModeOrLevelChanged();
      loadRanking();
      updateUrlHash();
      updateSetupHighScore();
    });
  });
});

function updateUrlHash(){
  if(currentMode === "hiragana" && currentLevel === "beginner"){
    history.replaceState(null, "", window.location.pathname + window.location.search);
  } else {
    window.location.hash = `${currentMode}-${currentLevel}`;
  }
}

function applyStateFromHash(){
  const hash = window.location.hash.replace("#", "");
  const validModes = ["hiragana", "katakana", "sentence", "longtext"];
  const validLevels = ["beginner", "intermediate", "advanced"];
  const [mode, level] = hash.split("-");

  if(hash && validModes.includes(mode) && validLevels.includes(level)){
    currentMode = mode;
    currentLevel = level;
  } else {
    currentMode = "hiragana";
    currentLevel = "beginner";
  }

  syncModeLevelUI();
}

function syncModeLevelUI(){
  document.querySelectorAll(".mode-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.mode === currentMode);
  });
  document.querySelectorAll(".levels").forEach(row => {
    row.classList.toggle("hidden", row.dataset.row !== currentMode);
    row.querySelectorAll(".level-btn").forEach(lb => {
      lb.classList.toggle("active", lb.dataset.level === currentLevel);
    });
  });
  onModeOrLevelChanged();
  loadRanking();
  updateSetupHighScore();
}

function syncUrlHashSilently(){
  const hash = currentMode === "hiragana" && currentLevel === "beginner" ? "" : `#${currentMode}-${currentLevel}`;
  history.replaceState(null, "", window.location.pathname + window.location.search + hash);
}

document.getElementById("footer-year").textContent = new Date().getFullYear();

(function initNewsBanner(){
  const NEWS_KEY = "newsNewYear2027Dismissed";
  const NEWS_START_JST = "2027-01-01";
  const NEWS_END_JST = "2027-01-07";
  const bannerEl = document.getElementById("news-banner");
  const jstToday = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
  let dismissed = false;
  try{ dismissed = localStorage.getItem(NEWS_KEY) === "1"; }catch(e){}
  if(jstToday < NEWS_START_JST || jstToday > NEWS_END_JST || dismissed) return;
  bannerEl.classList.remove("hidden");
  document.getElementById("news-close-btn").addEventListener("click", () => {
    bannerEl.classList.add("hidden");
    try{ localStorage.setItem(NEWS_KEY, "1"); }catch(e){}
  });
})();

applyStateFromHash();
document.documentElement.classList.remove("booting");
window.addEventListener("hashchange", () => {
  if(isInGameFlow()){
    quitToTop();
  }
  applyStateFromHash();
});

document.getElementById("start-btn").addEventListener("click", startGame);
document.getElementById("start-online-btn").addEventListener("click", startOnlineSearch);
cancelSearchBtn.addEventListener("click", cancelSearch);
document.getElementById("cancel-background-search-btn").addEventListener("click", () => endLobbySearch("cancel"));
document.getElementById("friend-rematch-btn").addEventListener("click", () => {
  if(!friendCode || !friendRole) return;
  resultEl.classList.remove("visible");
  (friendRole === "host" ? friendCreateEl : friendWaitingEl).classList.add("visible");
  friendCodeLabelEl.textContent = friendCode;
  primeKeyboard();
  connectFriendRoom(friendCode, friendRole);
});

document.getElementById("retry-btn").addEventListener("click", () => {
  leaveFriendRoom();
  friendRole = null;
  resultEl.classList.remove("visible");
  setupEl.classList.remove("hidden");
});

function getSearchRemaining(endsAt){
  return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
}

function renderSearchStatus(){
  const search = lobbySearch;
  const background = Boolean(search && search.phase === "background");
  const text = background ? "対戦相手をさがしています" : searchNotice;
  const time = background ? `残り ${getSearchRemaining(search.totalEndsAt)} 秒` : "";
  document.querySelectorAll(".search-status").forEach(el => {
    el.classList.toggle("hidden", !text);
    el.classList.toggle("ended", !background);
    el.querySelector(".search-status-text").textContent = text;
    el.querySelector(".search-status-time").textContent = time;
  });
  matchWaitBannerEl.classList.toggle("hidden", !background);
  setupEl.classList.toggle("waiting-online", background);
  if(search && search.phase === "initial"){
    searchCountLabelEl.textContent = `残り ${getSearchRemaining(search.initialEndsAt)} 秒`;
  }
}

function armSearchNoticeTimer(){
  clearTimeout(searchNoticeTimer);
  searchNoticeTimer = setTimeout(() => {
    if(document.visibilityState === "hidden") return;
    searchNotice = "";
    renderSearchStatus();
  }, SEARCH_NOTICE_MS);
}

function showSearchNotice(message){
  searchNotice = message;
  renderSearchStatus();
  armSearchNoticeTimer();
}

function stopLobbySearch(){
  clearInterval(searchTickTimer);
  searchTickTimer = null;
  const socket = lobbyWs;
  lobbyWs = null;
  lobbySearch = null;
  if(socket){
    socket.onmessage = null;
    socket.onerror = null;
    socket.onclose = null;
    try{ socket.close(); }catch(e){}
  }
}

function enterBackgroundSearch(){
  lobbySearch.phase = "background";
  releaseKeyboard();
  searchingEl.classList.remove("visible");
  setupEl.classList.remove("hidden");
  window.scrollTo(0, 0);
}

function tickSearch(){
  const search = lobbySearch;
  if(!search) return;
  const now = Date.now();
  if(now >= search.totalEndsAt){
    endLobbySearch("timeout");
    return;
  }
  if(search.phase === "initial" && now >= search.initialEndsAt){
    enterBackgroundSearch();
  }
  renderSearchStatus();
}

function endLobbySearch(reason){
  const search = lobbySearch;
  if(!search) return;
  stopLobbySearch();
  if(search.phase === "initial"){
    releaseKeyboard();
    searchingEl.classList.remove("visible");
    setupEl.classList.remove("hidden");
  }
  renderSearchStatus();
  if(reason === "cancel") return;
  const messages = {
    timeout: "対戦相手が見つかりませんでした",
    error: "サーバーに接続できませんでした",
    hidden: "画面を離れたため、対戦相手の検索を中止しました"
  };
  const message = messages[reason] || messages.timeout;
  if(!setupEl.classList.contains("hidden")){
    showCustomAlert(message);
  } else {
    showSearchNotice(message);
  }
}

function abortSoloCountdown(){
  clearInterval(countdownTimerId);
  countdownEl.classList.remove("visible");
  if(soloCountdownResolve){
    const resolve = soloCountdownResolve;
    soloCountdownResolve = null;
    resolve(false);
  }
}

function takeOverForMatch(msg){
  const search = lobbySearch;
  const mode = search ? search.mode : currentMode;
  const level = search ? search.level : currentLevel;
  stopLobbySearch();
  soloRunId++;
  abortSoloCountdown();
  clearInterval(timerId);
  leaveLongtextGame();
  clearTimeout(searchNoticeTimer);
  searchNotice = "";
  isOnlineMode = false;
  gameEl.classList.remove("visible");
  resultEl.classList.remove("visible");
  setupEl.classList.add("hidden");
  headerEl.classList.remove("hidden");
  document.body.classList.remove("game-active");
  endGameBtn.classList.remove("hidden");
  renderSearchStatus();
  currentMode = mode;
  currentLevel = level;
  syncModeLevelUI();
  syncUrlHashSilently();
  searchTitleEl.textContent = "対戦相手が見つかりました";
  searchCountLabelEl.textContent = "対戦の準備をしています…";
  searchHintEl.classList.add("hidden");
  searchingEl.classList.add("visible");
  matchId = msg.matchId;
  myRole = msg.role;
  opponentName = msg.opponentName || "GUEST";
  opponentAvatar = msg.opponentAvatar || "";
  opponentTitle = msg.opponentTitle || "";
  matchSize = 2;
  roomPlayers = [{ role: myRole === "p1" ? "p2" : "p1", name: opponentName, avatar: opponentAvatar, title: opponentTitle, score: 0 }];
  showMatchIntro();
}

function startOnlineSearch(){
  if(lobbySearch) return;
  if(currentMode === "longtext") return;
  primeKeyboard();
  friendRole = null;
  const now = Date.now();
  const search = {
    phase: "initial",
    mode: currentMode,
    level: currentLevel,
    startedAt: now,
    initialEndsAt: now + ONLINE_SEARCH_INITIAL_SECONDS * 1000,
    totalEndsAt: now + ONLINE_SEARCH_TOTAL_SECONDS * 1000
  };
  lobbySearch = search;
  clearTimeout(searchNoticeTimer);
  searchNotice = "";
  searchTitleEl.textContent = "対戦相手をさがしています";
  searchHintEl.classList.remove("hidden");
  setupEl.classList.add("hidden");
  searchingEl.classList.add("visible");
  renderSearchStatus();
  const myName = encodeURIComponent(normalizePlayerName(getPlayerName()));
  const myAvatar = encodeURIComponent(getPlayerAvatar());
  const socket = new WebSocket(`${ONLINE_SERVER_URL}/lobby?mode=${search.mode}&level=${search.level}&name=${myName}&avatar=${myAvatar}&title=${titleState.selected}`);
  lobbyWs = socket;
  socket.onmessage = (event) => {
    if(lobbyWs !== socket) return;
    let msg;
    try{ msg = JSON.parse(event.data); }catch(e){ return; }
    if(msg.type === "searching"){
      const seconds = Number(msg.seconds);
      if(Number.isFinite(seconds) && seconds > 0){
        search.totalEndsAt = search.startedAt + Math.max(seconds, ONLINE_SEARCH_INITIAL_SECONDS) * 1000;
      }
    } else if(msg.type === "matched"){
      takeOverForMatch(msg);
    } else if(msg.type === "timeout"){
      endLobbySearch("timeout");
    }
  };
  socket.onerror = () => {
    if(lobbyWs === socket) endLobbySearch("error");
  };
  socket.onclose = () => {
    if(lobbyWs === socket) endLobbySearch("error");
  };
  searchTickTimer = setInterval(tickSearch, SEARCH_TICK_MS);
}

function cancelSearch(){
  if(lobbySearch){
    endLobbySearch("cancel");
    return;
  }
  releaseKeyboard();
  if(ws){ ws.close(); ws = null; }
  searchingEl.classList.remove("visible");
  setupEl.classList.remove("hidden");
}

function isInGameFlow(){
  return gameEl.classList.contains("visible") ||
    countdownEl.classList.contains("visible") ||
    matchIntroEl.classList.contains("visible") ||
    searchingEl.classList.contains("visible") ||
    friendMenuEl.classList.contains("visible") ||
    friendNearbyEl.classList.contains("visible") ||
    friendCreateEl.classList.contains("visible") ||
    friendWaitingEl.classList.contains("visible") ||
    friendJoinEl.classList.contains("visible") ||
    ghostMenuEl.classList.contains("visible");
}

function quitToTop(){
  takePlayKeyDelta();
  clearInterval(ghostTimerId);
  clearTimeout(ghostFilterTimerId);
  ghostMatch = null;
  ghostRec = null;
  ghostMenuEl.classList.remove("visible", "ghost-menu-busy");
  releaseKeyboard();
  clearInterval(timerId);
  leaveLongtextGame();
  clearInterval(onlineTimerId);
  clearInterval(countdownTimerId);
  cancelMatchIntro();
  stopLobbySearch();
  soloRunId++;
  abortSoloCountdown();
  renderSearchStatus();
  if(ws){ ws.close(); ws = null; }
  if(friendWs){ friendWs.close(); friendWs = null; }
  leaveFriendRoom();
  friendRole = null;
  isOnlineMode = false;
  countdownEl.classList.remove("visible");
  searchingEl.classList.remove("visible");
  friendMenuEl.classList.remove("visible");
  closeFriendNearby();
  friendCreateEl.classList.remove("visible");
  friendWaitingEl.classList.remove("visible");
  friendJoinEl.classList.remove("visible");
  gameEl.classList.remove("visible");
  headerEl.classList.remove("hidden");
  document.body.classList.remove("game-active");
  resultEl.classList.remove("visible");
  setupEl.classList.remove("hidden");
}

function generateFriendCode(){
  return String(Math.floor(100000 + Math.random() * 900000));
}

function connectFriendRoom(code, role){
  const myName = encodeURIComponent(normalizePlayerName(getPlayerName()));
  const myAvatar = encodeURIComponent(getPlayerAvatar());
  friendRole = role;
  const nearbyFlag = role === "host" && friendNearbyVisibleEl.checked ? 1 : 0;
  friendWs = new WebSocket(`${ONLINE_SERVER_URL}/friend/${code}?role=${role}&mode=${currentMode}&level=${currentLevel}&name=${myName}&avatar=${myAvatar}&title=${titleState.selected}&nearby=${nearbyFlag}`);
  friendWs.onmessage = (event) => {
    const msg = JSON.parse(event.data);
    if(msg.type === "matched"){
      friendWs = null;
      friendMatched = true;
      matchId = msg.matchId;
      myRole = msg.role;
      matchSize = msg.size;
      roomPlayers = msg.players.map(p => ({ ...p, score: 0 }));
      opponentName = roomPlayers[0].name;
      opponentAvatar = roomPlayers[0].avatar;
      opponentTitle = roomPlayers[0].title;
      showMatchIntro();
    } else if(msg.type === "roster"){
      renderFriendRoster(msg.players);
    } else if(msg.type === "full"){
      cancelFriend();
      showCustomAlert("この部屋は満員です（最大4人）");
    } else if(msg.type === "timeout"){
      cancelFriend();
      showCustomAlert("相手が見つかりませんでした");
    } else if(msg.type === "left"){
      cancelFriend();
      showCustomAlert("相手が退出しました");
    }
  };
  renderFriendRoster([]);
  friendWs.onerror = () => {
    const rematch = friendMatched;
    cancelFriend();
    if(rematch){
      showCustomAlert("相手が退出したか、部屋の有効期限が切れました");
    }else{
      showCustomAlert(role === "guest" ? "招待コードが見つかりませんでした" : "サーバーに接続できませんでした");
    }
  };
}

function renderFriendRoster(players){
  const html = players.length ? `<div>参加者 ${players.length} / 4人</div>` + players.map(p => `<div>${escapeHtml(p.name)}</div>`).join("") : "";
  document.getElementById("friend-roster").innerHTML = html;
  document.getElementById("friend-wait-roster").innerHTML = html;
  document.getElementById("friend-start-btn").disabled = players.length < 2;
}

document.getElementById("friend-start-btn").addEventListener("click", () => {
  primeKeyboard();
  if(friendWs && friendWs.readyState === WebSocket.OPEN) friendWs.send(JSON.stringify({ type: "start" }));
});

function startFriendCreate(){
  if(currentMode === "longtext") return;
  const code = generateFriendCode();
  friendCodeLabelEl.textContent = code;
  friendCode = code;
  friendMatched = false;
  friendMenuEl.classList.remove("visible");
  friendCreateEl.classList.add("visible");
  connectFriendRoom(code, "host");
}

function startFriendJoin(){
  if(currentMode === "longtext") return;
  const code = friendCodeInputEl.value.trim();
  if(!code){
    showCustomAlert("招待コードを入力してください");
    return;
  }
  if(!/^[0-9]+$/.test(code)){
    showCustomAlert("招待コードは数字のみ入力してください");
    return;
  }
  primeKeyboard();
  friendCode = code;
  friendMatched = false;
  friendJoinEl.classList.remove("visible");
  friendWaitingEl.classList.add("visible");
  connectFriendRoom(code, "guest");
}

function copyFriendCode(){
  const code = friendCodeLabelEl.textContent;
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(code);
  }
  showCustomAlert("コードをコピーしました");
}

function renderFriendNearby(rooms){
  if(rooms.length === 0){
    friendNearbyListEl.innerHTML = `<div class="ghost-empty">同じネットワークに部屋を作っている人はいません</div>`;
    return;
  }
  friendNearbyListEl.innerHTML = rooms.map(r => `<button class="ghost-row" data-friend-code="${escapeHtml(r.code)}">${avatarHtml(r.avatar || "", 28)}<span class="ghost-row-main"><span class="ghost-row-name">${escapeHtml(r.name || "GUEST")}</span><span class="friend-nearby-meta">参加受付中</span></span><span class="ghost-row-score">参加</span></button>`).join("");
}

async function refreshFriendNearby(){
  if(!friendNearbyEl.classList.contains("visible")){
    closeFriendNearby();
    return;
  }
  const requestId = ++friendNearbyRequestId;
  try{
    const res = await fetch(`${RANKING_API_URL}/friend-nearby`, { cache: "no-store" });
    if(!res.ok) throw new Error("failed");
    const data = await res.json();
    if(requestId !== friendNearbyRequestId || !friendNearbyEl.classList.contains("visible")) return;
    renderFriendNearby(Array.isArray(data.rooms) ? data.rooms : []);
  }catch(e){
    if(requestId !== friendNearbyRequestId || !friendNearbyEl.classList.contains("visible")) return;
    friendNearbyListEl.innerHTML = `<div class="ghost-empty">取得できませんでした。更新してもう一度お試しください</div>`;
  }
}

function openFriendNearby(){
  friendMenuEl.classList.remove("visible");
  friendNearbyEl.classList.add("visible");
  friendNearbyListEl.innerHTML = `<div class="ghost-empty">さがしています…</div>`;
  refreshFriendNearby();
  clearInterval(friendNearbyTimerId);
  friendNearbyTimerId = setInterval(refreshFriendNearby, 2000);
}

function closeFriendNearby(){
  clearInterval(friendNearbyTimerId);
  friendNearbyTimerId = null;
  friendNearbyRequestId++;
  friendNearbyEl.classList.remove("visible");
}

function joinNearbyRoom(code){
  if(currentMode === "longtext") return;
  if(!/^[0-9]{6}$/.test(code)) return;
  closeFriendNearby();
  primeKeyboard();
  friendCode = code;
  friendMatched = false;
  friendWaitingEl.classList.add("visible");
  connectFriendRoom(code, "guest");
}

function cancelFriend(){
  closeFriendNearby();
  leaveFriendRoom();
  releaseKeyboard();
  if(friendWs){ friendWs.close(); friendWs = null; }
  friendRole = null;
  friendCreateEl.classList.remove("visible");
  friendWaitingEl.classList.remove("visible");
  friendJoinEl.classList.remove("visible");
  setupEl.classList.remove("hidden");
}

document.getElementById("start-friend-btn").addEventListener("click", () => {
  setupEl.classList.add("hidden");
  friendMenuEl.classList.add("visible");
});
document.getElementById("friend-menu-back-btn").addEventListener("click", () => {
  friendMenuEl.classList.remove("visible");
  setupEl.classList.remove("hidden");
});
document.getElementById("friend-nearby-open-btn").addEventListener("click", openFriendNearby);
document.getElementById("friend-nearby-refresh-btn").addEventListener("click", () => {
  friendNearbyListEl.innerHTML = `<div class="ghost-empty">さがしています…</div>`;
  refreshFriendNearby();
});
document.getElementById("friend-nearby-back-btn").addEventListener("click", () => {
  closeFriendNearby();
  friendMenuEl.classList.add("visible");
});
friendNearbyListEl.addEventListener("click", (event) => {
  const row = event.target.closest("[data-friend-code]");
  if(!row) return;
  joinNearbyRoom(row.getAttribute("data-friend-code"));
});
document.getElementById("friend-create-btn").addEventListener("click", startFriendCreate);
document.getElementById("friend-create-cancel-btn").addEventListener("click", cancelFriend);
document.getElementById("friend-code-copy-btn").addEventListener("click", copyFriendCode);
document.getElementById("friend-join-open-btn").addEventListener("click", () => {
  friendMenuEl.classList.remove("visible");
  friendCodeInputEl.value = "";
  friendJoinEl.classList.add("visible");
  friendCodeInputEl.focus();
});
document.getElementById("friend-join-cancel-btn").addEventListener("click", () => {
  friendJoinEl.classList.remove("visible");
  setupEl.classList.remove("hidden");
});
document.getElementById("friend-join-submit-btn").addEventListener("click", startFriendJoin);
document.getElementById("friend-waiting-cancel-btn").addEventListener("click", cancelFriend);

const GHOST_GUEST_ID_KEY = "ghostGuestId";
const GHOST_REF_KEEP = 5;
const GHOST_DURATION_MS = 100000;
const GHOST_MIN_SUBMIT_MS = 90000;
const GHOST_MIN_WORDS = 3;
const GHOST_DECK_SIZE = 60;
const GHOST_KEY_CAP_MS = 2000;
const GHOST_RECOVER_CAP_MS = 3000;
const GHOST_FIRST_DEFAULT_MS = 450;
const GHOST_KEY_DEFAULT_MS = 220;
const GHOST_RECOVER_DEFAULT_MS = 500;
const GHOST_MIN_KEY_SAMPLES = 5;
const GHOST_AI_LEVELS = {
  easy: { label: "やさしい", avg: 320, miss: 0.07 },
  normal: { label: "ふつう", avg: 220, miss: 0.045 },
  hard: { label: "つよい", avg: 150, miss: 0.025 }
};
const GHOST_AI_FALLBACK = { near: "ai-near", strong: "ai-hard", top: "ai-hard", learned: "ai-near" };
const GHOST_ME_KEY_PREFIX = "myGhost:";
const GHOST_AI_AVG_MIN = 60;
const GHOST_AI_AVG_MAX = 700;
let ghostBusy = false;

function getGhostGuestId(){
  try{
    let id = localStorage.getItem(GHOST_GUEST_ID_KEY);
    if(!id || !/^[0-9a-f-]{16,40}$/i.test(id)){
      id = crypto.randomUUID();
      localStorage.setItem(GHOST_GUEST_ID_KEY, id);
    }
    return id;
  }catch(e){
    return "";
  }
}

function ghostAuthFields(){
  const fields = { mode: currentMode, level: currentLevel, name: normalizePlayerName(getPlayerName()) };
  if(isLoggedInNow()){
    fields.token = getSessionToken();
  }else{
    fields.gid = getGhostGuestId();
  }
  return fields;
}

function pushGhostRef(mode, level, words){
  try{
    const key = ghostStorageKey(`ghostRef:${mode}:${level}`);
    const list = JSON.parse(localStorage.getItem(key) || "[]");
    const next = (Array.isArray(list) ? list : []).concat(words).slice(-GHOST_REF_KEEP);
    localStorage.setItem(key, JSON.stringify(next));
  }catch(e){}
}

function getGhostTarget(){
  try{
    const list = JSON.parse(localStorage.getItem(ghostStorageKey(`ghostRef:${currentMode}:${currentLevel}`)) || "[]");
    if(!Array.isArray(list) || list.length === 0) return 0;
    return Math.round(list.reduce((a, b) => a + b, 0) / list.length);
  }catch(e){
    return 0;
  }
}

function formatGhostDate(ts){
  const d = new Date(Number(ts) + 9 * 60 * 60 * 1000);
  return `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(d.getUTCDate()).padStart(2, "0")}`;
}

function createGhostRec(){
  const now = performance.now();
  return { t0: now, lastAt: now, w: [], x: [], k: {}, p: {}, f: { n: 0, s: 0 }, r: { n: 0, s: 0 }, wordFirst: true, afterMiss: false };
}

function ghostRecWord(){
  const g = ghostRec;
  if(!g) return;
  g.w.push(Math.round(performance.now() - g.t0));
  g.wordFirst = true;
}

function ghostRecMiss(){
  const g = ghostRec;
  if(!g) return;
  g.x.push(Math.round(performance.now() - g.t0));
}

function ghostRecKey(expected, typed, missed){
  const g = ghostRec;
  if(!g) return;
  const now = performance.now();
  const gap = Math.max(0, Math.round(now - g.lastAt));
  g.lastAt = now;
  const afterMiss = g.afterMiss;
  g.afterMiss = false;
  if(afterMiss){
    g.r.n++;
    g.r.s += Math.min(gap, GHOST_RECOVER_CAP_MS);
  }
  if(missed){
    g.x.push(Math.round(now - g.t0));
    g.afterMiss = true;
  }
  if(!KEY_RE.test(expected)) return;
  const e = g.k[expected] || (g.k[expected] = { n: 0, m: 0, c: 0, s: 0, q: 0 });
  e.n++;
  if(missed){
    e.m++;
    if(KEY_RE.test(typed)){
      const pair = `${expected}>${typed}`;
      g.p[pair] = (g.p[pair] || 0) + 1;
    }
    return;
  }
  if(afterMiss){
    g.wordFirst = false;
    return;
  }
  const capped = Math.min(gap, GHOST_KEY_CAP_MS);
  if(g.wordFirst){
    g.f.n++;
    g.f.s += capped;
    g.wordFirst = false;
    return;
  }
  e.c++;
  e.s += capped;
  e.q += capped * capped;
}

function submitGhostRun(g){
  if(!g) return;
  if(performance.now() - g.t0 < GHOST_MIN_SUBMIT_MS) return;
  const w = g.w.filter(t => t <= GHOST_DURATION_MS);
  const x = g.x.filter(t => t <= GHOST_DURATION_MS);
  if(w.length < GHOST_MIN_WORDS) return;
  pushGhostRef(currentMode, currentLevel, w.length);
  saveMyGhost(currentMode, currentLevel, w, x);
  const body = Object.assign(ghostAuthFields(), {
    action: "submit",
    avatar: getPlayerAvatar(),
    title: titleState.selected,
    w,
    x,
    keys: g.k,
    pairs: g.p,
    first: g.f,
    recover: g.r
  });
  try{
    fetch(`${RANKING_API_URL}/ghost`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true
    }).catch(() => {});
  }catch(e){}
}

async function ghostPost(payload){
  const res = await fetch(`${RANKING_API_URL}/ghost`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign(ghostAuthFields(), payload))
  });
  if(!res.ok) throw new Error("ghost request failed");
  return res.json();
}

function gaussRandom(){
  let u = 0;
  let v = 0;
  while(u === 0) u = Math.random();
  while(v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function sampleMs(avg, sd, floor){
  return Math.max(floor, avg + gaussRandom() * sd);
}

function ghostRomanOf(word){
  let reading = word;
  if(currentMode === "katakana"){
    reading = katakanaToHiragana(word);
  }else if(currentMode === "sentence"){
    const map = sentenceReadingCache[currentLevel] || {};
    reading = map[word] || word;
  }
  const text = buildTypingText(reading);
  return text ? text.remainingRoman : "";
}

function buildGhostDeck(){
  const pool = wordListCache[`${currentMode}-${currentLevel}`] || [];
  if(pool.length === 0) return ["あいさつ"];
  const deck = [];
  for(let i = 0; i < GHOST_DECK_SIZE; i++){
    deck.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return deck;
}

function simulateGhostRun(profile, deck){
  const keys = profile.k || {};
  let totalMs = 0;
  let totalCount = 0;
  let totalPress = 0;
  let totalMiss = 0;
  Object.keys(keys).forEach(key => {
    totalMs += keys[key].s;
    totalCount += keys[key].c;
    totalPress += keys[key].n;
    totalMiss += keys[key].m;
  });
  const globalAvg = totalCount > 0 ? totalMs / totalCount : GHOST_KEY_DEFAULT_MS;
  const globalMiss = totalPress > 0 ? totalMiss / totalPress : 0.04;
  const first = profile.f && profile.f.n > 0 ? profile.f.s / profile.f.n : GHOST_FIRST_DEFAULT_MS;
  const recover = profile.r && profile.r.n > 0 ? profile.r.s / profile.r.n : GHOST_RECOVER_DEFAULT_MS;
  const w = [];
  const x = [];
  let t = 0;
  for(let i = 0; t < GHOST_DURATION_MS && i < 400; i++){
    const roman = ghostRomanOf(deck[i % deck.length]);
    if(!roman) continue;
    t += sampleMs(first, first * 0.3, 120);
    let finished = true;
    for(let c = 0; c < roman.length; c++){
      const stat = keys[roman[c]];
      const timed = Boolean(stat) && stat.c >= GHOST_MIN_KEY_SAMPLES;
      const avg = timed ? stat.s / stat.c : globalAvg;
      const variance = timed ? Math.max(0, stat.q / stat.c - avg * avg) : avg * avg * 0.12;
      const sd = Math.sqrt(variance);
      const missRate = stat && stat.n >= GHOST_MIN_KEY_SAMPLES ? stat.m / stat.n : globalMiss;
      for(let tries = 0; ; tries++){
        if(c > 0 && tries === 0) t += sampleMs(avg, sd, 40);
        if(tries < 3 && Math.random() < missRate){
          x.push(Math.round(t));
          t += sampleMs(recover, recover * 0.3, 120);
          continue;
        }
        break;
      }
      if(t > GHOST_DURATION_MS){
        finished = false;
        break;
      }
    }
    if(!finished) break;
    w.push(Math.round(t));
  }
  return { w, x };
}

function loadMyGhost(mode, level){
  try{
    const raw = localStorage.getItem(ghostStorageKey(`${GHOST_ME_KEY_PREFIX}${mode}:${level}`));
    if(!raw) return null;
    const d = JSON.parse(raw);
    if(!d || !Array.isArray(d.w) || !Array.isArray(d.x) || d.w.length === 0) return null;
    return d;
  }catch(e){
    return null;
  }
}

function saveMyGhost(mode, level, w, x){
  const old = loadMyGhost(mode, level);
  if(old && (old.w.length > w.length || (old.w.length === w.length && old.x.length <= x.length))) return;
  try{
    localStorage.setItem(ghostStorageKey(`${GHOST_ME_KEY_PREFIX}${mode}:${level}`), JSON.stringify({ w, x, ts: Date.now() }));
  }catch(e){}
}

function simulateAiRun(avg, missRate, deck){
  const first = avg * 2.2;
  const recover = avg * 2.6;
  const w = [];
  const x = [];
  let t = 0;
  for(let i = 0; t < GHOST_DURATION_MS && i < 400; i++){
    const roman = ghostRomanOf(deck[i % deck.length]);
    if(!roman) continue;
    t += sampleMs(first, first * 0.3, 120);
    let finished = true;
    for(let c = 0; c < roman.length; c++){
      for(let tries = 0; ; tries++){
        if(c > 0 && tries === 0) t += sampleMs(avg, avg * 0.3, 40);
        if(tries < 3 && Math.random() < missRate){
          x.push(Math.round(t));
          t += sampleMs(recover, recover * 0.3, 120);
          continue;
        }
        break;
      }
      if(t > GHOST_DURATION_MS){
        finished = false;
        break;
      }
    }
    if(!finished) break;
    w.push(Math.round(t));
  }
  return { w, x };
}

function calibrateAiAvg(target, missRate, deck){
  let lo = GHOST_AI_AVG_MIN;
  let hi = GHOST_AI_AVG_MAX;
  for(let i = 0; i < 9; i++){
    const mid = (lo + hi) / 2;
    let sum = 0;
    for(let n = 0; n < 3; n++) sum += simulateAiRun(mid, missRate, deck).w.length;
    if(sum / 3 > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

function buildAiGhost(aiKind, deck){
  const levelKey = aiKind.replace("ai-", "");
  const target = getGhostTarget();
  let preset = GHOST_AI_LEVELS[levelKey];
  let avg;
  let label;
  if(!preset){
    preset = GHOST_AI_LEVELS.normal;
    if(target >= GHOST_MIN_WORDS){
      avg = calibrateAiAvg(target, preset.miss, deck);
      label = "ちかい実力";
    }else{
      avg = preset.avg;
      label = preset.label;
    }
  }else{
    avg = preset.avg;
    label = preset.label;
  }
  const run = simulateAiRun(avg, preset.miss, deck);
  return {
    run,
    label,
    info: { name: "AI", avatar: "", title: "", ts: Date.now(), score: run.w.length, miss: run.x.length }
  };
}

function renderGhostIntroInfo(){
  const g = ghostMatch;
  if(!g) return "";
  const lines = [];
  if(g.ai){
    if(g.fallback) lines.push("ゴーストの記録がまだないため、AIゴーストで対戦します");
    lines.push(`<strong>AIゴースト</strong>：${escapeHtml(g.aiLabel)}`);
    return lines.map(line => `<div>${line}</div>`).join("");
  }
  if(g.me){
    lines.push(`<strong>自分のベスト</strong>：${formatGhostDate(g.info.ts)} の記録 ${g.info.score}もん`);
    return lines.map(line => `<div>${line}</div>`).join("");
  }
  if(g.learned){
    lines.push(`<strong>学習ゴースト</strong>：${escapeHtml(g.info.name)}さんのタイピングのくせを再現します`);
    if(g.profileUpdatedAt) lines.push(`学習データ ${formatGhostDate(g.profileUpdatedAt)} 時点`);
  }else{
    if(g.kind === "learned") lines.push("学習データがまだ少ないため、録画ゴーストで対戦します");
    lines.push(`<strong>${formatGhostDate(g.info.ts)}</strong> の記録：${g.info.score}もん`);
  }
  return lines.map(line => `<div>${line}</div>`).join("");
}

let ghostListRequestId = 0;
let ghostFilterTimerId = null;

function readGhostFilter(){
  const minRaw = Math.round(Number(ghostFilterMinEl.value));
  return {
    q: ghostFilterNameEl.value.trim().slice(0, 12),
    sort: ghostFilterSortEl.value === "new" ? "new" : "score",
    minScore: Number.isFinite(minRaw) && minRaw > 0 ? Math.min(minRaw, 1000) : 0
  };
}

function resetGhostFilter(){
  clearTimeout(ghostFilterTimerId);
  ghostFilterNameEl.value = "";
  ghostFilterSortEl.value = "score";
  ghostFilterMinEl.value = "";
}

function renderGhostList(list, filter){
  const filtered = Boolean(filter) && (filter.q !== "" || filter.minScore > 0 || filter.sort === "new");
  ghostListTitleEl.textContent = filtered ? "しぼりこみ結果" : "全国トップ10に挑戦";
  ghostListEl.classList.toggle("ghost-list-dated", Boolean(filter) && filter.sort === "new");
  if(!Array.isArray(list) || list.length === 0){
    ghostListEl.innerHTML = filtered
      ? `<div class="ghost-empty">条件に合うゴーストが見つかりません</div>`
      : `<div class="ghost-empty">まだゴーストがいません。AIゴーストで遊べます。ひとりで練習すると、あなたのプレイがゴーストとして残ります</div>`;
    return;
  }
  ghostListEl.innerHTML = list.map((e, i) => `<button class="ghost-row" data-ghost-id="${escapeHtml(e.id)}"><span class="ghost-row-rank">${i + 1}</span>${avatarHtml(e.avatar || "", 24)}<span class="ghost-row-main"><span class="ghost-row-name">${escapeHtml(e.name)}</span><span class="ghost-row-date">${formatGhostDate(e.ts)}</span></span><span class="ghost-row-score">${e.score}もん</span></button>`).join("");
}

async function loadGhostList(){
  if(!ghostMenuEl.classList.contains("visible")) return;
  const requestId = ++ghostListRequestId;
  const mode = currentMode;
  const level = currentLevel;
  const filter = readGhostFilter();
  try{
    const data = await ghostPost({ action: "list", q: filter.q, sort: filter.sort, minScore: filter.minScore });
    if(requestId !== ghostListRequestId || !ghostMenuEl.classList.contains("visible") || currentMode !== mode || currentLevel !== level) return;
    renderGhostList(data.top, filter);
  }catch(e){
    if(requestId === ghostListRequestId && ghostMenuEl.classList.contains("visible")){
      ghostListEl.innerHTML = `<div class="ghost-empty">ゴーストを読み込めませんでした</div>`;
    }
  }
}

function scheduleGhostListLoad(){
  clearTimeout(ghostFilterTimerId);
  ghostFilterTimerId = setTimeout(loadGhostList, 350);
}

async function openGhostMenu(){
  if(currentMode === "longtext") return;
  setupEl.classList.add("hidden");
  window.scrollTo(0, 0);
  ghostMenuEl.classList.remove("ghost-menu-busy");
  ghostMenuEl.classList.add("visible");
  ghostComboEl.textContent = `${modeLabels[currentMode] || ""}・${levelLabels[currentLevel] || ""}`;
  resetGhostFilter();
  ghostListTitleEl.textContent = "全国トップ10に挑戦";
  ghostListEl.classList.remove("ghost-list-dated");
  ghostListEl.innerHTML = `<div class="ghost-empty">読み込み中…</div>`;
  await loadGhostList();
}

function closeGhostMenu(){
  clearTimeout(ghostFilterTimerId);
  ghostMenuEl.classList.remove("visible", "ghost-menu-busy");
  setupEl.classList.remove("hidden");
}

async function startGhostChallenge(kind, id){
  if(ghostBusy) return;
  ghostBusy = true;
  ghostMenuEl.classList.add("ghost-menu-busy");
  primeKeyboard();
  try{
    await ensureWordList(currentMode, currentLevel);
    const isAi = kind.startsWith("ai-");
    const mine = kind === "me" ? loadMyGhost(currentMode, currentLevel) : null;
    if(kind === "me" && !mine){
      releaseKeyboard();
      showCustomAlert("まだ自分のゴーストがありません。ひとりで練習すると、自己ベストが記録されます。");
      return;
    }
    let data = null;
    if(!isAi && kind !== "me"){
      try{
        data = await ghostPost({ action: "pick", kind, id: id || "", target: getGhostTarget() });
      }catch(e){
        if(kind === "id") throw e;
      }
    }
    if(!ghostMenuEl.classList.contains("visible")){
      releaseKeyboard();
      return;
    }
    const deck = buildGhostDeck();
    if(data && data.ghost){
      const learned = kind === "learned" && Boolean(data.profile);
      const run = learned ? simulateGhostRun(data.profile, deck) : { w: data.ghost.w, x: data.ghost.x };
      ghostMatch = {
        kind,
        learned,
        run,
        deck,
        info: data.ghost,
        habit: data.habit || null,
        profileUpdatedAt: data.profile ? data.profile.updatedAt : 0
      };
    }else if(mine){
      ghostMatch = {
        kind,
        learned: false,
        me: true,
        run: { w: mine.w, x: mine.x },
        deck,
        info: { name: "ベストの自分", avatar: getPlayerAvatar(), title: "", ts: mine.ts, score: mine.w.length, miss: mine.x.length },
        habit: null,
        profileUpdatedAt: 0
      };
    }else if(kind === "id"){
      releaseKeyboard();
      showCustomAlert("このゴーストは見つかりませんでした。");
      return;
    }else{
      const ai = buildAiGhost(isAi ? kind : GHOST_AI_FALLBACK[kind] || "ai-near", deck);
      ghostMatch = {
        kind,
        learned: false,
        ai: true,
        fallback: !isAi,
        aiLabel: ai.label,
        run: ai.run,
        deck,
        info: ai.info,
        habit: null,
        profileUpdatedAt: 0
      };
    }
    friendRole = null;
    matchId = null;
    opponentName = ghostMatch.info.name || "GUEST";
    opponentAvatar = ghostMatch.info.avatar || "";
    opponentTitle = ghostMatch.info.title || "";
    ghostMenuEl.classList.remove("visible");
    window.scrollTo(0, 0);
    showMatchIntro();
  }catch(e){
    releaseKeyboard();
    showCustomAlert("ゴーストを読み込めませんでした。時間をおいて、もう一度お試しください。");
  }finally{
    ghostBusy = false;
    ghostMenuEl.classList.remove("ghost-menu-busy");
  }
}

function startGhostMatch(){
  matchSize = 2;
  if(!ghostMatch) return;
  onlineWordDeck = ghostMatch.deck;
  startOnlineCountdown();
}

function startGhostDriver(){
  clearInterval(ghostTimerId);
  const run = ghostMatch.run;
  const startedAt = performance.now();
  let wi = 0;
  let xi = 0;
  ghostTimerId = setInterval(() => {
    const elapsed = performance.now() - startedAt;
    let changed = false;
    while(wi < run.w.length && run.w[wi] <= elapsed){
      wi++;
      changed = true;
    }
    while(xi < run.x.length && run.x[xi] <= elapsed){
      xi++;
      changed = true;
    }
    if(changed){
      opponentScore = wi;
      ghostMiss = xi;
      updateOpponentHud();
    }
  }, 100);
}

function finishGhostMatch(){
  clearInterval(ghostTimerId);
  const run = ghostMatch.run;
  const ghostScore = run.w.filter(t => t <= GHOST_DURATION_MS).length;
  const ghostMissTotal = run.x.filter(t => t <= GHOST_DURATION_MS).length;
  let result = "draw";
  if(onlineScore > ghostScore) result = "win";
  else if(onlineScore < ghostScore) result = "lose";
  finishOnlineGame({
    you: { score: onlineScore, miss: onlineMiss },
    opponent: { score: ghostScore, miss: ghostMissTotal },
    result
  });
}

document.getElementById("start-ghost-btn").addEventListener("click", openGhostMenu);
ghostFilterNameEl.addEventListener("input", scheduleGhostListLoad);
ghostFilterMinEl.addEventListener("input", scheduleGhostListLoad);
ghostFilterSortEl.addEventListener("change", () => {
  clearTimeout(ghostFilterTimerId);
  loadGhostList();
});
ghostFilterNameEl.addEventListener("keydown", (e) => {
  if(e.key !== "Enter" || e.isComposing) return;
  e.preventDefault();
  clearTimeout(ghostFilterTimerId);
  ghostFilterNameEl.blur();
  loadGhostList();
});
document.getElementById("ghost-menu-back-btn").addEventListener("click", () => {
  if(ghostBusy) return;
  closeGhostMenu();
});
ghostMenuEl.addEventListener("click", (e) => {
  const kindBtn = e.target.closest("[data-ghost-kind]");
  if(kindBtn){
    startGhostChallenge(kindBtn.dataset.ghostKind, "");
    return;
  }
  const row = e.target.closest("[data-ghost-id]");
  if(row) startGhostChallenge("id", row.dataset.ghostId);
});

const matchIntroEl = document.getElementById("match-intro");
const matchIntroMeAvatarEl = document.getElementById("match-intro-me-avatar");
const matchIntroMeNameEl = document.getElementById("match-intro-me-name");
const matchIntroOppAvatarEl = document.getElementById("match-intro-opp-avatar");
const matchIntroOppNameEl = document.getElementById("match-intro-opp-name");
const matchIntroTimerEl = document.getElementById("match-intro-timer");
const MATCH_INTRO_SECONDS = 5;
const MATCH_CHAT_PRESETS = ["よろしく！", "がんばろう！", "負けないよ！", "手加減してね", "いい勝負にしよう！", "準備OK！"];
const MATCH_CHAT_COOLDOWN_MS = 900;
const MATCH_CHAT_BUBBLE_MS = 3500;
const matchChatEl = document.getElementById("match-chat");
const matchIntroMeBubbleEl = document.getElementById("match-intro-me-bubble");
const matchIntroOppBubbleEl = document.getElementById("match-intro-opp-bubble");
let matchIntroTimerId = null;
let matchReadyPending = false;
let matchChatLastAt = 0;
let matchBubbleTimers = { me: null, opp: null };

matchChatEl.innerHTML = MATCH_CHAT_PRESETS.map((text, i) => `<button type="button" class="match-chat-btn" data-chat-id="${i}">${escapeHtml(text)}</button>`).join("");

function showMatchBubble(side, id){
  const el = side === "me" ? matchIntroMeBubbleEl : matchIntroOppBubbleEl;
  const text = MATCH_CHAT_PRESETS[id];
  if(!text) return;
  el.textContent = text;
  el.classList.add("visible");
  clearTimeout(matchBubbleTimers[side]);
  matchBubbleTimers[side] = setTimeout(() => {
    el.classList.remove("visible");
  }, MATCH_CHAT_BUBBLE_MS);
}

function clearMatchBubbles(){
  for(const side of ["me", "opp"]){
    clearTimeout(matchBubbleTimers[side]);
    matchBubbleTimers[side] = null;
  }
  matchIntroMeBubbleEl.classList.remove("visible");
  matchIntroOppBubbleEl.classList.remove("visible");
  matchIntroMeBubbleEl.textContent = "";
  matchIntroOppBubbleEl.textContent = "";
}

matchChatEl.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-chat-id]");
  if(!btn || ghostMatch) return;
  if(!ws || ws.readyState !== WebSocket.OPEN) return;
  const now = Date.now();
  if(now - matchChatLastAt < MATCH_CHAT_COOLDOWN_MS) return;
  matchChatLastAt = now;
  const id = Number(btn.dataset.chatId);
  try{
    ws.send(JSON.stringify({ type: "chat", id }));
  }catch(err){
    return;
  }
  showMatchBubble("me", id);
});

const PICK_MODES = ["hiragana", "katakana", "sentence", "random"];
const PICK_LEVELS = ["beginner", "intermediate", "advanced", "random"];
const matchPickEl = document.getElementById("match-pick");
const matchPickListEl = document.getElementById("match-pick-list");
const matchPickFormEl = document.getElementById("match-pick-form");

function pickLabel(pick){
  const mode = modeLabels[pick.mode] || "ランダム";
  const level = levelLabels[pick.level] || "ランダム";
  return `${mode}・${level}`;
}

function renderPickOptions(){
  const html = (kind, list, labels) => list.map(v => `<button type="button" data-${kind}="${v}" class="${matchPick[kind] === v ? "active" : ""}">${labels[v] || "ランダム"}</button>`).join("");
  document.getElementById("match-pick-modes").innerHTML = html("mode", PICK_MODES, modeLabels);
  document.getElementById("match-pick-levels").innerHTML = html("level", PICK_LEVELS, levelLabels);
}

function matchMembers(){
  return [{ role: myRole, name: normalizePlayerName(getPlayerName()) || "GUEST" }].concat(roomPlayers).sort((a, b) => a.role.localeCompare(b.role));
}

function renderPickList(picks){
  matchPickListEl.innerHTML = matchMembers().map(p => `<div class="match-pick-row" data-role="${p.role}"><span>${escapeHtml(p.name)}${p.role === myRole ? "（あなた）" : ""}</span><span class="match-pick-value">${picks && picks[p.role] ? pickLabel(picks[p.role]) : "選択中"}</span></div>`).join("");
}

function sendMatchPick(){
  clearInterval(matchIntroTimerId);
  matchPickFormEl.classList.add("hidden");
  matchIntroTimerEl.textContent = "ほかの人の選択を待っています";
  if(ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "pick", ...matchPick }));
}

matchPickFormEl.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if(!btn) return;
  if(btn.id === "match-pick-btn"){
    primeKeyboard();
    sendMatchPick();
    return;
  }
  Object.assign(matchPick, btn.dataset);
  renderPickOptions();
});

function startMatchSelect(seconds){
  matchPick = { mode: PICK_MODES.includes(currentMode) ? currentMode : "hiragana", level: currentLevel };
  renderPickOptions();
  renderPickList(null);
  matchPickEl.classList.remove("hidden");
  matchPickFormEl.classList.remove("hidden");
  let left = seconds;
  const show = () => { matchIntroTimerEl.textContent = `モードと難易度を選んでください（残り${left}秒）`; };
  show();
  clearInterval(matchIntroTimerId);
  matchIntroTimerId = setInterval(() => {
    left--;
    if(left > 0) show();
    else sendMatchPick();
  }, 1000);
}

function showMatchDraw(msg){
  clearInterval(matchIntroTimerId);
  matchPickFormEl.classList.add("hidden");
  renderPickList(msg.picks);
  currentMode = msg.mode;
  currentLevel = msg.level;
  syncModeLevelUI();
  syncUrlHashSilently();
  prefetchWordList();
  matchIntroTimerEl.textContent = "抽選中…";
  const rows = Array.from(matchPickListEl.children);
  const target = Math.max(0, rows.findIndex(r => r.dataset.role === msg.chosen));
  const total = rows.length * 5 + target;
  let step = 0;
  const spin = () => {
    rows.forEach((r, i) => r.classList.toggle("lit", i === step % rows.length));
    if(step < total){
      step++;
      matchIntroTimerId = setTimeout(spin, 70 + 260 * Math.pow(step / total, 3));
      return;
    }
    rows[target].classList.add("won");
    matchIntroTimerEl.textContent = `${pickLabel(msg)} に決定！`;
    matchIntroTimerId = setTimeout(() => {
      cancelMatchIntro();
      sendMatchReady();
    }, 1500);
  };
  spin();
}

function cancelMatchIntro(){
  clearTimeout(matchIntroTimerId);
  matchPickEl.classList.add("hidden");
  clearInterval(matchIntroTimerId);
  matchIntroTimerId = null;
  matchIntroEl.classList.remove("visible");
  clearMatchBubbles();
}

function showMatchIntro(){
  searchingEl.classList.remove("visible");
  friendCreateEl.classList.remove("visible");
  friendWaitingEl.classList.remove("visible");
  matchIntroMeAvatarEl.innerHTML = avatarHtml(getPlayerAvatar(), 104);
  matchIntroMeNameEl.textContent = normalizePlayerName(getPlayerName()) || "GUEST";
  matchIntroOppAvatarEl.innerHTML = avatarHtml(opponentAvatar, 104);
  matchIntroOppNameEl.textContent = opponentName || "GUEST";
  matchIntroTitleEl.textContent = ghostMatch ? "ゴーストが現れた！" : "対戦相手が見つかりました";
  matchIntroGhostInfoEl.innerHTML = renderGhostIntroInfo();
  matchChatEl.classList.toggle("hidden", Boolean(ghostMatch));
  clearMatchBubbles();
  matchChatLastAt = 0;
  matchReadyPending = false;
  document.querySelector(".match-intro-row").classList.toggle("hidden", !ghostMatch && matchSize > 2);
  if(!ghostMatch) connectToMatch();
  prefetchWordList();
  setTitleTag(document.getElementById("match-intro-me-title"), titleState.selected);
  setTitleTag(document.getElementById("match-intro-opp-title"), opponentTitle);
  matchIntroEl.classList.add("visible");
  clearInterval(matchIntroTimerId);
  if(!ghostMatch){
    matchPickEl.classList.add("hidden");
    matchIntroTimerEl.textContent = "対戦の準備をしています…";
    return;
  }
  let left = MATCH_INTRO_SECONDS;
  matchIntroTimerEl.textContent = `${left}秒後に開始`;
  matchIntroTimerId = setInterval(() => {
    left--;
    if(left > 0){
      matchIntroTimerEl.textContent = `${left}秒後に開始`;
      return;
    }
    cancelMatchIntro();
    startGhostMatch();
  }, 1000);
}

function sendMatchReady(){
  matchReadyPending = true;
  if(ws && ws.readyState === WebSocket.OPEN){
    try{
      ws.send(JSON.stringify({ type: "ready" }));
    }catch(e){}
    matchReadyPending = false;
  }
}

function connectToMatch(){
  if(ws) ws.close();
  const socket = new WebSocket(`${ONLINE_SERVER_URL}/match/${matchId}?role=${myRole}&size=${matchSize}`);
  ws = socket;
  socket.onopen = () => {
    if(ws === socket && matchReadyPending) sendMatchReady();
  };
  socket.onmessage = (event) => {
    if(ws !== socket) return;
    let msg;
    try{ msg = JSON.parse(event.data); }catch(e){ return; }
    if(msg.type === "chat"){
      if(matchIntroEl.classList.contains("visible") && Number.isInteger(msg.id)){
        if(matchSize > 2){
          const value = matchPickListEl.querySelector(`[data-role="${msg.role}"] .match-pick-value`);
          if(value) value.textContent = MATCH_CHAT_PRESETS[msg.id] || "";
        }else{
          showMatchBubble("opp", msg.id);
        }
      }
    } else if(msg.type === "select"){
      startMatchSelect(msg.seconds);
    } else if(msg.type === "picked"){
      showMatchDraw(msg);
    } else if(msg.type === "playerLeft"){
      const gone = roomPlayers.find(p => p.role === msg.role);
      if(gone) gone.left = true;
      const row = matchPickListEl.querySelector(`[data-role="${msg.role}"] .match-pick-value`);
      if(row) row.textContent = "退出";
      if(gameEl.classList.contains("visible")) updateOpponentHud();
    } else if(msg.type === "start"){
      onlineWordDeck = msg.wordDeck;
      startOnlineCountdown();
    } else if(msg.type === "opponentProgress"){
      const player = roomPlayers.find(p => p.role === msg.role);
      if(player) player.score = msg.score;
      opponentScore = msg.score;
      updateOpponentHud();
    } else if(msg.type === "end"){
      finishOnlineGame(msg);
    } else if(msg.type === "opponentLeft"){
      if(matchIntroEl.classList.contains("visible") || !gameEl.classList.contains("visible") && !countdownEl.classList.contains("visible")){
        quitToTop();
        showCustomAlert("相手が退出しました");
        return;
      }
      finishOnlineGame({
        you:{score:onlineScore, miss:onlineMiss},
        opponent:{score:opponentScore, miss:0},
        result:"win",
        forfeit:true
      });
    }
  };
}

function startOnlineCountdown(){
  cancelMatchIntro();
  searchingEl.classList.remove("visible");
  countdownEl.classList.add("visible");
  let count = 3;
  countdownNumberEl.textContent = count;
  clearInterval(countdownTimerId);
  countdownTimerId = setInterval(() => {
    count--;
    if(count > 0){
      countdownNumberEl.textContent = count;
    } else {
      clearInterval(countdownTimerId);
      countdownEl.classList.remove("visible");
      beginOnlineMatch();
    }
  }, 1000);
}

async function beginOnlineMatch(){
  startPlayTracking();
  logPlay(currentMode, currentLevel, ghostMatch ? "ghost" : friendRole ? "friend" : "online", opponentName);
  isOnlineMode = true;
  onlineIndex = 0;
  onlineScore = 0;
  onlineMiss = 0;
  onlineChars = 0;
  opponentScore = 0;
  roomPlayers.forEach(p => { p.score = 0; });
  ghostMiss = 0;
  onlineTimeLeft = 100;
  gameEl.classList.add("visible");
  headerEl.classList.add("hidden");
  document.body.classList.add("game-active");
  opponentScoreLabelEl.classList.remove("hidden");
  endGameBtn.classList.add("hidden");
  const modeLabel = modeLabels[currentMode] || "ひらがな";
  levelLabelEl.textContent = `${modeLabel}・${levelLabels[currentLevel]}（${ghostMatch ? "ゴースト" : "オンライン"}）`;
  const myDisplayName = normalizePlayerName(getPlayerName()) || "GUEST";
  setHudLabel(scoreLabelEl, getPlayerAvatar(), `${myDisplayName} 0 もん`);
  timeLabelEl.textContent = `残り 100 秒`;
  timeLabelEl.classList.remove("time-warning");
  resetTimerFill();
  updateOpponentHud();
  if(currentMode === "sentence"){
    await ensureWordList(currentMode, currentLevel);
  }
  currentWord = onlineWordDeck[0];
  if(romajiDisplayEl){
    romajiDisplayEl.classList.remove("shake");
    romajiDisplayEl.scrollLeft = 0;
  }
  renderWord();
  inputEl.value = "";
  inputEl.classList.remove("shake");
  resetHintLabel();
  fitSpacerToViewport();
  focusTypingTarget();
  ghostRec = createGhostRec();
  if(ghostMatch) startGhostDriver();
  clearInterval(onlineTimerId);
  onlineTimerId = setInterval(() => {
    onlineTimeLeft--;
    timeLabelEl.textContent = `残り ${onlineTimeLeft} 秒`;
    timeLabelEl.classList.toggle("time-warning", onlineTimeLeft <= 10);
    timerFillEl.style.width = `${(onlineTimeLeft / 100) * 100}%`;
    if(onlineTimeLeft <= 0){
      clearInterval(onlineTimerId);
      if(ws && ws.readyState === WebSocket.OPEN){
        ws.send(JSON.stringify({type:"finished", score:onlineScore, miss:onlineMiss}));
      }else if(ghostMatch){
        finishGhostMatch();
      }
    }
  }, 1000);
}

function resetTimerFill(){
  timerFillEl.classList.add("no-transition");
  timerFillEl.style.width = "100%";
  void timerFillEl.offsetWidth;
  timerFillEl.classList.remove("no-transition");
}

function updateOpponentHud(){
  if(!ghostMatch && matchSize > 2){
    opponentScoreLabelEl.innerHTML = roomPlayers.map(p => `${avatarHtml(p.avatar, 22)}<span class="hud-text">${escapeHtml(`${p.name} ${p.left ? "退出" : `${p.score} もん`}`)}</span>`).join("");
    return;
  }
  const displayName = opponentName || "GUEST";
  setHudLabel(opponentScoreLabelEl, opponentAvatar, `${displayName} ${opponentScore} もん`);
}

function setHudLabel(el, avatar, text){
  el.innerHTML = `${avatarHtml(avatar, 22)}<span class="hud-text">${escapeHtml(text)}</span>`;
}

function handleOnlineSubmit(typed){
  if(typed !== currentWord){
    onlineMiss++;
    ghostRecMiss();
    hintLabelEl.textContent = "まだ違います";
    shakeInput();
    typeFx("miss");
    playSound(incorrectSoundEl);
    return;
  }
  typeFx("word");
  onlineScore++;
  ghostRecWord();
  onlineChars += currentWord.length;
  onlineIndex++;
  currentWord = onlineWordDeck[onlineIndex % onlineWordDeck.length];
  const myDisplayName = normalizePlayerName(getPlayerName()) || "GUEST";
  setHudLabel(scoreLabelEl, getPlayerAvatar(), `${myDisplayName} ${onlineScore} もん`);
  renderWord();
  inputEl.value = "";
  inputEl.classList.remove("shake");
  resetHintLabel();
  fitSpacerToViewport();
  playSound(correctSoundEl);
  if(ws && ws.readyState === WebSocket.OPEN){
    ws.send(JSON.stringify({type:"progress", score:onlineScore, index:onlineIndex}));
  }
}

function finishOnlineGame(msg){
  const recorded = ghostRec;
  ghostRec = null;
  const wasGhost = Boolean(ghostMatch);
  const ghostKindInfo = ghostMatch ? { ai: Boolean(ghostMatch.ai), learned: Boolean(ghostMatch.learned), win: msg.result === "win", close: Math.abs(msg.you.score - msg.opponent.score) <= 2 } : null;
  clearInterval(ghostTimerId);
  if(!msg.forfeit) submitGhostRun(recorded);
  const playKeys = takePlayKeyDelta();
  if(!msg.forfeit) commitKeyStats(playKeys);
  hideTitleDrop();
  releaseKeyboard();
  clearInterval(onlineTimerId);
  clearInterval(countdownTimerId);
  countdownEl.classList.remove("visible");
  isOnlineMode = false;
  gameEl.classList.remove("visible");
  headerEl.classList.remove("hidden");
  document.body.classList.remove("game-active");
  opponentScoreLabelEl.classList.add("hidden");
  endGameBtn.classList.remove("hidden");
  resultEl.classList.remove("longtext-result");
  resultEl.classList.add("visible");
  setFriendRematchUi(!!(friendRole && friendCode));
  const you = msg.you;
  const opponent = msg.opponent;
  const attempts = you.score + you.miss;
  const accuracy = attempts === 0 ? 0 : Math.round((you.score / attempts) * 100);
  const speed = Math.round((onlineChars / 100) * 60);
  let resultLabel = "ひきわけ";
  if(msg.result === "win") resultLabel = msg.forfeit ? "不戦勝" : "しょうり";
  else if(msg.result === "lose") resultLabel = "はいせん";
  const multi = !wasGhost && matchSize > 2 && msg.players;
  if(multi) resultLabel = `${1 + msg.players.filter(p => !p.left && p.score > you.score).length}位`;
  resultScoreEl.textContent = resultLabel;
  const modeLabel = modeLabels[currentMode] || "ひらがな";
  const myDisplayName = normalizePlayerName(getPlayerName()) || "GUEST";
  const oppDisplayName = opponentName || "GUEST";
  resultSubEl.innerHTML = `${escapeHtml(`${modeLabel}・${levelLabels[currentLevel]}（${wasGhost ? "ゴースト" : "オンライン"}）/`)} ${avatarHtml(getPlayerAvatar(), 18, "inline")}${escapeHtml(`${myDisplayName} ${you.score}もん`)}・${avatarHtml(opponentAvatar, 18, "inline")}${escapeHtml(`${oppDisplayName} ${opponent.score}もん`)}`;
  if(multi){
    const names = new Map(matchMembers().map(p => [p.role, p.name]));
    resultSubEl.textContent = `${modeLabel}・${levelLabels[currentLevel]} / ` + msg.players.slice().sort((a, b) => b.score - a.score).map(p => `${names.get(p.role) || "GUEST"} ${p.left ? "退出" : `${p.score}もん`}`).join("・");
    const best = roomPlayers.find(p => p.role === msg.opponent.role);
    if(best) opponentName = best.name;
  }
  updateResultShareLinks(`シンプルタイピングの${wasGhost ? "ゴースト対戦" : "オンライン対戦"}で${resultLabel}でした！（${you.score}もん せいかい）`);
  statAccuracyEl.textContent = `${accuracy}%`;
  statSpeedEl.textContent = speed;
  statMissEl.textContent = you.miss;
  renderResultKeyMiss(playKeys);
  if(!msg.forfeit){
    const battle = wasGhost ? null : { friend: !!(friendRole && friendCode), close: Math.abs(you.score - opponent.score) <= 2, win: msg.result === "win" };
    rollTitleDrop({ mode: currentMode, level: currentLevel, accuracy, speed, miss: you.miss, chars: onlineChars, battle, ghost: ghostKindInfo });
    const recordBase = you.score * 100 + speed * 2;
    const recordScore = Math.max(0, Math.round(recordBase - Math.min(you.miss * 30, recordBase * 0.5)));
    recordPlayResult(currentMode, currentLevel, accuracy, speed, you.miss, recordScore, {
      matchType: wasGhost ? "ghost" : (friendRole && friendCode) ? "friend" : "online",
      result: msg.result === "win" || msg.result === "lose" ? msg.result : "draw",
      opponent: normalizePlayerName(opponentName || "")
    }).catch(() => {});
  }
  if(ws){ ws.close(); ws = null; }
  opponentName = "";
  opponentAvatar = "";
  opponentTitle = "";
  ghostMatch = null;
}

function pickWord(){
  const pool = wordListCache[`${currentMode}-${currentLevel}`] || [];
  let candidates = pool.filter(w => !usedWords.includes(w));
  if(candidates.length === 0){
    usedWords = [];
    candidates = pool;
  }
  const word = candidates[Math.floor(Math.random() * candidates.length)];
  usedWords.push(word);
  return word;
}

function renderSentenceReading(){
  if(!sentenceReadingDisplayEl) return;
  wordDisplayEl.classList.toggle("no-furigana", !showHiragana);
  if(currentMode !== "sentence" || !showHiragana){
    sentenceReadingDisplayEl.classList.remove("visible");
    sentenceReadingDisplayEl.innerHTML = "";
    return;
  }
  const reading = getCurrentWordReading();
  sentenceReadingDisplayEl.classList.add("visible");
  sentenceReadingDisplayEl.innerHTML = [...reading].map(c => `<span class="sentence-reading-char">${c}</span>`).join("");
}

function renderWord(){
  const isLongtext = currentMode === "longtext";
  wordDisplayEl.classList.toggle("longtext", isLongtext);
  if(isLongtext){
    renderLongtextWord();
  }else{
    wordDisplayEl.innerHTML = currentWord.split("").map(c => `<span class="char">${c}</span>`).join("");
  }
  renderSentenceReading();
  fitWordDisplayFontSize();
  if(inputMode === "realtime"){
    setupRealtimeWord();
  }
  updateSentenceProgressHighlight();
}

function resetHintLabel(){
  if(currentMode === "longtext" && longtextExamRun && inputMode === "textbox"){
    hintLabelEl.textContent = "止まらずに入力。採点は終了後です";
    return;
  }
  if(inputMode === "realtime"){
    hintLabelEl.textContent = IS_TOUCH_DEVICE ? "英字キーボードでローマ字入力" : "ローマ字でタイピングしよう";
  } else {
    hintLabelEl.textContent = IS_TOUCH_DEVICE ? "「決定」ボタンで確定" : "Enterで確定";
  }
}

function updateInputModeUI(){
  const isRealtime = inputMode === "realtime";
  if(inputRowEl) inputRowEl.classList.toggle("hidden", isRealtime);
  if(romajiDisplayEl) romajiDisplayEl.classList.toggle("hidden", !isRealtime || !showRomaji);
  if(inputMode !== "realtime"){
    typingText = null;
  }
  resetHintLabel();
  updateSentenceProgressHighlight();
}

let showRomaji = localStorage.getItem(SHOW_ROMAJI_KEY) !== "false";
let showHiragana = localStorage.getItem(SHOW_HIRAGANA_KEY) !== "false";
let romajiUppercase = localStorage.getItem(ROMAJI_UPPERCASE_KEY) === "true";
let showKeyboard = localStorage.getItem(SHOW_KEYBOARD_KEY) !== "false";

const showRomajiCheckEl = document.getElementById("show-romaji-check");
const showHiraganaCheckEl = document.getElementById("show-hiragana-check");
const romajiUppercaseCheckEl = document.getElementById("romaji-uppercase-check");
const showKeyboardCheckEl = document.getElementById("show-keyboard-check");
const keyboardGuideEl = document.getElementById("keyboard-guide");

function applyRomajiUppercaseUI(){
  if(romajiDisplayEl) romajiDisplayEl.classList.toggle("uppercase", romajiUppercase);
}

function applyKeyboardUI(){
  if(!keyboardGuideEl) return;
  const visible = inputMode === "realtime" && showKeyboard && !IS_TOUCH_DEVICE;
  keyboardGuideEl.classList.toggle("visible", visible);
  showNextKey();
}

function highlightKeyboardKey(key, isMiss){
  if(!keyboardGuideEl || !keyboardGuideEl.classList.contains("visible")) return;
  keyboardGuideEl.querySelectorAll(".kb-key").forEach(el => el.classList.remove("active", "miss"));
  if(!key) return;
  const upper = key.toUpperCase();
  const stateClass = isMiss ? "miss" : "active";
  keyboardGuideEl.querySelectorAll(".kb-key").forEach(el => {
    if(el.textContent.trim() === upper) el.classList.add(stateClass);
  });
}

function showNextKey(){
  if(!keyboardGuideEl || !keyboardGuideEl.classList.contains("visible")) return;
  keyboardGuideEl.querySelectorAll(".kb-key").forEach(el => el.classList.remove("next"));
  if(!typingText || !typingText.remainingRoman) return;
  const next = typingText.remainingRoman[0].toUpperCase();
  keyboardGuideEl.querySelectorAll(".kb-key").forEach(el => {
    if(el.textContent.trim() === next) el.classList.add("next");
  });
}

function refreshDisplaySettingCheckboxes(){
  if(showRomajiCheckEl) showRomajiCheckEl.checked = showRomaji;
  if(showHiraganaCheckEl) showHiraganaCheckEl.checked = showHiragana;
  if(romajiUppercaseCheckEl) romajiUppercaseCheckEl.checked = romajiUppercase;
  if(showKeyboardCheckEl) showKeyboardCheckEl.checked = showKeyboard;
}

function applyDisplaySettings(settings){
  showRomaji = settings && settings.showRomaji !== undefined ? settings.showRomaji !== false : true;
  showHiragana = settings && settings.showHiragana !== undefined ? settings.showHiragana !== false : true;
  romajiUppercase = settings && settings.romajiUppercase === true;
  showKeyboard = settings && settings.showKeyboard !== undefined ? settings.showKeyboard !== false : true;
  refreshDisplaySettingCheckboxes();
  updateInputModeUI();
  renderSentenceReading();
  applyRomajiUppercaseUI();
  applyKeyboardUI();
}

function getGuestDisplaySettings(){
  return {
    showRomaji: localStorage.getItem(SHOW_ROMAJI_KEY) !== "false",
    showHiragana: localStorage.getItem(SHOW_HIRAGANA_KEY) !== "false",
    romajiUppercase: localStorage.getItem(ROMAJI_UPPERCASE_KEY) === "true",
    showKeyboard: localStorage.getItem(SHOW_KEYBOARD_KEY) !== "false"
  };
}

function saveGuestDisplaySettings(){
  localStorage.setItem(SHOW_ROMAJI_KEY, String(showRomaji));
  localStorage.setItem(SHOW_HIRAGANA_KEY, String(showHiragana));
  localStorage.setItem(ROMAJI_UPPERCASE_KEY, String(romajiUppercase));
  localStorage.setItem(SHOW_KEYBOARD_KEY, String(showKeyboard));
}

function handleDisplaySettingChange(){
  const isLoggedIn = !logoutBtnEl.classList.contains("hidden");
  if(isLoggedIn){
    const token = getSessionToken();
    fetch(`${RANKING_API_URL}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "setDisplaySettings", token, showRomaji, showHiragana, romajiUppercase, showKeyboard })
    }).catch(() => {});
  } else {
    saveGuestDisplaySettings();
  }
}

if(showRomajiCheckEl){
  showRomajiCheckEl.addEventListener("change", () => {
    showRomaji = showRomajiCheckEl.checked;
    updateInputModeUI();
    handleDisplaySettingChange();
  });
}

if(showHiraganaCheckEl){
  showHiraganaCheckEl.addEventListener("change", () => {
    showHiragana = showHiraganaCheckEl.checked;
    renderSentenceReading();
    handleDisplaySettingChange();
  });
}

if(romajiUppercaseCheckEl){
  romajiUppercaseCheckEl.addEventListener("change", () => {
    romajiUppercase = romajiUppercaseCheckEl.checked;
    applyRomajiUppercaseUI();
    handleDisplaySettingChange();
  });
}

if(showKeyboardCheckEl){
  showKeyboardCheckEl.addEventListener("change", () => {
    showKeyboard = showKeyboardCheckEl.checked;
    applyKeyboardUI();
    handleDisplaySettingChange();
  });
}

refreshDisplaySettingCheckboxes();
applyRomajiUppercaseUI();
applyKeyboardUI();

const showRomajiLabelEl = document.getElementById("show-romaji-label");
const romajiUppercaseLabelEl = document.getElementById("romaji-uppercase-label");
const showKeyboardLabelEl = document.getElementById("show-keyboard-label");

let preferredInputMode = "realtime";
var inputUiReady = false;

function applyInputMode(mode){
  preferredInputMode = mode === "textbox" ? "textbox" : "realtime";
  inputMode = currentMode === "longtext" ? "textbox" : preferredInputMode;
  document.querySelectorAll(".input-mode-btn").forEach(b => {
    b.classList.toggle("active", b.dataset.inputMode === inputMode);
  });
  const isRealtime = inputMode === "realtime";
  if(showRomajiLabelEl) showRomajiLabelEl.classList.toggle("hidden", !isRealtime);
  if(romajiUppercaseLabelEl) romajiUppercaseLabelEl.classList.toggle("hidden", !isRealtime);
  if(showKeyboardLabelEl) showKeyboardLabelEl.classList.toggle("hidden", !isRealtime || IS_TOUCH_DEVICE);
  updateInputModeUI();
  applyKeyboardUI();
  if(inputMode === "realtime" && gameEl.classList.contains("visible")){
    setupRealtimeWord();
  }
}

document.querySelectorAll(".input-mode-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    if(currentMode === "longtext") return;
    const selectedMode = btn.dataset.inputMode;
    applyInputMode(selectedMode);
    const isLoggedIn = !logoutBtnEl.classList.contains("hidden");
    if(isLoggedIn){
      const token = getSessionToken();
      fetch(`${RANKING_API_URL}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setInputMode", token, inputMode: selectedMode })
      }).catch(() => {});
    } else {
      localStorage.setItem(GUEST_INPUT_MODE_KEY, selectedMode);
    }
  });
});

applyInputMode(localStorage.getItem(GUEST_INPUT_MODE_KEY) || "realtime");
inputUiReady = true;

function buildTypingText(reading){
  try{
    return new TypingText(reading);
  }catch(e){}
  try{
    const sanitized = [...reading].filter(c => /[ぁ-んー]/.test(c)).join("");
    if(sanitized) return new TypingText(sanitized);
  }catch(e){}
  return null;
}

function setupRealtimeWord(){
  const reading = getCurrentWordReading();
  if(romajiDisplayEl){
    romajiDisplayEl.classList.remove("shake");
    romajiDisplayEl.scrollLeft = 0;
  }
  typingText = buildTypingText(reading);
  renderRomajiDisplay();
  fitRomajiDisplayFontSize();
  showNextKey();
}

function renderRomajiDisplay(){
  if(!romajiDisplayEl) return;
  if(!typingText){
    romajiDisplayEl.innerHTML = "";
    showNextKey();
    return;
  }
  const doneHtml = `<span class="rchar done">${typingText.completedRoman}</span>`;
  const restHtml = `<span class="rchar current">${typingText.remainingRoman}</span>`;
  romajiDisplayEl.innerHTML = doneHtml + restHtml;
  scrollRomajiDisplayToTypedPosition();
  showNextKey();
}

function fitRomajiDisplayFontSize(){
  if(!romajiDisplayEl) return;
  const baseSize = 26;
  const minSize = 15;
  const maxScrollableWidth = romajiDisplayEl.clientWidth * 2.2;
  let size = baseSize;
  romajiDisplayEl.style.fontSize = `${size}px`;
  while(romajiDisplayEl.scrollWidth > maxScrollableWidth && size > minSize){
    size -= 1;
    romajiDisplayEl.style.fontSize = `${size}px`;
  }
  romajiDisplayEl.classList.toggle("centered", romajiDisplayEl.scrollWidth <= romajiDisplayEl.clientWidth);
}

function scrollRomajiDisplayToTypedPosition(){
  if(!romajiDisplayEl || romajiDisplayEl.classList.contains("hidden")) return;
  const doneEl = romajiDisplayEl.querySelector(".rchar.done");
  if(!doneEl) return;
  const typedPosition = doneEl.offsetLeft + doneEl.offsetWidth;
  const targetScrollLeft = typedPosition - romajiDisplayEl.clientWidth * 0.4;
  const maxScrollLeft = Math.max(0, romajiDisplayEl.scrollWidth - romajiDisplayEl.clientWidth);
  romajiDisplayEl.scrollLeft = Math.min(maxScrollLeft, Math.max(0, targetScrollLeft));
}

function getRealtimeCompletedKanaCount(){
  if(!typingText || currentMode !== "sentence") return 0;
  const reading = getCurrentWordReading();
  const remainingRoman = typingText.remainingRoman;
  if(!remainingRoman) return [...reading].length;

  const chars = [...reading];
  for(let i = 0; i <= chars.length; i++){
    const suffix = chars.slice(i).join("");
    try{
      const suffixTypingText = new TypingText(suffix);
      if(suffixTypingText.remainingRoman === remainingRoman){
        return i;
      }
    }catch(e){
      break;
    }
  }
  return 0;
}

function updateSentenceProgressHighlight(){
  if(!sentenceReadingDisplayEl) return;
  const readingChars = sentenceReadingDisplayEl.querySelectorAll(".sentence-reading-char");
  readingChars.forEach(el => el.classList.remove("done"));
}

function shakeRomaji(){
  if(!romajiDisplayEl) return;
  romajiDisplayEl.classList.remove("shake");
  void romajiDisplayEl.offsetWidth;
  romajiDisplayEl.classList.add("shake");
}

function completeRealtimeWord(){
  if(isOnlineMode){
    handleOnlineSubmit(currentWord);
    return;
  }
  score++;
  ghostRecWord();
  totalCharsTyped += currentWord.length;
  scoreLabelEl.textContent = `せいかい ${score} もん`;
  playSound(correctSoundEl);
  nextWord();
}

const fxLayerEl = (() => {
  const el = document.createElement("div");
  el.id = "fx-layer";
  el.setAttribute("aria-hidden", "true");
  document.body.appendChild(el);
  return el;
})();
const fxReduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

function fxAnchorPoint(kind){
  const romajiVisible = romajiDisplayEl && !romajiDisplayEl.classList.contains("hidden") && romajiDisplayEl.offsetParent !== null;
  if(kind !== "word" && romajiVisible){
    const box = romajiDisplayEl.getBoundingClientRect();
    const done = romajiDisplayEl.querySelector(".rchar.done");
    const cur = romajiDisplayEl.querySelector(".rchar.current");
    const ref = kind === "miss" ? cur : done;
    if(ref && ref.textContent){
      const r = ref.getBoundingClientRect();
      const x = kind === "miss" ? r.left : r.right;
      return { x: Math.min(Math.max(x, box.left + 4), box.right - 4), y: box.top + box.height / 2 };
    }
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  }
  const wbox = wordDisplayEl.getBoundingClientRect();
  return { x: wbox.left + wbox.width / 2, y: wbox.top + wbox.height / 2 };
}

function fxBurst(x, y, count, spread, life, cls, lift){
  for(let i = 0; i < count; i++){
    const p = document.createElement("span");
    p.className = "fx-p " + cls;
    fxLayerEl.appendChild(p);
    const angle = Math.random() * Math.PI * 2;
    const dist = spread * (0.45 + Math.random() * 0.75);
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - lift;
    const rot = (Math.random() - 0.5) * 360;
    const dur = life * (0.75 + Math.random() * 0.5);
    const anim = p.animate([
      { transform: `translate(${x}px,${y}px) scale(1) rotate(0deg)`, opacity: 1 },
      { transform: `translate(${x + dx}px,${y + dy + 14}px) scale(0.2) rotate(${rot}deg)`, opacity: 0 }
    ], { duration: dur, easing: "cubic-bezier(0.15,0.7,0.3,1)", fill: "forwards" });
    anim.onfinish = () => p.remove();
  }
}

function fxRing(x, y, size, life, cls){
  const ring = document.createElement("span");
  ring.className = "fx-ring" + (cls ? " " + cls : "");
  fxLayerEl.appendChild(ring);
  const anim = ring.animate([
    { transform: `translate(${x}px,${y}px) scale(0.4)`, opacity: 0.9 },
    { transform: `translate(${x}px,${y}px) scale(${size / 24})`, opacity: 0 }
  ], { duration: life, easing: "ease-out", fill: "forwards" });
  anim.onfinish = () => ring.remove();
}

function typeFx(kind){
  if(fxReduceMotion.matches) return;
  if(!gameEl.classList.contains("visible")) return;
  if(fxLayerEl.childElementCount > 80) return;
  const pt = fxAnchorPoint(kind);
  if(kind === "key"){
    fxBurst(pt.x, pt.y, 5, 34, 420, "", 10);
  }else if(kind === "word"){
    fxRing(pt.x, pt.y, 150, 520, "");
    fxBurst(pt.x, pt.y, 16, 120, 650, "star", 20);
    fxBurst(pt.x, pt.y, 8, 70, 500, "", 10);
  }else{
    fxRing(pt.x, pt.y, 54, 300, "miss");
    fxBurst(pt.x, pt.y, 6, 30, 360, "miss", 0);
  }
}

function handleRealtimeKey(key){
  if(!typingText){
    setupRealtimeWord();
    if(!typingText) return "unmatch";
  }
  let result;
  let expectedKey = "";
  try{
    expectedKey = typingText.remainingRoman ? typingText.remainingRoman[0] : "";
    result = typingText.inputKey(key);
  }catch(e){
    return "unmatch";
  }
  recordKeyPress(expectedKey, key, result === "unmatch");
  ghostRecKey(expectedKey, key, result === "unmatch");

  if(result === "unmatch"){
    if(isOnlineMode) onlineMiss++;
    else missCount++;
    hintLabelEl.textContent = "ちがうキーです";
    shakeRomaji();
    typeFx("miss");
    playSound(incorrectSoundEl);
    if(IS_TOUCH_DEVICE && navigator.vibrate) navigator.vibrate(25);
    return result;
  }

  playSound(keySoundEl);
  resetHintLabel();
  renderRomajiDisplay();
  updateSentenceProgressHighlight();

  if(result === "complete"){
    typeFx("word");
    completeRealtimeWord();
  }else{
    typeFx("key");
  }
  return result;
}

document.addEventListener("keydown", (e) => {
  if(inputMode !== "realtime") return;
  if(!gameEl.classList.contains("visible")) return;
  if(e.metaKey || e.ctrlKey || e.altKey) return;
  if(e.key.length !== 1 || !/^[a-zA-Z\-]$/.test(e.key)) return;
  e.preventDefault();
  const result = handleRealtimeKey(e.key.toLowerCase());
  highlightKeyboardKey(e.key, result === "unmatch");
});

document.addEventListener("keyup", (e) => {
  if(inputMode !== "realtime") return;
  if(!gameEl.classList.contains("visible")) return;
  highlightKeyboardKey(null);
});

function fitWordDisplayFontSize(){
  if(currentMode === "longtext"){
    wordDisplayEl.style.fontSize = "";
    return;
  }
  if(IS_TOUCH_DEVICE){
    wordDisplayEl.style.fontSize = "";
    return;
  }
  const baseSize = parseFloat(getComputedStyle(wordDisplayEl).fontSize);
  const minSize = 12;
  let size = baseSize;
  wordDisplayEl.style.fontSize = "";
  while(wordDisplayEl.scrollWidth > wordDisplayEl.clientWidth && size > minSize){
    size -= 1;
    wordDisplayEl.style.fontSize = `${size}px`;
  }
}

function updateProgressHighlight(typed){
  const chars = wordDisplayEl.querySelectorAll(".char");
  chars.forEach(el => el.classList.remove("done", "wrong", "current"));

  if(inputMode !== "textbox") return;

  const isLongtext = currentMode === "longtext";
  if(isLongtext && longtextExamRun){
    if(!examRefCache){
      examRefCache = { idx: [], ch: [] };
      chars.forEach((el, i) => {
        if(!isExamBlankChar(el)){
          examRefCache.idx.push(i);
          examRefCache.ch.push(el.textContent);
        }
      });
    }
    const prog = alignExamProgress([...typed.replace(/\s/g, "")], examRefCache.ch);
    const wrongSet = new Set(prog.wrong.map(w => examRefCache.idx[w]));
    const idx = prog.p < examRefCache.idx.length ? examRefCache.idx[prog.p] : chars.length;
    for(let i = 0; i < idx; i++) chars[i].classList.add(wrongSet.has(i) ? "wrong" : "done");
    if(idx < chars.length) chars[idx].classList.add("current");
    examCursorIndex = idx;
    longtextInputEl.setAttribute("enterkeyhint", "enter");
    if(currentWord.length - idx < LONGTEXT_EXAM_MARGIN_CHARS){
      extendExamText();
      return;
    }
    scrollLongtextToCursor();
    return;
  }
  let stillCorrect = true;
  chars.forEach((el, i) => {
    if(stillCorrect && i < typed.length && typed[i] === currentWord[i]){
      el.classList.add("done");
    }else{
      if(isLongtext && stillCorrect){
        if(i < typed.length) el.classList.add("wrong");
        else if(i === typed.length) el.classList.add("current");
      }
      stillCorrect = false;
    }
  });
  if(isLongtext){
    longtextInputEl.setAttribute("enterkeyhint", isLongtextNewlineExpected(typed) ? "enter" : "done");
    scrollLongtextToCursor();
  }
}

function nextWord(){
  const examLongtext = currentMode === "longtext" && longtextExamRun;
  if(examLongtext){
    currentLongtextSegments = [];
    appendExamPassages(LONGTEXT_EXAM_INITIAL_CHARS);
  }else{
    const picked = pickWord();
    if(currentMode === "longtext"){
      currentLongtextSegments = insertLongtextBreaks(parseRubyText(picked));
      currentWord = currentLongtextSegments.map(seg => seg.base).join("");
    }else{
      currentWord = picked;
    }
  }
  renderWord();
  inputEl.value = "";
  inputEl.classList.remove("shake");
  resetHintLabel();
  fitSpacerToViewport();
  if(examLongtext) updateProgressHighlight("");
}

async function startGame(){
  startPlayTracking();
  const runId = ++soloRunId;
  primeKeyboard();
  const isLongtext = currentMode === "longtext";
  logPlay(currentMode, currentLevel, "solo", "");
  showAppLoadingOverlay();
  if(isLongtext){
    try{
      const list = await fetchWordList(currentMode, currentLevel);
      if(!Array.isArray(list) || list.length === 0) throw new Error("empty list");
    }catch(e){
      hideAppLoadingOverlay();
      releaseKeyboard();
      if(runId === soloRunId) showCustomAlert("長文データを読み込めませんでした。時間をおいて、もう一度お試しください。");
      return;
    }
  }else{
    await ensureWordList(currentMode, currentLevel);
  }
  hideAppLoadingOverlay();
  if(runId !== soloRunId) return;
  setupEl.classList.add("hidden");
  resultEl.classList.remove("visible");
  const countdownCompleted = await runSoloCountdown();
  if(!countdownCompleted || runId !== soloRunId) return;
  if(isLongtext) enterLongtextGame();
  gameEl.classList.add("visible");
  headerEl.classList.add("hidden");
  document.body.classList.add("game-active");
  endGameBtn.classList.remove("hidden");
  fitSpacerToViewport();
  const modeLabel = modeLabels[currentMode] || "ひらがな";
  levelLabelEl.textContent = `${modeLabel}・${levelLabels[currentLevel]}`;
  score = 0;
  missCount = 0;
  totalCharsTyped = 0;
  timeLeft = 100;
  usedWords = [];
  ghostRec = isLongtext ? null : createGhostRec();
  if(romajiDisplayEl){
    romajiDisplayEl.classList.remove("shake");
    romajiDisplayEl.scrollLeft = 0;
  }
  resultRankBadgeEl.classList.remove("visible");
  resultRankBadgeEl.textContent = "";
  newRecordBadgeEl.classList.remove("visible");
  if(rankingSubmittingIndicatorEl) rankingSubmittingIndicatorEl.classList.remove("visible");
  scoreLabelEl.textContent = `せいかい 0 もん`;
  timeLabelEl.textContent = `残り 100 秒`;
  timeLabelEl.classList.remove("time-warning");
  resetTimerFill();
  nextWord();
  focusTypingTarget();
  if(isLongtext){
    startLongtextTimer();
    return;
  }
  clearInterval(timerId);
  timerId = setInterval(() => {
    timeLeft--;
    timeLabelEl.textContent = `残り ${timeLeft} 秒`;
    timeLabelEl.classList.toggle("time-warning", timeLeft <= 10);
    timerFillEl.style.width = `${(timeLeft / 100) * 100}%`;
    if(timeLeft <= 0){
      endGame(true);
    }
  }, 1000);
}

function runSoloCountdown(){
  return new Promise(resolve => {
    soloCountdownResolve = resolve;
    countdownEl.classList.add("visible");
    let count = 3;
    countdownNumberEl.textContent = count;
    clearInterval(countdownTimerId);
    countdownTimerId = setInterval(() => {
      count--;
      if(count > 0){
        countdownNumberEl.textContent = count;
      } else {
        clearInterval(countdownTimerId);
        countdownEl.classList.remove("visible");
        soloCountdownResolve = null;
        resolve(true);
      }
    }, 1000);
  });
}

function endGame(isNormalEnd){
  const wasLongtext = currentMode === "longtext";
  const finishedRec = isNormalEnd && !wasLongtext ? ghostRec : null;
  ghostRec = null;
  const playKeys = takePlayKeyDelta();
  if(isNormalEnd) commitKeyStats(playKeys);
  hideTitleDrop();
  releaseKeyboard();
  clearInterval(timerId);
  leaveLongtextGame();
  gameEl.classList.remove("visible");
  headerEl.classList.remove("hidden");
  document.body.classList.remove("game-active");
  if(isNormalEnd){
    resultEl.classList.add("visible");
    setFriendRematchUi(false);
    resultEl.classList.toggle("longtext-result", wasLongtext);
    resultEl.classList.toggle("lt-exam", wasLongtext && longtextExamRun);
    if(wasLongtext){
      renderLongtextResult();
      return;
    }

    submitGhostRun(finishedRec);
    const attempts = score + missCount;
    const accuracy = attempts === 0 ? 0 : Math.round((score / attempts) * 100);
    const speed = Math.round((totalCharsTyped / 100) * 60);
    const baseScore = score * 100 + speed * 2;
    const missPenalty = Math.min(missCount * 30, baseScore * 0.5);
    const finalScore = Math.max(0, Math.round(baseScore - missPenalty));

    resultScoreEl.textContent = finalScore;
    const modeLabel = modeLabels[currentMode] || "ひらがな";
    resultSubEl.textContent = `${modeLabel}・${levelLabels[currentLevel]} / ${score}もん せいかい`;
    updateResultShareLinks(`シンプルタイピングで${modeLabel}・${levelLabels[currentLevel]}をプレイして${finalScore}点でした！`);
    statAccuracyEl.textContent = `${accuracy}%`;
    statSpeedEl.textContent = speed;
    statMissEl.textContent = missCount;
    renderResultKeyMiss(playKeys);

    const previousHighScore = getHighScore(currentMode, currentLevel);
    if(finalScore > previousHighScore){
      setHighScore(currentMode, currentLevel, finalScore);
      resultHighScoreEl.textContent = `ハイスコア ${finalScore}`;
      newRecordBadgeEl.classList.add("visible");
    } else {
      resultHighScoreEl.textContent = `ハイスコア ${previousHighScore}`;
      newRecordBadgeEl.classList.remove("visible");
    }
    updateSetupHighScore();

    if(finalScore > 0){
      handleRankingSubmission(currentMode, currentLevel, finalScore);
    }
    recordPlayResult(currentMode, currentLevel, accuracy, speed, missCount, finalScore);
    rollTitleDrop({ mode: currentMode, level: currentLevel, accuracy, speed, miss: missCount, chars: totalCharsTyped });
  } else {
    setupEl.classList.remove("hidden");
  }
}

const endGameBtn = document.getElementById("end-game-btn");
endGameBtn.addEventListener("click", () => {
  if(isOnlineMode) return;
  endGame(currentMode === "longtext" ? finalizeLongtextRun() : false);
});

document.addEventListener("keydown", (e) => {
  if(e.key === "Escape" && gameEl.classList.contains("visible")){
    if(isOnlineMode) return;
    if(currentMode === "longtext" && (isComposing || e.isComposing)) return;
    endGame(currentMode === "longtext" ? finalizeLongtextRun() : false);
  }
});

function shakeInput(){
  inputEl.classList.remove("shake");
  void inputEl.offsetWidth;
  inputEl.classList.add("shake");
}


[standardInputEl, longtextInputEl].forEach(el => {
  el.addEventListener("compositionstart", () => { isComposing = true; });
  el.addEventListener("compositionend", () => {
    setTimeout(() => {
      isComposing = false;
      if(currentMode === "longtext" && inputMode === "textbox") updateProgressHighlight(el.value);
    }, 0);
  });

  el.addEventListener("beforeinput", (e) => {
    if(e.inputType === "insertFromPaste" || e.inputType === "insertFromDrop" || e.inputType === "insertFromYank"){
      e.preventDefault();
    }
  });

  el.addEventListener("input", (e) => {
    const composingLongtext = currentMode === "longtext" && (e.isComposing || isComposing);
    if(inputMode === "textbox" && !composingLongtext) updateProgressHighlight(el.value);
    el.classList.remove("shake");
    resetHintLabel();
  });

  el.addEventListener("keydown", (e) => {
    if(e.key !== "Enter") return;
    if(isComposing || e.isComposing || e.keyCode === 229) return;
    if(currentMode === "longtext" && !isOnlineMode && (longtextExamRun || isLongtextNewlineExpected(el.value))) return;
    e.preventDefault();
    submitTextboxAnswer();
  });
});

function submitTextboxAnswer(){
  const typed = inputEl.value.trim();

  if(isOnlineMode){
    handleOnlineSubmit(typed);
    return;
  }

  if(currentMode === "longtext"){
    if(typed === ""){
      shakeInput();
      return;
    }
    if(typed !== currentWord){
      longtextStats.ng++;
      hintLabelEl.textContent = describeLongtextMismatch(typed);
      shakeInput();
      typeFx("miss");
      playSound(incorrectSoundEl);
      return;
    }
    longtextStats.ok++;
    longtextStats.chars += currentWord.length;
    typeFx("word");
    playSound(correctSoundEl);
    nextWord();
    return;
  }

  if(typed !== currentWord){
    missCount++;
    ghostRecMiss();
    hintLabelEl.textContent = "まだ違います";
    shakeInput();
    typeFx("miss");
    playSound(incorrectSoundEl);
    return;
  }

  score++;
  ghostRecWord();
  totalCharsTyped += currentWord.length;
  scoreLabelEl.textContent = `せいかい ${score} もん`;
  typeFx("word");
  playSound(correctSoundEl);
  nextWord();
}

document.addEventListener("visibilitychange", () => {
  if(document.visibilityState !== "hidden") return;
  if(searchingEl.classList.contains("visible")){
    cancelSearch();
  } else if(friendCreateEl.classList.contains("visible") || friendWaitingEl.classList.contains("visible") || friendNearbyEl.classList.contains("visible")){
    cancelFriend();
  } else if(matchIntroEl.classList.contains("visible")){
    cancelMatchIntro();
    if(ws){ ws.close(); ws = null; }
    friendRole = null;
    ghostMatch = null;
    setupEl.classList.remove("hidden");
  } else if(countdownEl.classList.contains("visible")){
    ghostMatch = null;
    soloRunId++;
    abortSoloCountdown();
    if(ws){ ws.close(); ws = null; }
    setupEl.classList.remove("hidden");
  } else if(isOnlineMode){
    if(ws && ws.readyState === WebSocket.OPEN){
      ws.close();
    }
    finishOnlineGame({
      you:{score:onlineScore, miss:onlineMiss},
      opponent:{score:opponentScore, miss:0},
      result:"lose",
      forfeit:true
    });
  }
  if(lobbySearch && lobbySearch.phase === "background"){
    endLobbySearch("hidden");
  }
});

const PRESENCE_PING_MS = 30000;
const PRESENCE_SYNC_MS = 1000;
let presenceSocket = null;
let presenceRetry = 0;
let presenceReconnectTimer = null;
let presenceLastSent = "";

function computePresenceState(){
  let activity = "idle";
  if(gameEl.classList.contains("visible")){
    activity = isOnlineMode ? (ghostMatch ? "ghost" : friendRole ? "friend" : "online") : "solo";
  } else if(matchIntroEl.classList.contains("visible")){
    activity = ghostMatch ? "ghost" : friendRole ? "friend" : "online";
  } else if(countdownEl.classList.contains("visible")){
    activity = ghostMatch ? "ghost" : ws ? (friendRole ? "friend" : "online") : "solo";
  } else if(
    searchingEl.classList.contains("visible") ||
    lobbySearch ||
    friendCreateEl.classList.contains("visible") ||
    friendWaitingEl.classList.contains("visible") ||
    friendNearbyEl.classList.contains("visible") ||
    friendJoinEl.classList.contains("visible")
  ){
    activity = "matching";
  }
  const active = activity !== "idle";
  return {
    type: "state",
    page: "main",
    activity,
    mode: active ? currentMode : "",
    level: active ? currentLevel : "",
    name: normalizePlayerName(getPlayerName())
  };
}

function syncPresence(){
  if(!presenceSocket || presenceSocket.readyState !== WebSocket.OPEN) return;
  const payload = JSON.stringify(computePresenceState());
  if(payload === presenceLastSent) return;
  presenceLastSent = payload;
  presenceSocket.send(payload);
}

function schedulePresenceReconnect(){
  clearTimeout(presenceReconnectTimer);
  if(document.visibilityState === "hidden") return;
  const delay = Math.min(60000, 1000 * 2 ** presenceRetry) + Math.floor(Math.random() * 1000);
  presenceRetry++;
  presenceReconnectTimer = setTimeout(connectPresence, delay);
}

let presenceEnabled = false;

function connectPresence(){
  if(!presenceEnabled || document.visibilityState === "hidden") return;
  if(presenceSocket && presenceSocket.readyState <= WebSocket.OPEN) return;
  let socket;
  try{
    socket = new WebSocket(`${ONLINE_SERVER_URL}/presence`);
  }catch(e){
    schedulePresenceReconnect();
    return;
  }
  presenceSocket = socket;
  socket.onopen = () => {
    presenceRetry = 0;
    presenceLastSent = "";
    syncPresence();
  };
  socket.onclose = () => {
    if(presenceSocket === socket) presenceSocket = null;
    presenceLastSent = "";
    schedulePresenceReconnect();
  };
}

function disconnectPresence(){
  clearTimeout(presenceReconnectTimer);
  const socket = presenceSocket;
  presenceSocket = null;
  presenceLastSent = "";
  if(socket){
    socket.onclose = null;
    try{ socket.close(1000, "hidden"); }catch(e){}
  }
}

document.addEventListener("visibilitychange", () => {
  if(document.visibilityState === "hidden"){
    if(!isOnlineMode) disconnectPresence();
  } else {
    presenceRetry = 0;
    connectPresence();
    if(searchNotice) armSearchNoticeTimer();
  }
});

function enablePresence(){
  if(presenceEnabled) return;
  presenceEnabled = true;
  connectPresence();
}

["pointerdown", "keydown", "scroll", "touchstart"].forEach(type => {
  window.addEventListener(type, enablePresence, { once: true, passive: true });
});

setInterval(syncPresence, PRESENCE_SYNC_MS);
setInterval(() => {
  if(presenceSocket && presenceSocket.readyState === WebSocket.OPEN){
    presenceSocket.send("ping");
  }
}, PRESENCE_PING_MS);

(function(){
  const selector = ".custom-alert-overlay, .name-input-overlay, .input-mode-overlay";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const timers = new WeakMap();

  function finishClosing(el){
    clearTimeout(timers.get(el));
    el.classList.remove("closing");
  }

  const observer = new MutationObserver(records => {
    records.forEach(record => {
      const el = record.target;
      const wasVisible = (record.oldValue || "").split(/\s+/).includes("visible");
      if(el.classList.contains("visible")){
        if(el.classList.contains("closing")) finishClosing(el);
        return;
      }
      if(wasVisible && !el.classList.contains("closing") && !reduceMotion.matches){
        el.classList.add("closing");
        timers.set(el, setTimeout(() => finishClosing(el), 400));
      }
    });
  });

  document.querySelectorAll(selector).forEach(el => {
    observer.observe(el, { attributes:true, attributeFilter:["class"], attributeOldValue:true });
    el.addEventListener("animationend", e => {
      if(e.target === el && el.classList.contains("closing")) finishClosing(el);
    });
  });
})();
