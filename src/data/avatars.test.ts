import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  AVATAR_CATEGORIES,
  PRESET_AVATARS,
  filterPresetAvatars,
  getPresetAvatarBySrc,
  pickRandomPresetAvatar,
} from './avatars';

test('provides exactly 70 unique pre-registered anonymous avatars', () => {
  assert.equal(PRESET_AVATARS.length, 70);

  const ids = new Set(PRESET_AVATARS.map((a) => a.id));
  const srcs = new Set(PRESET_AVATARS.map((a) => a.src));
  assert.equal(ids.size, 70);
  assert.equal(srcs.size, 70);

  for (const avatar of PRESET_AVATARS) {
    const filePath = path.resolve('public', avatar.src.replace(/^\//, ''));
    assert.equal(fs.existsSync(filePath), true, `Missing avatar file: ${filePath}`);
    const content = fs.readFileSync(filePath, 'utf8');
    assert.match(content, /^<svg\b/);
    assert.match(content, /viewBox="0 0 128 128"/);
  }
});

test('distributes avatars properly across all 6 categories including 20 tech avatars', () => {
  const nonAll = AVATAR_CATEGORIES.filter((c) => c.id !== 'all');
  assert.equal(nonAll.length, 6);
  for (const cat of nonAll) {
    const items = filterPresetAvatars(cat.id);
    const expected = cat.id === 'tech' ? 20 : 10;
    assert.equal(items.length, expected, `Expected ${expected} avatars in ${cat.id}`);
  }
});

test('filterPresetAvatars filters by category and bilingual search query', () => {
  assert.equal(filterPresetAvatars('all', '').length, 70);
  const emerald = filterPresetAvatars('all', 'émeraude');
  assert.ok(emerald.some((a) => a.id === 'avatar-01'));
  const neural = filterPresetAvatars('tech', 'neural');
  assert.equal(neural.length, 1);
  assert.equal(neural[0].id, 'avatar-52');
  const eclipseEn = filterPresetAvatars('constellation', 'eclipse');
  assert.equal(eclipseEn.length, 1);
  assert.equal(eclipseEn[0].id, 'avatar-21');
});

test('pickRandomPresetAvatar excludes current src and getPresetAvatarBySrc resolves match', () => {
  const first = PRESET_AVATARS[50];
  for (let i = 0; i < 15; i += 1) {
    const picked = pickRandomPresetAvatar(first.src, 'tech');
    assert.equal(picked.category, 'tech');
    assert.notEqual(picked.src, first.src);
  }
  assert.equal(getPresetAvatarBySrc('/avatars/avatar-70.svg')?.id, 'avatar-70');
  assert.equal(getPresetAvatarBySrc(undefined), undefined);
});
