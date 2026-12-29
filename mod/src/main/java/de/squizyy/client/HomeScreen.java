package de.squizyy.client;

import java.util.ArrayList;
import java.util.List;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.PlayerSkinWidget;
import net.minecraft.client.gui.screens.ConfirmLinkScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.multiplayer.JoinMultiplayerScreen;
import net.minecraft.client.gui.screens.options.OptionsScreen;
import net.minecraft.client.gui.screens.options.SkinCustomizationScreen;
import net.minecraft.client.gui.screens.worldselection.SelectWorldScreen;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;

/** Startbildschirm: Leiste oben, Spieler in der Mitte, Menükarten rechts. */
final class HomeScreen extends Screen {
    private static final Identifier LOGO = Identifier.fromNamespaceAndPath("squizyyclient", "textures/logo.png");
    private static final String DISCORD = "https://discord.gg/EewHrmQJQ9", NEWS = "https://github.com/XuroSMP2/SquizyyClient/releases";

    private record Hit(int x, int y, int w, int h, Runnable action) {
        boolean contains(double mx, double my) { return mx >= x && mx < x + w && my >= y && my < y + h; }
    }
    private final List<Hit> hits = new ArrayList<>();

    HomeScreen() { super(Component.literal("SquizyyClient")); }

    @Override protected void init() {
        int skinH = Math.min(150, height - 110), skinW = skinH * 2 / 3;
        var skin = minecraft.getSkinManager().createLookup(minecraft.getGameProfile(), false);
        var player = new PlayerSkinWidget(skinW, skinH, minecraft.getEntityModels(), skin);
        player.setX(centre() - skinW / 2);
        player.setY((height - skinH) / 2 + 14);
        addRenderableWidget(player);
    }

    /** Mitte des freien Platzes links neben den Karten. */
    private int centre() { return Math.min(width / 2, (width - cardWidth() - 8) / 2 + 20); }
    private int cardWidth() { return Math.min(170, width * 2 / 5); }

    @Override public boolean shouldCloseOnEsc() { return false; }

    @Override public void renderBackground(GuiGraphics g, int mouseX, int mouseY, float delta) {
        renderPanorama(g, delta);
        renderBlurredBackground(g);
        g.fillGradient(0, height / 2, width, height, 0x00101014, 0xB0101014);
        // Lila Funken, die langsam nach oben steigen.
        long now = System.currentTimeMillis();
        for (int i = 0; i < 36; i++) {
            int x = Math.floorMod(i * 7919, width) + (int) (Math.sin(now / 900.0 + i) * 4);
            int y = height - (int) ((now / (38 + i % 7 * 9) + i * 131L) % (height + 8));
            int size = i % 6 == 0 ? 2 : 1;
            g.fill(x, y, x + size, y + size, (60 + i % 5 * 30) << 24 | 0xC084FC);
        }
    }

    @Override public void render(GuiGraphics g, int mouseX, int mouseY, float delta) {
        hits.clear();
        super.render(g, mouseX, mouseY, delta);
        topBar(g, mouseX, mouseY);
        cards(g, mouseX, mouseY);
        profile(g);
        nameTag(g);
    }

    private void topBar(GuiGraphics g, int mx, int my) {
        g.fill(0, 0, width, 24, 0xF0101014);
        g.fill(0, 24, width, 25, Draw.LINE);
        g.blit(RenderPipelines.GUI_TEXTURED, LOGO, 5, 4, 0f, 0f, 16, 16, 16, 16);
        g.drawString(font, "§lSquizyy", 24, 8, Draw.WHITE);
        int brandEnd = 24 + font.width("§lSquizyy");
        g.drawString(font, "§lClient", brandEnd, 8, Draw.ACCENT);
        brandEnd += font.width("§lClient");

        String[] tabs = {"Play", "Wardrobe", "Discord", "News"};
        Runnable[] actions = {() -> minecraft.setScreen(new SelectWorldScreen(this)), this::wardrobe, () -> link(DISCORD), () -> link(NEWS)};
        int total = 0;
        for (String tab : tabs) total += font.width(tab) + 12;
        int x = Math.max(brandEnd + 10, (width - total) / 2);
        for (int i = 0; i < tabs.length; i++) {
            int w = font.width(tabs[i]);
            boolean hover = add(x - 5, 3, w + 10, 18, actions[i]).contains(mx, my);
            g.drawString(font, tabs[i], x, 8, i == 0 || hover ? Draw.WHITE : Draw.SOFT);
            if (i == 0) g.fill(x, 21, x + w, 23, Draw.ACCENT);
            x += w + 12;
        }

        boolean hoverQuit = add(width - 20, 3, 17, 18, minecraft::stop).contains(mx, my);
        Draw.icon(g, width - 16, 7, Draw.POWER, hoverQuit ? 0xFFFF6B81 : Draw.SOFT);
        String name = minecraft.getUser().getName();
        int nameX = width - 24 - font.width(name);
        if (nameX > x) g.drawString(font, name, nameX, 8, Draw.WHITE);
    }

