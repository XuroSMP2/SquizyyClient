package de.squizyy.client;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;

/** Fadenkreuz selbst gestalten, mit Vorschau. */
final class CrosshairScreen extends UiScreen {
    private static final String[] STYLES = {"Kreuz", "Punkt", "Kreis", "Kreuz + Punkt"};
    private static final int[] COLORS = {0xFFA855F7, 0xFFFFFFFF, 0xFFFF6FD8, 0xFF4ADE80, 0xFF38BDF8, 0xFFFACC15, 0xFFFF4D4D};

    CrosshairScreen(Screen parent) { super("Fadenkreuz", parent); }

    @Override protected void draw(GuiGraphics g) {
        heading(g, "Fadenkreuz");
        Config.Crosshair c = Config.INSTANCE.crosshair;
        int cx = width / 2;
        Draw.panel(g, cx - 40, 32, 80, 56, false);
        g.pose().pushMatrix();
        g.pose().translate(cx, 60);
        g.pose().scale(2f, 2f);
        Hud.crosshair(g, 0, 0);
        g.pose().popMatrix();

        button(g, cx - 90, 94, 180, 18, "Form: " + STYLES[c.style % STYLES.length], false, () -> change(() -> c.style = (c.style + 1) % STYLES.length));
        stepper(g, 115, "Größe", c.size, () -> c.size = Math.max(1, c.size - 1), () -> c.size = Math.min(12, c.size + 1));
        stepper(g, 136, "Abstand", c.gap, () -> c.gap = Math.max(0, c.gap - 1), () -> c.gap = Math.min(10, c.gap + 1));
        stepper(g, 157, "Dicke", c.thickness, () -> c.thickness = Math.max(1, c.thickness - 1), () -> c.thickness = Math.min(5, c.thickness + 1));
        for (int i = 0; i < COLORS.length; i++) {
            int color = COLORS[i], x = cx - COLORS.length * 9 + i * 18;
            hit(x, 180, 16, 16, () -> change(() -> c.color = color));
            if (c.color == color) Draw.round(g, x - 1, 179, 18, 18, 9, Draw.WHITE);
            Draw.round(g, x + 1, 181, 14, 14, 7, color);
        }
        button(g, cx - 90, 200, 88, 18, c.outline ? "Rand: an" : "Rand: aus", c.outline, () -> change(() -> c.outline = !c.outline));
        button(g, cx + 2, 200, 88, 18, Config.on("crosshair") ? "Aktiv" : "Aktivieren", Config.on("crosshair"), () -> Config.toggle("crosshair"));
        back(g);
    }

    private void stepper(GuiGraphics g, int y, String name, int value, Runnable less, Runnable more) {
        int cx = width / 2;
        button(g, cx - 90, y, 24, 18, "-", false, () -> change(less));
        String text = name + ": " + value;
        Draw.text(g, font, text, cx - Draw.width(font, text, false) / 2, y + 4, Draw.WHITE, false);
        button(g, cx + 66, y, 24, 18, "+", false, () -> change(more));
    }

    private void change(Runnable change) {
        change.run();
        Config.save();
    }
}
