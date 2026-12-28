/* Điền form Kobo từ JSON đáp án trong clipboard.
   JSON dạng: {"form":"https://ee-eu.kobotoolbox.org/x/...","root":"/aZuvNnzTKoKPWnZWHRbT2F/","answers":{"<key>":["giá trị",...]}} */
(function () {
  if (window.__isFilled) return;
  window.__isFilled = true;

  var panel = document.createElement('div');
  panel.id = '__is_fill_panel';
  panel.style.cssText = 'position:fixed;z-index:2147483647;right:12px;bottom:12px;max-width:340px;max-height:50vh;overflow:auto;background:#111;color:#eee;font:13px/1.4 system-ui,sans-serif;padding:10px;border-radius:10px;box-shadow:0 4px 16px #0008';
  function show(html) { panel.innerHTML = html; if (!panel.parentNode) document.body.appendChild(panel); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function parseClipboard(text) {
    var m = text.match(/\{[\s\S]*"answers"[\s\S]*\}/);
    if (!m) throw new Error('Không tìm thấy JSON đáp án trong clipboard.');
    return JSON.parse(m[0]);
  }

  // Tìm ô nhập của một key trong form Kobo/Enketo.
  // Enketo thường đặt name/data-name="/root/<key>" trên chính ô nhập,
  // nhưng một số loại câu đặt trên phần tử bọc (label/question): tìm cả trong đó.
  function elementsFor(key) {
    var key2 = key.replace(/^\//, '');
    var sel = [
      '[data-name="' + key2 + '"]', '[data-name$="/' + key2 + '"]',
      '[name="' + key2 + '"]', '[name$="/' + key2 + '"]',
      '[data-contains-ref-target="' + key2 + '"]',
      '[data-contains-ref-target$="/' + key2 + '"]'
    ].join(', ');
    var out = [], seen = {};
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
      if (el.closest('.disabled')) return;
      var tag = el.tagName.toLowerCase();
      if (tag === 'input' || tag === 'select' || tag === 'textarea') {
        if (!seen[el.name + el.value]) { seen[el.name + el.value] = 1; out.push(el); }
        return;
      }
      Array.prototype.forEach.call(el.querySelectorAll('input,select,textarea'), function (c) {
        if (c.getAttribute('type') === 'hidden') return;
        if (!seen[c.name + c.value]) { seen[c.name + c.value] = 1; out.push(c); }
      });
    });
    return out;
  }

  function setValue(el, value) {
    var tag = el.tagName.toLowerCase();
    if (tag === 'input') {
      var t = (el.getAttribute('type') || 'text').toLowerCase();
      if (t === 'checkbox' || t === 'radio') { if (el.value === value || el.getAttribute('data-name') === value) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); } return true; }
    }
    if (tag === 'select') {
      var opt = Array.prototype.find.call(el.options, function (o) { return o.value === value; });
      if (opt) { el.value = opt.value; el.dispatchEvent(new Event('change', { bubbles: true })); return true; }
      return false;
    }
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }

  function fillOne(key, values) {
    var els = elementsFor(key);
    var filled = 0, notes = [];
    els.forEach(function (el) {
      var tag = el.tagName.toLowerCase();
      if (tag === 'input') {
        var t = (el.getAttribute('type') || 'text').toLowerCase();
        if (t === 'checkbox' || t === 'radio') {
          if (values.indexOf(el.value) > -1) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); filled++; }
          return;
        }
        if (values.length) { el.value = values[0]; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); filled++; }
        return;
      }
      if (tag === 'select' && values.length) {
        var opt = Array.prototype.find.call(el.options, function (o) { return o.value === values[0]; });
        if (opt) { el.value = opt.value; el.dispatchEvent(new Event('change', { bubbles: true })); filled++; }
        else notes.push('Không có lựa chọn ' + values[0]);
        return;
      }
      if (tag === 'textarea' && values.length) {
        el.value = values[0];
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        filled++;
      }
    });
    if (!els.length) notes.push('Không tìm thấy ô nhập trong trang');
    return { filled: filled, notes: notes };
  }

  navigator.clipboard.readText().then(function (text) {
    var data;
    try { data = parseClipboard(text); } catch (e) { show('<b>Input Scanner</b><div style="color:#f88">' + esc(e.message) + '</div>'); return; }
    var total = 0, lines = [];
    Object.keys(data.answers || {}).forEach(function (key) {
      var r = fillOne(key, data.answers[key] || []);
      total += r.filled;
      lines.push('<div style="padding:3px 0;border-top:1px solid #333">' + esc(key.split('/').pop().slice(0, 40)) + ': ' + (r.filled ? '<span style="color:#6f6">✔ ' + r.filled + '</span>' : '<span style="color:#f88">✘</span>') + (r.notes.length ? ' <span style="color:#fa6">' + esc(r.notes.join('; ')) + '</span>' : '') + '</div>');
    });
    show('<b>Input Scanner: điền ' + total + ' ô</b><div style="color:#9ca3af;margin:4px 0">Kiểm tra lại rồi bấm Submit.</div>' + lines.join('') + '<div style="margin-top:6px;text-align:right"><button id="__is_fill_x" style="background:#444;color:#fff;border:0;padding:4px 10px;border-radius:4px">Đóng</button></div>');
    panel.addEventListener('click', function (e) { if (e.target.id === '__is_fill_x') panel.remove(); });
  }, function (e) {
    show('<b>Input Scanner</b><div style="color:#f88">Không đọc được clipboard: ' + esc(e.message) + '<br>Hãy copy JSON rồi bấm lại icon extension.</div>');
  });
})();
