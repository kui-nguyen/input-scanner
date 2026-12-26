(function () {
  var $ = function (id) { return document.getElementById(id); };
  var last = [];

  var SAMPLE = '<form action="http://example.com/login" method="post">' +
    '<label for="u">Tên đăng nhập</label><input id="u" name="user" required>' +
    '<input type="password" name="pw" placeholder="Mật khẩu">' +
    '<input type="text" name="email" placeholder="Email">' +
    '<input type="hidden" name="csrf" value="x">' +
    '<select name="country"><option>VN</option></select>' +
    '<textarea name="note" aria-label="Ghi chú"></textarea></form>';

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  function render(fields) {
    last = fields;
    var warn = fields.filter(function (f) { return f.warnings.length; }).length;
    $('summary').textContent = fields.length + ' field, ' + warn + ' có cảnh báo';
    $('export').hidden = !fields.length;
    $('out').innerHTML = fields.map(function (f) {
      return '<div class="card' + (f.warnings.length ? ' warn' : '') + '">' +
        '<span class="tag">#' + f.index + '</span><span class="tag">' + esc(f.type) + '</span>' +
        '<b>' + esc(f.name || f.id || '(không tên)') + '</b>' +
        (f.required ? ' <span class="tag">required</span>' : '') +
        (f.label ? '<div>' + esc(f.label) + '</div>' : '') +
        (f.placeholder ? '<div class="meta">placeholder: ' + esc(f.placeholder) + '</div>' : '') +
        (f.autocomplete ? '<div class="meta">autocomplete: ' + esc(f.autocomplete) + '</div>' : '') +
        (f.form ? '<div class="meta">' + esc(f.form) + ' → ' + esc(f.formMethod.toUpperCase()) + ' ' + esc(f.formAction) + '</div>' : '') +
        '<div class="meta">' + esc(f.selector) + '</div>' +
        f.warnings.map(function (w) { return '<div class="w">⚠ ' + esc(w) + '</div>'; }).join('') +
        '</div>';
    }).join('');
  }

  function run() {
    var doc = new DOMParser().parseFromString($('src').value, 'text/html');
    render(InputScanner.scan(doc));
  }

  function copy(text, btn) {
    var done = function () { var t = btn.textContent; btn.textContent = 'Đã sao chép'; setTimeout(function () { btn.textContent = t; }, 1200); };
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(done); else { prompt('Sao chép:', text); }
  }

  $('scan').onclick = run;
  $('sample').onclick = function () { $('src').value = SAMPLE; run(); };
  $('file').onchange = function (e) {
    var f = e.target.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () { $('src').value = r.result; run(); };
    r.readAsText(f);
  };
  $('json').onclick = function () { copy(JSON.stringify(InputScanner.toPlain(last), null, 2), $('json')); };
  $('csv').onclick = function () { copy(InputScanner.toCSV(last), $('csv')); };

  Promise.all([fetch('scanner.js'), fetch('overlay.js')]).then(function (rs) {
    return Promise.all(rs.map(function (r) { return r.text(); }));
  }).then(function (t) {
    var code = 'javascript:' + encodeURIComponent('(function(){' + t[0] + '\n' + t[1] + '})()');
    $('bm').href = code;
    $('copybm').onclick = function () { copy(code, $('copybm')); };
  }).catch(function () { $('bm').textContent = 'Cần chạy qua http(s) để tạo bookmarklet'; });

  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js');
})();
