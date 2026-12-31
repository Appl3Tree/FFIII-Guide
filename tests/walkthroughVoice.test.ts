import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WalkthroughView } from '../src/components/views/WalkthroughView';
import type { UseWakeLockResult } from '../src/hooks/useWakeLock';

const idleWakeLock: UseWakeLockResult = {
  supported: false,
  status: 'unsupported',
  error: null,
};

function renderStop(stepId: string, platform: 'pixel-remaster' | '3d-remake' = 'pixel-remaster'): string {
  return renderToStaticMarkup(
    createElement(WalkthroughView, {
      checked: {},
      playstyle: 'story',
      focusMode: true,
      spoilerSafe: true,
      platform,
      keepAwake: false,
      wakeLock: idleWakeLock,
      focusedStepId: stepId,
      onToggleKeepAwake: () => {},
      onChangeFocusedStepId: () => {},
      onToggleChecked: () => {},
      onToggleFocusMode: () => {},
      onNavigate: () => {},
    }),
  );
}

const remakeNote = /<details\b([^>]*)><summary><span>Optional: 3D Remake Differences<\/span>[\s\S]*?<\/details>/;

function pixelRemasterCard(stepId: string): string {
  // Inspect the stop (not the jump menu) and include all reference sections a player can open.
  const html = renderStop(stepId);
  return html.slice(html.indexOf('<article')).replace(remakeNote, '').replace(/<[^>]+>/g, ' ');
}

describe('Walkthrough unlocks', () => {
  it('teaches jobs after Land Turtle without naming later mechanics in the opening sections', () => {
    const card = pixelRemasterCard('step-01-altar-cave-ur');
    expect(card).not.toMatch(/\b(Mini|Toad|Devout|Magus|Summoner|Sage|Ninja|Thief|Scholar|Dragoon)\b|Steal:|Recommended Jobs:/);
    const unlock = card.indexOf('Defeat Land Turtle, then talk to the Wind Crystal');
    expect(unlock).toBeGreaterThan(0);
    expect(card.slice(0, unlock)).not.toMatch(/Job Level|Job Checklist/);
    expect(card.slice(unlock)).toMatch(/Job menu.*Job Level/);
  });

  it('keeps the 3D Remake instructions separate from the default route', () => {
    const pixelNote = renderStop('step-01-altar-cave-ur').match(remakeNote);
    const remake = renderStop('step-01-altar-cave-ur', '3d-remake').match(remakeNote);
    expect(pixelNote?.[1]).not.toMatch(/\bopen\b/);
    expect(remake?.[1]).toMatch(/\bopen\b/);
    expect(remake?.[0]).toContain('Luneth, Arc, Refia, and Ingus');
  });

  it('adds Mini, Toad, and Steal to the route at their first stops', () => {
    const kazus = pixelRemasterCard('step-02-kazus-sasune-sealed-cave');
    expect(kazus).not.toMatch(/\b(Mini|Toad)\b|Steal:/);

    const tozus = pixelRemasterCard('step-03-canaan-dragons-peak-tozus');
    expect(tozus).toMatch(/cast it on the whole party\. Mini lets you fit through tiny openings/);
    expect(tozus).not.toMatch(/\bToad\b|Steal:/);

    const gulgan = pixelRemasterCard('step-05-tokkul-living-woods-ancients-gulgan');
    expect(gulgan).toMatch(/Toad.*turn everyone into frogs/);
    expect(gulgan).not.toMatch(/Steal:/);
    expect(pixelRemasterCard('step-07-gysahl-dwarven-subterranean-molten')).toMatch(/Steal: /);
  });

  it('keeps Earth and Eureka jobs out of the earlier summon sections', () => {
    const beforeEarth = pixelRemasterCard('step-17-optional-summons-and-woods');
    expect(beforeEarth).toMatch(/Water Crystal.*Usable by: Evoker/);
    expect(beforeEarth).not.toMatch(/\b(Earth Crystal|Devout|Magus|Summoner|Sage|Ninja)\b/);

    const earth = pixelRemasterCard('step-18-cave-of-shadows-earth-crystal-dogas-grotto');
    expect(earth).toMatch(/Earth Crystal unlocks Devout, Magus, and Summoner/);
    expect(earth).not.toMatch(/\b(Sage|Ninja)\b/);

    const eureka = pixelRemasterCard('step-20-eureka-forbidden-land');
    expect(eureka).toMatch(/After Scylla, you can switch to Sage or Ninja/);
  });
});
