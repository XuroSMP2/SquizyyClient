package test;

import net.fabricmc.fabric.api.client.gametest.v1.FabricClientGameTest;
import net.fabricmc.fabric.api.client.gametest.v1.context.ClientGameTestContext;
import net.fabricmc.fabric.api.client.gametest.v1.context.TestSingleplayerContext;
import net.minecraft.client.gui.screens.Screen;
import org.lwjgl.glfw.GLFW;

/** Nur für die CI: macht Bildschirmfotos aller Ansichten. */
public class ShotTest implements FabricClientGameTest {
    private static Screen screen(String name) {
        try {
            var c = Class.forName("de.squizyy.client." + name);
            if (name.equals("HomeScreen")) {
                var k = c.getDeclaredConstructor();
                k.setAccessible(true);
                return (Screen) k.newInstance();
            }
            var k = c.getDeclaredConstructor(Screen.class);
            k.setAccessible(true);
            return (Screen) k.newInstance((Screen) null);
        } catch (ReflectiveOperationException e) { throw new AssertionError(e); }
    }

    private static void shot(ClientGameTestContext context, String screen, String file) {
        context.setScreen(() -> screen(screen));
        context.waitTicks(20);
        context.takeScreenshot(file);
    }

    private static void config(ClientGameTestContext context, String id) {
        context.runOnClient(mc -> {
            try {
                var m = Class.forName("de.squizyy.client.Config").getDeclaredMethod("toggle", String.class);
                m.setAccessible(true);
                m.invoke(null, id);
            } catch (ReflectiveOperationException e) { throw new AssertionError(e); }
        });
    }

    @Override public void runTest(ClientGameTestContext context) {
        context.getInput().resizeWindow(1600, 900);
        context.waitTicks(40);
        shot(context, "HomeScreen", "home");
        shot(context, "ClientScreen", "menu");
        shot(context, "CosmeticsScreen", "cosmetics");
        shot(context, "CrosshairScreen", "crosshair");
        shot(context, "MusicScreen", "music");
        context.setScreen(() -> null);
        // Ohne Grafikkarte muss die Welt klein bleiben, sonst lädt sie nicht rechtzeitig.
        context.getInput().resizeWindow(960, 540);
        context.runOnClient(mc -> {
            mc.options.renderDistance().set(2);
            mc.options.simulationDistance().set(5);
            mc.options.framerateLimit().set(10);
        });
        context.waitTicks(10);
        try (TestSingleplayerContext world = context.worldBuilder().create()) {
            world.getClientWorld().waitForChunksRender();
            context.runOnClient(mc -> mc.options.framerateLimit().set(60));
            context.getInput().resizeWindow(1600, 900);
            world.getServer().runCommand("item replace entity @p armor.head with diamond_helmet");
            world.getServer().runCommand("item replace entity @p armor.chest with netherite_chestplate");
            world.getServer().runCommand("item replace entity @p weapon.mainhand with diamond_sword");
            world.getServer().runCommand("effect give @p strength 120 1");
            world.getServer().runCommand("effect give @p speed 300");
            config(context, "crosshair");
            context.runOnClient(mc -> {
                try {
                    var c = Class.forName("de.squizyy.client.Config");
                    var f = c.getDeclaredField("INSTANCE");
                    f.setAccessible(true);
                    var cape = c.getDeclaredField("cape");
                    cape.setAccessible(true);
                    cape.set(f.get(null), "galaxy");
                } catch (ReflectiveOperationException e) { throw new AssertionError(e); }
            });
            context.waitTicks(40);
            context.takeScreenshot("hud");
            config(context, "freelook");
            context.getInput().holdKey(GLFW.GLFW_KEY_LEFT_ALT);
            context.waitTicks(20);
            context.takeScreenshot("freelook");
            context.getInput().releaseKey(GLFW.GLFW_KEY_LEFT_ALT);
            shot(context, "HudEditorScreen", "editor");
            context.setScreen(() -> null);
        }
    }
}
