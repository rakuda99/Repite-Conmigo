import json
from collections import Counter

def check_app_lessons(path):
    print(f'=== Checking {path} ===')
    with open(path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    total_lessons = 0
    lessons_with_dups = 0
    total_dups = 0
    global_counter = Counter()

    for level, lessons in data.items():
        for l in lessons:
            total_lessons += 1
            sentences = l.get('sentences', [])
            seen = set()
            l_dups = 0
            for s in sentences:
                txt = (s.get('es') or s.get('text') or '').strip().lower()
                if not txt: continue
                global_counter[txt] += 1
                if txt in seen:
                    l_dups += 1
                seen.add(txt)
            if l_dups > 0:
                lessons_with_dups += 1
                total_dups += l_dups
                title = l.get('title', {}).get('ar-SA') or l.get('title', {}).get('en-US')
                print(f'Lesson "{title}" has {l_dups} duplicate cards!')

    print(f'Total lessons: {total_lessons}, with internal dups: {lessons_with_dups}, total internal dups: {total_dups}')
    cross = {k: v for k, v in global_counter.items() if v > 1}
    print(f'Cross-lesson duplicates: {len(cross)}')

if __name__ == '__main__':
    check_app_lessons('app/src/main/assets/lessons.json')
