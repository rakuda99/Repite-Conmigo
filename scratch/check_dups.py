import json
from collections import Counter

def check_duplicates(path):
    print(f'=== Checking {path} ===')
    try:
        with open(path, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except Exception as e:
        print(f'Failed to open {path}: {e}')
        return

    # Handle if lessons.json format
    if isinstance(data, dict):
        # GlobalLesson format
        metadata = data.get('metadata', {})
        content = data.get('content', [])
        print(f'Single GlobalLesson: {metadata.get("title")}, content items: {len(content)}')
        counter = Counter()
        dups = 0
        for item in content:
            txt = (item.get('original_text') or '').strip().lower()
            if txt in counter:
                dups += 1
            counter[txt] += 1
        print(f'Internal duplicates in {path}: {dups}')
        return

    decks = data
    total_decks = len(decks)
    decks_with_internal_dups = 0
    total_internal_dups = 0
    global_counter = Counter()

    for d in decks:
        if not isinstance(d, dict):
            continue
        title = d.get('title')
        if isinstance(title, dict):
            title = title.get('ar-SA') or title.get('en-US') or ''
        elif isinstance(title, str):
            pass
        else:
            title = str(title)

        sentences = d.get('sentences', [])
        seen_in_deck = set()
        deck_dups = 0
        for s in sentences:
            es = (s.get('es') or s.get('text') or '').strip().lower()
            if not es:
                continue
            global_counter[es] += 1
            if es in seen_in_deck:
                deck_dups += 1
            seen_in_deck.add(es)
        if deck_dups > 0:
            decks_with_internal_dups += 1
            total_internal_dups += deck_dups
            print(f'Deck "{title}" has {deck_dups} duplicate cards inside it!')

    print(f'Summary {path}: {total_decks} decks, {decks_with_internal_dups} decks have internal duplicates ({total_internal_dups} duplicate cards).')
    cross_dups = {k: v for k, v in global_counter.items() if v > 1}
    print(f'Total distinct cards appearing across multiple decks or multiple times: {len(cross_dups)}')

if __name__ == '__main__':
    check_duplicates('web-app/src/library.json')
    check_duplicates('library.json')
    check_duplicates('app/src/main/assets/lessons.json')
