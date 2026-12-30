package de.squizyy.client;

import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.FontDescription;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.Identifier;

/** Farben, glatte Schrift, runde Flächen und Symbole aus hochaufgelösten Bildern. */
final class Draw {
    static final int PANEL = 0xD9101014, HOVER = 0xF01C1A26, LINE = 0x40FFFFFF, ACCENT = 0xFFA855F7, WHITE = 0xFFFFFFFF, SOFT = 0xFFA29EB4;

    private static final Style MEDIUM = Style.EMPTY.withFont(new FontDescription.Resource(id("medium")));
    private static final Style BOLD = Style.EMPTY.withFont(new FontDescription.Resource(id("bold")));

    private static final Style TITLE = Style.EMPTY.withFont(new FontDescription.Resource(id("title")));

    static Identifier id(String path) { return Identifier.fromNamespaceAndPath("squizyyclient", path); }

    private static Component styled(String text, boolean bold) { return Component.literal(text).withStyle(bold ? BOLD : MEDIUM); }

    static int width(Font font, String text, boolean bold) { return font.width(styled(text, bold)); }

    static void text(GuiGraphics g, Font font, String text, int x, int y, int color, boolean bold) {
        g.drawString(font, styled(text, bold), x, y, color, false);
    }

    /** Große, futuristische Schrift mit lila Schein, um x zentriert. */
    static void title(GuiGraphics g, Font font, String left, String right, int centre, int y) {
        Component a = Component.literal(left).withStyle(TITLE), b = Component.literal(right).withStyle(TITLE);
        int x = centre - (font.width(a) + font.width(b)) / 2;
        for (int[] o : new int[][]{{-1, 0}, {1, 0}, {0, -1}, {0, 1}}) {
            g.drawString(font, a, x + o[0], y + o[1], 0x40A855F7, false);
            g.drawString(font, b, x + font.width(a) + o[0], y + o[1], 0x60A855F7, false);
        }
        g.drawString(font, a, x, y, WHITE, false);
        g.drawString(font, b, x + font.width(a), y, ACCENT, false);
    }

    /** Verkleinerter Text für Untertitel. */
    static void small(GuiGraphics g, Font font, String text, int x, int y, int color) {
        g.pose().pushMatrix();
        g.pose().translate(x, y);
        g.pose().scale(0.75f, 0.75f);
        text(g, font, text, 0, 0, color, false);
        g.pose().popMatrix();
    }

    static void icon(GuiGraphics g, String name, int x, int y, int size, int color) {
        g.blit(RenderPipelines.GUI_TEXTURED, id("textures/" + name + ".png"), x, y, 0f, 0f, size, size, 64, 64, 64, 64, color);
    }

    /** Ein Viertel der Kreisscheibe als glatte Ecke. */
    private static void corner(GuiGraphics g, int x, int y, int r, int u, int v, int color) {
        g.blit(RenderPipelines.GUI_TEXTURED, id("textures/disc.png"), x, y, u, v, r, r, 32, 32, 64, 64, color);
    }

    static void round(GuiGraphics g, int x, int y, int w, int h, int r, int color) {
        r = Math.min(r, Math.min(w, h) / 2);
        corner(g, x, y, r, 0, 0, color);
        corner(g, x + w - r, y, r, 32, 0, color);
        corner(g, x, y + h - r, r, 0, 32, color);
        corner(g, x + w - r, y + h - r, r, 32, 32, color);
        g.fill(x + r, y, x + w - r, y + r, color);
        g.fill(x, y + r, x + w, y + h - r, color);
        g.fill(x + r, y + h - r, x + w - r, y + h, color);
    }

    /** Die Landschaft aus dem Launcher, bildschirmfüllend zugeschnitten. */
    static void background(GuiGraphics g, int width, int height) {
        float scale = Math.max(width / 1280f, height / 720f);
        int w = (int) Math.ceil(1280 * scale), h = (int) Math.ceil(720 * scale);
        g.blit(RenderPipelines.GUI_TEXTURED, id("textures/background.png"), (width - w) / 2, (height - h) / 2, 0f, 0f, w, h, 1280, 720, 1280, 720);
    }

    /** Glasfläche mit weichem Schatten und dünnem Rand; der Wechsel zu "aktiv" wird überblendet. */
    static void panel(GuiGraphics g, int x, int y, int w, int h, boolean active) {
        panel(g, x, y, w, h, Anim.to("panel " + x + " " + y + " " + w + " " + h, active ? 1f : 0f, 18f));
    }

    static void panel(GuiGraphics g, int x, int y, int w, int h, float active) {
        round(g, x - 1, y + 1, w + 2, h + 2, 8, 0x30000000);
        round(g, x, y, w, h, 7, Anim.mix(LINE, 0xC0A855F7, active));
        round(g, x + 1, y + 1, w - 2, h - 2, 6, Anim.mix(PANEL, HOVER, active));
    }
}
