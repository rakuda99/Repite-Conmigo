import os

ldb_dir = r"C:\Users\sulai\AppData\Roaming\Repite Conmigo\Local Storage\leveldb"
needle = 'AULA'.encode('utf-16le')
for fname in os.listdir(ldb_dir):
    if fname.endswith(('.ldb', '.log')):
        fpath = os.path.join(ldb_dir, fname)
        try:
            with open(fpath, 'rb') as f:
                content = f.read()
                if needle in content:
                    print(f'Found AULA in {fname} (utf-16le)')
                    idx = content.find(needle)
                    snippet = content[max(0, idx-40):idx+250]
                    try:
                        print('Decoded snippet:', snippet.decode('utf-16le', errors='ignore'))
                    except:
                        pass
        except Exception as e:
            print(f'Error reading {fname}: {e}')
