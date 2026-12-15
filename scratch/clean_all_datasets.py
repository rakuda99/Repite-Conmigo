import json
import os

def deduplicate_deck_sentences(sentences):
    seen = set()
    unique_sentences = []
    removed_count = 0
    for s in sentences:
        es = (s.get('es') or s.get('text') or '').strip().lower()
        if not es:
            unique_sentences.append(s)
            continue
        if es in seen:
            removed_count += 1
            continue
        seen.add(es)
        unique_sentences.append(s)
    return unique_sentences, removed_count

def clean_library_json(file_path):
    if not os.path.exists(file_path):
        print(f"File not found: {file_path}")
        return
    print(f"Cleaning {file_path}...")
    with open(file_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    total_removed = 0
    for deck in data:
        if isinstance(deck, dict) and 'sentences' in deck:
            new_sentences, removed = deduplicate_deck_sentences(deck['sentences'])
            deck['sentences'] = new_sentences
            total_removed += removed

    with open(file_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(f"Done cleaning {file_path}. Total duplicates removed: {total_removed}")

def clean_app_lessons_json(file_path):
    if not os.path.exists(file_path):
        print(f"File not found: {file_path}")
        return
    print(f"Cleaning {file_path}...")
    with open(file_path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    total_removed = 0
    if isinstance(data, dict):
        for level, lessons in data.items():
            if isinstance(lessons, list):
                for lesson in lessons:
                    if isinstance(lesson, dict) and 'sentences' in lesson:
                        new_sentences, removed = deduplicate_deck_sentences(lesson['sentences'])
                        lesson['sentences'] = new_sentences
                        total_removed += removed
    elif isinstance(data, list):
        for lesson in data:
            if isinstance(lesson, dict) and 'sentences' in lesson:
                new_sentences, removed = deduplicate_deck_sentences(lesson['sentences'])
                lesson['sentences'] = new_sentences
                total_removed += removed

    with open(file_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    print(f"Done cleaning {file_path}. Total duplicates removed: {total_removed}")

if __name__ == '__main__':
    clean_library_json('library.json')
    clean_library_json('web-app/src/library.json')
    clean_app_lessons_json('app/src/main/assets/lessons.json')

    # Also check if web-factory has lessons.json
    for p in ['web-factory/src/lessons.json', 'web-factory/public/lessons.json']:
        if os.path.exists(p):
            try:
                clean_library_json(p)
            except:
                clean_app_lessons_json(p)
