package de.squizyy.client;

import com.google.gson.JsonParser;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;

/** Ränge aus ranks.json im GitHub-Repository. Sichtbar für alle, die den SquizyyClient nutzen. */
public final class Ranks {
    enum Rank {
        OWNER("OWNER", 0xFF4D4D), ADMIN("ADMIN", 0xFF7A45), DEV("DEV", 0x38E1FF), MOD("MOD", 0x4ADE80),
        CREATOR("CREATOR", 0xFF6FD8), STREAMER("STREAMER", 0x9D6BFF), VIP("VIP", 0xFACC15),
        SQUIZYY_PLUS("SQUIZYY+", 0xC084FC), SPIELER("SPIELER", 0xA29EB4);

        final String label;
        final int color;

        Rank(String label, int color) {
            this.label = label;
            this.color = color;
        }
    }

    private static volatile Map<String, Rank> ranks = Map.of();
    private static long next;

    /** Lädt die Liste höchstens alle fünf Minuten neu, im Hintergrund. */
    static void refresh() {
        if (System.currentTimeMillis() < next) return;
        next = System.currentTimeMillis() + 300_000;
        Thread thread = new Thread(Ranks::load, "SquizyyClient Ränge");
        thread.setDaemon(true);
        thread.start();
    }

    private static void load() {
        try {
            HttpURLConnection http = (HttpURLConnection) URI.create("https://raw.githubusercontent.com/XuroSMP2/SquizyyClient/main/ranks.json").toURL().openConnection();
            http.setConnectTimeout(5000);
            http.setReadTimeout(5000);
            try (var in = new InputStreamReader(http.getInputStream(), StandardCharsets.UTF_8)) {
                Map<String, Rank> found = new HashMap<>();
                for (var entry : JsonParser.parseReader(in).getAsJsonObject().entrySet()) {
                    for (Rank rank : Rank.values())
                        if (rank.label.equalsIgnoreCase(entry.getValue().getAsString()))
                            found.put(entry.getKey().toLowerCase(Locale.ROOT), rank);
                }
                ranks = found;
            }
        } catch (Exception e) {
            System.err.println("[SquizyyClient] Ränge nicht geladen: " + e.getMessage());
        }
    }

    static Rank of(String name) { return ranks.getOrDefault(name.toLowerCase(Locale.ROOT), Rank.SPIELER); }

    /** Name mit Rang davor. Spieler ohne Rang bleiben unverändert. */
    public static Component decorate(String player, Component name) {
        Rank rank = ranks.get(player.toLowerCase(Locale.ROOT));
        if (rank == null) return name;
        MutableComponent badge = Component.literal("[" + rank.label + "] ").withStyle(style -> style.withColor(rank.color).withBold(true));
        return Component.empty().append(badge).append(name);
    }
}
