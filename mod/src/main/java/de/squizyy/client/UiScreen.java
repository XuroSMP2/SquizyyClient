package de.squizyy.client;

import java.util.ArrayList;
import java.util.List;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.network.chat.Component;

/** Gemeinsame Grundlage der SquizyyClient-Bildschirme: Hintergrund, Titel und Knöpfe. */
abstract class UiScreen extends Screen {
    private record Hit(int x, int y, int w, int h, Runnable action) {
        boolean contains(double mx, double my) { return mx >= x && mx < x + w && my >= y && my < y + h; }
    }
    private final List<Hit> hits = new ArrayList<>();
    protected final Screen parent;
    protected int mouseX, mouseY;
    private long opened, lastFrame;

    UiScreen(String title, Screen parent) {
        super(Component.literal(title));
        this.parent = parent;
    }

    protected abstract void draw(GuiGraphics g);

    @Override public void renderBackground(GuiGraphics g, int mx, int my, float delta) {
        if (minecraft.level == null) {
            renderPanorama(g, delta);
            renderBlurredBackground(g);
        }
        g.fill(0, 0, width, height, 0xB0101014);
    }

    @Override public void render(GuiGraphics g, int mx, int my, float delta) {
        hits.clear();
        mouseX = mx;
        mouseY = my;
        super.render(g, mx, my, delta);
        long now = System.nanoTime();
        if (now - lastFrame > 250_000_000L) opened = now;
        lastFrame = now;
        g.pose().pushMatrix();
        g.pose().translate(0f, (1f - Anim.since(opened, 0.3f)) * slide());
        draw(g);
        g.pose().popMatrix();
    }

    /** Wie weit der Inhalt beim Öffnen hereingleitet. */
    protected float slide() { return 10f; }

    protected void heading(GuiGraphics g, String text) {
        Draw.text(g, font, text, (width - Draw.width(font, text, true)) / 2, 12, Draw.WHITE, true);
        Draw.round(g, width / 2 - 14, 25, 28, 2, 1, Draw.ACCENT);
    }

    protected boolean button(GuiGraphics g, int x, int y, int w, int h, String label, boolean active, Runnable action) {
        boolean hover = hit(x, y, w, h, action);
        Draw.panel(g, x, y, w, h, hover || active);
        Draw.text(g, font, label, x + (w - Draw.width(font, label, false)) / 2, y + (h - 10) / 2, Draw.WHITE, false);
        return hover;
    }

    /** Macht eine Fläche anklickbar und meldet, ob die Maus darauf liegt. */
    protected boolean hit(int x, int y, int w, int h, Runnable action) {
        Hit hit = new Hit(x, y, w, h, action);
        hits.add(hit);
        return hit.contains(mouseX, mouseY);
    }

    protected void back(GuiGraphics g) { button(g, width / 2 - 60, height - 24, 120, 18, "Zurück", false, this::onClose); }

    @Override public boolean mouseClicked(MouseButtonEvent event, boolean doubled) {
        for (Hit hit : List.copyOf(hits))
            if (event.button() == 0 && hit.contains(event.x(), event.y())) { hit.action().run(); return true; }
        return super.mouseClicked(event, doubled);
    }

    @Override public void onClose() { minecraft.setScreen(parent); }
}
