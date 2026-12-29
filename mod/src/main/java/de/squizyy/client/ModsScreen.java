package de.squizyy.client;

import java.util.List;
import net.fabricmc.loader.api.FabricLoader;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.Button;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.network.chat.Component;

/** Liste der geladenen Mods. Ist Mod Menu installiert, wird dessen Bildschirm geöffnet. */
final class ModsScreen extends Screen {
    private final Screen parent;
    private final List<String> mods = FabricLoader.getInstance().getAllMods().stream()
        .map(m -> m.getMetadata())
        .filter(m -> !m.getId().startsWith("fabric-") && !m.getId().equals("java") && !m.getId().equals("minecraft") && !m.getId().equals("mixinextras"))
        .map(m -> m.getName() + " §7" + m.getVersion().getFriendlyString())
        .sorted().toList();
    private int scroll;

    private ModsScreen(Screen parent) {
        super(Component.literal("Mods"));
        this.parent = parent;
    }

    static Screen open(Screen parent) {
        try {
            return (Screen) Class.forName("com.terraformersmc.modmenu.api.ModMenuApi").getMethod("createModsScreen", Screen.class).invoke(null, parent);
        } catch (ReflectiveOperationException e) { return new ModsScreen(parent); }
    }

    @Override protected void init() {
        addRenderableWidget(Button.builder(Component.literal("Zurück"), b -> onClose()).bounds(width / 2 - 75, height - 28, 150, 20).build());
    }

    @Override public void render(GuiGraphics g, int mouseX, int mouseY, float delta) {
        super.render(g, mouseX, mouseY, delta);
        Draw.text(g, font, "Mods", (width - Draw.width(font, "Mods", true)) / 2, 14, Draw.WHITE, true);
        int w = Math.min(280, width - 20), x = (width - w) / 2, rows = Math.max(1, (height - 68) / 16);
        scroll = Math.max(0, Math.min(scroll, mods.size() - rows));
        for (int i = 0; i < rows && scroll + i < mods.size(); i++) {
            Draw.panel(g, x, 30 + i * 16, w, 15, false);
            g.drawString(font, font.plainSubstrByWidth(mods.get(scroll + i), w - 14), x + 7, 34 + i * 16, Draw.WHITE);
        }
    }

    @Override public boolean mouseScrolled(double x, double y, double dx, double dy) {
        scroll -= (int) Math.signum(dy) * 2;
        return true;
    }

    @Override public void onClose() { minecraft.setScreen(parent); }
}
