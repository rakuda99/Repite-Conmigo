import os, re, json

ldb_dir = r"C:\Users\sulai\AppData\Roaming\Repite Conmigo\Local Storage\leveldb"

for fname in os.listdir(ldb_dir):
    if fname.endswith(('.ldb', '.log')):
        fpath = os.path.join(ldb_dir, fname)
        try:
            with open(fpath, 'rb') as f:
                data = f.read()
            # search for repite_custom_decks
            for m in re.finditer(b'repite_custom_decks', data):
                idx = m.start()
                print(f'Found repite_custom_decks in {fname} at {idx}')
                # try to extract json after it
                sub = data[idx:idx+50000]
                # Try utf-16le or utf-8
                for enc in ['utf-8', 'utf-16le', 'latin1']:
                    try:
                        s = sub.decode(enc, errors='ignore')
                        j_idx = s.find('[{')
                        if j_idx != -1:
                            # find closing }]
                            j_end = s.rfind('}]')
                            if j_end != -1:
                                j_str = s[j_idx:j_end+2]
                                parsed = json.loads(j_str)
                                print(f'Successfully parsed JSON ({enc}), total decks: {len(parsed)}')
                                for d in parsed:
                                    t = d.get('title')
                                    print('Deck title:', t, 'sentences count:', len(d.get('sentences', [])))
                                    for sent in d.get('sentences', []):
                                        ar = sent.get('ar') or sent.get('text') or ''
                                        es = sent.get('es') or sent.get('text') or ''
                                        if 'الصينية' in ar or 'chino' in es.lower() or 'china' in es.lower():
                                            print(f'   Card: es="{es}", ar="{ar}"')
                                break
                    except Exception as e:
                        pass
        except Exception as e:
            pass
