const MIN_LAT = 40.730, MAX_LAT = 40.780;
const MIN_LNG = -74.010, MAX_LNG = -73.950;

export const SPONSORS = [
    { id: 'sp1', name: 'Cola-Cola Ad', reqRides: 20, reward: 5000, desc: 'Брендирование автомобилей. Требуется выполнить 20 поездок.', type: 'in-game' },
    { id: 'sp2', name: 'TechCorp Delivery', reqRides: 100, reward: 25000, desc: 'Корпоративные развозки сотрудников ИТ-гиганта. Нужно 100 поездок.', type: 'in-game' },
    { id: 'sp3', name: 'Apple Promo', reqRides: 500, reward: 'iPhone 15 Pro', desc: 'Глобальная промо-кампания. Выполните 500 поездок для получения реального приза.', type: 'real' }
];

export const DB_KEY = 'taxi_tycoon_epic_ny_v2';

export class SafeStorage {
    constructor() {
        this.memoryDb = { 
            balance: 5000, 
            totalRides: 0, 
            activeSponsors: [], 
            completedSponsors: [], 
            hq: null, 
            commission: 20, 
            bonusConfig: 100, 
            applicants: 1, 
            drivers: [],
            satisfaction: 80
        };
        this.avail = false;
        if (typeof window !== 'undefined') {
            try { 
                window.localStorage.setItem('__t', '1'); 
                window.localStorage.removeItem('__t'); 
                this.avail = true; 
            } catch(e) {}
        }
    }
    load() {
        if(this.avail) { 
            try { 
                const saved = window.localStorage.getItem(DB_KEY); 
                if (saved) {
                    const parsed = JSON.parse(saved);
                    this.memoryDb = { ...this.memoryDb, ...parsed };
                }
            } catch (e) {
                console.error("Failed to load game state from localStorage:", e);
            } 
        }
        // Clean state of drivers to prevent ghosting across reloads
        if (this.memoryDb.drivers) {
            this.memoryDb.drivers.forEach(d => { 
                d.state = 'IDLE'; 
                d.currentTrip = null; 
            });
        } else {
            this.memoryDb.drivers = [];
        }
        return this.memoryDb;
    }
    save(data) { 
        this.memoryDb = data; 
        if(this.avail) { 
            try { 
                window.localStorage.setItem(DB_KEY, JSON.stringify(data)); 
            } catch (e) {
                console.error("Failed to save game state to localStorage:", e);
            } 
        } 
    }
    reset() { 
        if(this.avail) { 
            try { 
                window.localStorage.removeItem(DB_KEY); 
            } catch(e){} 
        } 
    }
}

export class GameEngine {
    constructor() {
        this.storage = new SafeStorage();
        this.db = this.storage.load();
        this.forceUIRedraw = true;
    }
    
    save() { 
        this.storage.save(this.db); 
    }

    resetGame() {
        this.storage.reset();
        this.db = {
            balance: 5000, 
            totalRides: 0, 
            activeSponsors: [], 
            completedSponsors: [], 
            hq: null, 
            commission: 20, 
            bonusConfig: 100, 
            applicants: 1, 
            drivers: [],
            satisfaction: 80
        };
        this.save();
        this.forceUIRedraw = true;
    }

    hireDriver() {
        if(this.db.applicants > 0 && this.db.hq) {
            this.db.applicants--;
            this.db.drivers.push({ 
                id: Math.random().toString(36).substr(2, 6), 
                state: 'IDLE', 
                lat: this.db.hq.lat, 
                lng: this.db.hq.lng, 
                ridesCompleted: 0, 
                currentTrip: null, 
                rotation: 0 
            });
            this.save(); 
            this.forceUIRedraw = true;
        }
    }

    fireDriver(id) {
        this.db.drivers = this.db.drivers.filter(d => d.id !== id);
        this.save();
        this.forceUIRedraw = true;
    }

    updateCommission(val) { 
        this.db.commission = parseInt(val, 10); 
        this.save(); 
        this.forceUIRedraw = true; 
    }
    
    updateBonus(val) { 
        this.db.bonusConfig = parseInt(val, 10); 
        this.save(); 
        this.forceUIRedraw = true; 
    }
    
