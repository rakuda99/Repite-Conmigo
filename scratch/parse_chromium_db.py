import os, json

ldb_dir = r"C:\Users\sulai\AppData\Roaming\Repite Conmigo\Local Storage\leveldb"

for fname in os.listdir(ldb_dir):
    if fname.endswith(('.ldb', '.log')):
        fpath = os.path.join(ldb_dir, fname)
        try:
            with open(fpath, 'rb') as f:
                content = f.read()
            # Chromium local storage stores key like b'repite_custom_decks'
            needle = b'repite_custom_decks'
            pos = 0
            while True:
                idx = content.find(needle, pos)
                if idx == -1:
                    break
                pos = idx + len(needle)
                chunk = content[idx:idx+100000]
                # In Chromium, after the key comes \x01 then UTF-16LE characters
                # Let's search for \x01[ or \x01{
                val_start = idx + len(needle)
                # find first occurrence of '[' or '{' in utf-16
                u16_bracket = b'[\x00{\x00'
                b_idx = content.find(u16_bracket, val_start, val_start + 1000)
                if b_idx != -1:
                    # extract utf-16 string
                    # let's decode from b_idx
                    try:
                        raw = content[b_idx:b_idx+80000]
                        decoded = raw.decode('utf-16le', errors='ignore')
                        # find valid JSON
                        end = decoded.rfind(']')
                        if end != -1:
                            jstr = decoded[:end+1]
                            parsed = json.loads(jstr)
                            print(f'PARSED from {fname} (utf-16le): {len(parsed)} decks')
                            for d in parsed:
                                t = d.get('title')
                                sents = d.get('sentences', [])
                                print(f'  Deck id={d.get("id")}, title={t}, sentences={len(sents)}')
                                seen = set()
                                dups = []
                                for s in sents:
                                    es = (s.get('es') or s.get('text') or '').strip().lower()
                                    ar = s.get('ar') or s.get('text') or ''
                                    if es in seen:
                                        dups.append((es, ar))
                                    seen.add(es)
                                    if 'الصين' in ar or 'chino' in es:
                                        print(f'    Card found: es="{es}", ar="{ar}"')
                                if dups:
                                    print(f'    --> DUPLICATES in {t}: {len(dups)} duplicates!')
                                    for desp, dar in dups[:5]:
                                        print(f'        dup: {desp} ({dar})')
                    except Exception as err:
                        print('Decode error:', err)
        except Exception as e:
            pass
