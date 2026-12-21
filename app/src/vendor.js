// Libraries from locked npm packages (package-lock.json, `npm ci`), bundled by
// Vite and served from our own origin: no CDN, so no third-party script origin
// and nothing for a compromised CDN to swap. site.js expects them as globals.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

Object.assign(window, { THREE, gsap, ScrollTrigger, Lenis });