    signSponsor(id) { 
        if(!this.db.activeSponsors.includes(id) && !this.db.completedSponsors.includes(id)) { 
            this.db.activeSponsors.push(id); 
            this.save(); 
            this.forceUIRedraw = true; 
        } 
    }

    checkSponsors() {
        this.db.activeSponsors.forEach(id => {
            const sp = SPONSORS.find(s => s.id === id);
            if(sp && this.db.totalRides >= sp.reqRides) {
                this.db.activeSponsors = this.db.activeSponsors.filter(x => x !== id);
                this.db.completedSponsors.push(id);
                if(sp.type === 'in-game') { 
                    this.db.balance += sp.reward; 
                } 
                this.forceUIRedraw = true;
            }
        });
    }

    economyTick() {
        if(!this.db.hq) return;
        let changed = false;
        let baseSat = 100 - this.db.commission;
        let bonusSat = Math.min(40, (this.db.bonusConfig / 5)); 
        let satisfaction = Math.min(100, Math.max(0, baseSat + bonusSat));
        this.db.satisfaction = Math.floor(satisfaction);

        if(satisfaction > 50 && Math.random() < 0.4 && this.db.applicants < 10) { 
            this.db.applicants++; 
            changed = true; 
        }
        if(satisfaction < 30 && this.db.drivers.length > 0 && Math.random() < 0.1) { 
            this.db.drivers.splice(Math.floor(Math.random() * this.db.drivers.length), 1); 
            changed = true; 
        }
        if(changed) { 
            this.save(); 
            this.forceUIRedraw = true; 
        }
    }

    // OFFLINE ROAD GRID ROUTER - Generates route points strictly along avenues and streets
    getGridRoute(lat1, lng1, lat2, lng2) {
        const theta = -29 * (Math.PI / 180);
        const cos = Math.cos(theta), sin = Math.sin(theta);
        const pivotLat = 40.75, pivotLng = -73.98;
        const lat2y = 111132, lng2x = 111132 * Math.cos(pivotLat * Math.PI / 180);

        function project(lat, lng) {
            let y = (lat - pivotLat) * lat2y, x = (lng - pivotLng) * lng2x;
            return { rx: x * cos - y * sin, ry: x * sin + y * cos };
        }
        function unproject(rx, ry) {
            let x = rx * cos + ry * sin, y = -rx * sin + ry * cos;
            return { lat: pivotLat + (y / lat2y), lng: pivotLng + (x / lng2x) };
        }

        const p1 = project(lat1, lng1);
        const p2 = project(lat2, lng2);

        // Snap coordinates to Manhattan grid system
        const offset_x = 25;
        const offset_y = 42;
        const step_x = 270; // Avenue spacing in meters
        const step_y = 80;  // Street spacing in meters

        const snap = (p) => ({
            rx: Math.round((p.rx - offset_x) / step_x) * step_x + offset_x,
            ry: Math.round((p.ry - offset_y) / step_y) * step_y + offset_y
        });

        const s1 = snap(p1);
        const s2 = snap(p2);

        const route = [];
        
        // Start from exact current position
        route.push([lat1, lng1]);

        // 1. Move along Avenue (change ry to match destination street intersection)
        let curY = s1.ry;
        const dirY = Math.sign(s2.ry - s1.ry);
        if (dirY !== 0) {
            while (Math.abs(s2.ry - curY) > 1) {
                curY += dirY * step_y;
                const pt = unproject(s1.rx, curY);
                route.push([pt.lat, pt.lng]);
            }
        }

        // 2. Move along Street (change rx to match destination avenue)
        let curX = s1.rx;
        const dirX = Math.sign(s2.rx - s1.rx);
        if (dirX !== 0) {
            while (Math.abs(s2.rx - curX) > 1) {
                curX += dirX * step_x;
                const pt = unproject(curX, s2.ry);
                route.push([pt.lat, pt.lng]);
            }
        }

        // End at exact destination position
        route.push([lat2, lng2]);

        // Deduplicate consecutive identical coordinates
        const cleanRoute = [];
        for (let i = 0; i < route.length; i++) {
            if (i === 0) {
                cleanRoute.push(route[i]);
            } else {
                const prev = cleanRoute[cleanRoute.length - 1];
                const curr = route[i];
                if (Math.hypot(curr[0] - prev[0], curr[1] - prev[1]) > 0.00001) {
                    cleanRoute.push(curr);
                }
            }
        }

        return cleanRoute;
    }

