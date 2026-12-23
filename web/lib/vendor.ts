// Libraries from locked npm packages, bundled and served from our own origin.
// lib/studio.ts reads them as globals, exactly as the original site did.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

export function installVendorGlobals(): void {
  Object.assign(window, { THREE, gsap, ScrollTrigger, Lenis });
}
