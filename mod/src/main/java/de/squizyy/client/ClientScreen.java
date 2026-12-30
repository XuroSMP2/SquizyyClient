package de.squizyy.client;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;

/** Alle Funktionen zum Ein- und Ausschalten. */
final class ClientScreen extends UiScreen {
    private static final String[][] FEATURES = {
        {"fps", "FPS-Anzeige", "Bilder pro Sekunde"}, {"ping", "Ping-Anzeige", "Verbindung zum Server"},
        {"cps", "CPS Counter", "Klicks pro Sekunde"}, {"keys", "Keystrokes", "WASD und Maustasten"},
        {"armor", "Armor HUD", "Haltbarkeit der Rüstung"}, {"potions", "Potion HUD", "Trankeffekte mit Zeit"},
        {"sprint", "Toggle Sprint", "Automatisch sprinten"}, {"freelook", "Freelook", "Taste halten: Links-Alt"},
        {"crosshair", "Eigenes Fadenkreuz", "Unten bearbeiten"}, {"boost", "FPS Boost", "Sparsame Grafik"}};

    ClientScreen(Screen parent) { super("SquizyyClient", parent); }

    @Override protected void draw(GuiGraphics g) {
        heading(g, "SquizyyClient");
        int w = Math.min(172, (width - 24) / 2), left = width / 2 - w - 3, top = 34;
        int rowH = Math.max(20, Math.min(28, (height - top - 76) / 5));
        for (int i = 0; i < FEATURES.length; i++) {
            String id = FEATURES[i][0];
            int x = left + (i % 2) * (w + 6), y = top + (i / 2) * rowH, h = rowH - 3;
            boolean on = id.equals("boost") ? Config.INSTANCE.before != null : Config.on(id);
            boolean hover = hit(x, y, w, h, () -> {
                if (id.equals("boost")) FpsBoost.toggle(minecraft);
                else Config.toggle(id);
            });
            Draw.panel(g, x, y, w, h, hover);
            boolean two = h >= 22;
            Draw.text(g, font, FEATURES[i][1], x + 8, y + (two ? 3 : (h - 10) / 2), Draw.WHITE, true);
            if (two) Draw.small(g, font, FEATURES[i][2], x + 8, y + 14, Draw.SOFT);
            int sx = x + w - 28, sy = y + h / 2 - 6;
            float knob = Anim.to("switch " + id, on ? 1f : 0f, 16f);
            Draw.round(g, sx, sy, 22, 12, 6, Anim.mix(0x40FFFFFF, Draw.ACCENT, knob));
            g.pose().pushMatrix();
            g.pose().translate(knob * 10f, 0f);
            Draw.round(g, sx + 2, sy + 2, 8, 8, 4, Draw.WHITE);
            g.pose().popMatrix();
        }
        String[] names = {"HUD verschieben", "Fadenkreuz", "Cosmetics", "Musik", "Alle Mods"};
        Runnable[] actions = {
            () -> minecraft.setScreen(new HudEditorScreen(this)), () -> minecraft.setScreen(new CrosshairScreen(this)),
            () -> minecraft.setScreen(new CosmeticsScreen(this)), () -> minecraft.setScreen(new MusicScreen(this)),
            () -> minecraft.setScreen(ModsScreen.open(this))};
        int total = Math.min(width - 12, 2 * w + 6), bw = (total - 4 * 3) / 5, bx = (width - total) / 2;
        for (int i = 0; i < names.length; i++)
            button(g, bx + i * (bw + 3), height - 46, bw, 18, names[i].equals("HUD verschieben") && bw < 80 ? "HUD" : names[i], false, actions[i]);
        back(g);
    }
}
