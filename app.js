'use strict';

const starterProperties = [
  {id:1,title:'Светлая квартира с видом на город',city:'Ташкент · Мирзо-Улугбекский район',type:'Квартира',price:5800000,rooms:2,area:74,deposit:'1 месяц',utilities:'По счётчикам',phone:'+998901112233',owner:'Азиза',verified:true,furnished:true,parking:false,pets:true,image:'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=85',description:'Уютная квартира с мебелью, кондиционером и удобной планировкой. Просторная гостиная, много естественного света и оборудованная кухня.'},
  {id:2,title:'Минималистичная студия рядом с метро',city:'Ташкент · Юнусабад',type:'Студия',price:3200000,rooms:1,area:42,deposit:'1 месяц',utilities:'Отдельно',phone:'+998909876543',owner:'Тимур',verified:true,furnished:true,parking:false,pets:false,image:'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=85',description:'Компактная студия с современной кухней. Рядом магазины и метро. Подойдёт для одного человека или пары.'},
  {id:3,title:'Семейный дом с небольшим садом',city:'Ташкент · Мирзо-Улугбекский район',type:'Дом',price:9500000,rooms:4,area:160,deposit:'Обсуждается',utilities:'По счётчикам',phone:'+998935551122',owner:'Дилшод',verified:false,furnished:false,parking:true,pets:true,image:'https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1000&q=85',description:'Просторный дом, тихая улица, есть место для парковки и небольшой зелёный двор.'},
  {id:4,title:'Тёплая квартира в спокойном районе',city:'Ташкент · Чиланзар',type:'Квартира',price:4500000,rooms:2,area:61,deposit:'1 месяц',utilities:'Частично включены',phone:'+998977771234',owner:'Малика',verified:true,furnished:true,parking:false,pets:true,image:'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1000&q=85',description:'Свежий ремонт, техника, рядом парк и остановка общественного транспорта.'},
  {id:5,title:'Современная квартира с рабочей зоной',city:'Ташкент · Яккасарай',type:'Квартира',price:7200000,rooms:3,area:88,deposit:'1 месяц',utilities:'Отдельно',phone:'+998901234567',owner:'Сардор',verified:false,furnished:true,parking:true,pets:false,image:'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1000&q=85',description:'Просторная гостиная, отдельная рабочая зона, быстрый интернет и удобная кухня.'},
  {id:6,title:'Небольшой дом для спокойной жизни',city:'Ташкент · Сергели',type:'Дом',price:6100000,rooms:3,area:105,deposit:'Обсуждается',utilities:'По счётчикам',phone:'+998991234567',owner:'Нодира',verified:true,furnished:true,parking:true,pets:true,image:'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1000&q=85',description:'Ухоженный дом с отдельным входом, уютной кухней и местом для парковки.'}
];