    // REAL ROAD ROUTER (OSRM API) - Fetches real street geometry dynamically
    async loadRealRoute(driverId) {
        const driver = this.db.drivers.find(d => d.id === driverId);
        if (!driver || !driver.currentTrip) return;
        const trip = driver.currentTrip;

        try {
            // Segment 1: current taxi location -> passenger pickup point
            const url1 = `https://router.project-osrm.org/route/v1/driving/${driver.lng},${driver.lat};${trip.pLng},${trip.pLat}?overview=full&geometries=geojson`;
            const res1 = await fetch(url1);
            if (!res1.ok) throw new Error('OSRM segment1 fetch failed');
            const data1 = await res1.json();

            // Segment 2: passenger pickup point -> destination point
            const url2 = `https://router.project-osrm.org/route/v1/driving/${trip.pLng},${trip.pLat};${trip.dLng},${trip.dLat}?overview=full&geometries=geojson`;
            const res2 = await fetch(url2);
            if (!res2.ok) throw new Error('OSRM segment2 fetch failed');
            const data2 = await res2.json();

            // Double check if driver is still on the same fetching trip
            const activeDriver = this.db.drivers.find(d => d.id === driverId);
            if (activeDriver && activeDriver.currentTrip && activeDriver.state === 'FETCHING') {
                let updated = false;
                if (data1.routes && data1.routes.length > 0) {
                    const coords1 = data1.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
                    activeDriver.currentTrip.path = coords1;
                    activeDriver.currentTrip.pathIndex = 0;
                    activeDriver.currentTrip.segmentProgress = 0;
                    updated = true;
                }
                if (data2.routes && data2.routes.length > 0) {
                    const coords2 = data2.routes[0].geometry.coordinates.map(c => [c[1], c[0]]);
                    activeDriver.currentTrip.destPath = coords2;
                    updated = true;
                }
                if (updated) {
                    this.forceUIRedraw = true;
                    this.save();
                }
            }
        } catch (e) {
            console.warn("Could not fetch real road routes from OSRM, keeping grid route fallback:", e);
        }
    }

