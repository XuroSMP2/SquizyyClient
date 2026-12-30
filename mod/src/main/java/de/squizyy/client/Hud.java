package de.squizyy.client;

import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.Font;
import net.minecraft.client.gui.Gui;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.multiplayer.PlayerInfo;
import net.minecraft.client.renderer.RenderPipelines;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import org.lwjgl.glfw.GLFW;

/** Die Anzeigen im Spiel. Jede lässt sich ein-/ausschalten und frei verschieben. */
final class Hud {
    enum Element {
        FPS("fps", "FPS", 0.005f, 0.01f),
        PING("ping", "Ping", 0.005f, 0.08f),
        CPS("cps", "CPS Counter", 0.005f, 0.15f),
        KEYS("keys", "Keystrokes", 0.005f, 0.45f),
        ARMOR("armor", "Armor HUD", 0.995f, 0.65f),
        POTIONS("potions", "Potion HUD", 0.995f, 0.08f);

        final String id, label;
        private final float defaultX, defaultY;

        Element(String id, String label, float x, float y) {
            this.id = id;
            this.label = label;
            this.defaultX = x;
            this.defaultY = y;
        }

        int width() {
            return switch (this) {
                case FPS, PING -> 54;
                case CPS -> 66;
                case KEYS -> 62;
                case ARMOR -> 56;
                case POTIONS -> 110;
            };
        }

        int height() {
            return switch (this) {
                case FPS, PING, CPS -> 16;
                case KEYS -> 68;
                case ARMOR -> 90;
                case POTIONS -> 48;
            };
        }

        float[] fraction() { return Config.INSTANCE.pos.getOrDefault(id, new float[]{defaultX, defaultY}); }
        int x(int screen) { return Math.round(fraction()[0] * Math.max(0, screen - width())); }
        int y(int screen) { return Math.round(fraction()[1] * Math.max(0, screen - height())); }
    }

    private static final ArrayDeque<Long> LEFT = new ArrayDeque<>(), RIGHT = new ArrayDeque<>();
    private static boolean leftDown, rightDown;

    /** Zählt neue Klicks; wird jedes Bild aufgerufen. */
    private static void clicks(Minecraft mc) {
        long now = System.currentTimeMillis(), window = mc.getWindow().handle();
        boolean left = GLFW.glfwGetMouseButton(window, GLFW.GLFW_MOUSE_BUTTON_LEFT) == GLFW.GLFW_PRESS;
        boolean right = GLFW.glfwGetMouseButton(window, GLFW.GLFW_MOUSE_BUTTON_RIGHT) == GLFW.GLFW_PRESS;
        if (mc.screen == null && left && !leftDown) LEFT.add(now);
        if (mc.screen == null && right && !rightDown) RIGHT.add(now);
        leftDown = left;
        rightDown = right;
        while (!LEFT.isEmpty() && now - LEFT.peek() > 1000) LEFT.poll();
        while (!RIGHT.isEmpty() && now - RIGHT.peek() > 1000) RIGHT.poll();
    }

    static void render(GuiGraphics g) {
        Minecraft mc = Minecraft.getInstance();
        if (mc.player == null) return;
        clicks(mc);
        if (mc.options.hideGui || mc.screen instanceof HudEditorScreen) return;
        for (Element e : Element.values())
            if (Config.on(e.id)) draw(g, mc, e, e.x(g.guiWidth()), e.y(g.guiHeight()), false);
    }

    static void draw(GuiGraphics g, Minecraft mc, Element e, int x, int y, boolean preview) {
        Font font = mc.font;
        switch (e) {
            case FPS -> value(g, font, x, y, e.width(), "FPS", String.valueOf(mc.getFps()));
            case PING -> value(g, font, x, y, e.width(), "Ping", ping(mc));
            case CPS -> value(g, font, x, y, e.width(), "CPS", LEFT.size() + " | " + RIGHT.size());
            case KEYS -> keys(g, mc, x, y);
            case ARMOR -> armor(g, mc, x, y, preview);
            case POTIONS -> potions(g, mc, x, y, preview);
        }
    }

    private static String ping(Minecraft mc) {
        if (mc.player == null || mc.getConnection() == null) return "-";
        PlayerInfo info = mc.getConnection().getPlayerInfo(mc.player.getUUID());
        return info == null ? "-" : String.valueOf(info.getLatency());
    }

    private static void box(GuiGraphics g, int x, int y, int w, int h, int color) { Draw.round(g, x, y, w, h, 4, color); }

    private static void value(GuiGraphics g, Font font, int x, int y, int w, String label, String value) {
        box(g, x, y, w, 16, 0xB0101014);
        Draw.text(g, font, label, x + 6, y + 3, Draw.ACCENT, true);
        Draw.text(g, font, value, x + w - 6 - Draw.width(font, value, false), y + 3, Draw.WHITE, false);
    }

    private static void key(GuiGraphics g, Font font, int x, int y, int w, int h, String label, boolean down) {
        // Sofort aufleuchten, sanft ausklingen.
        String id = "key " + x + " " + y;
        float glow = Anim.to(id, down ? 1f : 0f, down ? 60f : 12f);
        box(g, x, y, w, h, Anim.mix(0xB0101014, 0xE0A855F7, glow));
        if (label != null) Draw.text(g, font, label, x + (w - Draw.width(font, label, true)) / 2, y + (h - 10) / 2, Draw.WHITE, true);
    }

