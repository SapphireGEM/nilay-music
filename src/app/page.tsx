'use client';

import { useEffect, useState } from 'react';
import { MochyProvider, useMochy } from '@/context/MochyContext';
import { BUILTIN_FONTS } from '@/lib/presets';
import { HomeScreen } from '@/components/screens/HomeScreen';
import { SearchScreen } from '@/components/screens/SearchScreen';
import { LibraryScreen } from '@/components/screens/LibraryScreen';
import { SettingsScreen } from '@/components/screens/SettingsScreen';
import { AppChrome } from '@/components/AppChrome';
import { PlayerSheet } from '@/components/player/PlayerSheet';
import { TrackContextSheet } from '@/components/TrackContextSheet';
import {
  JamModal,
  OnboardingModal,
  ProfileModal,
  RecapModal,
} from '@/components/Modals';

function resolveFontCss(
  fontId: string,
  customFonts: Array<{ id: string; familyName: string }> = [],
  fallback: string
): string {
  const custom = customFonts.find((f) => f.id === fontId);
  if (custom) return `"${custom.familyName}", sans-serif`;
  const builtin = BUILTIN_FONTS.find((f) => f.id === fontId);
  return builtin ? builtin.cssValue : fallback;
}

function MochyAppShell() {
  const {
    activeTab,
    setActiveTab,
    currentTrack,
    customisation,
  } = useMochy();

  const [moodQuery, setMoodQuery] = useState('');

  // Apply chosen Heading & Body fonts globally to :root
  useEffect(() => {
    const bodyCss = resolveFontCss(
      customisation.fontId,
      customisation.customFonts,
      'var(--font-outfit), sans-serif'
    );
    const headingCss = resolveFontCss(
      customisation.headingFontId,
      customisation.customFonts,
      'var(--font-syne), sans-serif'
    );
    document.documentElement.style.setProperty('--mochy-body-font', bodyCss);
    document.documentElement.style.setProperty(
      '--mochy-heading-font',
      headingCss
    );
  }, [
    customisation.fontId,
    customisation.headingFontId,
    customisation.customFonts,
  ]);

  const blurClass =
    customisation.blurLevel === 'off'
      ? 'opacity-0'
      : customisation.blurLevel === 'low'
      ? 'opacity-20 blur-2xl'
      : 'opacity-35 blur-3xl';

  return (
    <div
      className={`relative min-h-screen ${
        customisation.pureBlack ? 'bg-[#000000]' : 'bg-zinc-950'
      } text-white overflow-x-hidden`}
    >
      {/* Dynamic Ambient Background (disabled in pure AMOLED #000000 mode) */}
      {!customisation.pureBlack && currentTrack?.coverUrl && (
        <div
          className={`pointer-events-none fixed inset-0 scale-125 bg-cover bg-center transition-all duration-700 ${blurClass}`}
          style={{ backgroundImage: `url(${currentTrack.coverUrl})` }}
        />
      )}
      {!customisation.pureBlack && (
        <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-zinc-950/70 via-zinc-950/85 to-zinc-950" />
      )}

      <main className="relative z-10 min-h-screen">
        {activeTab === 'home' && (
          <HomeScreen
            onSelectMood={(q) => {
              setMoodQuery(q);
              setActiveTab('search');
            }}
          />
        )}
        {activeTab === 'search' && <SearchScreen initialQuery={moodQuery} />}
        {activeTab === 'library' && <LibraryScreen />}
        {activeTab === 'settings' && <SettingsScreen />}
      </main>

      <AppChrome />
      <PlayerSheet />
      <TrackContextSheet />
      <RecapModal />
      <ProfileModal />
      <JamModal />
      <OnboardingModal />
    </div>
  );
}

export default function Page() {
  return (
    <MochyProvider>
      <MochyAppShell />
    </MochyProvider>
  );
}
