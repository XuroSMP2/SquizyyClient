package de.squizyy.client;

import net.minecraft.client.gui.GuiGraphics;

/** Farben, runde Flächen und kleine Pixel-Symbole. */
final class Draw {
    static final int PANEL = 0xE0101014, HOVER = 0xF01C1A26, LINE = 0xFF2A2836, ACCENT = 0xFFA855F7, WHITE = 0xFFFFFFFF, SOFT = 0xFF9C98AE;

    static final String[] CUBE = {"....##....", "..##..##..", "##......##", "#.##..##.#", "#...##...#", "#...##...#", "#...##...#", "##..##..##", "..######..", "....##...."};
    static final String[] PEOPLE = {"..##......", ".####..##.", ".####.####", "..##...##.", "..........", ".####.....", "######.##.", "######.###", "######.###", ".........."};
    static final String[] SHIRT = {"..##..##..", ".###..###.", "##########", "##########", "##.####.##", "...####...", "...####...", "...####...", "...####...", ".........."};
    static final String[] GEAR = {"....##....", ".#.####.#.", "..######..", ".###..###.", "###....###", "###....###", ".###..###.", "..######..", ".#.####.#.", "....##...."};
    static final String[] PUZZLE = {"....##....", "...####...", "..######..", "..#########", "###########", ".#########.", "..########.", "..########.", "..###..###.", "..###..###."};
    static final String[] POWER = {"....##....", "..#.##.#..", ".##.##.##.", "##..##..##", "##..##..##", "##......##", "##......##", ".##....##.", "..######..", ".........."};

    static void icon(GuiGraphics g, int x, int y, String[] rows, int color) {
        for (int r = 0; r < rows.length; r++)
            for (int c = 0; c < rows[r].length(); c++)
                if (rows[r].charAt(c) == '#') g.fill(x + c, y + r, x + c + 1, y + r + 1, color);
    }

    static void round(GuiGraphics g, int x, int y, int w, int h, int color) {
        g.fill(x + 3, y, x + w - 3, y + 1, color);
        g.fill(x + 1, y + 1, x + w - 1, y + 3, color);
        g.fill(x, y + 3, x + w, y + h - 3, color);
        g.fill(x + 1, y + h - 3, x + w - 1, y + h - 1, color);
        g.fill(x + 3, y + h - 1, x + w - 3, y + h, color);
    }

    static void panel(GuiGraphics g, int x, int y, int w, int h, boolean active) {
        round(g, x, y, w, h, active ? 0xFF6D34A8 : LINE);
        round(g, x + 1, y + 1, w - 2, h - 2, active ? HOVER : PANEL);
    }
}
