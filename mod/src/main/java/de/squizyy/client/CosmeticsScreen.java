package de.squizyy.client;

import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.options.SkinCustomizationScreen;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.resources.Identifier;

/** Eigene Capes. Sie sind nur auf deinem eigenen Bildschirm zu sehen. */
final class CosmeticsScreen extends UiScreen {
    CosmeticsScreen(Screen parent) { super("Cosmetics", parent); }

    @Override protected void init() { Capes.loadCustom(minecraft); }

    @Override protected void draw(GuiGraphics g) {
        heading(g, "Cosmetics");
        String[] ids = Capes.available();
        int cardW = Math.min(58, (width - 16) / (ids.length + 1) - 4), cardH = cardW * 16 / 10 + 18;
        int x = (width - (ids.length + 1) * (cardW + 4)) / 2, y = 38;
        for (int i = -1; i < ids.length; i++) {
            String id = i < 0 ? "" : ids[i];
            boolean selected = Config.INSTANCE.cape.equals(id);
            boolean hover = hit(x, y, cardW, cardH, () -> {
                Config.INSTANCE.cape = id;
                Config.save();
            });
            Draw.panel(g, x, y, cardW, cardH, hover || selected);
            int w = cardW - 14, h = w * 16 / 10;
            Identifier texture = Capes.texture(id);
            // Der sichtbare Teil eines Capes liegt bei 1/64 bis 11/64 und 1/32 bis 17/32 der Datei.
            if (texture != null) g.blit(RenderPipelines.GUI_TEXTURED, texture, x + 7, y + 5, 1f, 1f, w, h, 10, 16, 64, 32);
            String name = Capes.name(id);
            Draw.small(g, font, name, x + (cardW - Math.round(Draw.width(font, name, false) * 0.75f)) / 2, y + cardH - 10, selected ? Draw.ACCENT : Draw.SOFT);
            x += cardW + 4;
        }
        String note = "Eigenes Cape: config/squizyyclient/cape.png (64x32). Nur du siehst es.";
        Draw.small(g, font, note, width / 2 - Math.round(Draw.width(font, note, false) * 0.375f), y + cardH + 8, Draw.SOFT);
        button(g, width / 2 - 75, y + cardH + 22, 150, 18, "Skin-Einstellungen", false, () -> minecraft.setScreen(new SkinCustomizationScreen(this, minecraft.options)));
        back(g);
    }
}