    private void cards(GuiGraphics g, int mx, int my) {
        int w = cardWidth(), x = width - w - 8, small = (w - 6) / 3;
        int bottom = height - 8, fpsY = bottom - 18, rowY = fpsY - 26, top = rowY - 3 * 32 - 2;
        card(g, x, top, w, Draw.CUBE, "Singleplayer", "Spiele alleine in deiner Welt.", () -> minecraft.setScreen(new SelectWorldScreen(this)), mx, my);
        card(g, x, top + 32, w, Draw.PEOPLE, "Multiplayer", "Verbinde dich mit Servern.", () -> minecraft.setScreen(new JoinMultiplayerScreen(this)), mx, my);
        card(g, x, top + 64, w, Draw.SHIRT, "Cosmetics", "Passe deinen Look an.", this::wardrobe, mx, my);
        small(g, x, rowY, small, Draw.GEAR, "Settings", () -> minecraft.setScreen(new OptionsScreen(this, minecraft.options)), mx, my);
        small(g, x + small + 3, rowY, w - 2 * small - 6, Draw.PUZZLE, "Mods", () -> minecraft.setScreen(ModsScreen.open(this)), mx, my);
        small(g, x + w - small, rowY, small, Draw.POWER, "Beenden", minecraft::stop, mx, my);
        Draw.panel(g, x, fpsY, w, 18, false);
        g.drawString(font, "FPS: §a" + minecraft.getFps(), x + 8, fpsY + 5, Draw.WHITE);
        String version = "Minecraft 1.21.11";
        if (font.width(version) < w - 64) g.drawString(font, version, x + w - 8 - font.width(version), fpsY + 5, Draw.SOFT);
    }

    private void card(GuiGraphics g, int x, int y, int w, String[] icon, String title, String text, Runnable action, int mx, int my) {
        boolean hover = add(x, y, w, 30, action).contains(mx, my);
        Draw.panel(g, x, y, w, 30, hover);
        Draw.icon(g, x + 9, y + 10, icon, hover ? Draw.ACCENT : Draw.WHITE);
        g.drawString(font, "§l" + title, x + 27, y + 6, Draw.WHITE);
        g.pose().pushMatrix();
        g.pose().translate(x + 27, y + 18);
        g.pose().scale(0.7f, 0.7f);
        g.drawString(font, font.plainSubstrByWidth(text, (int) ((w - 46) / 0.7f)), 0, 0, Draw.SOFT);
        g.pose().popMatrix();
        Draw.round(g, x + w - 19, y + 8, 14, 14, hover ? Draw.ACCENT : 0x40FFFFFF);
        g.drawString(font, "›", x + w - 14, y + 11, Draw.WHITE);
    }

    private void small(GuiGraphics g, int x, int y, int w, String[] icon, String title, Runnable action, int mx, int my) {
        boolean hover = add(x, y, w, 23, action).contains(mx, my);
        Draw.panel(g, x, y, w, 23, hover);
        boolean fits = font.width(title) + 20 <= w;
        int start = x + (w - (fits ? font.width(title) + 14 : 10)) / 2;
        Draw.icon(g, start, y + 6, icon, hover ? Draw.ACCENT : Draw.WHITE);
        if (fits) g.drawString(font, title, start + 14, y + 8, Draw.WHITE);
    }

    private void profile(GuiGraphics g) {
        String name = minecraft.getUser().getName();
        int w = Math.max(90, font.width(name) + 20), y = height - 34;
        if (w + 16 > width - cardWidth()) return;
        Draw.panel(g, 8, y, w, 26, false);
        g.drawString(font, name, 18, y + 5, Draw.WHITE);
        Draw.round(g, 18, y + 17, 5, 5, 0xFF4ADE80);
        g.drawString(font, "You", 26, y + 15, Draw.SOFT);
    }

    private void nameTag(GuiGraphics g) {
        String name = minecraft.getUser().getName();
        int w = font.width(name) + 34, x = centre() - w / 2, y = Math.max(30, (height - Math.min(150, height - 110)) / 2 - 8);
        Draw.panel(g, x, y, w, 17, true);
        g.drawString(font, name, x + 7, y + 5, Draw.WHITE);
        g.drawString(font, "You", x + w - 7 - font.width("You"), y + 5, Draw.ACCENT);
    }

    private void wardrobe() { minecraft.setScreen(new SkinCustomizationScreen(this, minecraft.options)); }

    // Minecraft fragt vor dem Öffnen nach.
    private void link(String url) { ConfirmLinkScreen.confirmLinkNow(this, url); }

    private Hit add(int x, int y, int w, int h, Runnable action) {
        Hit hit = new Hit(x, y, w, h, action);
        hits.add(hit);
        return hit;
    }

    @Override public boolean mouseClicked(MouseButtonEvent event, boolean doubled) {
        for (Hit hit : List.copyOf(hits))
            if (event.button() == 0 && hit.contains(event.x(), event.y())) { hit.action().run(); return true; }
        return super.mouseClicked(event, doubled);
    }
}
