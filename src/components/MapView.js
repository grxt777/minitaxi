'use client';
import { useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';
import geojsonData from '../game/ny_buildings';

// Build the taxi icon once — reused for all markers.
function createTaxiIcon(driver) {
    // Minimal SVG taxi icon; rotation is applied via CSS transform on the element itself.
    return L.divIcon({
        className: 'car-wrapper',
        html: `<div
                  id="car-img-${driver.id}"
                  class="car-icon-img"
                  style="transform:rotate(${driver.rotation || 0}deg);will-change:transform;">
                  <svg viewBox="0 0 32 32" width="32" height="32" xmlns="http://www.w3.org/2000/svg">
                    <rect x="6" y="10" width="20" height="14" rx="3" fill="#f59e0b"/>
                    <rect x="9" y="7" width="14" height="7" rx="2" fill="#fcd34d"/>
                    <circle cx="10" cy="24" r="3" fill="#1e293b"/>
                    <circle cx="22" cy="24" r="3" fill="#1e293b"/>
                    <rect x="13" y="9" width="6" height="4" rx="1" fill="#bae6fd"/>
                  </svg>
               </div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    });
}

/**
 * MapView — Leaflet map rendered imperatively inside a React component.
 *
 * Props:
 *   snapshot   — the reactive db snapshot from useSimulation
 *   onSetHQ    — callback(buildingId, lat, lng) when a building is clicked for HQ
 */
export default function MapView({ snapshot, onSetHQ }) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const buildingsLayerRef = useRef(null);
    const markerMapRef = useRef({}); // driverId -> L.Marker

    // --- Init Leaflet map exactly once ---
    useEffect(() => {
        if (mapRef.current || !containerRef.current) return;

        const map = L.map(containerRef.current, {
            center: [40.755, -73.985],
            zoom: 14,
            zoomControl: true,
            attributionControl: true,
        });

        L.tileLayer(
            'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
            {
                attribution: '&copy; <a href="https://carto.com/">CARTO</a>',
                subdomains: 'abcd',
                maxZoom: 19,
            }
        ).addTo(map);

        mapRef.current = map;
    }, []);

    // --- Load buildings layer once the map exists ---
    useEffect(() => {
        const map = mapRef.current;
        if (!map || buildingsLayerRef.current) return;

        const layer = L.geoJSON(geojsonData, {
            style: () => ({
                color: '#475569',
                weight: 1,
                fillColor: '#ffffff',
                fillOpacity: 0.06,
            }),
            onEachFeature: (feature, featureLayer) => {
                featureLayer.on('click', () => {
                    if (typeof onSetHQ === 'function') {
                        const center = featureLayer.getBounds().getCenter();
                        onSetHQ(feature.properties.id, center.lat, center.lng);
                    }
                });
            },
        }).addTo(map);

        buildingsLayerRef.current = layer;
    }, [onSetHQ]);

    // --- Highlight the HQ building whenever snapshot.hq changes ---
    useEffect(() => {
        const layer = buildingsLayerRef.current;
        if (!layer || !snapshot) return;

        layer.eachLayer((featureLayer) => {
            const isHQ = snapshot.hq && featureLayer.feature.properties.id === snapshot.hq.id;
            featureLayer.setStyle(
                isHQ
                    ? { fillColor: '#f59e0b', fillOpacity: 0.85, color: '#f59e0b', weight: 2 }
                    : { fillColor: '#ffffff', fillOpacity: 0.06, color: '#475569', weight: 1 }
            );
        });
    }, [snapshot?.hq?.id]);

    // --- Sync driver markers on every snapshot change ---
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !snapshot) return;

        const drivers = snapshot.drivers || [];
        const markerMap = markerMapRef.current;

        // Determine which driver IDs are currently active.
        const activeIds = new Set(drivers.map((d) => d.id));

        // Remove markers for drivers that no longer exist.
        Object.keys(markerMap).forEach((id) => {
            if (!activeIds.has(id)) {
                markerMap[id].remove();
                delete markerMap[id];
            }
        });

        // Add or update markers.
        drivers.forEach((driver) => {
            if (markerMap[driver.id]) {
                // Update position efficiently — no full re-creation.
                markerMap[driver.id].setLatLng([driver.lat, driver.lng]);

                // Update rotation on the existing icon DOM element.
                const el = document.getElementById(`car-img-${driver.id}`);
                if (el) {
                    el.style.transform = `rotate(${driver.rotation || 0}deg)`;
                }
            } else {
                // First time — create the marker.
                const marker = L.marker([driver.lat, driver.lng], {
                    icon: createTaxiIcon(driver),
                    zIndexOffset: 500,
                }).addTo(map);

                marker.bindTooltip(
                    `Driver ${driver.id} — ${driver.state}`,
                    { direction: 'top', offset: [0, -18], className: 'leaflet-tooltip-dark' }
                );

                markerMap[driver.id] = marker;
            }
        });
    }, [snapshot]);

    // Cleanup on unmount.
    useEffect(() => {
        return () => {
            Object.values(markerMapRef.current).forEach((m) => m.remove());
            markerMapRef.current = {};
            if (mapRef.current) {
                mapRef.current.remove();
                mapRef.current = null;
            }
        };
    }, []);

    return (
        <div
            ref={containerRef}
            className="w-full h-full"
            style={{ minHeight: '100%' }}
        />
    );
}
