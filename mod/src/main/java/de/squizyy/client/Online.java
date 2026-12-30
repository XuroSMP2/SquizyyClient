package de.squizyy.client;

import com.google.gson.JsonParser;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.Hashtable;
import javax.naming.directory.InitialDirContext;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ServerList;

/** Ping zum ersten Server der Liste und Prüfung auf neue Versionen, beides im Hintergrund. */
final class Online {
    static volatile String ping = "-";
    static volatile String update;
    private static long nextPing;

    static void ping(Minecraft mc) {
        if (System.currentTimeMillis() < nextPing) return;
        nextPing = System.currentTimeMillis() + 15000;
        ServerList servers = new ServerList(mc);
        servers.load();
        if (servers.size() == 0) return;
        String address = servers.get(0).ip;
        background(() -> ping = measure(address));
    }

    private static String measure(String address) {
        String host = address;
        int port = 25565, colon = address.lastIndexOf(':');
        if (colon > 0) {
            host = address.substring(0, colon);
            try { port = Integer.parseInt(address.substring(colon + 1)); }
            catch (NumberFormatException e) { return "-"; }
        } else {
            // Viele Server verweisen per SRV-Eintrag auf einen anderen Rechner.
            try {
                Hashtable<String, String> env = new Hashtable<>();
                env.put("java.naming.factory.initial", "com.sun.jndi.dns.DnsContextFactory");
                var record = new InitialDirContext(env).getAttributes("_minecraft._tcp." + address, new String[]{"SRV"}).get("SRV");
                String[] parts = record.get().toString().split(" ");
                port = Integer.parseInt(parts[2]);
                host = parts[3];
            } catch (Exception ignored) {
                // Kein SRV-Eintrag: die Adresse direkt verwenden.
            }
        }
        try (Socket socket = new Socket()) {
            long start = System.nanoTime();
            socket.connect(new InetSocketAddress(host, port), 3000);
            return (System.nanoTime() - start) / 1_000_000 + " ms";
        } catch (Exception e) { return "offline"; }
    }

    static void checkUpdate() {
        String mine = FabricLoader.getInstance().getModContainer("squizyyclient").orElseThrow().getMetadata().getVersion().getFriendlyString();
        background(() -> {
            try {
                HttpURLConnection http = (HttpURLConnection) URI.create("https://api.github.com/repos/XuroSMP2/SquizyyClient/releases/latest").toURL().openConnection();
                http.setConnectTimeout(5000);
                http.setReadTimeout(5000);
                try (var in = new InputStreamReader(http.getInputStream(), StandardCharsets.UTF_8)) {
                    String latest = JsonParser.parseReader(in).getAsJsonObject().get("tag_name").getAsString().replaceFirst("^v", "");
                    if (number(latest) > number(mine)) update = latest;
                }
            } catch (Exception ignored) {
                // Ohne Internet gibt es einfach keinen Hinweis.
            }
        });
    }

    private static int number(String version) {
        try { return Integer.parseInt(version.substring(version.lastIndexOf('.') + 1)); }
        catch (NumberFormatException e) { return 0; }
    }

    private static void background(Runnable task) {
        Thread thread = new Thread(task, "SquizyyClient Netz");
        thread.setDaemon(true);
        thread.start();
    }
}