    private static void keys(GuiGraphics g, Minecraft mc, int x, int y) {
        var o = mc.options;
        Font font = mc.font;
        key(g, font, x + 21, y, 20, 20, "W", o.keyUp.isDown());
        key(g, font, x, y + 21, 20, 20, "A", o.keyLeft.isDown());
        key(g, font, x + 21, y + 21, 20, 20, "S", o.keyDown.isDown());
        key(g, font, x + 42, y + 21, 20, 20, "D", o.keyRight.isDown());
        key(g, font, x, y + 42, 30, 16, "LMB", o.keyAttack.isDown());
        key(g, font, x + 32, y + 42, 30, 16, "RMB", o.keyUse.isDown());
        key(g, font, x, y + 60, 62, 8, null, o.keyJump.isDown());
        g.fill(x + 19, y + 63, x + 43, y + 65, 0xC0FFFFFF);
    }

    private static void armor(GuiGraphics g, Minecraft mc, int x, int y, boolean preview) {
        List<ItemStack> items = new ArrayList<>();
        if (mc.player != null)
            for (EquipmentSlot slot : new EquipmentSlot[]{EquipmentSlot.HEAD, EquipmentSlot.CHEST, EquipmentSlot.LEGS, EquipmentSlot.FEET, EquipmentSlot.MAINHAND}) {
                ItemStack stack = mc.player.getItemBySlot(slot);
                if (!stack.isEmpty()) items.add(stack);
            }
        if (items.isEmpty() && preview)
            items = List.of(new ItemStack(Items.NETHERITE_HELMET), new ItemStack(Items.NETHERITE_CHESTPLATE), new ItemStack(Items.NETHERITE_LEGGINGS), new ItemStack(Items.NETHERITE_BOOTS));
        int row = y;
        for (ItemStack stack : items) {
            box(g, x, row, 56, 17, 0x90101014);
            g.renderItem(stack, x + 1, row);
            if (stack.getMaxDamage() > 0) {
                int left = stack.getMaxDamage() - stack.getDamageValue();
                float part = (float) left / stack.getMaxDamage();
                Draw.text(g, mc.font, String.valueOf(left), x + 21, row + 3, part > 0.5f ? 0xFF4ADE80 : part > 0.2f ? 0xFFFACC15 : 0xFFFF6B81, false);
            } else {
                Draw.text(g, mc.font, String.valueOf(stack.getCount()), x + 21, row + 3, Draw.WHITE, false);
            }
            row += 18;
        }
    }

    private static void potions(GuiGraphics g, Minecraft mc, int x, int y, boolean preview) {
        Collection<MobEffectInstance> effects = mc.player == null ? List.of() : mc.player.getActiveEffects();
        if (effects.isEmpty()) {
            if (preview) {
                box(g, x, y, 110, 22, 0xB0101014);
                Draw.text(g, mc.font, "Stärke II", x + 26, y + 2, Draw.WHITE, true);
                Draw.small(g, mc.font, "1:30", x + 26, y + 13, Draw.SOFT);
            }
            return;
        }
        int row = y;
        for (MobEffectInstance effect : effects) {
            box(g, x, row, 110, 22, 0xB0101014);
            g.blitSprite(RenderPipelines.GUI_TEXTURED, Gui.getMobEffectSprite(effect.getEffect()), x + 3, row + 2, 18, 18);
            String name = effect.getEffect().value().getDisplayName().getString();
            if (effect.getAmplifier() > 0 && effect.getAmplifier() < 9) name += " " + new String[]{"II", "III", "IV", "V", "VI", "VII", "VIII", "IX"}[effect.getAmplifier() - 1];
            while (name.length() > 1 && Draw.width(mc.font, name, true) > 82) name = name.substring(0, name.length() - 1);
            Draw.text(g, mc.font, name, x + 25, row + 2, Draw.WHITE, true);
            int seconds = effect.getDuration() / 20;
            String time = effect.getDuration() < 0 ? "∞" : String.format("%d:%02d", seconds / 60, seconds % 60);
            Draw.small(g, mc.font, time, x + 25, row + 13, Draw.SOFT);
            row += 24;
        }
    }

    static void crosshair(GuiGraphics g, int cx, int cy) {
        Config.Crosshair c = Config.INSTANCE.crosshair;
        int t = c.thickness, a = cx - t / 2, b = cy - t / 2;
        switch (c.style) {
            case 1 -> rect(g, c, cx - c.size / 2, cy - c.size / 2, Math.max(2, c.size), Math.max(2, c.size));
            case 2 -> {
                int r = c.gap + c.size;
                for (int i = 0; i < 48; i++) {
                    double angle = Math.PI * 2 * i / 48;
                    g.fill(cx + (int) Math.round(Math.cos(angle) * r), cy + (int) Math.round(Math.sin(angle) * r),
                        cx + (int) Math.round(Math.cos(angle) * r) + t, cy + (int) Math.round(Math.sin(angle) * r) + t, c.color);
                }
                rect(g, c, a, b, t, t);
            }
            default -> {
                rect(g, c, a, cy - c.gap - c.size, t, c.size);
                rect(g, c, a, cy + c.gap + 1, t, c.size);
                rect(g, c, cx - c.gap - c.size, b, c.size, t);
                rect(g, c, cx + c.gap + 1, b, c.size, t);
                if (c.style == 3) rect(g, c, a, b, t, t);
            }
        }
    }

    private static void rect(GuiGraphics g, Config.Crosshair c, int x, int y, int w, int h) {
        if (c.outline) g.fill(x - 1, y - 1, x + w + 1, y + h + 1, 0xC0000000);
        g.fill(x, y, x + w, y + h, c.color);
    }
}
