(function (g) {
  function esc(s) {
    return (g.CSS && CSS.escape) ? CSS.escape(s) : String(s).replace(/[^\w-]/g, '\\$&');
  }

  function selectorOf(el) {
    if (el.id) return '#' + esc(el.id);
    var parts = [];
    while (el && el.nodeType === 1 && el.tagName !== 'HTML') {
      var part = el.tagName.toLowerCase();
      var parent = el.parentElement;
      if (parent) {
        var same = Array.prototype.filter.call(parent.children, function (c) { return c.tagName === el.tagName; });
        if (same.length > 1) part += ':nth-of-type(' + (same.indexOf(el) + 1) + ')';
      }
      parts.unshift(part);
      el = parent;
    }
    return parts.join(' > ');
  }

  function labelOf(el) {
    var doc = el.ownerDocument, text = '';
    if (el.id) {
      var l = doc.querySelector('label[for="' + esc(el.id) + '"]');
      if (l) text = l.textContent;
    }
    if (!text) { var p = el.closest('label'); if (p) text = p.textContent; }
    if (!text) text = el.getAttribute('aria-label') || '';
    if (!text && el.getAttribute('aria-labelledby')) {
      var ref = doc.getElementById(el.getAttribute('aria-labelledby'));
      if (ref) text = ref.textContent;
    }
    return text.replace(/\s+/g, ' ').trim();
  }

  function analyse(f) {
    var w = [];
    if (!f.label && !f.hidden && f.type !== 'submit' && f.type !== 'button') w.push('Thiếu label');
    if (!f.name && !f.id) w.push('Không có name/id');
    if (f.type === 'password' && !f.autocomplete) w.push('Password thiếu autocomplete');
    if (f.type === 'password' && f.formAction.indexOf('http://') === 0) w.push('Password gửi qua HTTP');
    if (f.hidden) w.push('Field ẩn');
    if (f.type === 'text' && /mail/i.test(f.name + f.id + f.placeholder)) w.push('Nên dùng type=email');
    return w;
  }

  function scan(doc) {
    doc = doc || g.document;
    var out = [];
    Array.prototype.forEach.call(doc.querySelectorAll('input,select,textarea'), function (el, i) {
      var tag = el.tagName.toLowerCase();
      var type = tag === 'input' ? (el.getAttribute('type') || 'text').toLowerCase() : tag;
      var form = el.form;
      var f = {
        index: i + 1,
        tag: tag,
        type: type,
        name: el.getAttribute('name') || '',
        id: el.id || '',
        label: labelOf(el),
        placeholder: el.getAttribute('placeholder') || '',
        required: el.hasAttribute('required'),
        autocomplete: el.getAttribute('autocomplete') || '',
        pattern: el.getAttribute('pattern') || '',
        maxlength: el.getAttribute('maxlength') || '',
        hidden: type === 'hidden',
        form: form ? (form.id || form.getAttribute('name') || 'form') : '',
        formAction: form ? (form.getAttribute('action') || '') : '',
        formMethod: form ? (form.getAttribute('method') || 'get').toLowerCase() : '',
        selector: selectorOf(el),
        el: el
      };
      f.warnings = analyse(f);
      out.push(f);
    });
    return out;
  }

  function toPlain(fields) {
    return fields.map(function (f) {
      var c = {}; for (var k in f) if (k !== 'el') c[k] = f[k]; return c;
    });
  }

  function toCSV(fields) {
    var cols = ['index', 'tag', 'type', 'name', 'id', 'label', 'placeholder', 'required', 'autocomplete', 'form', 'selector', 'warnings'];
    var rows = [cols.join(',')];
    toPlain(fields).forEach(function (f) {
      rows.push(cols.map(function (c) {
        var v = Array.isArray(f[c]) ? f[c].join('; ') : f[c];
        return '"' + String(v).replace(/"/g, '""') + '"';
      }).join(','));
    });
    return rows.join('\n');
  }

  g.InputScanner = { scan: scan, toPlain: toPlain, toCSV: toCSV };
})(typeof window !== 'undefined' ? window : this);
