// The course of a language as the app builds it (src/lib/course.ts needs Vite; this reads the same files).
import { readFileSync } from 'node:fs';
import { buildCourse } from '../src/lib/build.ts';
import type { Course, CourseStructure, Phrases } from '../src/types.ts';

const read = (f: string) => JSON.parse(readFileSync(new URL(`../content/${f}.json`, import.meta.url), 'utf8'));
export const structure = (): CourseStructure => read('course');
export const phrases = (lang: string): Phrases => read(`phrases/${lang}`);
export const loadCourse = (lang = 'it'): Course => buildCourse(structure(), phrases(lang), phrases('it'));
