'use client';
import { useRef, useState, useEffect, useCallback } from 'react';
import { GameEngine } from '../game/GameEngine';

/**
 * useSimulation — the single source of truth for all simulation state.
 *
 * Pattern: the GameEngine is stored in a ref (never recreated between renders).
 * A game-loop runs via requestAnimationFrame. When the engine sets
 * `forceUIRedraw = true`, the hook increments a `tick` counter which causes
 * all consumers to re-render with fresh data snapshotted from engine.db.
 */
export function useSimulation() {
    const engineRef = useRef(null);
    const rafRef = useRef(null);
    const lastTimeRef = useRef(null);
    const economyIntervalRef = useRef(null);

    // Snapshot of engine.db — what React components actually render from.
    const [snapshot, setSnapshot] = useState(null);
    const [initialized, setInitialized] = useState(false);

    // Bootstrap engine on the client only (SSR-safe).
    useEffect(() => {
        engineRef.current = new GameEngine();
        setSnapshot({ ...engineRef.current.db });
        setInitialized(true);
    }, []);

    // Pull a fresh snapshot whenever the engine flags a redraw needed.
    const syncSnapshot = useCallback(() => {
        const engine = engineRef.current;
        if (!engine) return;
        if (engine.forceUIRedraw) {
            engine.forceUIRedraw = false;
            setSnapshot({ ...engine.db });
        }
    }, []);

    // Main RAF game-loop — runs the physics tick every frame.
    useEffect(() => {
        if (!initialized) return;

        const loop = (timestamp) => {
            if (lastTimeRef.current === null) lastTimeRef.current = timestamp;
            const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.1); // cap dt at 100ms
            lastTimeRef.current = timestamp;

            const engine = engineRef.current;
            if (engine) {
                engine.tick(dt);
                syncSnapshot();
            }
            rafRef.current = requestAnimationFrame(loop);
        };

        rafRef.current = requestAnimationFrame(loop);

        // Economy tick: runs every 5 seconds (slower cadence).
        economyIntervalRef.current = setInterval(() => {
            if (engineRef.current) {
                engineRef.current.economyTick();
                syncSnapshot();
            }
        }, 5000);

        return () => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            if (economyIntervalRef.current) clearInterval(economyIntervalRef.current);
        };
    }, [initialized, syncSnapshot]);

    // --- Action creators that wrap engine mutations + force a snapshot sync ---

    const setHQ = useCallback((buildingId, lat, lng) => {
        const engine = engineRef.current;
        if (!engine) return;
        if (!engine.db.hq) {
            engine.db.hq = { id: buildingId, lat, lng };
            engine.save();
            engine.forceUIRedraw = true;
            syncSnapshot();
        }
    }, [syncSnapshot]);

    const hireDriver = useCallback(() => {
        engineRef.current?.hireDriver();
        syncSnapshot();
    }, [syncSnapshot]);

    const fireDriver = useCallback((id) => {
        engineRef.current?.fireDriver(id);
        syncSnapshot();
    }, [syncSnapshot]);

    const updateCommission = useCallback((val) => {
        engineRef.current?.updateCommission(val);
        syncSnapshot();
    }, [syncSnapshot]);

    const updateBonus = useCallback((val) => {
        engineRef.current?.updateBonus(val);
        syncSnapshot();
    }, [syncSnapshot]);

    const signSponsor = useCallback((id) => {
        engineRef.current?.signSponsor(id);
        syncSnapshot();
    }, [syncSnapshot]);

    const resetGame = useCallback(() => {
        engineRef.current?.resetGame();
        lastTimeRef.current = null;
        syncSnapshot();
    }, [syncSnapshot]);

    return {
        snapshot,
        initialized,
        engine: engineRef.current,
        actions: {
            setHQ,
            hireDriver,
            fireDriver,
            updateCommission,
            updateBonus,
            signSponsor,
            resetGame,
        },
    };
}
