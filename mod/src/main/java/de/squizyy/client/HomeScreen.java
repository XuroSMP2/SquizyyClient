package de.squizyy.client;

import java.util.ArrayList;
import java.util.List;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.PlayerSkinWidget;
import net.minecraft.client.gui.screens.ConfirmLinkScreen;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.gui.screens.multiplayer.JoinMultiplayerScreen;
import net.minecraft.client.gui.screens.options.OptionsScreen;
import net.minecraft.client.gui.screens.worldselection.SelectWorldScreen;
import net.minecraft.client.input.MouseButtonEvent;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.Identifier;

/** Startbildschirm: Leiste oben, Spieler in der Mitte, Menükarten rechts. */
final class HomeScreen extends Screen {
    private static final Identifier LOGO = Draw.id("textures/logo.png");
    private static final String DISCORD = "https://discord.gg/EewHrmQJQ9", NEWS = "https://github.com/XuroSMP2/SquizyyClient/releases";

    private record Hit(int x, int y, int w, int h, Runnable action) {
        boolean contains(double mx, double my) { return mx >= x && mx < x + w && my >= y && my < y + h; }
    }
    private final List<Hit> hits = new ArrayList<>();

    private long opened, lastFrame;

    HomeScreen() { super(Component.literal("SquizyyClient")); }

    @Override protected void init() {
        int skinH = skinHeight(), skinW = skinH * 2 / 3;
        var skin = minecraft.getSkinManager().createLookup(minecraft.getGameProfile(), false);
        var player = new PlayerSkinWidget(skinW, skinH, minecraft.getEntityModels(), skin);
        player.setX(centre() - skinW / 2);
        player.setY(skinTop());
        addRenderableWidget(player);
    }

    private int skinHeight() { return Math.max(56, Math.min(130, height - 164)); }
    private int skinTop() { return Math.max(118, (height - skinHeight()) / 2 + 36); }

    /** Mitte des freien Platzes links neben den Karten. */
    private int centre() { return Math.min(width / 2, (width - cardWidth() - 8) / 2 + 20); }
    private int cardWidth() { return Math.min(170, width * 2 / 5); }

    @Override public boolean shouldCloseOnEsc() { return false; }

    @Override public void renderBackground(GuiGraphics g, int mouseX, int mouseY, float delta) {
        Draw.background(g, width, height);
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
        Online.ping(minecraft);
        long now = System.nanoTime();
        if (now - lastFrame > 250_000_000L) opened = now;
        lastFrame = now;
        float in = Anim.since(opened, 0.5f);
        topBar(g, mouseX, mouseY);
        g.pose().pushMatrix();
        g.pose().translate(0f, (in - 1f) * 14f);
        logo(g);
        g.pose().popMatrix();
        g.pose().pushMatrix();
        g.pose().translate((1f - in) * (cardWidth() + 12), 0f);
        cards(g, mouseX, mouseY);
        g.pose().popMatrix();
        profile(g);
        nameTag(g);
        update(g, mouseX, mouseY);
    }

    private void logo(GuiGraphics g) {
        int x = centre();
        g.blit(RenderPipelines.GUI_TEXTURED, LOGO, x - 22, 29, 0f, 0f, 44, 44, 128, 128, 128, 128);
        Draw.title(g, font, "SQUIZYY", "CLIENT", x, 76);
    }

    private void update(GuiGraphics g, int mx, int my) {
        if (Online.update == null) return;
        String text = "Update " + Online.update + " verfügbar";
        int w = Draw.width(font, text, false) + 16;
        boolean hover = add(8, 30, w, 18, () -> link(NEWS)).contains(mx, my);
        Draw.panel(g, 8, 30, w, 18, true);
        Draw.text(g, font, text, 16, 34, hover ? Draw.ACCENT : Draw.WHITE, false);
    }

    private void topBar(GuiGraphics g, int mx, int my) {
        g.fill(0, 0, width, 24, 0xF0101014);
        g.fill(0, 24, width, 25, Draw.LINE);
        g.blit(RenderPipelines.GUI_TEXTURED, LOGO, 4, 3, 0f, 0f, 18, 18, 128, 128, 128, 128);
        Draw.text(g, font, "Squizyy", 24, 7, Draw.WHITE, true);
        int brandEnd = 24 + Draw.width(font, "Squizyy", true);
        Draw.text(g, font, "Client", brandEnd, 7, Draw.ACCENT, true);
        brandEnd += Draw.width(font, "Client", true);

        String[] tabs = {"Play", "Wardrobe", "Discord", "News"};
        Runnable[] actions = {() -> minecraft.setScreen(new SelectWorldScreen(this)), this::wardrobe, () -> link(DISCORD), () -> link(NEWS)};
        int total = 0;
        for (String tab : tabs) total += Draw.width(font, tab, false) + 12;
        int x = Math.max(brandEnd + 10, (width - total) / 2);
        for (int i = 0; i < tabs.length; i++) {
            int w = Draw.width(font, tabs[i], false);
            boolean hover = add(x - 5, 3, w + 10, 18, actions[i]).contains(mx, my);
            Draw.text(g, font, tabs[i], x, 7, i == 0 || hover ? Draw.WHITE : Draw.SOFT, false);
            if (i == 0) Draw.round(g, x, 21, w, 2, 1, Draw.ACCENT);
            x += w + 12;
        }

        boolean hoverQuit = add(width - 20, 3, 17, 18, minecraft::stop).contains(mx, my);
        Draw.icon(g, "power", width - 17, 6, 11, hoverQuit ? 0xFFFF6B81 : Draw.SOFT);
        String name = minecraft.getUser().getName();
        int nameX = width - 24 - Draw.width(font, name, false);
        if (nameX > x) Draw.text(g, font, name, nameX, 7, Draw.WHITE, false);
    }

