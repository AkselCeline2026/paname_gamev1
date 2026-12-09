import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  createDefaultGarageSave,
  loadGarageSave,
  saveGarageData,
} from '../data/persistence';

describe('persistence (save & reload)', () => {
  const originalWindow = globalThis.window;

  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (key: string) => store.get(key) ?? null,
          setItem: (key: string, val: string) => {
            store.set(key, val);
          },
          removeItem: (key: string) => {
            store.delete(key);
          },
          clear: () => {
            store.clear();
          },
        },
      },
    });
  });

  afterEach(() => {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: originalWindow,
    });
  });

  it('persists cash, garage, records, and full world progress across reloads', () => {
    const save = createDefaultGarageSave();
    save.cash = 4250;
    save.unlockedVehicles.push('sport', 'van');
    save.selectedVehicle = 'sport';
    save.upgrades = { speed: 2, nitro: 3, armor: 1 };
    save.records.maxRadarSpeedKmh = 188;
    save.progress = {
      discoveredMonuments: ['eiffel', 'louvre'],
      collectedMedallions: ['med-eiffel-1', 'med-louvre-2'],
      solvedQuizzes: ['eiffel'],
      completedMissions: ['mission-evasion-etoile', 'mission-radar-cascades'],
    };

    saveGarageData(save);
    const reloaded = loadGarageSave();

    expect(reloaded.cash).toBe(4250);
    expect(reloaded.selectedVehicle).toBe('sport');
    expect(reloaded.upgrades).toEqual({ speed: 2, nitro: 3, armor: 1 });
    expect(reloaded.records.maxRadarSpeedKmh).toBe(188);
    expect(reloaded.progress.discoveredMonuments).toEqual(['eiffel', 'louvre']);
    expect(reloaded.progress.collectedMedallions).toEqual(['med-eiffel-1', 'med-louvre-2']);
    expect(reloaded.progress.solvedQuizzes).toEqual(['eiffel']);
    expect(reloaded.progress.completedMissions).toEqual([
      'mission-evasion-etoile',
      'mission-radar-cascades',
    ]);
  });

  it('sanitizes invalid IDs, deduplicates entries, and supports legacy saves without progress', () => {
    window.localStorage.setItem(
      'paname_stories_save_v1',
      JSON.stringify({
        cash: 900,
        unlockedVehicles: ['sport'],
        selectedVehicle: 'sport',
        progress: {
          discoveredMonuments: ['eiffel', 'eiffel', 'invalid-monument'],
          collectedMedallions: ['med-louvre-1', 'fake-medallion'],
          solvedQuizzes: ['arc', 'unknown'],
          completedMissions: ['mission-93-periph', 'missing-mission'],
        },
      })
    );

    const loaded = loadGarageSave();
    expect(loaded.unlockedVehicles).toContain('vintage2cv');
    expect(loaded.unlockedVehicles).toContain('scooter');
    expect(loaded.unlockedVehicles).toContain('sport');
    expect(loaded.progress.discoveredMonuments).toEqual(['eiffel']);
    expect(loaded.progress.collectedMedallions).toEqual(['med-louvre-1']);
    expect(loaded.progress.solvedQuizzes).toEqual(['arc']);
    expect(loaded.progress.completedMissions).toEqual(['mission-93-periph']);

    // Corrupt JSON fallback
    window.localStorage.setItem('paname_stories_save_v1', '{broken-json');
    expect(loadGarageSave()).toEqual(createDefaultGarageSave());
  });
});
