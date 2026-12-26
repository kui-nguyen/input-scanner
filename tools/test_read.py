# -*- coding: utf-8 -*-
"""Chạy thử đọc ảnh mẫu bằng Claude (key từ biến môi trường Windows), ghi results.json."""
import base64, glob, json, os, sys, urllib.request

KEY = os.environ['ANTHROPIC_API_KEY']
BASE = os.environ.get('ANTHROPIC_BASE_URL', 'https://api.anthropic.com').rstrip('/')
MODEL = os.environ.get('MODEL', 'nghi/claude-sonnet-5.6')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

schema = json.load(open(os.path.join(ROOT, 'schema.json'), encoding='utf-8'))
Q, header = [], ''
for s in schema:
    if s['k'].endswith('_header'):
        header = s['l']
        continue
    matrix = header if len(s['k'].split('/')) > 2 else ''
    Q.append({'k': s['k'], 't': s['t'], 'opts': s['o'] or [],
              'full': (matrix + ' → ' if matrix else '') + s['l']})

lines = []
for n, q in enumerate(Q):
    kind = {'one': 'CHỌN MỘT', 'many': 'CHỌN NHIỀU', 'text': 'VĂN BẢN'}[q['t']]
    s = f"{n+1}. [{kind}] {q['full']}"
    if q['opts']:
        s += '\n   Lựa chọn: ' + ' | '.join(f'{o[0]} = {o[1]}' for o in q['opts'])
    lines.append(s)

PROMPT = ('Đây là ảnh chụp tờ phiếu khảo sát của học sinh tiểu học (tiếng Việt). Ảnh có thể bị xoay ngang, mờ hoặc chụp lệch; hãy tự nhận ra hướng đọc.\n'
          'Hãy tìm các câu hỏi dưới đây trong ảnh và ghi lại đáp án học sinh đã đánh dấu hoặc viết. Chỉ báo các câu thật sự nhìn thấy trong ảnh.\n\n'
          + '\n'.join(lines) + '\n\nQuy tắc:\n'
          '- Ô vuông có dấu X (hoặc dấu tích) là đã chọn. Ô trống là không chọn.\n'
          '- Ô bị tô kín hoặc gạch loạn thường là học sinh đã HỦY lựa chọn đó: đừng tính là chọn, và ghi chú lại.\n'
          '- Với câu CHỌN MỘT mà thấy nhiều hơn một ô có dấu, trả về ô có vẻ là đáp án cuối cùng, đặt confidence = low và nói rõ trong note.\n'
          '- Chữ bị gạch ngang là đã xóa: bỏ qua phần đó.\n'
          '- Với VĂN BẢN, chép nguyên văn chữ viết tay, giữ dấu tiếng Việt; chỗ không đọc được thì ghi [?]. Đừng đoán thêm ý.\n'
          '- Với Trường/Xã/Dân tộc viết tay, chỉ chọn mã khi khớp rõ với một lựa chọn; nếu không chắc để values rỗng và nêu trong note.\n'
          '- Học sinh bỏ trống thì values rỗng (không cần trả về nếu câu không xuất hiện trong ảnh).\n'
          'Gọi công cụ record_answers với kết quả.')

TOOL = {'name': 'record_answers', 'description': 'Ghi lại các đáp án đọc được từ ảnh',
        'input_schema': {'type': 'object', 'properties': {'answers': {'type': 'array', 'items': {
            'type': 'object', 'properties': {
                'id': {'type': 'integer'},
                'values': {'type': 'array', 'items': {'type': 'string'}},
                'confidence': {'type': 'string', 'enum': ['high', 'medium', 'low']},
                'note': {'type': 'string'}},
            'required': ['id', 'values', 'confidence']}}}, 'required': ['answers']}}

files = sorted(glob.glob(os.path.join(ROOT, 'samples', '*.jpg')))
limit = int(sys.argv[1]) if len(sys.argv) > 1 else len(files)
only_err = '--retry-err' in sys.argv
results_path = os.path.join(ROOT, 'tools', 'results.json')
results = {}
if os.path.exists(results_path):
    try:
        old = json.load(open(results_path, encoding='utf-8'))
        if isinstance(old, dict):
            results = {k: v for k, v in old.items() if not isinstance(v, dict) or 'error' not in v}
    except Exception:
        pass

for f in files[:limit]:
    name = os.path.basename(f)[:13]
    if only_err and name in results:
        continue
    data = base64.b64encode(open(f, 'rb').read()).decode()
    body = {'model': MODEL, 'max_tokens': 4000, 'tools': [TOOL],
            'tool_choice': {'type': 'tool', 'name': 'record_answers'},
            'messages': [{'role': 'user', 'content': [
                {'type': 'image', 'source': {'type': 'base64', 'media_type': 'image/jpeg', 'data': data}},
                {'type': 'text', 'text': PROMPT}]}]}
    req = urllib.request.Request(BASE + '/v1/messages', json.dumps(body).encode(),
                                 {'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01'})
    name = os.path.basename(f)[:13]
    try:
        j = json.load(urllib.request.urlopen(req, timeout=300))
        ans = [c for c in j['content'] if c['type'] == 'tool_use'][0]['input']['answers']
        out = []
        for a in sorted(ans, key=lambda a: a['id']):
            q = Q[a['id'] - 1]
            lab = {o[0]: o[1] for o in q['opts']}
            out.append({'id': a['id'], 'q': q['full'][-60:], 'values': [lab.get(v, v) for v in a['values']],
                        'conf': a['confidence'], 'note': a.get('note', '')})
        results[name] = out
        print(name, 'ok', len(out), 'cau', flush=True)
    except Exception as e:
        # lỗi 429: đợi 20s rồi thử lại thêm 2 lần
        if getattr(e, 'code', None) == 429:
            for _ in range(2):
                import time
                time.sleep(20)
                try:
                    j = json.load(urllib.request.urlopen(req, timeout=300))
                    ans = [c for c in j['content'] if c['type'] == 'tool_use'][0]['input']['answers']
                    out = []
                    for a in sorted(ans, key=lambda a: a['id']):
                        q = Q[a['id'] - 1]
                        lab = {o[0]: o[1] for o in q['opts']}
                        out.append({'id': a['id'], 'q': q['full'][-60:], 'values': [lab.get(v, v) for v in a['values']],
                                    'conf': a['confidence'], 'note': a.get('note', '')})
                    results[name] = out
                    print(name, 'ok(retry)', len(out), 'cau', flush=True)
                    break
                except Exception as e2:
                    e = e2
            else:
                pass
            if name in results:
                continue
        try:
            body_txt = getattr(e, 'read', lambda: b'')().decode('utf-8', 'ignore')[:300]
        except Exception:
            body_txt = ''
        results[name] = {'error': str(e), 'body': body_txt}
        print(name, 'LOI', e, body_txt, flush=True)

json.dump(results, open(results_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('DONE:', len([k for k in results if not isinstance(results[k], dict)]), '/', limit, 'anh ok')
