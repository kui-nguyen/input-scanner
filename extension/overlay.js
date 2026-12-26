var fields = InputScanner.scan(document);
var old = document.getElementById('__is_panel');
if (old) old.remove();
document.querySelectorAll('[data-is-mark]').forEach(function (e) {
  e.style.outline = e.getAttribute('data-is-mark');
  e.removeAttribute('data-is-mark');
});
var p = document.createElement('div');
p.id = '__is_panel';
p.style.cssText = 'position:fixed;z-index:2147483647;left:0;right:0;bottom:0;max-height:45vh;overflow:auto;background:#111;color:#eee;font:13px/1.4 system-ui,sans-serif;padding:10px;box-shadow:0 -2px 12px #0008';
var h = '<div style="display:flex;justify-content:space-between;margin-bottom:6px"><b>Input Scanner: ' + fields.length + ' field</b><button id="__is_x" style="background:#444;color:#fff;border:0;padding:4px 10px;border-radius:4px">Đóng</button></div>';
fields.forEach(function (f) {
  h += '<div data-i="' + f.index + '" style="padding:6px 0;border-top:1px solid #333"><b>#' + f.index + '</b> ' + f.type +
    ' <span style="color:#8cf">' + (f.name || f.id || '(không tên)') + '</span> ' + (f.label ? '— ' + f.label : '') +
    (f.required ? ' <span style="color:#fc6">*</span>' : '') +
    (f.warnings.length ? '<div style="color:#f88">⚠ ' + f.warnings.join(' · ') + '</div>' : '') + '</div>';
});
p.innerHTML = h;
document.body.appendChild(p);
fields.forEach(function (f) {
  f.el.setAttribute('data-is-mark', f.el.style.outline || '');
  f.el.style.outline = '2px solid ' + (f.warnings.length ? '#f55' : '#3c6');
});
p.addEventListener('click', function (e) {
  if (e.target.id === '__is_x') {
    p.remove();
    document.querySelectorAll('[data-is-mark]').forEach(function (x) {
      x.style.outline = x.getAttribute('data-is-mark');
      x.removeAttribute('data-is-mark');
    });
    return;
  }
  var row = e.target.closest('[data-i]');
  if (row) fields[row.getAttribute('data-i') - 1].el.scrollIntoView({ block: 'center', behavior: 'smooth' });
});
