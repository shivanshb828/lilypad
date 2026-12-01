"use client";

import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

/**
 * MapLibre with its worker served as a static file. The default build creates
 * the worker from a URL relative to the bundle, which Turbopack cannot serve
 * in dev ("Worker failed to load"). `public/maplibre-gl-worker.mjs` is a copy
 * of node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs; keep it in sync
 * when upgrading maplibre-gl (see package.json "postinstall").
 */
maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");

export const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";
export { maplibregl };
