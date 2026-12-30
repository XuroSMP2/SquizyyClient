package de.squizyy.client;

import java.util.HashMap;
import java.util.Map;

/** Weiche Übergänge, unabhängig von der Bildrate. */
final class Anim {
    private static final class State {
        float value;
        long time;
    }
    private static final Map<String, State> STATES = new HashMap<>();

    /** Nähert den Wert unter diesem Namen dem Ziel an. Was länger nicht zu sehen war, beginnt direkt beim Ziel. */
    static float to(String key, float target, float speed) {
        long now = System.nanoTime();
        State state = STATES.computeIfAbsent(key, k -> new State());
        float seconds = (now - state.time) / 1e9f;
        if (seconds > 0.25f) state.value = target;
        else state.value += (target - state.value) * (1f - (float) Math.exp(-speed * seconds));
        state.time = now;
        return state.value;
    }

    /** Beim Öffnen eines Bildschirms: läuft weich von 0 auf 1. */
    static float since(long start, float seconds) {
        float t = Math.min(1f, (System.nanoTime() - start) / 1e9f / seconds);
        float rest = 1f - t;
        return 1f - rest * rest * rest;
    }

    static int mix(int from, int to, float part) {
        int result = 0;
        for (int shift = 0; shift < 32; shift += 8) {
            int a = from >>> shift & 0xFF, b = to >>> shift & 0xFF;
            result |= Math.round(a + (b - a) * part) << shift;
        }
        return result;
    }
}
