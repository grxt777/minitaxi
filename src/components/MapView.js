'use client';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import geojsonData from '../game/ny_buildings';

// Build the taxi icon once — reused for all markers.
function createTaxiIcon(driver) {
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
 */
export default function MapView({ snapshot, onSetHQ }) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const buildingsLayerRef = useRef(null);

    // Refs to keep track of dynamic map layers
    const markerMapRef = useRef({});      // driverId -> L.Marker (Car)
    const startsMapRef = useRef({});      // driverId -> L.Marker (Passenger Start)
    const destsMapRef = useRef({});       // driverId -> L.Marker (Passenger Destination)
    const routesMapRef = useRef({});      // driverId_f / driverId_d -> L.Polyline (Routes)

    // --- Init Leaflet map exactly once ---
    useEffect(() => {
        if (mapRef.current || !containerRef.current) return;

        const map = L.map(containerRef.current, {
            center: [40.755, -73.985],
            zoom: 14,
            zoomControl: false, // matches the custom layout, we'll keep it simple
            attributionControl: false,
            maxBounds: [[40.71, -74.03], [40.80, -73.93]],
            minZoom: 13
        });

        // Set Light map theme from CartoDB
        L.tileLayer(
            'https://{s}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}{r}.png',
            {
                opacity: 0.7,
                maxZoom: 18,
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
                color: '#cbd5e1',
                weight: 1,
                fillColor: '#ffffff',
                fillOpacity: 0.6,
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
                    ? { fillColor: '#0f172a', fillOpacity: 1, color: '#000000', weight: 2 }
                    : { fillColor: '#ffffff', fillOpacity: 0.6, color: '#cbd5e1', weight: 1 }
            );
        });
    }, [snapshot?.hq?.id]);

    // --- Sync driver markers, routes, and passenger start/end points ---
    useEffect(() => {
        const map = mapRef.current;
        if (!map || !snapshot) return;

        const drivers = snapshot.drivers || [];

        // Sets of active entity IDs for this tick to cleanup completed ones
        const activeCars = new Set();
        const activeStarts = new Set();
        const activeDests = new Set();
        const activeRoutes = new Set();

        drivers.forEach((driver) => {
            activeCars.add(driver.id);

            // 1. CAR MARKER
            if (markerMapRef.current[driver.id]) {
                // Update position
                markerMapRef.current[driver.id].setLatLng([driver.lat, driver.lng]);
                
                // Update rotation on DOM element
                const el = document.getElementById(`car-img-${driver.id}`);
                if (el) {
                    el.style.transform = `rotate(${driver.rotation || 0}deg)`;
                }
            } else {
                // Create new car marker
                const marker = L.marker([driver.lat, driver.lng], {
                    icon: createTaxiIcon(driver),
                    zIndexOffset: 1000,
                }).addTo(map);

                markerMapRef.current[driver.id] = marker;
            }

            // 2. PASSENGER START AND FETCHING ROUTE
            if (driver.state === 'FETCHING' && driver.currentTrip) {
                activeStarts.add(driver.id);
                activeRoutes.add(driver.id + '_f');

                // Passenger Start Point
                if (!startsMapRef.current[driver.id]) {
                    const startIcon = L.divIcon({ className: 'passenger-start', iconSize: [16, 16] });
                    startsMapRef.current[driver.id] = L.marker(
                        [driver.currentTrip.pLat, driver.currentTrip.pLng], 
                        { icon: startIcon }
                    ).addTo(map);
                }

                // Fetching dashed route line
                if (!routesMapRef.current[driver.id + '_f']) {
                    routesMapRef.current[driver.id + '_f'] = L.polyline(driver.currentTrip.path, {
                        color: '#64748B',
                        weight: 4,
                        opacity: 0.5,
                        dashArray: '5, 5'
                    }).addTo(map);
                }
            }

            // 3. PASSENGER DESTINATION AND DRIVING ROUTE
            if (driver.state === 'DRIVING' && driver.currentTrip) {
                activeDests.add(driver.id);
                activeRoutes.add(driver.id + '_d');

                // Destination point
                if (!destsMapRef.current[driver.id]) {
                    const destIcon = L.divIcon({ className: 'passenger-dest', iconSize: [16, 16] });
                    destsMapRef.current[driver.id] = L.marker(
                        [driver.currentTrip.dLat, driver.currentTrip.dLng], 
                        { icon: destIcon }
                    ).addTo(map);
                }

                // Solid green route line
                if (!routesMapRef.current[driver.id + '_d']) {
                    routesMapRef.current[driver.id + '_d'] = L.polyline(driver.currentTrip.path, {
                        color: '#10B981',
                        weight: 6,
                        opacity: 0.8
                    }).addTo(map);
                }
            }
        });

        // Cleanup: remove map layers that are no longer active
        Object.keys(markerMapRef.current).forEach((id) => {
            if (!activeCars.has(id)) {
                markerMapRef.current[id].remove();
                delete markerMapRef.current[id];
            }
        });

        Object.keys(startsMapRef.current).forEach((id) => {
            if (!activeStarts.has(id)) {
                startsMapRef.current[id].remove();
                delete startsMapRef.current[id];
            }
        });

        Object.keys(destsMapRef.current).forEach((id) => {
            if (!activeDests.has(id)) {
                destsMapRef.current[id].remove();
                delete destsMapRef.current[id];
            }
        });

        Object.keys(routesMapRef.current).forEach((id) => {
            if (!activeRoutes.has(id)) {
                routesMapRef.current[id].remove();
                delete routesMapRef.current[id];
            }
        });

    }, [snapshot]);

    // Cleanup on unmount.
    useEffect(() => {
        return () => {
            Object.values(markerMapRef.current).forEach((m) => m.remove());
            Object.values(startsMapRef.current).forEach((m) => m.remove());
            Object.values(destsMapRef.current).forEach((m) => m.remove());
            Object.values(routesMapRef.current).forEach((r) => r.remove());

            markerMapRef.current = {};
            startsMapRef.current = {};
            destsMapRef.current = {};
            routesMapRef.current = {};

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
