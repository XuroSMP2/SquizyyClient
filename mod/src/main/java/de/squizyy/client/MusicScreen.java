package de.squizyy.client;

import java.nio.file.Path;
import java.util.List;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.util.Util;

/** Ingame Music Player für eigene Dateien. */
final class MusicScreen extends UiScreen {
    private List<Path> tracks = List.of();
    private int scroll;

    MusicScreen(Screen parent) { super("Musik", parent); }

    @Override protected void init() { tracks = Music.tracks(); }

    @Override protected void draw(GuiGraphics g) {
        heading(g, "Musik");
        int w = Math.min(260, width - 16), x = (width - w) / 2, rows = Math.max(1, (height - 110) / 18);
        scroll = Math.max(0, Math.min(scroll, tracks.size() - rows));
        for (int i = 0; i < rows && scroll + i < tracks.size(); i++) {
            Path track = tracks.get(scroll + i);
            String name = Music.title(track);
            while (name.length() > 1 && Draw.width(font, name, false) > w - 14) name = name.substring(0, name.length() - 1);
            button(g, x, 34 + i * 18, w, 17, name, Music.title(track).equals(Music.current()), () -> Music.play(track));
        }
        if (tracks.isEmpty()) {
            String hint = "Leg .ogg- oder .wav-Dateien in den Musikordner.";
            Draw.text(g, font, hint, (width - Draw.width(font, hint, false)) / 2, 50, Draw.SOFT, false);
        }
        if (Music.error != null) Draw.small(g, font, Music.error, x, height - 82, 0xFFFF6B81);
        int bw = (w - 9) / 4, y = height - 70;
        button(g, x, y, bw, 18, Music.paused() ? "Weiter" : "Pause", false, Music::pause);
        button(g, x + bw + 3, y, bw, 18, "Nächstes", false, Music::next);
        button(g, x + 2 * (bw + 3), y, bw, 18, "Stopp", false, Music::stop);
        button(g, x + 3 * (bw + 3), y, bw, 18, "Ordner", false, () -> Util.getPlatform().openPath(Music.FOLDER));
        button(g, x, y + 22, 24, 18, "-", false, () -> volume(-10));
        String text = "Lautstärke " + Config.INSTANCE.volume + "%";
        Draw.text(g, font, text, (width - Draw.width(font, text, false)) / 2, y + 26, Draw.WHITE, false);
        button(g, x + w - 24, y + 22, 24, 18, "+", false, () -> volume(10));
        back(g);
    }

    private void volume(int step) {
        Config.INSTANCE.volume = Math.max(0, Math.min(100, Config.INSTANCE.volume + step));
        Config.save();
    }

    @Override public boolean mouseScrolled(double x, double y, double dx, double dy) {
        scroll -= (int) Math.signum(dy) * 2;
        return true;
    }
}