    private void cards(GuiGraphics g, int mx, int my) {
        int w = cardWidth(), x = width - w - 8, small = (w - 8) / 3;
        int fpsY = height - 8 - 18, rowY = fpsY - 28, top = rowY - 3 * 34 - 2;
        card(g, x, top, w, "cube", "Singleplayer", "Spiele alleine in deiner Welt.", () -> minecraft.setScreen(new SelectWorldScreen(this)), mx, my);
        card(g, x, top + 34, w, "people", "Multiplayer", "Verbinde dich mit Servern.", () -> minecraft.setScreen(new JoinMultiplayerScreen(this)), mx, my);
        card(g, x, top + 68, w, "shirt", "Cosmetics", "Passe deinen Look an.", this::wardrobe, mx, my);
        small(g, x, rowY, small, "gear", "Settings", () -> minecraft.setScreen(new OptionsScreen(this, minecraft.options)), mx, my);
        small(g, x + small + 4, rowY, w - 2 * small - 8, "puzzle", "Mods", () -> minecraft.setScreen(new ClientScreen(this)), mx, my);
        small(g, x + w - small, rowY, small, "power", "Beenden", minecraft::stop, mx, my);
        Draw.panel(g, x, fpsY, w, 18, false);
        Draw.text(g, font, "FPS:", x + 8, fpsY + 4, Draw.WHITE, false);
        Draw.text(g, font, String.valueOf(minecraft.getFps()), x + 11 + Draw.width(font, "FPS:", false), fpsY + 4, 0xFF4ADE80, true);
        String label = "Ping:", value = Online.ping;
        int vx = x + w - 8 - Draw.width(font, value, true);
        Draw.text(g, font, value, vx, fpsY + 4, 0xFF4ADE80, true);
        Draw.text(g, font, label, vx - 3 - Draw.width(font, label, false), fpsY + 4, Draw.WHITE, false);
    }

    private void card(GuiGraphics g, int x, int y, int w, String icon, String title, String text, Runnable action, int mx, int my) {
        boolean hover = add(x, y, w, 32, action).contains(mx, my);
        float lift = Anim.to("card " + title, hover ? 1f : 0f, 16f);
        g.pose().pushMatrix();
        g.pose().translate(-4f * lift, 0f);
        Draw.panel(g, x, y, w, 32, lift);
        Draw.icon(g, icon, x + 8, y + 8, 16, hover ? Draw.ACCENT : Draw.WHITE);
        Draw.text(g, font, title, x + 30, y + 6, Draw.WHITE, true);
        String line = text;
        while (line.length() > 1 && Draw.width(font, line, false) * 0.75f > w - 52) line = line.substring(0, line.length() - 1);
        Draw.small(g, font, line, x + 30, y + 19, Draw.SOFT);
        Draw.round(g, x + w - 20, y + 9, 14, 14, 7, hover ? Draw.ACCENT : 0x30FFFFFF);
        Draw.icon(g, "arrow", x + w - 17, y + 12, 8, Draw.WHITE);
        g.pose().popMatrix();
    }

    private void small(GuiGraphics g, int x, int y, int w, String icon, String title, Runnable action, int mx, int my) {
        boolean hover = add(x, y, w, 24, action).contains(mx, my);
        Draw.panel(g, x, y, w, 24, hover);
        int textWidth = Draw.width(font, title, false);
        boolean fits = textWidth + 21 <= w;
        int start = x + (w - (fits ? textWidth + 15 : 11)) / 2;
        Draw.icon(g, icon, start, y + 6, 11, hover ? Draw.ACCENT : Draw.WHITE);
        if (fits) Draw.text(g, font, title, start + 15, y + 7, Draw.WHITE, false);
    }

    private void profile(GuiGraphics g) {
        String name = minecraft.getUser().getName();
        String track = Music.current() == null ? "Musik" : Music.current();
        while (track.length() > 1 && Draw.width(font, track, false) * 0.75f > 90) track = track.substring(0, track.length() - 1);
        int w = Math.max(110, Draw.width(font, name, true) + 22), y = height - 36;
        if (w + 16 > width - cardWidth()) return;
        add(8, y, w, 28, () -> minecraft.setScreen(new MusicScreen(this)));
        Draw.panel(g, 8, y, w, 28, false);
        Draw.text(g, font, name, 18, y + 5, Draw.WHITE, true);
        Draw.round(g, 18, y + 18, 5, 5, 2, Music.current() == null ? 0xFF4ADE80 : Draw.ACCENT);
        Draw.small(g, font, track, 26, y + 17, Draw.SOFT);
    }

    private void nameTag(GuiGraphics g) {
        String name = minecraft.getUser().getName();
        Ranks.Rank rank = Ranks.of(name);
        int nameWidth = Draw.width(font, name, true), w = nameWidth + Draw.width(font, rank.label, true) + 39;
        int x = centre() - w / 2, y = Math.max(96, skinTop() - 21);
        Draw.panel(g, x, y, w, 18, true);
        g.blit(RenderPipelines.GUI_TEXTURED, Draw.id(rank.texture()), x + 5, y + 2, 0f, 0f, 14, 14, 64, 64, 64, 64);
        Draw.text(g, font, name, x + 23, y + 4, Draw.WHITE, true);
        Draw.text(g, font, rank.label, x + 31 + nameWidth, y + 4, 0xFF000000 | rank.color, true);
    }

    private void wardrobe() { minecraft.setScreen(new CosmeticsScreen(this)); }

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
