package de.squizyy.client;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.util.Mth;

/** GUI Editor: Anzeigen mit der Maus an die gewünschte Stelle ziehen. */
final class HudEditorScreen extends UiScreen {
    private Hud.Element dragged;
    private int offsetX, offsetY;

    HudEditorScreen(Screen parent) { super("HUD Editor", parent); }

    @Override public void renderBackground(GuiGraphics g, int mx, int my, float delta) {
        if (minecraft.level == null) super.renderBackground(g, mx, my, delta);
        else g.fill(0, 0, width, height, 0x50101014);
    }

    // Hier müssen die Anzeigen genau unter der Maus bleiben.
    @Override protected float slide() { return 0f; }

    @Override protected void draw(GuiGraphics g) {
        Draw.text(g, font, "Zieh die Anzeigen dorthin, wo du sie haben willst.", width / 2 - Draw.width(font, "Zieh die Anzeigen dorthin, wo du sie haben willst.", false) / 2, height / 2 - 30, Draw.WHITE, false);
        for (Hud.Element e : Hud.Element.values()) {
            if (!Config.on(e.id)) continue;
            int x = e.x(width), y = e.y(height);
            g.fill(x - 2, y - 2, x + e.width() + 2, y + e.height() + 2, e == dragged ? 0x60A855F7 : 0x30A855F7);
            Hud.draw(g, minecraft, e, x, y, true);
        }
        button(g, width / 2 - 82, height / 2 - 10, 80, 18, "Fertig", false, this::onClose);
        button(g, width / 2 + 2, height / 2 - 10, 80, 18, "Zurücksetzen", false, () -> {
            Config.INSTANCE.pos.clear();
            Config.save();
        });
    }

    @Override public boolean mouseClicked(MouseButtonEvent event, boolean doubled) {
        for (Hud.Element e : Hud.Element.values()) {
            int x = e.x(width), y = e.y(height);
            if (event.button() == 0 && Config.on(e.id) && event.x() >= x && event.x() < x + e.width() && event.y() >= y && event.y() < y + e.height()) {
                dragged = e;
                offsetX = (int) event.x() - x;
                offsetY = (int) event.y() - y;
                return true;
            }
        }
        return super.mouseClicked(event, doubled);
    }

    @Override public boolean mouseDragged(MouseButtonEvent event, double dx, double dy) {
        if (dragged == null) return false;
        float fx = Mth.clamp((float) (event.x() - offsetX) / Math.max(1, width - dragged.width()), 0f, 1f);
        float fy = Mth.clamp((float) (event.y() - offsetY) / Math.max(1, height - dragged.height()), 0f, 1f);
        Config.INSTANCE.pos.put(dragged.id, new float[]{fx, fy});
        return true;
    }

    @Override public boolean mouseReleased(MouseButtonEvent event) {
        if (dragged != null) Config.save();
        dragged = null;
        return true;
    }

    @Override public void onClose() {
        Config.save();
        super.onClose();
    }
}
