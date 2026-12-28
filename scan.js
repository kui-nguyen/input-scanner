(function () {
  var CFG = {
    formUrl: 'https://ee-eu.kobotoolbox.org/x/XEoPvH71',
    root: '/aZuvNnzTKoKPWnZWHRbT2F/',
    defaultModel: { gemini: 'gemini-3.8-flash', claude: 'nghi/claude-sonnet-5.6' },
    defaultBase: 'https://api.anthropic.com'
  };
  function provider() { return LS.getItem('is_provider') || 'gemini'; }
  function keyName() { return provider() === 'gemini' ? 'is_key_gemini' : 'is_key'; }
  function modelName() { return provider() === 'gemini' ? 'is_model_gemini' : 'is_model'; }
  function baseUrl() { return (LS.getItem('is_base') || CFG.defaultBase).replace(/\/+$/, ''); }
  var $ = function (id) { return document.getElementById(id); };
  var LS = window.localStorage;

  var Q = [];          // câu hỏi (đã bỏ dòng header của bảng)
  var cur = 0;
  var ans = {};        // key -> {values:[], conf, note, src}
  var rot = 0;         // độ xoay ảnh khi chụp: 0/90/180/270
  var stream = null;
  var imageData = null; // dataURL ảnh hiện tại

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- nạp câu hỏi ----------
  function buildQuestions(schema) {
    var out = [], header = '';
    schema.forEach(function (s) {
      if (/_header$/.test(s.k)) { header = s.l; return; }
      var inMatrix = s.k.split('/').length > 2 && s.k.indexOf('/') > -1;
      var q = {
        k: s.k, t: s.t, g: s.g, opts: s.o || [],
        label: s.l,
        matrix: inMatrix ? header : ''
      };
      q.full = (q.matrix ? q.matrix + ' → ' : '') + s.l;
      out.push(q);
    });
    return out;
  }

  // ---------- lưu trạng thái ----------
  function save() { LS.setItem('is_state', JSON.stringify({ ans: ans, cur: cur })); }
  function load() {
    try { var s = JSON.parse(LS.getItem('is_state') || '{}'); ans = s.ans || {}; cur = Math.min(s.cur || 0, Q.length - 1); } catch (e) { ans = {}; }
  }

  // ---------- hiển thị câu hỏi ----------
  function renderQ() {
    var q = Q[cur], a = ans[q.k] || { values: [] };
    $('title').textContent = 'Câu ' + (cur + 1) + '/' + Q.length;
    var h = '';
    if (q.g) h += '<div class="chip">' + esc(q.g) + '</div>';
    h += '<div class="q">' + esc(q.full) + badge(a) + '</div>';
    if (q.t === 'text') {
      h += '<textarea id="txt" rows="3" placeholder="Nhập hoặc đọc từ ảnh...">' + esc(a.values[0] || '') + '</textarea>';
    } else {
      q.opts.forEach(function (o, i) {
        var on = a.values.indexOf(o[0]) > -1;
        h += '<label class="opt' + (on ? ' on' : '') + '"><input type="' + (q.t === 'one' ? 'radio' : 'checkbox') + '" name="o" value="' + esc(o[0]) + '"' + (on ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
      });
    }
    if (a.note) h += '<div class="note">⚠ ' + esc(a.note) + '</div>';
    $('qcard').innerHTML = h;
    window.scrollTo(0, 0);
  }

  function badge(a) {
    if (!a || !a.src) return '';
    var m = { high: 'chắc', medium: 'tạm', low: 'nghi ngờ', manual: 'tay' };
    return '<span class="badge ' + (a.src === 'manual' ? 'manual' : a.conf) + '">' + (a.src === 'manual' ? 'nhập tay' : 'AI: ' + m[a.conf]) + '</span>';
  }

  function collect() {
    var q = Q[cur], old = ans[q.k] || {};
    var vals;
    if (q.t === 'text') { vals = [($('txt').value || '').trim()].filter(Boolean); }
    else { vals = Array.prototype.map.call(document.querySelectorAll('#qcard input:checked'), function (x) { return x.value; }); }
    var same = JSON.stringify(vals) === JSON.stringify(old.values || []);
    if (same) return;
    ans[q.k] = vals.length ? { values: vals, conf: 'high', note: '', src: 'manual' } : undefined;
    if (!vals.length) delete ans[q.k];
    save();
  }

  $('qcard').addEventListener('change', function () { collect(); renderQ(); });
  $('qcard').addEventListener('input', function (e) { if (e.target.id === 'txt') { collect(); } });

  function go(i) {
    collect();
    cur = Math.max(0, Math.min(Q.length - 1, i));
    save();
    if (i >= Q.length) { showList(); return; }
    renderQ();
  }
  $('btnPrev').onclick = function () { go(cur - 1); };
  $('btnSkip').onclick = function () { go(cur + 1); };
  $('btnNext').onclick = function () { go(cur + 1); };

  // ---------- danh sách / xuất ----------
  function showList() {
    collect();
    $('viewScan').classList.add('hidden');
    $('viewList').classList.remove('hidden');
    $('nav').classList.add('hidden');
    $('title').textContent = 'Danh sách đáp án';
    var done = 0;
    var h = Q.map(function (q, i) {
      var a = ans[q.k];
      var txt;
      if (!a || !a.values.length) txt = '<span class="e">chưa có</span>';
      else {
        done++;
        txt = '<span class="v">' + esc(a.values.map(function (v) { return labelOf(q, v); }).join('; ')) + '</span>' + badge(a);
      }
      return '<div class="sum" data-i="' + i + '"><div class="n">' + (i + 1) + '</div><div><div>' + esc(q.full.slice(0, 110)) + '</div>' + txt + '</div></div>';
    }).join('');
    $('summary').innerHTML = '<b>' + done + '/' + Q.length + ' câu đã có đáp án</b>' + h;
  }
  function hideList() {
    $('viewList').classList.add('hidden');
    $('viewScan').classList.remove('hidden');
    $('nav').classList.remove('hidden');
    renderQ();
  }
  function labelOf(q, v) {
    if (q.t === 'text') return v;
    for (var i = 0; i < q.opts.length; i++) if (q.opts[i][0] === v) return q.opts[i][1];
    return v;
  }
  $('btnList').onclick = function () { if ($('viewList').classList.contains('hidden')) showList(); else hideList(); };
  $('summary').onclick = function (e) {
    var r = e.target.closest('.sum');
    if (r) { cur = +r.getAttribute('data-i'); save(); hideList(); }
  };

  function buildUrl() {
    var parts = [];
    Q.forEach(function (q) {
      var a = ans[q.k];
      if (!a || !a.values.length) return;
      parts.push('d[' + CFG.root + q.k + ']=' + encodeURIComponent(a.values.join(' ')));
    });
    return CFG.formUrl + '?' + parts.join('&');
  }
  $('btnOpen').onclick = function () { window.open(buildUrl(), '_blank'); };
  $('btnCopyJson').onclick = function () {
    var payload = { form: CFG.formUrl, root: CFG.root, answers: {} };
    Q.forEach(function (q) {
      var a = ans[q.k];
      if (a && a.values.length) payload.answers[q.k] = a.values;
    });
    var txt = JSON.stringify(payload);
    var done = function () {
      var t = $('btnCopyJson').textContent;
      $('btnCopyJson').textContent = 'Đã sao chép ✓';
      setTimeout(function () { $('btnCopyJson').textContent = t; }, 1500);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { prompt('Sao chép JSON:', txt); });
    else prompt('Sao chép JSON:', txt);
  };
  $('btnNew').onclick = function () {
    if (!confirm('Xóa toàn bộ đáp án hiện tại và bắt đầu học sinh mới?')) return;
    ans = {}; cur = 0; save(); imageData = null; $('still').classList.add('hidden'); hideList();
  };

  // ---------- camera ----------
  function startCam() {
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
      .then(function (s) {
        stream = s;
        var v = $('video');
        v.srcObject = s; v.classList.remove('hidden'); $('still').classList.add('hidden');
        v.play();
        $('btnSnap').textContent = '📸 Chụp & đọc';
      }).catch(function (e) { status('Không mở được camera: ' + e.message + ' (cần HTTPS hoặc localhost)', true); });
  }
  function stopCam() {
    if (stream) stream.getTracks().forEach(function (t) { t.stop(); });
    stream = null; $('video').classList.add('hidden');
  }

  // Nút chính: chưa có camera -> bật; có camera -> chụp + tự đọc cả ảnh
  $('btnSnap').onclick = function () {
    if (!stream) { startCam(); return; }
    if (!snap()) return;
    stopCam();
    readAll();
  };

  $('file').onchange = function (e) {
    var f = e.target.files[0]; if (!f) return;
    var img = new Image();
    img.onload = function () { drawToData(img, img.naturalWidth, img.naturalHeight); updateReadRow(); readAll(); };
    img.src = URL.createObjectURL(f);
    e.target.value = '';
  };

  var srcImg = null;
  function drawToData(src, w, h) {
    srcImg = { el: src, w: w, h: h };
    showStill();
  }
  function showStill() {
    var s = srcImg; if (!s) return;
    var scale = Math.min(1, 1568 / Math.max(s.w, s.h));
    var W = Math.round(s.w * scale), H = Math.round(s.h * scale);
    var c = document.createElement('canvas');
    var sw = (rot % 180) ? H : W, sh = (rot % 180) ? W : H;
    c.width = sw; c.height = sh;
    var ctx = c.getContext('2d');
    ctx.translate(sw / 2, sh / 2); ctx.rotate(rot * Math.PI / 180);
    ctx.drawImage(s.el, -W / 2, -H / 2, W, H);
    imageData = c.toDataURL('image/jpeg', 0.85);
    var st = $('still'); st.src = imageData; st.classList.remove('hidden');
  }
  function snap() {
    var v = $('video');
    if (stream && v.videoWidth) {
      var c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
      c.getContext('2d').drawImage(v, 0, 0);
      drawToData(c, c.width, c.height);
      return true;
    }
    return !!srcImg;
  }

  // ---------- AI ----------
  function status(t, bad) { $('status').textContent = t || ''; $('status').style.color = bad ? '#fca5a5' : ''; }

  function schemaFor(list) {
    return {
      type: 'object',
      properties: {
        answers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'integer', description: 'Số thứ tự câu hỏi như trong danh sách' },
              values: { type: 'array', items: { type: 'string' }, description: 'Chọn một: 0 hoặc 1 mã lựa chọn. Chọn nhiều: các mã đã đánh dấu. Văn bản: một chuỗi đã chép lại. Rỗng nếu không thấy câu này hoặc học sinh bỏ trống.' },
              confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
              note: { type: 'string', description: 'Ghi chú ngắn nếu có điều bất thường (ô bị tô đen, gạch bỏ, đánh dấu 2 ô, chữ khó đọc). Để trống nếu rõ ràng.' }
            },
            required: ['id', 'values', 'confidence']
          }
        }
      },
      required: ['answers']
    };
  }

  function promptFor(list) {
    var lines = list.map(function (q, n) {
      var kind = q.t === 'one' ? 'CHỌN MỘT' : q.t === 'many' ? 'CHỌN NHIỀU' : 'VĂN BẢN';
      var s = (n + 1) + '. [' + kind + '] ' + q.full;
      if (q.opts.length) s += '\n   Lựa chọn: ' + q.opts.map(function (o) { return o[0] + ' = ' + o[1]; }).join(' | ');
      return s;
    });
    return 'Đây là ảnh chụp tờ phiếu khảo sát của học sinh tiểu học (tiếng Việt). Ảnh có thể bị xoay ngang, mờ hoặc chụp lệch; hãy tự nhận ra hướng đọc.\n' +
      'Hãy tìm các câu hỏi dưới đây trong ảnh và ghi lại đáp án học sinh đã đánh dấu hoặc viết. Chỉ báo các câu thật sự nhìn thấy trong ảnh.\n\n' + lines.join('\n') + '\n\n' +
      'Quy tắc:\n' +
      '- Ô vuông có dấu X (hoặc dấu tích) là đã chọn. Ô trống là không chọn.\n' +
      '- Ô bị tô kín hoặc gạch loạn thường là học sinh đã HỦY lựa chọn đó: đừng tính là chọn, và ghi chú lại.\n' +
      '- Với câu CHỌN MỘT mà thấy nhiều hơn một ô có dấu, trả về ô có vẻ là đáp án cuối cùng, đặt confidence = low và nói rõ trong note.\n' +
      '- Chữ bị gạch ngang là đã xóa: bỏ qua phần đó.\n' +
      '- Với VĂN BẢN, chép nguyên văn chữ viết tay, giữ dấu tiếng Việt; chỗ không đọc được thì ghi [?]. Đừng đoán thêm ý.\n' +
      '- Với Trường/Xã/Dân tộc viết tay, chỉ chọn mã khi khớp rõ với một lựa chọn; nếu không chắc để values rỗng và nêu trong note.\n' +
      '- Học sinh bỏ trống thì values rỗng (không cần trả về nếu câu không xuất hiện trong ảnh).\n' +
      (provider() === 'gemini' ? 'Chỉ trả về JSON dạng {"answers":[{"id":số,"values":[...],"confidence":"high|medium|low","note":"..."}]}.' : 'Gọi công cụ record_answers với kết quả.');
  }

  async function ask(list) {
    var key = LS.getItem(keyName());
    if (!key) { $('dlg').showModal(); throw new Error('Chưa có API key'); }
    if (!snap() || !imageData) throw new Error('Chưa có ảnh: bật camera hoặc chọn ảnh');
    showStill();
    var model = LS.getItem(modelName()) || CFG.defaultModel[provider()];
    var b64 = imageData.split(',')[1];
    var r, j;
    if (provider() === 'gemini') {
      var body = {
        contents: [{ role: 'user', parts: [
          { inline_data: { mime_type: 'image/jpeg', data: b64 } },
          { text: promptFor(list) }
        ] }],
        generationConfig: { temperature: 0, responseMimeType: 'application/json', responseSchema: gemSchema(schemaFor(list)) }
      };
      r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify(body)
      });
      j = await r.json();
      if (!r.ok) throw new Error((j.error && j.error.message) || ('Lỗi ' + r.status));
      var txt = (((j.candidates || [])[0] || {}).content || {}).parts;
      txt = txt && txt.map(function (p) { return p.text || ''; }).join('');
      if (!txt) throw new Error('AI không trả kết quả');
      return (JSON.parse(txt).answers) || [];
    }
    var body2 = {
      model: model,
      max_tokens: 3000,
      tools: [{ name: 'record_answers', description: 'Ghi lại các đáp án đọc được từ ảnh', input_schema: schemaFor(list) }],
      tool_choice: { type: 'tool', name: 'record_answers' },
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: b64 } },
        { type: 'text', text: promptFor(list) }
      ] }]
    };
    r = await fetch(baseUrl() + '/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify(body2)
    });
    j = await r.json();
    if (!r.ok) throw new Error((j.error && j.error.message) || ('Lỗi ' + r.status));
    var tool = (j.content || []).filter(function (c) { return c.type === 'tool_use'; })[0];
    if (!tool) throw new Error('AI không trả kết quả');
    return tool.input.answers || [];
  }

  function gemSchema(s) {
    if (Array.isArray(s)) return s.map(gemSchema);
    if (s && typeof s === 'object') {
      var o = {};
      Object.keys(s).forEach(function (k) {
        o[k] = (k === 'type' && typeof s[k] === 'string') ? s[k].toUpperCase() : gemSchema(s[k]);
      });
      return o;
    }
    return s;
  }

  function validValues(q, vals) {
    if (q.t === 'text') return vals.slice(0, 1);
    var ok = q.opts.map(function (o) { return o[0]; });
    vals = vals.filter(function (v) { return ok.indexOf(v) > -1; });
    return q.t === 'one' ? vals.slice(0, 1) : vals;
  }

  function apply(list, res) {
    var n = 0;
    res.forEach(function (r) {
      var q = list[r.id - 1]; if (!q) return;
      var vals = validValues(q, r.values || []);
      if (!vals.length) {
        if (r.note) ans[q.k] = ans[q.k] || { values: [], conf: 'low', note: r.note, src: 'ai' };
        if (ans[q.k] && !ans[q.k].values.length) delete ans[q.k];
        return;
      }
      ans[q.k] = { values: vals, conf: r.confidence || 'medium', note: r.note || '', src: 'ai' };
      n++;
    });
    save();
    return n;
  }

  function friendlyError(e) {
    var msg = e && e.message || String(e);
    if (/x-api-key|authentication/i.test(msg)) return 'API key không đúng — bấm ⚙ để nhập lại key.';
    if (/quota/i.test(msg)) return 'Hết token — cần nạp thêm cho key AI.';
    if (/network|fetch|failed/i.test(msg)) return 'Lỗi mạng — kiểm tra internet rồi thử lại.';
    return msg;
  }

  async function readOne() {
    var q = Q[cur];
    status('Đang đọc câu ' + (cur + 1) + '...');
    $('btnSnap').disabled = true;
    try {
      var res = await ask([q]);
      var n = apply([q], res);
      var a = ans[q.k];
      status(n ? 'Đã điền. Kiểm tra rồi bấm Tiếp.' : (res[0] && res[0].note ? res[0].note : 'Không thấy đáp án cho câu này trong ảnh.'), !n);
      renderQ();
      if (a && a.conf === 'high' && !a.note && $('autoAdv').checked) setTimeout(function () { go(cur + 1); }, 600);
    } catch (e) { status(friendlyError(e), true); }
    $('btnSnap').disabled = false;
  }

  async function readAll() {
    var list = Q.slice(cur, cur + 12);
    status('Đang đọc ' + list.length + ' câu tiếp theo...');
    $('btnSnap').disabled = true;
    try {
      var res = await ask(list);
      var n = apply(list, res);
      // nhảy tới câu chưa có đáp án tiếp theo
      var next = -1;
      for (var i = cur + 1; i < Q.length; i++) { if (!ans[Q[i].k] || !ans[Q[i].k].values.length) { next = i; break; } }
      status(n ? 'Đã điền ' + n + ' câu. Kiểm tra rồi bấm Tiếp.' : 'Không thấy câu nào trong ảnh.');
      cur = next > -1 ? next : cur;
      renderQ();
    } catch (e) { status(friendlyError(e), true); }
    $('btnSnap').disabled = false;
  }
  $('btnReadOne').onclick = readOne;
  $('btnReadAll').onclick = readAll;
  // rowRead chỉ hiện khi đã có ảnh (chọn ảnh từ máy)
  function updateReadRow() {
    var has = !!srcImg;
    $('rowRead').classList.toggle('hidden', !has);
    $('btnSnap').classList.toggle('hidden', has);
  }

  // ---------- cài đặt ----------
  function fillSettings() {
    $('prov').value = provider();
    $('key').value = LS.getItem(keyName()) || '';
    $('base').value = LS.getItem('is_base') || '';
    $('model').value = LS.getItem(modelName()) || CFG.defaultModel[provider()];
  }
  $('prov').onchange = function () { LS.setItem('is_provider', $('prov').value); fillSettings(); };
  $('btnSet').onclick = function () {
    fillSettings();
    $('autoAdv').checked = LS.getItem('is_auto') === '1';
    $('dlg').showModal();
  };
  $('dlgOk').onclick = function () {
    LS.setItem('is_provider', $('prov').value);
    LS.setItem(keyName(), $('key').value.trim());
    LS.setItem('is_base', $('base').value.trim());
    LS.setItem(modelName(), $('model').value.trim() || CFG.defaultModel[provider()]);
    LS.setItem('is_auto', $('autoAdv').checked ? '1' : '0');
    $('dlg').close();
  };
  $('autoAdv').checked = LS.getItem('is_auto') === '1';

  // ---------- khởi động ----------
  fetch('schema.json').then(function (r) { return r.json(); }).then(function (s) {
    Q = buildQuestions(s);
    load();
    renderQ();
  }).catch(function (e) { $('qcard').textContent = 'Không nạp được schema.json: ' + e.message; });

  window.__scan = { buildUrl: function () { return buildUrl(); }, state: function () { return { Q: Q, ans: ans }; }, apply: apply, ask: ask };
})();
