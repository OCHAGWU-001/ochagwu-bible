#!/usr/bin/env python3
"""Narration format: chapter audio must announce every verse by number —
"Genesis chapter 1. Verse 1. ... Verse 2. ..." (Isaac, 22 Dec 2026) —
including across TTS chunk boundaries in long chapters."""
import ast
import re

src = open('scripts/generate-chapter-audio.py').read()
tree = ast.parse(src)
fn = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == 'chunks'][0]
ns = {}
exec(compile(ast.Module([fn], []), 'chunks', 'exec'), {'re': re}, ns)
chunks = ns['chunks']

parts = chunks('Genesis', 1, [
    'In the beginning God created the heaven and the earth.',
    'And the earth was without form, and void.',
])
assert parts[0].startswith('Genesis chapter 1. Verse 1. In the beginning'), parts
assert 'Verse 2. And the earth' in parts[0], parts

# Red-letter / italics markup is stripped, verse numbers survive chunking.
parts = chunks('John', 3, ['{For God so loved} the [world].'] * 40, max_words=100)
joined = ' '.join(parts)
assert '{' not in joined and '[' not in joined
for n in range(1, 41):
    assert f'Verse {n}.' in joined, n

print('test-chapter-audio-text: all assertions passed')
