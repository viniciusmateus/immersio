import { useEffect, useState } from 'react';
import Home from './components/Home';
import LessonPlayer from './components/LessonPlayer';
import type { LessonMode } from './types';

/** Hash routes: #/  and  #/lesson/<lessonId>/<mode> */
function parse(): { lessonId: string; mode: LessonMode } | null {
  const m = location.hash.match(/^#\/lesson\/([^/]+)\/(main|listen|read|speak)$/);
  return m ? { lessonId: m[1], mode: m[2] as LessonMode } : null;
}

export default function App() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const h = () => setRoute(parse());
    addEventListener('hashchange', h);
    return () => removeEventListener('hashchange', h);
  }, []);

  return route ? (
    <LessonPlayer key={`${route.lessonId}/${route.mode}`} lessonId={route.lessonId} mode={route.mode} onExit={() => (location.hash = '#/')} />
  ) : (
    <Home open={(id, mode) => (location.hash = `#/lesson/${id}/${mode}`)} />
  );
}
