/*
 * Tecno Tarot, Modo TV over Google Cast (t2313): the Web Receiver.
 *
 * The phone (android/tv-cast, TvCast) sends JSON on NAMESPACE. Field by field it is the protocol of
 * android/core/.../tv/TvCastProtocol.kt (TvCastProtocolTest checks this file speaks it):
 *   {type:'image', v, id, mime, index, count, data}  one card face, base64, in chunks (64 KiB cap per message)
 *   {type:'stage', v, seq, state, layout, locale, rtl, veilOpacity, cards:[{image, name, position}], reading:[...]}
 * state: 'idle' | 'card' | 'reading' | 'spread'. layout: 'card' (only the card or cards) | 'cardReading' (cards on
 * the left, the reading on the right, mirrored in right-to-left languages).
 * The receiver answers {type:'need', ids:[...]} when a stage points at a face it no longer holds.
 *
 * Same rules as the iOS AirPlay TV screen (App/Tarot/Views/TvStageView.swift): the card is the flat face with its
 * titles inside the art, never darkened (no veil over the art, no filter), no controls, no motion, no sound.
 */
(function () {
  'use strict';

  var NAMESPACE = 'urn:x-cast:org.quasecinema.tarot.tv';
  var PROTOCOL_VERSION = 1;
  var MAX_IMAGES = 40;
  var DEFAULT_ASPECT = 7 / 12;
  // Reading sizes tried from the largest down, in % of the screen height (iOS ViewThatFits title2, title3, body).
  var READING_SIZES_VH = [4.2, 3.6, 3.1, 2.7, 2.4, 2.1, 1.8, 1.6];

  var images = {};
  var pending = {};
  var requested = {};
  var lastStage = null;
  var sendToPhone = function () {};

  /** Rows that give `count` cards (width / height = aspect) the largest size; TvStageResolver.rows on the phone. */
  function tvRows(count, aspect, width, height) {
    if (count <= 1 || aspect <= 0 || width <= 0 || height <= 0) return 1;
    var bestRows = 1;
    var bestSize = 0;
    for (var rows = 1; rows <= count; rows++) {
      var columns = Math.ceil(count / rows);
      var size = Math.min(height / rows, width / (columns * aspect));
      if (size > bestSize) {
        bestRows = rows;
        bestSize = size;
      }
    }
    return bestRows;
  }

  function el(tag, className) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }

  function putImage(id, url) {
    var old = images[id];
    if (old && old.url !== url && old.url.indexOf('blob:') === 0) URL.revokeObjectURL(old.url);
    // One <img> per face, reused on every render: already decoded, so a new stage or a resize never flickers.
    var element = el('img');
    element.src = url;
    var entry = { url: url, used: Date.now(), aspect: 0, element: element };
    images[id] = entry;
    delete requested[id];
    evict();
    // The card proportion comes from the face itself; the stage is drawn again once it is known.
    var probe = new Image();
    probe.onload = function () {
      if (probe.naturalWidth > 0 && probe.naturalHeight > 0) entry.aspect = probe.naturalWidth / probe.naturalHeight;
      if (images[id] === entry && showsImage(id)) render(lastStage);
    };
    probe.src = url;
  }

  function showsImage(id) {
    return !!lastStage && lastStage.cards.some(function (card) { return card.image === id; });
  }

  function evict() {
    var ids = Object.keys(images);
    if (ids.length <= MAX_IMAGES) return;
    var inUse = {};
    (lastStage ? lastStage.cards : []).forEach(function (card) { inUse[card.image] = true; });
    ids.sort(function (a, b) { return images[a].used - images[b].used; });
    for (var i = 0; i < ids.length && Object.keys(images).length > MAX_IMAGES; i++) {
      if (inUse[ids[i]]) continue;
      if (images[ids[i]].url.indexOf('blob:') === 0) URL.revokeObjectURL(images[ids[i]].url);
      delete images[ids[i]];
    }
  }

  function onImage(message) {
    var id = message.id;
    var entry = pending[id];
    if (message.index === 0 || !entry || entry.count !== message.count) {
      entry = pending[id] = { count: message.count, parts: [], received: 0, mime: message.mime || 'image/webp' };
    }
    if (entry.parts[message.index] === undefined) entry.received++;
    entry.parts[message.index] = message.data || '';
    if (entry.received < entry.count) return;
    delete pending[id];
    var binary = atob(entry.parts.join(''));
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    putImage(id, URL.createObjectURL(new Blob([bytes], { type: entry.mime })));
  }

  function onStage(message) {
    message.cards = message.cards || [];
    message.reading = message.reading || [];
    lastStage = message;
    var missing = message.cards
      .map(function (card) { return card.image; })
      .filter(function (id) { return !images[id] && !pending[id] && !requested[id]; });
    if (missing.length) {
      missing.forEach(function (id) { requested[id] = true; });
      sendToPhone({ type: 'need', v: PROTOCOL_VERSION, ids: missing });
    }
    render(message);
  }

  /** One message from the phone (already parsed). Unknown types and newer major versions are ignored. */
  function receive(message) {
    if (!message || typeof message !== 'object') return;
    if (message.v && message.v > PROTOCOL_VERSION) return;
    if (message.type === 'image') onImage(message);
    else if (message.type === 'stage') onStage(message);
  }

  function render(stage) {
    var body = document.body;
    var root = document.getElementById('stage');
    var state = stage.state || 'idle';
    var layout = stage.layout === 'cardReading' && stage.reading.length ? 'cardReading' : 'card';
    body.className = 'state-' + state + ' layout-' + layout;
    root.setAttribute('dir', stage.rtl ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', stage.locale || 'pt-BR');
    root.style.setProperty('--veil', String(typeof stage.veilOpacity === 'number' ? stage.veilOpacity : 1));
    root.innerHTML = '';

    if (state === 'idle' || !stage.cards.length) {
      var idle = el('div', 'idle');
      var logo = el('img');
      logo.src = 'assets/logo.png';
      logo.alt = 'Tecno Tarot';
      idle.appendChild(logo);
      root.appendChild(idle);
      return;
    }

    var cards = el('div', 'cards');
    root.appendChild(cards);
    var panel = null;
    if (layout === 'cardReading') {
      panel = el('div', 'panel');
      var text = el('div', 'reading');
      stage.reading.forEach(function (paragraph) {
        var p = el('p');
        p.textContent = paragraph;
        text.appendChild(p);
      });
      panel.appendChild(text);
      root.appendChild(panel);
    }
    layoutCards(cards, stage.cards);
    if (panel) fitReading(panel);
  }

  function layoutCards(container, cards) {
    var first = cards.length ? images[cards[0].image] : null;
    var aspect = first && first.aspect > 0 ? first.aspect : DEFAULT_ASPECT;
    var style = getComputedStyle(container);
    var width = container.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    var height = container.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    var gap = height * 0.025;
    var rows = tvRows(cards.length, aspect, width, height);
    var columns = Math.ceil(cards.length / rows);
    var cardHeight = Math.min((height - gap * (rows - 1)) / rows, (width - gap * (columns - 1)) / (columns * aspect));
    for (var start = 0; start < cards.length; start += columns) {
      var row = el('div', 'row');
      row.style.gap = gap + 'px';
      row.style.marginTop = start ? gap + 'px' : '0';
      cards.slice(start, start + columns).forEach(function (card) {
        var face = el('div', 'card');
        face.style.height = cardHeight + 'px';
        face.style.width = cardHeight * aspect + 'px';
        var held = images[card.image];
        if (held) {
          held.used = Date.now();
          held.element.alt = card.name || '';
          face.appendChild(held.element);
        } else {
          face.className += ' waiting';
        }
        row.appendChild(face);
      });
      container.appendChild(row);
    }
  }

  /** The largest reading size that fits the panel without scrolling (the TV has no touch). */
  function fitReading(panel) {
    var text = panel.firstChild;
    for (var i = 0; i < READING_SIZES_VH.length; i++) {
      text.style.fontSize = READING_SIZES_VH[i] + 'vh';
      if (text.scrollHeight <= panel.clientHeight - parseFloat(getComputedStyle(panel).paddingTop) * 2) return;
    }
  }

  window.addEventListener('resize', function () { if (lastStage) render(lastStage); });

  window.TarotTv = { NAMESPACE: NAMESPACE, receive: receive, putImage: putImage, tvRows: tvRows };

  // On a Cast device: the CAF receiver SDK is on the page. The local preview (preview.html) has no `cast` object.
  if (window.cast && window.cast.framework) {
    var context = cast.framework.CastReceiverContext.getInstance();
    context.addCustomMessageListener(NAMESPACE, function (event) {
      var data = event.data;
      if (typeof data === 'string') {
        try { data = JSON.parse(data); } catch (e) { return; }
      }
      receive(data);
    });
    sendToPhone = function (message) { context.sendCustomMessage(NAMESPACE, undefined, message); };
    var options = new cast.framework.CastReceiverOptions();
    var namespaces = {};
    namespaces[NAMESPACE] = cast.framework.system.MessageType.JSON;
    options.customNamespaces = namespaces;
    // A second screen, not a player: no media pipeline, and the TV stays on while the phone is quiet.
    options.skipPlayersLoad = true;
    options.disableIdleTimeout = true;
    context.start(options);
  }
  render({ state: 'idle', cards: [], reading: [] });
})();
