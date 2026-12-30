package de.squizyy.client;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.Map;
import net.fabricmc.loader.api.FabricLoader;

/** Alle Einstellungen, gespeichert in config/squizyyclient.json. */
final class Config {
    static final class Crosshair {
        int style = 0, size = 4, gap = 2, thickness = 1, color = 0xFFA855F7;
        boolean outline = true;
    }
    static final class Boost {
        String clouds, particles;
        boolean shadows;
        int blend, simulation, render;
    }

    Map<String, Boolean> on = new HashMap<>();
    Map<String, float[]> pos = new HashMap<>();
    Crosshair crosshair = new Crosshair();
    Boost before;
    String cape = "";
    int volume = 60;

    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final Path FILE = FabricLoader.getInstance().getConfigDir().resolve("squizyyclient.json");
    static final Config INSTANCE = load();

    private static Config load() {
        try {
            Config config = GSON.fromJson(Files.readString(FILE), Config.class);
            if (config != null && config.on != null && config.pos != null && config.crosshair != null) return config;
        } catch (IOException | RuntimeException ignored) {
            // Beim ersten Start oder bei kaputter Datei gelten die Standardwerte.
        }
        return new Config();
    }

    static void save() {
        try { Files.writeString(FILE, GSON.toJson(INSTANCE)); }
        catch (IOException e) { System.err.println("[SquizyyClient] Einstellungen nicht gespeichert: " + e); }
    }

    static boolean on(String id) {
        // Kamera, Sprint und Fadenkreuz sind erst nach dem Einschalten aktiv.
        return INSTANCE.on.getOrDefault(id, !(id.equals("freelook") || id.equals("sprint") || id.equals("crosshair")));
    }

    static void toggle(String id) {
        INSTANCE.on.put(id, !on(id));
        save();
    }
}