    tick(dt) {
        if(!this.db.hq) return;
        let moneyChanged = false;

        this.db.drivers.forEach(driver => {
            if (driver.state === 'IDLE') {
                const rangeLat = 0.02; 
                const rangeLng = 0.025; 

                // Geometry conversion helpers
                const theta = -29 * (Math.PI / 180);
                const cos = Math.cos(theta), sin = Math.sin(theta);
                const pivotLat = 40.75, pivotLng = -73.98;
                const lat2y = 111132, lng2x = 111132 * Math.cos(pivotLat * Math.PI / 180);

                const project = (lat, lng) => {
                    let y = (lat - pivotLat) * lat2y, x = (lng - pivotLng) * lng2x;
                    return { rx: x * cos - y * sin, ry: x * sin + y * cos };
                };
                const unproject = (rx, ry) => {
                    let x = rx * cos + ry * sin, y = -rx * sin + ry * cos;
                    return { lat: pivotLat + (y / lat2y), lng: pivotLng + (x / lng2x) };
                };
                const snap = (p) => ({
                    rx: Math.round((p.rx - 25) / 270) * 270 + 25,
                    ry: Math.round((p.ry - 42) / 80) * 80 + 42
                });

                // Generate random point for passenger on the road grid
                let pLatRaw = driver.lat + (Math.random() - 0.5) * rangeLat;
                let pLngRaw = driver.lng + (Math.random() - 0.5) * rangeLng;
                let pProj = snap(project(pLatRaw, pLngRaw));
                let pLatLng = unproject(pProj.rx, pProj.ry);
                let pLat = Math.max(MIN_LAT, Math.min(MAX_LAT, pLatLng.lat));
                let pLng = Math.max(MIN_LNG, Math.min(MAX_LNG, pLatLng.lng));

                // Generate random point for destination on the road grid
                let dLatRaw = pLat + (Math.random() - 0.5) * rangeLat;
                let dLngRaw = pLng + (Math.random() - 0.5) * rangeLng;
                let dProj = snap(project(dLatRaw, dLngRaw));
                let dLatLng = unproject(dProj.rx, dProj.ry);
                let dLat = Math.max(MIN_LAT, Math.min(MAX_LAT, dLatLng.lat));
                let dLng = Math.max(MIN_LNG, Math.min(MAX_LNG, dLatLng.lng));

                const path1 = this.getGridRoute(driver.lat, driver.lng, pLat, pLng);
                const path2 = this.getGridRoute(pLat, pLng, dLat, dLng);

                driver.currentTrip = {
                    sLat: driver.lat, sLng: driver.lng, pLat, pLng, dLat, dLng,
                    path: path1, destPath: path2, pathIndex: 0, segmentProgress: 0
                };
                driver.state = 'FETCHING';
                this.forceUIRedraw = true;

                // Load real road geometry from OSRM API asynchronously
                this.loadRealRoute(driver.id);
            }
            else if (driver.state === 'FETCHING' || driver.state === 'DRIVING') {
                if(driver.currentTrip && driver.currentTrip.path) {
                    const path = driver.currentTrip.path;
                    const speed = 0.0001; // Decreased speed so trips last ~3 minutes
                    
                    let moved = speed * dt;
                    while(moved > 0 && driver.currentTrip.pathIndex < path.length - 1) {
                        const p1 = path[driver.currentTrip.pathIndex];
                        const p2 = path[driver.currentTrip.pathIndex + 1];
                        const dist = Math.hypot(p2[0]-p1[0], p2[1]-p1[1]);
                        
                        const remainingInSegment = dist - driver.currentTrip.segmentProgress;
                        
                        if(moved >= remainingInSegment) {
                            moved -= remainingInSegment; 
                            driver.currentTrip.pathIndex++; 
                            driver.currentTrip.segmentProgress = 0;
                            driver.lat = p2[0]; 
                            driver.lng = p2[1];
                        } else {
                            driver.currentTrip.segmentProgress += moved;
                            const ratio = driver.currentTrip.segmentProgress / dist;
                            driver.lat = p1[0] + (p2[0]-p1[0])*ratio; 
                            driver.lng = p1[1] + (p2[1]-p1[1])*ratio; 
                            moved = 0;
                        }
                        
                        const dy = p2[0] - p1[0]; // Lat diff
                        const dx = p2[1] - p1[1]; // Lng diff
                        if(Math.abs(dx) > 0.000001 || Math.abs(dy) > 0.000001) {
                            driver.rotation = 90 - (Math.atan2(dy, dx) * 180 / Math.PI);
                        }
                    }

                    if(driver.currentTrip.pathIndex >= path.length - 1) {
                        if(driver.state === 'FETCHING') {
                            driver.state = 'DRIVING'; 
                            driver.currentTrip.path = driver.currentTrip.destPath;
                            driver.currentTrip.pathIndex = 0; 
                            driver.currentTrip.segmentProgress = 0;
                            this.forceUIRedraw = true; 
                        } else {
                            driver.state = 'IDLE'; 
                            driver.ridesCompleted++; 
                            this.db.totalRides++;
                            
                            const distEst = Math.hypot(driver.currentTrip.dLat - driver.currentTrip.pLat, driver.currentTrip.dLng - driver.currentTrip.pLng);
                            const fare = 50 + Math.floor(distEst * 8000); 
                            const companyCut = fare * (this.db.commission / 100);
                            this.db.balance += companyCut; 
                            moneyChanged = true;

                            if(driver.ridesCompleted >= 10) {
                                driver.ridesCompleted = 0; 
                                this.db.balance -= this.db.bonusConfig; 
                                moneyChanged = true;
                            }

                            driver.currentTrip = null; 
                            this.checkSponsors(); 
                            this.save();
                        }
                    }
                } else { 
                    driver.state = 'IDLE'; 
                    driver.currentTrip = null; 
                }
            }
        });

        if (moneyChanged) {
            this.forceUIRedraw = true;
        }
    }
}