const $ = (selector, root=document) => root.querySelector(selector);
const $$ = (selector, root=document) => [...root.querySelectorAll(selector)];
const readStore = (key, fallback) => {
  try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; }
  catch { return fallback; }
};
let properties = readStore('domly-properties', null) || starterProperties;
let favorites = readStore('domly-favorites', []);
if (!Array.isArray(properties)) properties = starterProperties;
if (!Array.isArray(favorites)) favorites = [];
let compared = [];
let activeSort = 'recommended';
let activeProperty = null;
let editingId = null;
let showOnlyFavorites = false;
const formatPrice = value => new Intl.NumberFormat('ru-RU').format(Number(value) || 0) + ' сум';
const save = () => {
  try {
    localStorage.setItem('domly-properties', JSON.stringify(properties));
    localStorage.setItem('domly-favorites', JSON.stringify(favorites));
    return true;
  } catch (error) {
    console.error('Domly storage error:', error);
    return false;
  }
};
function toast(message) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 3000);
}
function escapeHtml(value='') {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function escapeAttr(value='') { return escapeHtml(value).replace(/`/g, '&#96;'); }
function fallbackImage() { return 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80'; }
function safeImageSource(value='') {
  const source = String(value || '').trim();
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[a-z0-9+/=]+$/i.test(source)) return source;
  try { const url = new URL(source); if (url.protocol === 'https:' || url.protocol === 'http:') return url.href.replace(/[\'()\\]/g, char => '%' + char.charCodeAt(0).toString(16)); } catch {}
  return fallbackImage();
}
function safePhone(value='') { return String(value).replace(/[^+\d]/g, ''); }
function pluralize(count) {
  const mod10 = count % 10, mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return 'объявление';
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'объявления';
  return 'объявлений';
}
function getFilteredProperties() {
  const city = ($('#citySearch').value || '').trim().toLocaleLowerCase('ru');
  const type = $('#typeFilter').value;
  const price = $('#priceFilter').value;
  const rooms = $('#roomsFilter')?.value || 'all';
  let list = properties.filter(property => {
    if (property.status === 'hidden') return false;
    const searchable = `${property.city} ${property.title} ${property.description || ''}`.toLocaleLowerCase('ru');
    return (!city || searchable.includes(city)) &&
      (type === 'all' || property.type === type) &&
      (price === 'all' || Number(property.price) <= Number(price)) &&
      (rooms === 'all' || Number(property.rooms) >= Number(rooms)) &&
      (!showOnlyFavorites || favorites.includes(property.id));
  });
  if (activeSort === 'cheap') list.sort((a,b) => a.price - b.price);
  if (activeSort === 'new') list.sort((a,b) => Number(b.id) - Number(a.id));
  return list;
}
function propertyCard(property) {
  const liked = favorites.includes(property.id);
  const isMine = property.owner === 'Вы';
  const image = escapeAttr(safeImageSource(property.image));
  return `<article class="property-card">
    <div class="property-image" role="button" tabindex="0" data-details="${property.id}" style="background-image:url('${image}');" aria-label="Подробнее: ${escapeAttr(property.title)}">
      <span class="property-tags"><span class="tag">${escapeHtml(property.type)}</span>${property.verified ? '<span class="tag trust">✓ ВЛАДЕЛЕЦ ОТМЕТИЛ АКТУАЛЬНОСТЬ</span>' : ''}${isMine ? '<span class="tag mine">МОЁ</span>' : ''}</span>
      <span class="card-actions"><button class="round-action ${liked ? 'selected' : ''}" type="button" data-favorite="${property.id}" aria-label="${liked ? 'Убрать из' : 'Добавить в'} избранное">${liked ? '♥' : '♡'}</button></span>
      <span class="image-view-label">Смотреть жильё ↗</span>
    </div>
    <div class="property-content">
      <div class="property-location">⌖ ${escapeHtml(property.city)}</div>
      <h3 class="property-title">${escapeHtml(property.title)}</h3>
      <div class="property-meta"><span>▦ ${Number(property.rooms)} комн.</span><span>▱ ${Number(property.area)} м²</span><span>◈ ${escapeHtml(property.deposit || 'депозит уточнить')}</span></div>
      <div class="property-bottom"><div class="property-price">${formatPrice(property.price)} <small>/ месяц</small></div><span class="card-owner">${escapeHtml(property.owner || 'Владелец')}</span></div>
      <div class="card-footer"><label class="compare-toggle"><input type="checkbox" data-compare="${property.id}" ${compared.includes(property.id) ? 'checked' : ''}> Сравнить</label><button class="contact-link" type="button" data-details="${property.id}">Подробнее ↗</button></div>
    </div></article>`;
}
function render() {
  const list = getFilteredProperties();
  $('#resultCount').textContent = `${list.length} ${pluralize(list.length)}`;
  $('#favoriteCount').textContent = favorites.length;
  $('#propertyGrid').innerHTML = list.map(propertyCard).join('');
  $('#emptyState').classList.toggle('hidden', list.length > 0);
  $('#propertyGrid').classList.toggle('hidden', list.length === 0);
  $('#catalogFootnote').classList.toggle('hidden', list.length === 0);
}
function openModal(id) {
  $('#modalBackdrop').classList.remove('hidden');
  $$('.modal').forEach(modal => modal.classList.add('hidden'));
  const modal = $('#' + id);
  if (!modal) return;
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  const focusable = modal.querySelector('button, input, select, textarea, a[href]');
  focusable?.focus({preventScroll:true});
}
function closeModals() {
  $('#modalBackdrop').classList.add('hidden');
  $$('.modal').forEach(modal => modal.classList.add('hidden'));
  document.body.style.overflow = '';
  activeProperty = null;
}
function openListing(property=null) {
  editingId = property?.id ?? null;
  const form = $('#listingForm');
  form.reset();
  form.elements.city.value = property?.city || 'Ташкент';
  if (property) {
    form.elements.title.value = property.title;
    form.elements.type.value = property.type;
    form.elements.price.value = property.price;
    form.elements.rooms.value = property.rooms;
    form.elements.area.value = property.area;
    form.elements.deposit.value = property.deposit || 'Обсуждается';
    form.elements.utilities.value = property.utilities || 'По счётчикам';
    form.elements.phone.value = property.phone || '';
    form.elements.image.value = property.image?.startsWith('data:') ? '' : (property.image || '');
    form.elements.description.value = property.description || '';
    form.elements.verified.checked = !!property.verified;
    $('#listingTitle').innerHTML = 'Изменить <em>объявление.</em>';
    form.querySelector('[type="submit"]').textContent = 'Сохранить изменения ↗';
  } else {
    $('#listingTitle').innerHTML = 'Разместить <em>объявление.</em>';
    form.querySelector('[type="submit"]').textContent = 'Опубликовать объявление ↗';
  }
  $('#uploadPreview').textContent = property ? 'Текущее фото сохранено. Выбери новое, чтобы заменить его.' : 'Фото пока не выбраны';
  openModal('listingModal');
}
function openDetails(id) {
  const property = properties.find(item => item.id === id);
  if (!property) return;
  activeProperty = property;
  const ownerIsMine = property.owner === 'Вы';
  const image = escapeAttr(safeImageSource(property.image));
  const phone = safePhone(property.phone);
  const whatsapp = phone ? `https://wa.me/${phone.replace(/^\+/, '')}?text=${encodeURIComponent('Здравствуйте! Пишу по объявлению на Domly: ' + property.title)}` : '#';
  $('#detailsContent').innerHTML = `
    <div class="detail-photo" style="background-image:url('${image}')"><span class="tag">${escapeHtml(property.type)}</span>${property.verified ? '<span class="tag trust">✓ Владелец отметил актуальность</span>' : ''}</div>
    <div class="detail-body"><div class="modal-kicker">${escapeHtml(property.city)}</div><h2 id="detailsTitle">${escapeHtml(property.title)}</h2>
    <div class="detail-price">${formatPrice(property.price)} <small>/ месяц</small></div>
    <p class="detail-description">${escapeHtml(property.description || 'Описание пока не добавлено владельцем.')}</p>
    <div class="detail-specs"><div><b>${Number(property.rooms)}</b><span>комнат</span></div><div><b>${Number(property.area)} м²</b><span>площадь</span></div><div><b>${escapeHtml(property.deposit || 'Уточнить')}</b><span>депозит</span></div><div><b>${escapeHtml(property.utilities || 'Уточнить')}</b><span>коммунальные</span></div></div>
    <div class="detail-amenities"><span>${property.furnished === false ? '○' : '✓'} Мебель / техника</span><span>${property.parking ? '✓' : '○'} Парковка</span><span>${property.pets ? '✓' : '○'} Можно с питомцами</span></div>
    <div class="detail-owner"><div class="owner-avatar">${escapeHtml((property.owner || 'В').slice(0,1).toUpperCase())}</div><div><b>${escapeHtml(property.owner || 'Владелец')}</b><small>${ownerIsMine ? 'Ваше объявление' : 'Контакт владельца указан в объявлении'}</small></div></div>
    <div class="detail-actions">${ownerIsMine ? `<button class="button button-dark" data-edit="${property.id}">Изменить объявление</button>` : `<a class="button button-dark" href="${whatsapp}" target="_blank" rel="noopener">Написать в WhatsApp ↗</a><a class="button button-light" href="tel:${escapeAttr(phone)}">Позвонить</a><button class="button button-accent" type="button" data-reserve="${property.id}">Оставить заявку ↗</button>`}</div>
    <p class="fine-print">Перед переводом денег лично осмотри жильё, проверь документы владельца и подпиши договор. Domly в демо-режиме не подтверждает право собственности.</p></div>`;
  openModal('detailsModal');
}
function renderDashboard() {
  const own = properties.filter(property => property.owner === 'Вы');
  if (!own.length) {
    $('#dashboardContent').innerHTML = '<div class="dashboard-empty"><div>⌂</div><h3>Пока нет объявлений</h3><p>Добавь первую квартиру или дом — они появятся здесь.</p></div>';
    return;
  }
  $('#dashboardContent').innerHTML = `<div class="dashboard-list">${own.map(property => `<article class="dashboard-item"><div class="dashboard-thumb" style="background-image:url('${escapeAttr(safeImageSource(property.image))}')"></div><div class="dashboard-info"><b>${escapeHtml(property.title)}</b><small>${escapeHtml(property.city)} · ${formatPrice(property.price)} / мес.</small><span class="listing-status ${property.status === 'hidden' ? 'paused' : ''}">${property.status === 'hidden' ? 'Скрыто' : 'Опубликовано в этом браузере'}</span></div><div class="dashboard-actions"><button class="small-action" data-edit="${property.id}">Изменить</button><button class="small-action" data-toggle="${property.id}">${property.status === 'hidden' ? 'Показать' : 'Скрыть'}</button><button class="small-action danger" data-delete="${property.id}">Удалить</button></div></article>`).join('')}</div>`;
}
function makeCompare() {
  const items = properties.filter(property => compared.includes(property.id));
  const rows = [
    ['Цена / месяц', property => formatPrice(property.price)], ['Тип', property => property.type],
    ['Комнаты', property => property.rooms], ['Площадь', property => property.area + ' м²'],
    ['Депозит', property => property.deposit || 'Уточнить'], ['Коммунальные', property => property.utilities || 'Уточнить'],
    ['Район', property => property.city], ['Парковка', property => property.parking ? 'Есть' : 'Не указана'],
    ['Питомцы', property => property.pets ? 'Можно' : 'Уточнить']
  ];
  return `<div class="compare-scroll"><table class="compare-table"><thead><tr><th>Параметр</th>${items.map(property => `<th>${escapeHtml(property.title)}</th>`).join('')}</tr></thead><tbody>${rows.map(([label, fn]) => `<tr><td>${label}</td>${items.map(property => `<td>${escapeHtml(fn(property))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function imageFileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.size) return resolve('');
    if (!file.type.startsWith('image/')) return reject(new Error('Выбери файл изображения.'));
    if (file.size > 12 * 1024 * 1024) return reject(new Error('Фото должно быть меньше 12 МБ.'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не удалось прочитать фото.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('Формат фотографии не поддерживается.'));
      image.onload = () => {
        const max = 1200;
        const scale = Math.min(1, max / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      image.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// Main navigation and dialogs
$('#openListingTop').addEventListener('click', () => openListing());
$('#openListingBottom').addEventListener('click', () => openListing());
$('#loginButton').addEventListener('click', () => openModal('loginModal'));
const openOwnerDashboard = event => { event?.preventDefault(); $('.main-nav').classList.remove('open'); renderDashboard(); openModal('dashboardModal'); };
$('#openDashboard').addEventListener('click', openOwnerDashboard);
$('#mobileDashboard').addEventListener('click', openOwnerDashboard);
$('#mobileLogin').addEventListener('click', event => { event.preventDefault(); $('.main-nav').classList.remove('open'); openModal('loginModal'); });
$('#dashboardAdd').addEventListener('click', () => openListing());
$('#googleLogin').addEventListener('click', () => toast('Google-вход заработает после подключения Firebase Authentication.'));
$('#openFavorites').addEventListener('click', () => {
  showOnlyFavorites = !showOnlyFavorites;
  $('#openFavorites').classList.toggle('is-active', showOnlyFavorites);
  $('#catalog').scrollIntoView({behavior:'smooth'});
  render();
  toast(showOnlyFavorites ? 'Показываем избранные объявления' : 'Показываем все объявления');
});
$$('[data-close]').forEach(button => button.addEventListener('click', closeModals));
$('#modalBackdrop').addEventListener('click', closeModals);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeModals();
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.property-image[data-details]')) { event.preventDefault(); openDetails(Number(event.target.dataset.details)); }
});
$('#searchButton').addEventListener('click', () => {
  showOnlyFavorites = false; $('#openFavorites').classList.remove('is-active');
  render(); $('#catalog').scrollIntoView({behavior:'smooth'});
});
$('#showAll').addEventListener('click', event => {
  event.preventDefault(); showOnlyFavorites = false;
  $('#citySearch').value = ''; $('#typeFilter').value = 'all'; $('#priceFilter').value = 'all'; $('#roomsFilter').value = 'all';
  $('#openFavorites').classList.remove('is-active'); render();
});
$('#resetFilters').addEventListener('click', () => {
  $('#citySearch').value = ''; $('#typeFilter').value = 'all'; $('#priceFilter').value = 'all'; $('#roomsFilter').value = 'all';
  showOnlyFavorites = false; $('#openFavorites').classList.remove('is-active'); render();
});
['citySearch','typeFilter','priceFilter','roomsFilter'].forEach(id => $('#' + id).addEventListener(id === 'citySearch' ? 'input' : 'change', render));
$$('[data-sort]').forEach(button => button.addEventListener('click', () => {
  activeSort = button.dataset.sort;
  $$('[data-sort]').forEach(item => item.classList.toggle('active', item === button));
  render();
}));
$('#mobileMenu').addEventListener('click', () => $('.main-nav').classList.toggle('open'));
$$('.main-nav a').forEach(link => link.addEventListener('click', () => $('.main-nav').classList.remove('open')));

// Property card actions
$('#propertyGrid').addEventListener('click', event => {
  const favoriteButton = event.target.closest('[data-favorite]');
  if (favoriteButton) {
    const id = Number(favoriteButton.dataset.favorite);
    favorites = favorites.includes(id) ? favorites.filter(item => item !== id) : [...favorites, id];
    save(); render(); return;
  }
  const detailsButton = event.target.closest('[data-details]');
  if (detailsButton) openDetails(Number(detailsButton.dataset.details));
});
$('#propertyGrid').addEventListener('change', event => {
  if (!event.target.matches('[data-compare]')) return;
  const id = Number(event.target.dataset.compare);
  if (event.target.checked) {
    if (compared.length >= 3) { event.target.checked = false; toast('Можно сравнить максимум 3 объявления'); return; }
    compared.push(id);
  } else compared = compared.filter(item => item !== id);
  if (compared.length >= 2) { $('#compareContent').innerHTML = makeCompare(); openModal('compareModal'); }
  else toast(`Выбрано для сравнения: ${compared.length}`);
});

// Owner dashboard actions and detail-modal edit action
function handleManagementAction(event) {
  const edit = event.target.closest('[data-edit]');
  const toggle = event.target.closest('[data-toggle]');
  const remove = event.target.closest('[data-delete]');
  if (edit) {
    const property = properties.find(item => item.id === Number(edit.dataset.edit));
    if (property) openListing(property);
  } else if (toggle) {
    const property = properties.find(item => item.id === Number(toggle.dataset.toggle));
    if (property) { property.status = property.status === 'hidden' ? 'active' : 'hidden'; save(); renderDashboard(); render(); toast('Статус объявления изменён'); }
  } else if (remove) {
    const id = Number(remove.dataset.delete);
    properties = properties.filter(item => item.id !== id);
    favorites = favorites.filter(item => item !== id);
    compared = compared.filter(item => item !== id);
    save(); renderDashboard(); render(); toast('Объявление удалено из этого браузера');
  }
}
$('#dashboardContent').addEventListener('click', handleManagementAction);
$('#detailsContent').addEventListener('click', event => {
  if (event.target.closest('[data-reserve]')) {
    if (activeProperty) $('#paymentListingName').textContent = `${activeProperty.title} — ${formatPrice(activeProperty.price)} / месяц. Бронь не подтверждена.`;
    openModal('paymentModal'); return;
  }
  handleManagementAction(event);
});

// Listing creation and editing
$('#listingForm').addEventListener('change', event => {
  if (event.target.name === 'photoFile') {
    const files = [...event.target.files].slice(0,4);
    $('#uploadPreview').textContent = files.length ? files.map(file => file.name).join(' · ') : 'Фото пока не выбраны';
    if (event.target.files.length > 4) toast('Можно выбрать не более 4 фото. Будут использованы первые 4.');
  }
});
$('#listingForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('[type="submit"]');
  button.disabled = true; button.textContent = 'Сохраняем…';
  try {
    const data = new FormData(form);
    const chosenFiles = [...form.elements.photoFile.files].slice(0,1);
    const uploadedImage = chosenFiles.length ? await imageFileToDataUrl(chosenFiles[0]) : '';
    const previous = editingId ? properties.find(item => item.id === editingId) : null;
    const newProperty = {
      id: editingId || Date.now(), title: String(data.get('title')).trim(), city: String(data.get('city')).trim(),
      type: String(data.get('type')), price: Number(data.get('price')), rooms: Number(data.get('rooms')),
      area: Number(data.get('area')), deposit: String(data.get('deposit')), utilities: String(data.get('utilities')),
      phone: String(data.get('phone')).trim(), owner: 'Вы', verified: Boolean(data.get('verified')),
      furnished: previous?.furnished ?? true, parking: previous?.parking ?? false, pets: previous?.pets ?? false,
      image: safeImageSource(uploadedImage || String(data.get('image')).trim() || previous?.image || fallbackImage()),
      description: String(data.get('description')).trim(), status: previous?.status || 'active'
    };
    const oldProperties = properties;
    if (editingId) properties = properties.map(item => item.id === editingId ? newProperty : item);
    else properties = [newProperty, ...properties];
    if (!save()) { properties = oldProperties; throw new Error('Не удалось сохранить данные. Уменьши размер фото и попробуй ещё раз.'); }
    editingId = null; form.reset();
    $('#citySearch').value = ''; $('#typeFilter').value = 'all'; $('#priceFilter').value = 'all'; $('#roomsFilter').value = 'all';
    showOnlyFavorites = false; closeModals(); render();
    $('#catalog').scrollIntoView({behavior:'smooth'});
    toast(previous ? 'Изменения объявления сохранены' : 'Объявление добавлено в каталог этого браузера');
  } catch (error) {
    toast(error.message || 'Не удалось сохранить объявление.');
  } finally {
    button.disabled = false;
    button.textContent = editingId ? 'Сохранить изменения ↗' : 'Опубликовать объявление ↗';
  }
});

// Demo payment choices only; real payments are not processed in this frontend.
$('#paymentContinue').addEventListener('click', () => {
  const property = activeProperty;
  const method = $('input[name="payment"]:checked')?.value;
  if (method === 'transfer' && property?.phone) {
    window.location.href = 'tel:' + safePhone(property.phone);
    return;
  }
  toast('Демо-режим: Click / Payme ещё не подключены. Деньги не списываются.');
});

// Initial render
render();
