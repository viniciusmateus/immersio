import { useEffect, useState } from 'react';
import Home from './components/Home';
import LessonPlayer from './components/LessonPlayer';
import Units from './components/Units';
import Companion from './components/Companion';
import Study from './components/Study';
import Profiles from './components/Profiles';
import Languages from './components/Languages';
import { deviceLanguage } from './lib/languages';
import { currentLanguage, currentProfile, listProfiles, switchProfile, type Profile } from './lib/profiles';
import { COURSE } from './lib/course';
import { reloadSettings } from './lib/settings';
import type { LessonMode } from './types';

/** Hash routes: #/  ·  #/lesson/<lessonId>/<mode>  ·  #/companion/<unitId> */
function parse(): { lessonId: string; mode: LessonMode } | null {
  const m = location.hash.match(/^#\/lesson\/([^/]+)\/(main|listen|read|write|speak)$/);
  return m ? { lessonId: m[1], mode: m[2] as LessonMode } : null;
}

export default function App() {
  const [route, setRoute] = useState(parse);
  const [, redraw] = useState(0);
  const [profile, setProfile] = useState<Profile | null>(currentProfile);
  useEffect(() => {
    const h = () => (setRoute(parse()), redraw((n) => n + 1));
    addEventListener('hashchange', h);
    return () => removeEventListener('hashchange', h);
  }, []);

  const back = () => (history.length > 1 ? history.back() : (location.hash = '#/'));
  // First visit on this device: choose the language before anything else (remembered, never asked again).
  if (location.hash === '#/idiomas' || (!profile && !deviceLanguage() && !listProfiles().length)) {
    return <Languages profile={profile} onBack={location.hash === '#/idiomas' ? back : undefined} />;
  }

  if (!profile) {
    return (
      <Profiles
        onEnter={(p) => {
          if (currentLanguage() !== COURSE.language) return location.reload(); // that profile studies another language
          reloadSettings();
          setProfile(p);
        }}
      />
    );
  }

  const leave = () => (switchProfile(null), setProfile(null));
  if (location.hash === '#/study') return <Study profile={profile} onSwitchProfile={leave} open={(id, mode) => (location.hash = `#/lesson/${id}/${mode}`)} />;
  const companion = location.hash.match(/^#\/companion\/([^/]+)$/);
  if (companion) return <Companion key={companion[1]} unitId={companion[1]} onExit={() => (history.length > 1 ? history.back() : (location.hash = '#/units'))} />;
  if (location.hash === '#/units') return <Units profile={profile} onSwitchProfile={leave} />;

  return route ? (
    <LessonPlayer key={`${profile.id}/${route.lessonId}/${route.mode}`} lessonId={route.lessonId} mode={route.mode} onExit={() => (location.hash = '#/')} />
  ) : (
    <Home
      key={profile.id}
      profile={profile}
      open={(id, mode) => (location.hash = `#/lesson/${id}/${mode}`)}
      onSwitchProfile={leave}
    />
  );
}
