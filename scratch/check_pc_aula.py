import os, json

ldb_dir = r"C:\Users\sulai\AppData\Roaming\Repite Conmigo\Local Storage\leveldb"

# Let's inspect what customDecks currently has in leveldb
# or check what was loaded
for fname in sorted(os.listdir(ldb_dir), reverse=True):
    if fname.endswith(('.ldb', '.log')):
        try:
            with open(os.path.join(ldb_dir, fname), 'rb') as f:
                content = f.read()
            if b'AULA ch2' in content:
                print('Found in', fname)
        except:
            pass
