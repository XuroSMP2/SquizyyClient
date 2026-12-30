package de.squizyy.client;

import com.mojang.blaze3d.platform.InputConstants;
import net.fabricmc.api.ClientModInitializer;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientLifecycleEvents;
import net.fabricmc.fabric.api.client.event.lifecycle.v1.ClientTickEvents;
import net.fabricmc.fabric.api.client.keybinding.v1.KeyBindingHelper;
import net.fabricmc.fabric.api.client.rendering.v1.hud.HudElementRegistry;
import net.fabricmc.fabric.api.client.rendering.v1.hud.VanillaHudElements;
import net.minecraft.client.KeyMapping;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.screens.TitleScreen;
import org.lwjgl.glfw.GLFW;

public final class SquizyyClient implements ClientModInitializer {
    private static boolean sprinting;

    @Override public void onInitializeClient() {
        KeyMapping.Category category = KeyMapping.Category.register(Draw.id("main"));
        KeyMapping menu = key("menu", GLFW.GLFW_KEY_RIGHT_SHIFT, category);
        KeyMapping freelook = key("freelook", GLFW.GLFW_KEY_LEFT_ALT, category);
        KeyMapping sprint = key("sprint", GLFW.GLFW_KEY_I, category);

        HudElementRegistry.addLast(Draw.id("hud"), (g, delta) -> Hud.render(g));
        HudElementRegistry.replaceElement(VanillaHudElements.CROSSHAIR, vanilla -> (g, delta) -> {
            Minecraft mc = Minecraft.getInstance();
            if (Config.on("crosshair") && mc.options.getCameraType().isFirstPerson()) Hud.crosshair(g, g.guiWidth() / 2, g.guiHeight() / 2);
            else vanilla.render(g, delta);
        });

        ClientLifecycleEvents.CLIENT_STARTED.register(mc -> {
            Capes.loadCustom(mc);
            Online.checkUpdate();
        });
        ClientTickEvents.END_CLIENT_TICK.register(mc -> {
            Ranks.refresh();
            if (mc.screen != null && mc.screen.getClass() == TitleScreen.class) mc.setScreen(new HomeScreen());
            while (menu.consumeClick()) if (mc.screen == null) mc.setScreen(new ClientScreen(null));
            while (sprint.consumeClick()) Config.toggle("sprint");
            Freelook.update(mc, freelook.isDown());
            sprint(mc);
        });
    }

    private static KeyMapping key(String name, int code, KeyMapping.Category category) {
        return KeyBindingHelper.registerKeyBinding(new KeyMapping("key.squizyyclient." + name, InputConstants.Type.KEYSYM, code, category));
    }

    // Hält die Sprinttaste gedrückt, solange man vorwärts läuft.
    private static void sprint(Minecraft mc) {
        if (mc.player == null || mc.options.toggleSprint().get()) return;
        boolean wanted = Config.on("sprint") && mc.screen == null && mc.options.keyUp.isDown();
        if (wanted) mc.options.keySprint.setDown(true);
        else if (sprinting) mc.options.keySprint.setDown(false);
        sprinting = wanted;
    }
}
