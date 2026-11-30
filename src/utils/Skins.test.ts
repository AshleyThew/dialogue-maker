import {
  baseSkins,
  changeBase,
  isMissingPose,
  joinSkin,
  posesFor,
  splitSkin,
} from './Skins';

const names = [
  'BOB',
  'BOB_SEATED',
  'HAM_MEMBER_FEMALE',
  'HAM_MEMBER_FEMALE@CHAIR',
  'HAM_MEMBER_FEMALE@CROSS_LEGGED',
  'HAM_MEMBER_MALE',
  'HAM_MEMBER_MALE@CROSS_LEGGED',
  'HAM_MEMBER_MALE@CHAIR',
  'MAN',
];

test('splits and joins stored values', () => {
  expect(splitSkin('MAN')).toEqual({ base: 'MAN', pose: '' });
  expect(splitSkin('HAM_MEMBER_MALE@CROSS_LEGGED')).toEqual({
    base: 'HAM_MEMBER_MALE',
    pose: 'cross_legged',
  });
  expect(splitSkin('')).toEqual({ base: '', pose: '' });
  expect(joinSkin('MAN', '')).toBe('MAN');
  expect(joinSkin('HAM_MEMBER_MALE', 'chair')).toBe('HAM_MEMBER_MALE@CHAIR');
  for (const value of ['MAN', 'HAM_MEMBER_MALE@CHAIR', 'BOB_SEATED']) {
    const { base, pose } = splitSkin(value);
    expect(joinSkin(base, pose)).toBe(value);
  }
});

test('lists only base skins', () => {
  expect(baseSkins(names)).toEqual([
    'BOB',
    'BOB_SEATED',
    'HAM_MEMBER_FEMALE',
    'HAM_MEMBER_MALE',
    'MAN',
  ]);
});

test('lists the poses a skin has', () => {
  expect(posesFor(names, 'HAM_MEMBER_MALE')).toEqual(['chair', 'cross_legged']);
  expect(posesFor(names, 'MAN')).toEqual([]);
  expect(posesFor(names, 'HAM_MEMBER')).toEqual([]);
  expect(posesFor(names, '')).toEqual([]);
});

test('keeps the pose only when the new skin has it', () => {
  expect(changeBase(names, 'HAM_MEMBER_MALE@CHAIR', 'HAM_MEMBER_FEMALE')).toBe(
    'HAM_MEMBER_FEMALE@CHAIR',
  );
  expect(changeBase(names, 'HAM_MEMBER_MALE@CHAIR', 'MAN')).toBe('MAN');
  expect(changeBase(names, '', 'MAN')).toBe('MAN');
  expect(changeBase(names, 'MAN', 'HAM_MEMBER_MALE')).toBe('HAM_MEMBER_MALE');
  // A typed posed name is kept as typed, pose upper-cased.
  expect(changeBase(names, 'MAN', 'BOB@seated')).toBe('BOB@SEATED');
});

test('flags a posed value missing from the manifest', () => {
  expect(isMissingPose(names, 'HAM_MEMBER_MALE@CHAIR')).toBe(false);
  expect(isMissingPose(names, 'HAM_MEMBER_MALE@KNEELING')).toBe(true);
  expect(isMissingPose(names, 'MAN@SEATED')).toBe(true);
  expect(isMissingPose(names, 'MAN')).toBe(false);
  expect(isMissingPose(names, 'NOT_A_SKIN')).toBe(false);
  expect(isMissingPose(names, '')).toBe(false);
});
